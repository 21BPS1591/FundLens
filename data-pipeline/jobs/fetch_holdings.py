"""Monthly holdings fetch from official AMC portfolio disclosures.

Each AMC adapter knows how to discover its latest monthly portfolio files on
the AMC's disclosure page. Files are parsed with the shared SEBI-format parser
(utils/portfolio_parser) and upserted into `holdings` + `cash_deployment`.

Adapters are added AMC-by-AMC because each site lays out its disclosure page
differently, even though the spreadsheets themselves share the SEBI format.

Run: python data-pipeline/jobs/fetch_holdings.py
"""

from __future__ import annotations

import os
import re
import sys
from datetime import date
from pathlib import Path

import requests
from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from utils.portfolio_parser import parse_portfolio  # noqa: E402

from supabase import create_client  # noqa: E402

# Windows consoles default to cp1252; keep unicode log markers safe.
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:  # noqa: BLE001
    pass

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
MONTHS = {m: i for i, m in enumerate(
    ["january", "february", "march", "april", "may", "june", "july",
     "august", "september", "october", "november", "december"], 1)}


def load_env() -> None:
    p = Path(__file__).resolve().parents[2] / ".env.local"
    if p.exists():
        for line in p.read_text(encoding="utf-8").splitlines():
            m = re.match(r"^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$", line)
            if m:
                os.environ.setdefault(m.group(1), m.group(2))


def client():
    url = os.environ.get("SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_KEY required")
    return create_client(url, key)


def month_from_filename(fn: str) -> str | None:
    m = re.search(r"(" + "|".join(MONTHS) + r")[_\- ](\d{1,2})[_\- ](\d{4})", fn, re.I)
    if not m:
        return None
    return f"{int(m.group(3)):04d}-{MONTHS[m.group(1).lower()]:02d}-01"


# --- AMC adapters ----------------------------------------------------------

PPFAS = {
    "amc": "PPFAS Mutual Fund",
    "disclosure_url": "https://amc.ppfas.com/downloads/portfolio-disclosure/",
    "base": "https://amc.ppfas.com",
    "funds": [
        {"prefix": "PPFCF", "name_contains": "Parag Parikh Flexi Cap"},
        {"prefix": "PPTSF", "name_contains": "Parag Parikh ELSS"},
    ],
}


def discover_ppfas(adapter, months_limit: int) -> list[dict]:
    """Return [{url, month, name_contains}] for the latest `months_limit` files
    per tracked fund."""
    resp = requests.get(adapter["disclosure_url"], headers={"User-Agent": UA}, timeout=40)
    resp.raise_for_status()
    soup = BeautifulSoup(resp.text, "html.parser")
    links = [a.get("href", "") for a in soup.find_all("a", href=True)]

    out = []
    for fund in adapter["funds"]:
        files = []
        seen_months = set()
        for h in links:
            if fund["prefix"] not in h:
                continue
            if not h.split("?")[0].lower().endswith((".xlsx", ".xls")):
                continue
            month = month_from_filename(h)
            if not month or month in seen_months:
                continue  # page is newest-first; keep first (best) file per month
            seen_months.add(month)
            url = h if h.startswith("http") else adapter["base"] + h
            files.append({"url": url, "month": month, "name_contains": fund["name_contains"]})
        files.sort(key=lambda f: f["month"], reverse=True)
        out.extend(files[:months_limit])
    return out


# --- loader ----------------------------------------------------------------

def load_fund(sb, amc_name: str, target: dict) -> None:
    sch = (
        sb.table("schemes")
        .select("id, scheme_code, scheme_name")
        .ilike("scheme_name", f"%{target['name_contains']}%")
        .limit(1)
        .execute()
    )
    if not sch.data:
        print(f"  ! scheme not in DB: {target['name_contains']}")
        return
    scheme = sch.data[0]

    content = requests.get(target["url"], headers={"User-Agent": UA}, timeout=60).content
    parsed = parse_portfolio(content)
    month = target["month"]

    holding_rows = []
    for h in parsed.holdings:
        if h.asset_class not in ("equity", "debt") or not h.isin:
            continue
        holding_rows.append({
            "scheme_id": scheme["id"],
            "month": month,
            "stock_name": h.stock_name,
            "isin": h.isin,
            "sector": h.sector,
            "market_cap_type": "Debt" if h.asset_class == "debt" else None,
            "weight": h.weight,
        })

    # de-dupe by stock_name (UNIQUE(scheme_id, month, stock_name))
    seen, deduped = set(), []
    for r in holding_rows:
        if r["stock_name"] in seen:
            continue
        seen.add(r["stock_name"])
        deduped.append(r)

    if deduped:
        sb.table("holdings").upsert(deduped, on_conflict="scheme_id,month,stock_name").execute()
    sb.table("cash_deployment").upsert({
        "scheme_id": scheme["id"],
        "month": month,
        "equity_pct": parsed.equity_pct,
        "debt_pct": parsed.debt_pct,
        "cash_pct": parsed.cash_pct,
        "other_pct": parsed.other_pct,
    }, on_conflict="scheme_id,month").execute()

    if parsed.net_assets_cr:
        sb.table("aum_history").upsert({
            "scheme_id": scheme["id"],
            "month": month,
            "aum": parsed.net_assets_cr,
        }, on_conflict="scheme_id,month").execute()

    print(f"  ✓ {scheme['scheme_name'][:38]:38} {month}: {len(deduped)} hldgs, "
          f"eq {parsed.equity_pct}%, AUM {parsed.net_assets_cr} Cr")


def main() -> int:
    load_env()
    sb = client()
    months_limit = int(os.environ.get("HOLDINGS_MONTHS", "12"))
    for adapter in (PPFAS,):
        print(f"{adapter['amc']}:")
        for target in discover_ppfas(adapter, months_limit):
            try:
                load_fund(sb, adapter["amc"], target)
            except Exception as e:  # noqa: BLE001
                print(f"  ! {target['name_contains']} {target['month']}: {e}")
    print("Done.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
