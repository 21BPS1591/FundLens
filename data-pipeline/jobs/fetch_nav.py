"""Daily NAV fetch.

Schedule: every weekday ~19:00 IST (13:30 UTC).
Source:   https://www.amfiindia.com/spages/NAVAll.txt
Action:   parse the file and upsert into nav_history for known schemes.

Only schemes already present in the `schemes` table are updated (the file
covers the entire universe; we key NAVs to our tracked schemes). Run with
retry/backoff; GitHub Actions emails on failure.
"""

from __future__ import annotations

import sys
from pathlib import Path

import requests
from tenacity import retry, stop_after_attempt, wait_exponential

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from utils.db import get_client, load_scheme_code_map, upsert  # noqa: E402
from utils.parsers import is_weekend, parse_amfi_navall  # noqa: E402

NAVALL_URL = "https://www.amfiindia.com/spages/NAVAll.txt"


@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=2, min=2, max=30))
def fetch_navall() -> str:
    resp = requests.get(NAVALL_URL, timeout=60)
    resp.raise_for_status()
    return resp.text


def main() -> int:
    client = get_client()
    code_to_id = load_scheme_code_map(client)
    if not code_to_id:
        print("No schemes in DB yet — seed the schemes table first.")
        return 0

    text = fetch_navall()
    rows: list[dict] = []
    seen: set[tuple[str, str]] = set()

    for rec in parse_amfi_navall(text):
        scheme_id = code_to_id.get(rec["scheme_code"])
        if scheme_id is None:
            continue
        if is_weekend(rec["date"]):
            continue
        key = (scheme_id, rec["date"])
        if key in seen:
            continue
        seen.add(key)
        rows.append(
            {"scheme_id": scheme_id, "date": rec["date"], "nav": rec["nav"]}
        )

    if not rows:
        print("No matching NAV rows to upsert.")
        return 0

    count = upsert(client, "nav_history", rows, on_conflict="scheme_id,date")
    print(f"Upserted {count} NAV rows across {len(code_to_id)} tracked schemes.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
