// ============================================================
// Portfolio overlap.
// Holdings disclosures show only the top ~25 stocks (≈70–85% of the
// portfolio). normaliseHoldings() rescales each fund's weights to sum to 100
// BEFORE computing overlap, to avoid systematic understatement.
// normaliseHoldings() MUST be called before every overlap calculation.
// ============================================================

interface WeightedHolding {
  stockName: string
  weight: number
}

export function normaliseHoldings(
  holdings: WeightedHolding[],
): WeightedHolding[] {
  const total = holdings.reduce((sum, h) => sum + h.weight, 0)
  if (total <= 0) return holdings.map((h) => ({ ...h, weight: 0 }))
  return holdings.map((h) => ({ ...h, weight: (h.weight / total) * 100 }))
}

/**
 * Overlap % between two funds = sum of min(weightA, weightB) over common
 * stocks, after normalising both sides to 100. Result in [0, 100].
 */
export function calculateOverlap(
  holdingsA: WeightedHolding[],
  holdingsB: WeightedHolding[],
): number {
  const normA = normaliseHoldings(holdingsA)
  const normB = normaliseHoldings(holdingsB)
  const mapA = new Map(normA.map((h) => [h.stockName, h.weight]))
  let overlap = 0
  for (const h of normB) {
    const wA = mapA.get(h.stockName) ?? 0
    if (wA > 0) overlap += Math.min(wA, h.weight)
  }
  return Math.round(overlap * 100) / 100
}
