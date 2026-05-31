// ============================================================
// XIRR for SIP cash flows (Newton-Raphson with bisection fallback).
// ============================================================

interface CashFlow {
  date: string
  amount: number // negative = outflow (investment), positive = inflow (value)
}

const MS_PER_DAY = 86_400_000

function xnpv(rate: number, flows: CashFlow[], t0: number): number {
  let sum = 0
  for (const f of flows) {
    const years = (new Date(f.date).getTime() - t0) / (MS_PER_DAY * 365)
    sum += f.amount / Math.pow(1 + rate, years)
  }
  return sum
}

function dxnpv(rate: number, flows: CashFlow[], t0: number): number {
  let sum = 0
  for (const f of flows) {
    const years = (new Date(f.date).getTime() - t0) / (MS_PER_DAY * 365)
    sum += (-years * f.amount) / Math.pow(1 + rate, years + 1)
  }
  return sum
}

/**
 * Annualised internal rate of return for dated cash flows.
 * Returns a decimal (0.12 = 12%), or 0 if it cannot converge / no sign change.
 */
export function calculateXIRR(cashFlows: CashFlow[]): number {
  if (cashFlows.length < 2) return 0
  const hasPos = cashFlows.some((f) => f.amount > 0)
  const hasNeg = cashFlows.some((f) => f.amount < 0)
  if (!hasPos || !hasNeg) return 0

  const sorted = [...cashFlows].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  )
  const t0 = new Date(sorted[0].date).getTime()

  // Newton-Raphson.
  let rate = 0.1
  for (let i = 0; i < 100; i++) {
    const f = xnpv(rate, sorted, t0)
    const df = dxnpv(rate, sorted, t0)
    if (Math.abs(df) < 1e-10) break
    const next = rate - f / df
    if (!Number.isFinite(next)) break
    if (Math.abs(next - rate) < 1e-7) return next
    rate = next <= -0.999999 ? -0.999 : next
  }

  // Bisection fallback over a wide bracket.
  let lo = -0.9999
  let hi = 10
  let flo = xnpv(lo, sorted, t0)
  let fhi = xnpv(hi, sorted, t0)
  if (flo * fhi > 0) return 0
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    const fmid = xnpv(mid, sorted, t0)
    if (Math.abs(fmid) < 1e-7) return mid
    if (flo * fmid < 0) {
      hi = mid
      fhi = fmid
    } else {
      lo = mid
      flo = fmid
    }
  }
  return (lo + hi) / 2
}

/**
 * Build a monthly SIP cash-flow array from a NAV history.
 * One outflow of -monthlyAmount on the nearest NAV date each month from
 * startDate, plus a final inflow = accumulated units * latest NAV.
 */
export function generateSIPCashFlows(
  navHistory: { date: string; nav: number }[],
  monthlyAmount: number,
  startDate: string,
): CashFlow[] {
  if (navHistory.length === 0) return []
  const sorted = [...navHistory].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  )
  const latest = sorted[sorted.length - 1]
  const start = new Date(startDate)
  const end = new Date(latest.date)

  const flows: CashFlow[] = []
  let units = 0
  const cursor = new Date(start)

  while (cursor <= end) {
    const target = cursor.getTime()
    // Nearest NAV on or after the cursor date.
    const point = sorted.find((p) => new Date(p.date).getTime() >= target)
    if (point && point.nav > 0) {
      units += monthlyAmount / point.nav
      flows.push({ date: point.date, amount: -monthlyAmount })
    }
    cursor.setMonth(cursor.getMonth() + 1)
  }

  if (flows.length === 0) return []
  flows.push({ date: latest.date, amount: units * latest.nav })
  return flows
}
