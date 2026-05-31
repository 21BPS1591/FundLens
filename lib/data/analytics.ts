// ============================================================
// Server-side analytics computed from NAV history.
// Works identically over real (Supabase) or mock data — it only depends on
// the data-access layer's NAV/scheme accessors.
// ============================================================

import 'server-only'
import { getNavHistory, getScheme, getBenchmarkHistory, listFunds, getNamedBenchmark, getAumHistory } from './funds'
import {
  calculateRollingReturns,
  calculateBeatRate,
  averageReturn,
} from '@/lib/utils/rolling-returns'
import {
  calculateMaxDrawdown,
  recoveryDays as recoveryDaysOf,
  calculateDrawdownDuringPeriod,
  CRASH_PERIODS,
} from '@/lib/utils/drawdown'
import {
  calculateConsistencyScore,
  calculateBenchmarkBeatRate,
  quartileOf,
} from '@/lib/utils/consistency'
import type { DrawdownResult, ConsistencyResult } from '@/lib/types'

export interface RollingReturnsResult {
  window: string
  rollingReturns: { date: string; return: number; benchmarkReturn: number | null }[]
  beatRate: number | null
  averageReturn: number
  averageBenchmarkReturn: number | null
}

const WINDOW_DAYS: Record<string, number> = { '1y': 365, '3y': 1095, '5y': 1825 }

export async function getRollingReturns(
  schemeCode: string,
  window: string = '1y',
): Promise<RollingReturnsResult | null> {
  const days = WINDOW_DAYS[window] ?? 365
  const nav = await getNavHistory(schemeCode, 'max')
  if (nav.length < 2) return null

  const fundRolling = calculateRollingReturns(nav, days)

  const bench = await getBenchmarkHistory(schemeCode, 'max')
  let benchRolling: { date: string; return: number }[] = []
  if (bench && bench.series.length > 1) {
    benchRolling = calculateRollingReturns(
      bench.series.map((p) => ({ date: p.date, nav: p.nav })),
      days,
    )
  }
  const benchMap = new Map(benchRolling.map((p) => [p.date, p.return]))
  const hasBench = benchRolling.length > 0

  // Sample to keep the payload light (one point per ~week).
  const step = Math.max(1, Math.floor(fundRolling.length / 260))
  const rollingReturns = fundRolling
    .filter((_, i) => i % step === 0)
    .map((p) => ({
      date: p.date,
      return: Math.round(p.return * 100) / 100,
      benchmarkReturn: hasBench ? Math.round((benchMap.get(p.date) ?? 0) * 100) / 100 : null,
    }))

  return {
    window,
    rollingReturns,
    beatRate: hasBench ? calculateBeatRate(fundRolling, benchRolling) : null,
    averageReturn: averageReturn(fundRolling),
    averageBenchmarkReturn: hasBench ? averageReturn(benchRolling) : null,
  }
}

export interface BullBearAlphaResult {
  bullAlpha: number | null
  bearAlpha: number | null
  years: { year: number; fundReturn: number; benchmarkReturn: number; niftyReturn: number; regime: 'Bull' | 'Bear' | 'Neutral' }[]
}

function calendarYearReturn(series: { date: string; nav: number }[], year: number): number | null {
  const inYear = series
    .filter((p) => new Date(p.date).getFullYear() === year)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  if (inYear.length < 2) return null
  const first = inYear[0].nav
  const last = inYear[inYear.length - 1].nav
  return first > 0 ? Math.round(((last - first) / first) * 10000) / 100 : null
}

/**
 * Splits the fund's alpha (fund − own benchmark) by market regime, classified
 * by Nifty 50 calendar-year return (>15% bull, <5% bear). A fund that only
 * generates alpha in bull years is high-beta rather than skilled.
 */
