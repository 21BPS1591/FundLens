// ============================================================
// Holdings-derived analytics: concentration (HHI), month-over-month changes,
// and sector rotation. Computed from the `holdings` snapshots.
// ============================================================

import 'server-only'
import { getHoldings, getHoldingMonths, getScheme } from '@/lib/data/funds'
import type { Holding, HoldingChange, HoldingsChangeResult } from '@/lib/types'

export interface StyleDriftResult {
  trend: { month: string; large: number; mid: number; small: number; other: number }[]
  mandate: { capType: string; minPct: number } | null
  isDrifting: boolean
  latest: { large: number; mid: number; small: number; other: number }
}

const SEBI_MANDATES: Record<string, { capType: 'large' | 'mid' | 'small'; minPct: number; label: string }> = {
  'Large Cap Fund': { capType: 'large', minPct: 80, label: 'Large Cap' },
  'Mid Cap Fund': { capType: 'mid', minPct: 65, label: 'Mid Cap' },
  'Small Cap Fund': { capType: 'small', minPct: 65, label: 'Small Cap' },
}

/** Market-cap breakdown over months + SEBI-mandate drift flag (Module 3.3). */
export async function getStyleDrift(
  schemeCode: string,
  maxMonths = 12,
): Promise<StyleDriftResult | null> {
  const scheme = await getScheme(schemeCode)
  if (!scheme) return null
  const months = (await getHoldingMonths(schemeCode)).slice(0, maxMonths).reverse()
  if (months.length === 0) return null

  const trend = await Promise.all(
    months.map(async (month) => {
      const holdings = await getHoldings(schemeCode, month)
      const bucket = { large: 0, mid: 0, small: 0, other: 0 }
      for (const h of holdings) {
        if (h.marketCapType === 'Large Cap') bucket.large += h.weight
        else if (h.marketCapType === 'Mid Cap') bucket.mid += h.weight
        else if (h.marketCapType === 'Small Cap') bucket.small += h.weight
        else if (h.marketCapType !== 'Cash' && h.marketCapType !== 'Debt') bucket.other += h.weight
      }
      return {
        month,
        large: Math.round(bucket.large * 100) / 100,
        mid: Math.round(bucket.mid * 100) / 100,
        small: Math.round(bucket.small * 100) / 100,
        other: Math.round(bucket.other * 100) / 100,
      }
    }),
  )

  const latest = trend[trend.length - 1]
  const mandateCfg = SEBI_MANDATES[scheme.subCategory]
  const mandate = mandateCfg ? { capType: mandateCfg.label, minPct: mandateCfg.minPct } : null
  const isDrifting = mandateCfg ? latest[mandateCfg.capType] < mandateCfg.minPct : false

  return { trend, mandate, isDrifting, latest }
}

export interface ConcentrationResult {
  month: string
  top5Weight: number
  top10Weight: number
  holdingCount: number
  hhi: number
  classification: 'Low' | 'Moderate' | 'High'
}

/** Top-5/10 weight and Herfindahl-Hirschman Index for the latest holdings. */
export async function getConcentration(
  schemeCode: string,
): Promise<ConcentrationResult | null> {
  const months = await getHoldingMonths(schemeCode)
  if (months.length === 0) return null
  const month = months[0]
  const holdings = await getHoldings(schemeCode, month)
  const equity = holdings.filter((h) => h.marketCapType !== 'Debt')
  if (equity.length === 0) return null

  const sorted = [...equity].sort((a, b) => b.weight - a.weight)
  const sum = (arr: Holding[]) => Math.round(arr.reduce((s, h) => s + h.weight, 0) * 100) / 100
  const hhi = Math.round(equity.reduce((s, h) => s + h.weight * h.weight, 0))
  const classification = hhi > 1500 ? 'High' : hhi >= 500 ? 'Moderate' : 'Low'

  return {
    month,
    top5Weight: sum(sorted.slice(0, 5)),
    top10Weight: sum(sorted.slice(0, 10)),
    holdingCount: equity.length,
    hhi,
    classification,
  }
}

/**
 * Month-over-month holdings changes. Defaults to the two most recent months.
 * 0.5% minimum delta for increased/reduced (below = noise).
 */
export async function getHoldingsChanges(
  schemeCode: string,
  from?: string,
  to?: string,
): Promise<(HoldingsChangeResult & { from: string; to: string }) | null> {
  const months = await getHoldingMonths(schemeCode) // newest first
  if (months.length < 2) return null
  const toMonth = to ?? months[0]
  const fromMonth = from ?? months[1]

  const [prev, curr] = await Promise.all([
    getHoldings(schemeCode, fromMonth),
    getHoldings(schemeCode, toMonth),
  ])
  const prevMap = new Map(prev.map((h) => [h.stockName, h]))
  const currMap = new Map(curr.map((h) => [h.stockName, h]))

  const added: Holding[] = []
  const removed: Holding[] = []
  const increased: HoldingChange[] = []
  const reduced: HoldingChange[] = []
  const THRESHOLD = 0.5

  for (const h of curr) {
    const before = prevMap.get(h.stockName)
    if (!before) {
      added.push(h)
    } else {
      const change = Math.round((h.weight - before.weight) * 100) / 100
      if (change >= THRESHOLD) {
        increased.push(mkChange(h, before.weight, h.weight))
      } else if (change <= -THRESHOLD) {
        reduced.push(mkChange(h, before.weight, h.weight))
      }
    }
  }
  for (const h of prev) {
    if (!currMap.has(h.stockName)) removed.push(h)
  }

  added.sort((a, b) => b.weight - a.weight)
  removed.sort((a, b) => b.weight - a.weight)
  increased.sort((a, b) => b.change - a.change)
  reduced.sort((a, b) => a.change - b.change)

  return { from: fromMonth, to: toMonth, added, removed, increased, reduced }
}

