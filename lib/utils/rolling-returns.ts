// ============================================================
// Rolling return calculations.
// ============================================================

import { calculateCAGR, calculateAbsoluteReturn } from './returns'

const MS_PER_DAY = 86_400_000

interface NavPoint {
  date: string
  nav: number
}

/**
 * Rolling returns for a given window (in days). One data point per available
 * end date that has a matching start point ~windowDays earlier. Windows >= 1y
 * are annualised (CAGR); shorter windows use absolute return.
 */
export function calculateRollingReturns(
  navHistory: NavPoint[],
  windowDays: number,
): { date: string; return: number }[] {
  if (navHistory.length < 2 || windowDays <= 0) return []

  const sorted = [...navHistory].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  )
  const times = sorted.map((p) => new Date(p.date).getTime())
  const years = windowDays / 365
  const result: { date: string; return: number }[] = []

  // For each end point, binary-search the start point closest to (end - window).
  for (let end = 0; end < sorted.length; end++) {
    const target = times[end] - windowDays * MS_PER_DAY
    if (target < times[0]) continue

    // Find the last index with time <= target.
    let lo = 0
    let hi = end
    let startIdx = -1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      if (times[mid] <= target) {
        startIdx = mid
        lo = mid + 1
      } else {
        hi = mid - 1
      }
    }
    if (startIdx < 0) continue

    const startNav = sorted[startIdx].nav
    const endNav = sorted[end].nav
    const ret =
      years >= 1
        ? calculateCAGR(startNav, endNav, years)
        : calculateAbsoluteReturn(startNav, endNav)
    result.push({ date: sorted[end].date, return: ret })
  }

  return result
}

/**
 * What % of rolling periods did the fund beat the benchmark?
 * Matched by date; only dates present in both series count.
 */
export function calculateBeatRate(
  fundRolling: { date: string; return: number }[],
  benchmarkRolling: { date: string; return: number }[],
): number {
  const benchMap = new Map(benchmarkRolling.map((p) => [p.date, p.return]))
  let matched = 0
  let beat = 0
  for (const f of fundRolling) {
    const b = benchMap.get(f.date)
    if (b === undefined) continue
    matched++
    if (f.return > b) beat++
  }
  if (matched === 0) return 0
  return Math.round((beat / matched) * 10000) / 100
}

/** Simple average of a rolling-return series. */
export function averageReturn(
  series: { date: string; return: number }[],
): number {
  if (series.length === 0) return 0
  const sum = series.reduce((acc, p) => acc + p.return, 0)
  return Math.round((sum / series.length) * 100) / 100
}