export async function getBullBearAlpha(
  schemeCode: string,
): Promise<BullBearAlphaResult | null> {
  const nav = await getNavHistory(schemeCode, 'max')
  if (nav.length < 2) return null
  const bench = await getBenchmarkHistory(schemeCode, 'max')
  const nifty = await getNamedBenchmark('Nifty 50 TRI')
  if (!bench || bench.series.length < 2 || nifty.length < 2) return null

  const benchSeries = bench.series.map((p) => ({ date: p.date, nav: p.nav }))
  const years = Array.from(new Set(nav.map((p) => new Date(p.date).getFullYear()))).sort()

  const rows: BullBearAlphaResult['years'] = []
  for (const year of years) {
    const f = calendarYearReturn(nav, year)
    const b = calendarYearReturn(benchSeries, year)
    const n = calendarYearReturn(nifty, year)
    if (f == null || b == null || n == null) continue
    const regime = n > 15 ? 'Bull' : n < 5 ? 'Bear' : 'Neutral'
    rows.push({ year, fundReturn: f, benchmarkReturn: b, niftyReturn: n, regime })
  }
  if (rows.length === 0) return null

  const avgAlpha = (regime: 'Bull' | 'Bear') => {
    const sub = rows.filter((r) => r.regime === regime)
    if (sub.length === 0) return null
    return Math.round((sub.reduce((s, r) => s + (r.fundReturn - r.benchmarkReturn), 0) / sub.length) * 100) / 100
  }

  return { bullAlpha: avgAlpha('Bull'), bearAlpha: avgAlpha('Bear'), years: rows }
}

export interface AumVsPerformanceResult {
  points: { month: string; aum: number; return1y: number }[]
  correlation: number | null
}

const MS_DAY = 86_400_000

/**
 * AUM (₹ Cr) vs trailing 1-year return for each month with AUM data — surfaces
 * whether performance softened as the fund grew (common in mid/small caps).
 */
export async function getAumVsPerformance(
  schemeCode: string,
): Promise<AumVsPerformanceResult | null> {
  const [aum, nav] = await Promise.all([getAumHistory(schemeCode), getNavHistory(schemeCode, 'max')])
  if (aum.length < 3 || nav.length < 2) return null
  const sorted = [...nav].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  const navAsOf = (t: number) => {
    let found: { date: string; nav: number } | null = null
    for (const p of sorted) {
      if (new Date(p.date).getTime() <= t) found = p
      else break
    }
    return found
  }

  const points = aum
    .map(({ month, aum: a }) => {
      const end = navAsOf(new Date(month).getTime())
      const start = navAsOf(new Date(month).getTime() - 365 * MS_DAY)
      if (!end || !start || start.nav <= 0) return null
      const ret = Math.round(((end.nav - start.nav) / start.nav) * 10000) / 100
      return { month, aum: a, return1y: ret }
    })
    .filter((p): p is { month: string; aum: number; return1y: number } => p !== null)

  if (points.length < 3) return null

  // Pearson correlation of AUM vs 1Y return.
  const n = points.length
  const mx = points.reduce((s, p) => s + p.aum, 0) / n
  const my = points.reduce((s, p) => s + p.return1y, 0) / n
  let num = 0, dx = 0, dy = 0
  for (const p of points) {
    num += (p.aum - mx) * (p.return1y - my)
    dx += (p.aum - mx) ** 2
    dy += (p.return1y - my) ** 2
  }
  const correlation = dx > 0 && dy > 0 ? Math.round((num / Math.sqrt(dx * dy)) * 100) / 100 : null

  return { points, correlation }
}

