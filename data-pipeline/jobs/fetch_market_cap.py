"""Load AMFI market-cap categorization into holdings.market_cap_type.

AMFI publishes a semi-annual list of listed companies ranked by 6-month average
market cap. SEBI rule: rank 1–100 = Large Cap, 101–250 = Mid Cap, 251+ = Small
Cap. We map by ISIN onto equity holdings (whose cap type is otherwise unknown),
enabling style-drift and market-cap-breakdown analysis.

Run: python data-pipeline/jobs/fetch_market_cap.py
"""

from __future__ import annotations

import io
import os
import re
import sys
from pathlib import Path

import openpyxl
import requests
from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from supabase import create_client  # noqa: E402

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:  # noqa: BLE001
    pass

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
CATEG_URL = "https://www.amfiindia.com/otherdata/categorisation-of-stocks"
MONTHS = {m: i for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}


def load_env() -> None:
    p = Path(__file__).resolve().parents[2] / ".env.local"
    if p.exists():
        for line in p.read_text(encoding="utf-8").splitlines():
            m = re.match(r"^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$", line)
            if m:
                os.environ.setdefault(m.group(1), m.group(2))


def client():
    url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        raise RuntimeError("Supabase credentials required")
    return create_client(url, key)


def latest_file_url() -> str:
    html = requests.get(CATEG_URL, headers={"User-Agent": UA}, timeout=40).text
    soup = BeautifulSoup(html, "html.parser")
    best, best_key = None, -1
    for a in soup.find_all("a", href=True):
        href = a["href"]
        m = re.search(r"AverageMarketCapitalization.*?(\d{1,2})(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(\d{4})\.xlsx", href, re.I)
        if not m:
            continue
        key = int(m.group(3)) * 100 + MONTHS[m.group(2)[:3].lower()]
        if key > best_key:
            best_key = key
            best = href if href.startswith("http") else "https://www.amfiindia.com" + href
    if not best:
        raise RuntimeError("Could not find a market-cap xlsx on the AMFI page")
    return best


def parse_caps(content: bytes) -> dict[str, str]:
    wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True)
    ws = wb[wb.sheetnames[0]]
    caps: dict[str, str] = {}
    rank = 0
    for row in ws.iter_rows(values_only=True):
        # ISIN cell looks like INE/INF + 9 alphanumerics.
        isin = next((str(c).strip() for c in row if isinstance(c, str) and re.match(r"^IN[A-Z0-9]{10}$", str(c).strip())), None)
        if not isin:
            continue
        rank += 1
        caps[isin] = "Large Cap" if rank <= 100 else "Mid Cap" if rank <= 250 else "Small Cap"
    return caps


def main() -> int:
    load_env()
    sb = client()
    url = latest_file_url()
    print(f"Latest categorization: {url}")
    content = requests.get(url, headers={"User-Agent": UA}, timeout=60).content
    caps = parse_caps(content)
    print(f"Parsed {len(caps)} classified stocks.")

    # Distinct ISINs present in holdings that are equity (cap type null).
    isins = set()
    start = 0
    while True:
        resp = sb.table("holdings").select("isin, market_cap_type").not_.is_("isin", "null").range(start, start + 999).execute()
        rows = resp.data or []
        for r in rows:
            if r.get("isin") and r.get("market_cap_type") != "Debt":
                isins.add(r["isin"])
        if len(rows) < 1000:
            break
        start += 1000

    updated = 0
    for isin in isins:
        cap = caps.get(isin)
        if not cap:
            continue
        # Only equity ISINs appear in the AMFI list, so matching by ISIN never
        # touches debt/cash rows (their ISINs aren't classified).
        sb.table("holdings").update({"market_cap_type": cap}).eq("isin", isin).execute()
        updated += 1
    print(f"Updated cap type for {updated}/{len(isins)} holding ISINs.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
