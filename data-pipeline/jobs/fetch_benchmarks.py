"""Daily benchmark index NAV fetch.

Schedule: every weekday ~19:30 IST (14:00 UTC), after the NAV fetch.
Source:   NSE India historical TRI index data.
Action:   upsert into benchmark_nav. Use Total Return Index (TRI) variants,
          which include reinvested dividends.

NSE's download endpoints change periodically and may require headers/cookies.
This job is structured with a single fetch function to adapt per index; the
upsert contract into benchmark_nav is stable.
"""

from __future__ import annotations

import sys
from pathlib import Path

import requests
from tenacity import retry, stop_after_attempt, wait_exponential

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from utils.db import get_client, upsert  # noqa: E402

# TRI variants tracked by FundLens (matches scheme `benchmark` values).
BENCHMARKS = [
    "Nifty 50 TRI",
    "Nifty 500 TRI",
    "Nifty 100 TRI",
    "Nifty Midcap 150 TRI",
    "Nifty Smallcap 250 TRI",
    "Nifty Next 50 TRI",
    "Sensex TRI",
]

NSE_HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; FundLensBot/1.0)",
    "Accept": "application/json, text/plain, */*",
}


@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=2, min=2, max=30))
def fetch_index_series(benchmark_name: str) -> list[dict]:
    """Return [{date: YYYY-MM-DD, value: float}, ...] for a benchmark.

    TODO: wire to the live NSE/index-provider endpoint for `benchmark_name`.
    Returns an empty list until the source is configured, so the job is a
    safe no-op rather than failing the workflow.
    """
    _ = (requests, NSE_HEADERS)  # placeholder until live endpoint is wired
    return []


def main() -> int:
    client = get_client()
    total = 0
    for name in BENCHMARKS:
        series = fetch_index_series(name)
        rows = [
            {"benchmark_name": name, "date": p["date"], "value": p["value"]}
            for p in series
        ]
        if rows:
            total += upsert(
                client, "benchmark_nav", rows, on_conflict="benchmark_name,date"
            )
        print(f"{name}: {len(rows)} rows")
    print(f"Upserted {total} benchmark rows total.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