export async function getDrawdownAnalysis(
  schemeCode: string,
): Promise<DrawdownResult | null> {
  const nav = await getNavHistory(schemeCode, 'max')
  if (nav.length < 2) return null

  const md = calculateMaxDrawdown(nav)
  const bench = await getBenchmarkHistory(schemeCode, 'max')
  const benchSeries = bench?.series.map((p) => ({ date: p.date, nav: p.nav })) ?? []
  const hasBench = benchSeries.length > 1

  const earliest = new Date(nav[0].date).getTime()
  const latest = new Date(nav[nav.length - 1].date).getTime()

  const crashPeriods = CRASH_PERIODS.map((c) => {
    const from = new Date(c.from).getTime()
    const to = new Date(c.to).getTime()
    // Only include crash windows that overlap our data range.
    if (to < earliest || from > latest) return null
    const dd = calculateDrawdownDuringPeriod(nav, c.from, c.to)
    if (dd <= 0) return null
    return {
      name: c.name,
      from: c.from,
      to: c.to,
      drawdown: dd,
      benchmarkDrawdown: hasBench ? calculateDrawdownDuringPeriod(benchSeries, c.from, c.to) : 0,
    }
  }).filter((x): x is NonNullable<typeof x> => x !== null)

  return {
    maxDrawdown: md.maxDrawdown,
    maxDrawdownPeriod: { from: md.from, to: md.to },
    recoveryDays: recoveryDaysOf(md.to, md.recoveryDate),
    crashPeriods,
  }
}

export async function getConsistencyAnalysis(
  schemeCode: string,
): Promise<ConsistencyResult | null> {
  const scheme = await getScheme(schemeCode)
  if (!scheme) return null

  const nav = await getNavHistory(schemeCode, 'max')
  if (nav.length < 2) return null
  const fundRolling = calculateRollingReturns(nav, 365)

  // Peers = same sub-category (incl. this fund's plan siblings).
  const { funds: peers } = await listFunds({ subCategory: scheme.subCategory, limit: 100 })
  const peerRollings: { date: string; return: number }[][] = []
  for (const p of peers) {
    if (p.schemeCode === schemeCode) continue
    const pnav = await getNavHistory(p.schemeCode, 'max')
    if (pnav.length > 1) peerRollings.push(calculateRollingReturns(pnav, 365))
  }

  // Build date -> [peer returns] (sampled to dates the fund has).
  const peerByDate = new Map<string, number[]>()
  for (const pr of peerRollings) {
    for (const point of pr) {
      const arr = peerByDate.get(point.date) ?? []
      arr.push(point.return)
      peerByDate.set(point.date, arr)
    }
  }

  const consistencyScore = calculateConsistencyScore(fundRolling, peerByDate)

  // Quartile history per calendar year (fund vs peers' calendar-year returns).
  const quartileHistory = buildQuartileHistory(schemeCode, nav, peers, peerRollings)

  return {
    consistencyScore,
    benchmarkBeatRate: 0, // requires benchmark data (currently unavailable)
    quartileHistory: await quartileHistory,
  }
}

async function buildQuartileHistory(
  _schemeCode: string,
  nav: { date: string; nav: number }[],
  peers: { schemeCode: string }[],
  peerRollings: { date: string; return: number }[][],
): Promise<{ year: number; quartile: number }[]> {
  // Calendar-year return = last-vs-first NAV within the year.
  const yearReturn = (series: { date: string; nav: number }[], year: number): number | null => {
    const inYear = series.filter((p) => new Date(p.date).getFullYear() === year)
    if (inYear.length < 2) return null
    const sorted = [...inYear].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    return ((sorted[sorted.length - 1].nav - sorted[0].nav) / sorted[0].nav) * 100
  }

  const years = Array.from(
    new Set(nav.map((p) => new Date(p.date).getFullYear())),
  ).sort()

  // Reuse peer NAV via their rolling series? We need NAV — refetch lightly.
  const peerNavs: { date: string; nav: number }[][] = []
  for (const p of peers) {
    const pnav = await getNavHistory(p.schemeCode, 'max')
    if (pnav.length > 1) peerNavs.push(pnav)
  }
  void peerRollings

  const out: { year: number; quartile: number }[] = []
  for (const year of years) {
    const fundR = yearReturn(nav, year)
    if (fundR == null) continue
    const peerR = peerNavs.map((s) => yearReturn(s, year)).filter((x): x is number => x != null)
    if (peerR.length === 0) continue
    out.push({ year, quartile: quartileOf(fundR, peerR) })
  }
  return out
}