function mkChange(h: Holding, prevW: number, currW: number): HoldingChange {
  return {
    stockName: h.stockName,
    sector: h.sector,
    previousWeight: Math.round(prevW * 100) / 100,
    currentWeight: Math.round(currW * 100) / 100,
    change: Math.round((currW - prevW) * 100) / 100,
  }
}

export interface SectorRotationResult {
  sectors: string[]
  data: Record<string, number | string>[] // [{ month, [sector]: weight }]
  shift: { sector: string; from: number; to: number } | null
}

/** Sector allocation over the last `maxMonths` months for a stacked-area chart. */
export async function getSectorRotation(
  schemeCode: string,
  maxMonths = 12,
): Promise<SectorRotationResult | null> {
  const months = (await getHoldingMonths(schemeCode)).slice(0, maxMonths).reverse()
  if (months.length < 2) return null

  const perMonth = await Promise.all(
    months.map(async (m) => ({ month: m, holdings: await getHoldings(schemeCode, m) })),
  )

  // Top sectors by latest-month weight; the rest collapse into "Other".
  const latest = perMonth[perMonth.length - 1].holdings
  const latestBySector = aggregateSectors(latest)
  const topSectors = [...latestBySector.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([s]) => s)

  const data = perMonth.map(({ month, holdings }) => {
    const agg = aggregateSectors(holdings)
    const row: Record<string, number | string> = { month }
    let other = 0
    for (const [sector, weight] of agg) {
      if (topSectors.includes(sector)) row[sector] = Math.round(weight * 100) / 100
      else other += weight
    }
    if (other > 0) row.Other = Math.round(other * 100) / 100
    return row
  })

  // Notable shift: biggest first→last change among top sectors.
  let shift: SectorRotationResult['shift'] = null
  let best = 0
  const first = data[0]
  const last = data[data.length - 1]
  for (const sector of topSectors) {
    const f = Number(first[sector] ?? 0)
    const t = Number(last[sector] ?? 0)
    if (Math.abs(t - f) > Math.abs(best)) {
      best = t - f
      shift = { sector, from: f, to: t }
    }
  }
  if (shift && Math.abs(best) < 3) shift = null // only surface meaningful shifts

  return {
    sectors: [...topSectors, ...(data.some((d) => 'Other' in d) ? ['Other'] : [])],
    data,
    shift,
  }
}

export interface TurnoverResult {
  averageMonthly: number
  annualised: number
  classification: 'Low' | 'Moderate' | 'High'
  trend: { month: string; turnover: number }[]
}

/**
 * Portfolio turnover from consecutive holdings snapshots. Monthly turnover ≈
 * the share of portfolio weight that left positions (sells) that month;
 * annualised = average monthly × 12.
 */
export async function getTurnover(
  schemeCode: string,
  maxMonths = 12,
): Promise<TurnoverResult | null> {
  const months = (await getHoldingMonths(schemeCode)).slice(0, maxMonths + 1).reverse()
  if (months.length < 2) return null

  const snaps = await Promise.all(
    months.map(async (m) => ({
      month: m,
      map: new Map((await getHoldings(schemeCode, m)).filter((h) => h.marketCapType !== 'Cash').map((h) => [h.stockName, h.weight])),
    })),
  )

  const trend: { month: string; turnover: number }[] = []
  for (let i = 1; i < snaps.length; i++) {
    const prev = snaps[i - 1].map
    const curr = snaps[i].map
    let sold = 0
    for (const [stock, w] of prev) {
      const now = curr.get(stock) ?? 0
      if (now < w) sold += w - now
    }
    trend.push({ month: snaps[i].month, turnover: Math.round(sold * 100) / 100 })
  }
  if (trend.length === 0) return null

  const averageMonthly = Math.round((trend.reduce((s, t) => s + t.turnover, 0) / trend.length) * 100) / 100
  const annualised = Math.round(averageMonthly * 12 * 100) / 100
  const classification = annualised > 75 ? 'High' : annualised >= 25 ? 'Moderate' : 'Low'
  return { averageMonthly, annualised, classification, trend }
}

function aggregateSectors(holdings: Holding[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const h of holdings) {
    if (h.marketCapType === 'Debt' || !h.sector) continue
    m.set(h.sector, (m.get(h.sector) ?? 0) + h.weight)
  }
  return m
}
