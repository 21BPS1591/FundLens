// ============================================================
// Consistency score + benchmark beat rate.
// ============================================================

/**
 * Consistency score: % of rolling 1Y periods where the fund's return placed
 * in the top half of its peer set. `peerReturnsByDate` maps each rolling end
 * date to the list of peer returns (same sub-category) for that date.
 */
export function calculateConsistencyScore(
  fundRolling: { date: string; return: number }[],
  peerReturnsByDate: Map<string, number[]>,
): number {
  let evaluated = 0
  let topHalf = 0
  for (const point of fundRolling) {
    const peers = peerReturnsByDate.get(point.date)
    if (!peers || peers.length === 0) continue
    evaluated++
    const median = medianOf(peers)
    if (point.return >= median) topHalf++
  }
  if (evaluated === 0) return 0
  return Math.round((topHalf / evaluated) * 10000) / 100
}

/**
 * Benchmark beat rate over calendar years.
 * `yearly` is a list of { year, fundReturn, benchmarkReturn }.
 */
export function calculateBenchmarkBeatRate(
  yearly: { year: number; fundReturn: number; benchmarkReturn: number }[],
): number {
  if (yearly.length === 0) return 0
  const beat = yearly.filter((y) => y.fundReturn > y.benchmarkReturn).length
  return Math.round((beat / yearly.length) * 10000) / 100
}

/**
 * Quartile (1 = best, 4 = worst) of a value within a peer set, descending by
 * return. Returns 1..4.
 */
export function quartileOf(value: number, peers: number[]): number {
  if (peers.length === 0) return 0
  const better = peers.filter((p) => p > value).length
  const rank = better / peers.length // 0 (best) .. ~1 (worst)
  return Math.min(4, Math.floor(rank * 4) + 1)
}

function medianOf(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid]
}
