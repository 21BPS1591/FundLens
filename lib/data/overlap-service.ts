import 'server-only'
import type { OverlapResult, PairOverlap, CommonHolding, Holding } from '@/lib/types'
import { calculateOverlap } from '@/lib/utils/overlap'
import { getScheme, getHoldings, getHoldingMonths } from '@/lib/data/funds'

/**
 * Pairwise overlap % over each month both funds have holdings for (oldest →
 * newest), for the overlap-trend chart. Empty if they don't share ≥2 months.
 */
export async function getOverlapTrend(
  codeA: string,
  codeB: string,
): Promise<{ month: string; overlapPct: number }[]> {
  const [monthsA, monthsB] = await Promise.all([
    getHoldingMonths(codeA),
    getHoldingMonths(codeB),
  ])
  const setB = new Set(monthsB)
  const common = monthsA.filter((m) => setB.has(m)).sort()
  if (common.length < 2) return []

  const trend: { month: string; overlapPct: number }[] = []
  for (const month of common) {
    const [hA, hB] = await Promise.all([getHoldings(codeA, month), getHoldings(codeB, month)])
    const overlapPct = calculateOverlap(
      hA.map((h) => ({ stockName: h.stockName, weight: h.weight })),
      hB.map((h) => ({ stockName: h.stockName, weight: h.weight })),
    )
    trend.push({ month, overlapPct })
  }
  return trend
}

/**
 * Compute overlap across 2–5 funds for a given month.
 * - pairwise: overlap % for every fund pair (normalised holdings).
 * - overallOverlap: average of pairwise overlaps.
 * - commonHoldings: stocks present in 2+ of the selected funds.
 */
export async function computeOverlap(
  schemeCodes: string[],
  month?: string,
): Promise<OverlapResult> {
  const funds: { code: string; name: string; holdings: Holding[] }[] = []
  for (const code of schemeCodes) {
    const scheme = await getScheme(code)
    if (!scheme) throw new Error(`Fund not found: ${code}`)
    funds.push({
      code,
      name: scheme.schemeName,
      holdings: await getHoldings(code, month),
    })
  }

  const pairwise: PairOverlap[] = []
  for (let i = 0; i < funds.length; i++) {
    for (let j = i + 1; j < funds.length; j++) {
      pairwise.push({
        schemeCodeA: funds[i].code,
        schemeNameA: funds[i].name,
        schemeCodeB: funds[j].code,
        schemeNameB: funds[j].name,
        overlapPct: calculateOverlap(
          funds[i].holdings.map((h) => ({ stockName: h.stockName, weight: h.weight })),
          funds[j].holdings.map((h) => ({ stockName: h.stockName, weight: h.weight })),
        ),
      })
    }
  }

  const overallOverlap =
    pairwise.length === 0
      ? 0
      : Math.round(
          (pairwise.reduce((a, p) => a + p.overlapPct, 0) / pairwise.length) * 100,
        ) / 100

  // Common holdings: index every stock and the funds it appears in.
  const byStock = new Map<string, CommonHolding>()
  for (const f of funds) {
    for (const h of f.holdings) {
      const existing = byStock.get(h.stockName) ?? {
        stockName: h.stockName,
        sector: h.sector,
        presentInFunds: [],
        weights: {},
      }
      existing.presentInFunds.push(f.code)
      existing.weights[f.code] = h.weight
      byStock.set(h.stockName, existing)
    }
  }
  const commonHoldings = [...byStock.values()]
    .filter((c) => c.presentInFunds.length >= 2)
    .sort((a, b) => b.presentInFunds.length - a.presentInFunds.length)

  return { overallOverlap, pairwise, commonHoldings }
}
