"""Parsers for AMFI / NSE source files."""

from __future__ import annotations

from datetime import datetime
from typing import Iterator


def parse_amfi_navall(text: str) -> Iterator[dict]:
    """Parse AMFI NAVAll.txt.

    The file is grouped by AMC with header lines, then semicolon-delimited rows:
      Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;
      Scheme Name;Net Asset Value;Date

    Yields dicts: {scheme_code, isin, scheme_name, nav, date (YYYY-MM-DD)}.
    Rows that are headers, blank, or unparseable are skipped.
    """
    for raw in text.splitlines():
        line = raw.strip()
        if not line or ";" not in line:
            continue
        parts = line.split(";")
        if len(parts) < 6:
            continue
        scheme_code = parts[0].strip()
        if not scheme_code.isdigit():
            continue  # header row
        isin = parts[1].strip() or None
        scheme_name = parts[3].strip()
        nav_raw = parts[4].strip()
        date_raw = parts[5].strip()

        try:
            nav = float(nav_raw)
        except ValueError:
            continue  # "N.A." etc.
        iso_date = _parse_amfi_date(date_raw)
        if iso_date is None:
            continue

        yield {
            "scheme_code": scheme_code,
            "isin": isin,
            "scheme_name": scheme_name,
            "nav": nav,
            "date": iso_date,
        }


def _parse_amfi_date(value: str) -> str | None:
    """AMFI dates look like '29-May-2026'. Return ISO YYYY-MM-DD or None."""
    for fmt in ("%d-%b-%Y", "%d-%b-%y"):
        try:
            return datetime.strptime(value, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def is_weekend(iso_date: str) -> bool:
    return datetime.strptime(iso_date, "%Y-%m-%d").weekday() >= 5
