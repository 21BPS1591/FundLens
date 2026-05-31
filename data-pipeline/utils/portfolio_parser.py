"""Parser for SEBI-format monthly portfolio disclosure spreadsheets.

Most AMCs publish a monthly portfolio in the SEBI-mandated layout:
a header row with "Name of the Instrument / ISIN / Industry / Quantity /
Market Value / % to Net Assets", grouped into asset sections (Equity, Debt,
Money Market, Cash / Net receivables). This parser locates the header
dynamically and extracts equity holdings + an asset-allocation summary, so a
single parser handles the many AMCs that follow this format.
"""

from __future__ import annotations

import io
import re
from dataclasses import dataclass

import openpyxl
import xlrd


@dataclass
class Holding:
    stock_name: str
    isin: str | None
    sector: str | None
    weight: float  # % to net assets
    asset_class: str  # equity | debt | money_market | cash | other


@dataclass
class ParsedPortfolio:
    holdings: list[Holding]
    equity_pct: float
    debt_pct: float
    cash_pct: float
    other_pct: float
    net_assets_cr: float | None = None  # total net assets, ₹ crores


ISIN_RE = re.compile(r"^IN[A-Z0-9]{10}$")


def _norm(s) -> str:
    return re.sub(r"\s+", " ", str(s)).strip().lower() if s is not None else ""


def _classify_section(text: str) -> str | None:
    t = text.lower()
    if "equity" in t or "listed" in t:
        return "equity"
    if any(k in t for k in ("money market", "treps", "tri party", "certificate of deposit", "commercial paper", "t-bill", "treasury bill")):
        return "money_market"
    if any(k in t for k in ("debt", "bond", "debenture", "government securit", "g-sec", "gilt")):
        return "debt"
    if any(k in t for k in ("cash", "net receivable", "net current asset", "net asset")):
        return "cash"
    return None


def _to_float(v) -> float | None:
    if v is None:
        return None
    try:
        return float(str(v).replace(",", "").replace("%", "").strip())
    except (ValueError, TypeError):
        return None


def _read_rows(content: bytes) -> list[tuple]:
    """Return the first sheet as a list of row tuples, for .xlsx or legacy .xls."""
    if content[:2] == b"PK":  # zip → xlsx/xlsm
        wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True)
        ws = wb[wb.sheetnames[0]]
        return list(ws.iter_rows(values_only=True))
    # OLE2 → legacy .xls
    book = xlrd.open_workbook(file_contents=content)
    sheet = book.sheet_by_index(0)
    return [tuple(sheet.row_values(r)) for r in range(sheet.nrows)]


def parse_portfolio(content: bytes) -> ParsedPortfolio:
    rows = _read_rows(content)

    # Locate the header row (has "name of the instrument" + "isin").
    header_idx = -1
    col = {}
    for i, row in enumerate(rows):
        cells = [_norm(c) for c in row]
        if any("name of the instrument" in c for c in cells) and any(c == "isin" for c in cells):
            header_idx = i
            for j, c in enumerate(cells):
                if "name of the instrument" in c:
                    col["name"] = j
                elif c == "isin":
                    col["isin"] = j
                elif "industry" in c or "rating" in c:
                    col.setdefault("sector", j)
                elif "% to net" in c or "% of net" in c or c.startswith("% to"):
                    col["pct"] = j
                elif ("market" in c or "fair" in c) and "value" in c:
                    col.setdefault("value", j)
            break

    if header_idx < 0 or "name" not in col or "isin" not in col or "pct" not in col:
        raise ValueError("Could not locate SEBI portfolio header row")

    holdings: list[Holding] = []
    section = "equity"
    # (raw % to net assets, market value) for deriving total net assets.
    pct_value_pairs: list[tuple[float, float]] = []
    for row in rows[header_idx + 1 :]:
        name = row[col["name"]] if col["name"] < len(row) else None
        isin = row[col["isin"]] if col["isin"] < len(row) else None
        pct = _to_float(row[col["pct"]]) if col["pct"] < len(row) else None
        sector = row[col["sector"]] if "sector" in col and col["sector"] < len(row) else None
        mv = _to_float(row[col["value"]]) if "value" in col and col["value"] < len(row) else None
        if pct and mv and pct > 0:
            pct_value_pairs.append((pct, mv))

        isin_s = str(isin).strip().upper() if isin else ""
        name_s = str(name).strip() if name else ""

        # Section header rows: text in the name col, no ISIN.
        if name_s and not ISIN_RE.match(isin_s):
            sec = _classify_section(name_s)
            if sec:
                section = sec
            # also treat "Cash & Cash Equivalents"/"Net Receivable" lines with a pct as cash
            if pct is not None and sec == "cash":
                holdings.append(Holding(name_s, None, None, pct, "cash"))
            continue

        if ISIN_RE.match(isin_s) and pct is not None:
            holdings.append(
                Holding(
                    stock_name=name_s,
                    isin=isin_s,
                    sector=str(sector).strip() if sector else None,
                    weight=pct,
                    asset_class=section,
                )
            )

    # Normalise percentages: many files store decimals (0.0794 = 7.94%).
    weights = [h.weight for h in holdings if h.weight is not None]
    if weights and max(weights) <= 1.5:
        for h in holdings:
            h.weight = round(h.weight * 100, 4)

    def total(klass: str) -> float:
        return round(sum(h.weight for h in holdings if h.asset_class == klass), 2)

    equity_pct = total("equity")
    debt_pct = total("debt")
    mm_pct = total("money_market")
    cash_pct = total("cash")
    other_pct = round(max(0.0, 100 - equity_pct - debt_pct - mm_pct - cash_pct), 2)

    # Net assets (₹ Cr): from the largest holding, net_assets = market_value /
    # (% to net assets). Market values are in lakhs → /100 for crores.
    net_assets_cr = None
    if pct_value_pairs:
        pct_top, mv_top = max(pct_value_pairs, key=lambda x: x[1])
        frac = pct_top if pct_top <= 1.5 else pct_top / 100  # decimal vs percent
        if frac > 0:
            net_assets_cr = round((mv_top / frac) / 100, 2)

    return ParsedPortfolio(
        holdings=holdings,
        equity_pct=equity_pct,
        debt_pct=round(debt_pct + mm_pct, 2),
        cash_pct=cash_pct,
        other_pct=other_pct,
        net_assets_cr=net_assets_cr,
    )
