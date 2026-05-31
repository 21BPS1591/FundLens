// ============================================================
// Drawdown analysis.
// ============================================================

const MS_PER_DAY = 86_400_000

interface NavPoint {
  date: string
  nav: number
}

export const CRASH_PERIODS = [
  { name: 'COVID Crash', from: '2020-01-14', to: '2020-03-23' },
  { name: 'NBFC Crisis', from: '2018-09-01', to: '2019-02-28' },
  { name: '2015–16 Correction', from: '2015-01-01', to: '2016-02-29' },
  { name: '2022 Rate Hike Bear', from: '2022-01-01', to: '2022-06-30' },
] as const

/**
 * Largest peak-to-trough fall in NAV history.
 * Returns the drawdown (positive %), the peak/trough dates, and the first
 * recovery date where NAV exceeds the prior peak (null if never recovered).
 */
export function calculateMaxDrawdown(navHistory: NavPoint[]): {
  maxDrawdown: number
  from: string
  to: string
  recoveryDate: string | null
} {
  if (navHistory.length < 2) {
    return { maxDrawdown: 0, from: '', to: '', recoveryDate: null }
  }

  const sorted = [...navHistory].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  )

  let peakNav = sorted[0].nav
  let peakDate = sorted[0].date
  let maxDrawdown = 0
  let troughDate = sorted[0].date
  let ddPeakDate = sorted[0].date

  for (const p of sorted) {
    if (p.nav > peakNav) {
      peakNav = p.nav
      peakDate = p.date
    }
    const dd = ((peakNav - p.nav) / peakNav) * 100
    if (dd > maxDrawdown) {
      maxDrawdown = dd
      troughDate = p.date
      ddPeakDate = peakDate
    }
  }

  // Recovery: first date after trough where NAV >= the peak that preceded it.
  const peakValue = sorted.find((p) => p.date === ddPeakDate)?.nav ?? peakNav
  let recoveryDate: string | null = null
  const troughTime = new Date(troughDate).getTime()
  for (const p of sorted) {
    if (new Date(p.date).getTime() > troughTime && p.nav >= peakValue) {
      recoveryDate = p.date
      break
    }
  }

  return {
    maxDrawdown: Math.round(maxDrawdown * 100) / 100,
    from: ddPeakDate,
    to: troughDate,
    recoveryDate,
  }
}

/** Days between trough and recovery (0 if no recovery / no drawdown). */
export function recoveryDays(
  troughDate: string,
  recoveryDate: string | null,
): number {
  if (!recoveryDate || !troughDate) return 0
  const diff =
    new Date(recoveryDate).getTime() - new Date(troughDate).getTime()
  return Math.max(0, Math.round(diff / MS_PER_DAY))
}

/**
 * Drawdown during a fixed window: (NAV at start − min NAV in window) / start.
 * Returns a positive percentage. 0 if insufficient data.
 */
export function calculateDrawdownDuringPeriod(
  navHistory: NavPoint[],
  from: string,
  to: string,
): number {
  const fromTime = new Date(from).getTime()
  const toTime = new Date(to).getTime()
  const window = navHistory
    .filter((p) => {
      const t = new Date(p.date).getTime()
      return t >= fromTime && t <= toTime
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  if (window.length < 2) return 0
  const startNav = window[0].nav
  const minNav = window.reduce((m, p) => Math.min(m, p.nav), window[0].nav)
  if (startNav <= 0) return 0
  return Math.round(((startNav - minNav) / startNav) * 10000) / 100
}
