// ============================================================
// Point-to-point return calculations.
// ============================================================

/** Compound annual growth rate, as a percentage. */
export function calculateCAGR(
  startNAV: number,
  endNAV: number,
  years: number,
): number {
  if (startNAV <= 0 || years <= 0) return 0
  return (Math.pow(endNAV / startNAV, 1 / years) - 1) * 100
}

/** Absolute (point-to-point) return, as a percentage. Use for periods < 1y. */
export function calculateAbsoluteReturn(
  startNAV: number,
  endNAV: number,
): number {
  if (startNAV <= 0) return 0
  return ((endNAV - startNAV) / startNAV) * 100
}

/** Trading-day approximations for each named period. */
export const RETURN_PERIODS: Record<string, number> = {
  '1m': 30,
  '3m': 90,
  '6m': 180,
  '1y': 365,
  '3y': 1095,
  '5y': 1825,
  '10y': 3650,
}

const MS_PER_DAY = 86_400_000

/**
 * Find the NAV at (or closest before) a target date that is `daysAgo`
 * before the latest available NAV. Returns null if no suitable point exists.
 */
function navAsOf(
  sorted: { date: string; nav: number }[],
  targetTime: number,
): { date: string; nav: number } | null {
  // sorted ascending by date. Walk backwards for the last point <= target.
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (new Date(sorted[i].date).getTime() <= targetTime) return sorted[i]
  }
  return null
}

/**
 * Compute the return for a named period (e.g. "1y") from a NAV history.
 * Periods >= 1y use CAGR; shorter periods use absolute return.
 * Returns null when there isn't enough history.
 */
export function calculatePeriodReturn(
  navHistory: { date: string; nav: number }[],
  period: string,
): number | null {
  const days = RETURN_PERIODS[period]
  if (!days || navHistory.length < 2) return null

  const sorted = [...navHistory].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  )
  const latest = sorted[sorted.length - 1]
  const latestTime = new Date(latest.date).getTime()
  const targetTime = latestTime - days * MS_PER_DAY

  const start = navAsOf(sorted, targetTime)
  if (!start || start.date === latest.date) return null

  const years = days / 365
  return years >= 1
    ? calculateCAGR(start.nav, latest.nav, years)
    : calculateAbsoluteReturn(start.nav, latest.nav)
}

/** Convenience: returns for all standard periods. */
export function calculateAllReturns(
  navHistory: { date: string; nav: number }[],
): Record<string, number | null> {
  const out: Record<string, number | null> = {}
  for (const period of Object.keys(RETURN_PERIODS)) {
    out[period] = calculatePeriodReturn(navHistory, period)
  }
  return out
}
