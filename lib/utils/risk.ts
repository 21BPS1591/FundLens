// ============================================================
// Risk metrics from aligned daily NAV series.
// ============================================================

import type { RiskMetrics } from '@/lib/types'

const TRADING_DAYS = 252
const RISK_FREE_ANNUAL = 0.065 // ~6.5% (short-term g-sec proxy)

interface NavPoint {
  date: string
  nav: number
}

/** Daily simple returns from a NAV series (ascending by date). */
function dailyReturns(series: NavPoint[]): { date: string; r: number }[] {
  const sorted = [...series].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  )
  const out: { date: string; r: number }[] = []
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1].nav
    if (prev > 0) out.push({ date: sorted[i].date, r: sorted[i].nav / prev - 1 })
  }
  return out
}

function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0
}

function std(xs: number[]): number {
  if (xs.length < 2) return 0
  const m = mean(xs)
  const v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)
  return Math.sqrt(v)
}

const r2 = (n: number) => Math.round(n * 100) / 100

/**
 * Tracking error: annualised standard deviation of the daily return difference
 * between a fund and its index, as a percentage. Lower = tracks more tightly.
 */
export function calculateTrackingError(
  fundNav: NavPoint[],
  benchmarkNav: NavPoint[],
): number {
  const fund = dailyReturns(fundNav)
  const bench = dailyReturns(benchmarkNav)
  const benchMap = new Map(bench.map((p) => [p.date, p.r]))
  const diffs: number[] = []
  for (const p of fund) {
    const b = benchMap.get(p.date)
    if (b !== undefined) diffs.push(p.r - b)
  }
  if (diffs.length < 2) return 0
  return r2(std(diffs) * Math.sqrt(TRADING_DAYS) * 100)
}

/**
 * Compute standard deviation (annualised %), Sharpe, Sortino, alpha (annual %),
 * and beta from a fund NAV series and an aligned benchmark NAV series.
 */
export function calculateRiskMetrics(
  fundNav: NavPoint[],
  benchmarkNav: NavPoint[],
): RiskMetrics {
  const fundDaily = dailyReturns(fundNav)
  const benchDaily = dailyReturns(benchmarkNav)
  const benchMap = new Map(benchDaily.map((p) => [p.date, p.r]))

  const pairs: { f: number; b: number }[] = []
  for (const p of fundDaily) {
    const b = benchMap.get(p.date)
    if (b !== undefined) pairs.push({ f: p.r, b })
  }
  if (pairs.length < 2) {
    return { standardDeviation: 0, sharpeRatio: 0, sortinoRatio: 0, alpha: 0, beta: 0 }
  }

  const fr = pairs.map((p) => p.f)
  const br = pairs.map((p) => p.b)
  const fMean = mean(fr)
  const bMean = mean(br)

  // Annualised stats.
  const annStd = std(fr) * Math.sqrt(TRADING_DAYS)
  const annFundReturn = fMean * TRADING_DAYS
  const annBenchReturn = bMean * TRADING_DAYS

  // Beta = cov(f,b) / var(b).
  let cov = 0
  let varB = 0
  for (const p of pairs) {
    cov += (p.f - fMean) * (p.b - bMean)
    varB += (p.b - bMean) ** 2
  }
  cov /= pairs.length - 1
  varB /= pairs.length - 1
  const beta = varB > 0 ? cov / varB : 0

  // Jensen's alpha (CAPM), annualised %.
  const alpha =
    (annFundReturn - (RISK_FREE_ANNUAL + beta * (annBenchReturn - RISK_FREE_ANNUAL))) * 100

  // Sharpe.
  const sharpe = annStd > 0 ? (annFundReturn - RISK_FREE_ANNUAL) / annStd : 0

  // Sortino — downside deviation only.
  const downside = fr.filter((x) => x < 0)
  const downStd = std(downside) * Math.sqrt(TRADING_DAYS)
  const sortino = downStd > 0 ? (annFundReturn - RISK_FREE_ANNUAL) / downStd : 0

  return {
    standardDeviation: r2(annStd * 100),
    sharpeRatio: r2(sharpe),
    sortinoRatio: r2(sortino),
    alpha: r2(alpha),
    beta: r2(beta),
  }
}
