"""Monthly category-wise AUM flows from AMFI monthly reports.

AMFI publishes a per-month PDF (portal.amfiindia.com/spages/am<mon><year>repo.pdf)
with a category table: Funds Mobilized (gross inflow), Repurchase (gross
outflow), Net Inflow/Outflow, and Net AUM — all in ₹ crore. We parse the last
N months and upsert into category_flows.

Run: python data-pipeline/jobs/fetch_category_flows.py
"""

from __future__ import annotations

import io
import os
import re
import sys
from pathlib import Path

import pdfplumber
import requests
from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from supabase import create_client  # noqa: E402

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:  # noqa: BLE001
    pass

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
PAGE = "https://www.amfiindia.com/research-information/amfi-monthly"
NUM = re.compile(r"-?\d[\d,]*\.?\d*")
MONTHS = {m: i for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}

# Exclude totals, section headers, and scheme-level rows.
SKIP = re.compile(r"total|schemes|oriented|open ended|close ended|interval|grand", re.I)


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


def discover_reports(limit: int) -> list[tuple[str, str]]:
    """Return [(month_iso, url)] for the latest `limit` monthly reports."""
    html = requests.get(PAGE, headers={"User-Agent": UA}, timeout=40).text
    found: dict[str, str] = {}
    for m in re.finditer(r"https?://[^\s\"']*am(" + "|".join(MONTHS) + r")(\d{4})repo\.pdf", html, re.I):
        month = f"{int(m.group(2)):04d}-{MONTHS[m.group(1).lower()]:02d}-01"
        found.setdefault(month, m.group(0))
    return sorted(found.items(), reverse=True)[:limit]


def parse_report(content: bytes) -> list[dict]:
    out: list[dict] = []
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        for page in pdf.pages:
            for line in (page.extract_text() or "").split("\n"):
                if SKIP.search(line):
                    if re.search(r"grand\s+total", line, re.I):
                        return out  # category table ends at Grand Total
                    continue
                nums = NUM.findall(line)
                if len(nums) < 7:
                    continue
                first = line.find(nums[0])
                name = re.sub(r"^[A-Zivxabcdefghij]{1,4}\s+", "", line[:first].strip()).strip()
                name = re.sub(r"[*#]+$", "", name).strip()
                if not name or not re.search(r"[A-Za-z]", name) or len(name) < 4:
                    continue
                v = [float(n.replace(",", "")) for n in nums]
                out.append({
                    "category": name,
                    "gross_inflow": v[2],
                    "gross_outflow": v[3],
                    "net_flow": v[4],
                    "aum": v[5],
                })
    return out


def main() -> int:
    load_env()
    sb = client()
    limit = int(os.environ.get("FLOW_MONTHS", "12"))
    reports = discover_reports(limit)
    if not reports:
        print("No monthly reports found on the AMFI page.")
        return 0

    for month, url in reports:
        try:
            content = requests.get(url, headers={"User-Agent": UA}, timeout=60).content
            rows = parse_report(content)
        except Exception as e:  # noqa: BLE001
            print(f"  ! {month}: {e}")
            continue
        if not rows:
            print(f"  ! {month}: no rows parsed")
            continue
        # de-dupe categories within a month
        seen, deduped = set(), []
        for r in rows:
            if r["category"] in seen:
                continue
            seen.add(r["category"])
            deduped.append({**r, "month": month})
        sb.table("category_flows").upsert(deduped, on_conflict="month,category").execute()
        print(f"  ✓ {month}: {len(deduped)} categories")
    print("Done.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
