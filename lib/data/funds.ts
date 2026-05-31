// ============================================================
// Data-access layer.
// Reads from Supabase when configured; otherwise serves the deterministic
// mock dataset so the app is runnable without credentials. API routes and
// server components depend ONLY on this module, so swapping in real queries
// later is isolated to this file.
// ============================================================

import 'server-only'
import type {
  Scheme,
  SchemeListItem,
  Manager,
  NavPoint,
  ReturnPoint,
  Holding,
} from '@/lib/types'
import { calculatePeriodReturn, RETURN_PERIODS } from '@/lib/utils/returns'
import { calculateRiskMetrics } from '@/lib/utils/risk'
import type { RiskMetrics } from '@/lib/types'
import * as db from '@/lib/data/db'
import {
  MOCK_SCHEMES,
  MOCK_MANAGERS,
  publicScheme,
  generateNavHistory,
  generateBenchmarkHistory,
  generateHoldings,
  LATEST_HOLDINGS_MONTH,
} from '@/lib/data/mock'

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  )
}

export interface ListFundsParams {
  search?: string
  category?: string
  subCategory?: string
  planType?: string
  riskLevel?: string
  fundType?: string
  expenseRatioMax?: number
  aumMin?: number
  aumMax?: number
  managerId?: string
  limit?: number
  offset?: number
  sortBy?: 'aum' | 'expense_ratio' | 'returns_1y' | 'returns_3y'
  sortOrder?: 'asc' | 'desc'
}

const MS_PER_DAY = 86_400_000

// --- NAV / returns helpers (mock) -----------------------------------------

function navFor(schemeCode: string): NavPoint[] {
  const seed = MOCK_SCHEMES.find((s) => s.schemeCode === schemeCode)
  if (!seed) return []
  return generateNavHistory(seed)
}

function withReturns(schemeCode: string): {
  returns1y: number | null
  returns3y: number | null
  returns5y: number | null
} {
  const nav = navFor(schemeCode)
  return {
    returns1y: calculatePeriodReturn(nav, '1y'),
    returns3y: calculatePeriodReturn(nav, '3y'),
    returns5y: calculatePeriodReturn(nav, '5y'),
  }
}

// --- Public API ------------------------------------------------------------

export async function listFunds(
  params: ListFundsParams,
): Promise<{ funds: SchemeListItem[]; total: number }> {
  if (isSupabaseConfigured()) return db.listFunds(params)

  let rows: SchemeListItem[] = MOCK_SCHEMES.map((s) => ({
    ...publicScheme(s),
    ...withReturns(s.schemeCode),
  }))

  if (params.search) {
    const q = params.search.toLowerCase()
    rows = rows.filter(
      (r) =>
        r.schemeName.toLowerCase().includes(q) ||
        r.amcName.toLowerCase().includes(q),
    )
  }
  if (params.category) rows = rows.filter((r) => r.category === params.category)
  if (params.subCategory)
    rows = rows.filter((r) => r.subCategory === params.subCategory)
  if (params.planType) rows = rows.filter((r) => r.planType === params.planType)
  if (params.riskLevel)
    rows = rows.filter((r) => r.riskLevel === params.riskLevel)
  if (params.fundType) rows = rows.filter((r) => r.fundType === params.fundType)
  if (params.expenseRatioMax != null)
    rows = rows.filter((r) => r.expenseRatio <= params.expenseRatioMax!)
  if (params.aumMin != null) rows = rows.filter((r) => r.aum >= params.aumMin!)
  if (params.aumMax != null) rows = rows.filter((r) => r.aum <= params.aumMax!)

  const sortBy = params.sortBy ?? 'aum'
  const dir = params.sortOrder === 'asc' ? 1 : -1
  const keyOf = (r: SchemeListItem): number => {
    switch (sortBy) {
      case 'expense_ratio':
        return r.expenseRatio
      case 'returns_1y':
        return r.returns1y ?? -Infinity
      case 'returns_3y':
        return r.returns3y ?? -Infinity
      default:
        return r.aum
    }
  }
  rows.sort((a, b) => (keyOf(a) - keyOf(b)) * dir)

  const total = rows.length
  const offset = params.offset ?? 0
  const limit = params.limit ?? 20
  return { funds: rows.slice(offset, offset + limit), total }
}

export async function getScheme(schemeCode: string): Promise<Scheme | null> {
  if (isSupabaseConfigured()) return db.getScheme(schemeCode)
  const seed = MOCK_SCHEMES.find((s) => s.schemeCode === schemeCode)
  return seed ? publicScheme(seed) : null
}

export async function getSchemeWithManagers(
  schemeCode: string,
): Promise<{ fund: Scheme; managers: Manager[] } | null> {
  if (isSupabaseConfigured()) return db.getSchemeWithManagers(schemeCode)
  const seed = MOCK_SCHEMES.find((s) => s.schemeCode === schemeCode)
  if (!seed) return null
  const managers = MOCK_MANAGERS.filter((m) => seed.managerIds.includes(m.id))
  return { fund: publicScheme(seed), managers }
}

export async function getNavHistory(
  schemeCode: string,
  period?: string,
): Promise<NavPoint[]> {
  if (isSupabaseConfigured()) return db.getNavHistory(schemeCode, period)
  const all = navFor(schemeCode)
  if (!period || period === 'max') return all
  const days = RETURN_PERIODS[period]
  if (!days || all.length === 0) return all
  const cutoff =
    new Date(all[all.length - 1].date).getTime() - days * MS_PER_DAY
  return all.filter((p) => new Date(p.date).getTime() >= cutoff)
}

export async function getBenchmarkHistory(
  schemeCode: string,
  period?: string,
): Promise<{ name: string; series: NavPoint[] } | null> {
  if (isSupabaseConfigured()) return db.getBenchmarkHistory(schemeCode, period)
  const seed = MOCK_SCHEMES.find((s) => s.schemeCode === schemeCode)
  if (!seed) return null
  const reference = await getNavHistory(schemeCode, period)
  return {
    name: seed.benchmark,
    series: generateBenchmarkHistory(seed.benchmark, reference),
  }
}

export async function getReturns(schemeCode: string): Promise<ReturnPoint[]> {
  if (isSupabaseConfigured()) return db.getReturns(schemeCode)
  const nav = navFor(schemeCode)
  const seed = MOCK_SCHEMES.find((s) => s.schemeCode === schemeCode)
  if (!seed || nav.length === 0) return []
  const bench = generateBenchmarkHistory(seed.benchmark, nav)

  return Object.keys(RETURN_PERIODS).map((period) => ({
    period,
    value: round(calculatePeriodReturn(nav, period)),
    benchmarkValue: round(calculatePeriodReturn(bench, period)),
  }))
}

export async function getHoldings(
  schemeCode: string,
  month: string = LATEST_HOLDINGS_MONTH,
): Promise<Holding[]> {
  if (isSupabaseConfigured()) return db.getHoldings(schemeCode, month)
  const seed = MOCK_SCHEMES.find((s) => s.schemeCode === schemeCode)
  if (!seed) return []
  return generateHoldings(schemeCode, month)
}

export async function getHoldingMonths(schemeCode: string): Promise<string[]> {
  if (isSupabaseConfigured()) return db.getHoldingMonths(schemeCode)
  return [LATEST_HOLDINGS_MONTH]
}

export async function getCashTrend(
  schemeCode: string,
  limit = 12,
): Promise<import('@/lib/types').CashDeployment[]> {
  if (isSupabaseConfigured()) return db.getCashTrend(schemeCode, limit)
  return []
}

export async function getAumHistory(
  schemeCode: string,
): Promise<{ month: string; aum: number }[]> {
  if (isSupabaseConfigured()) return db.getAumHistory(schemeCode)
  return []
}

export async function getRiskMetrics(
  schemeCode: string,
): Promise<RiskMetrics | null> {
  if (isSupabaseConfigured()) return db.getRiskMetrics(schemeCode)
  const seed = MOCK_SCHEMES.find((s) => s.schemeCode === schemeCode)
  if (!seed) return null
  const nav = navFor(schemeCode)
  const bench = generateBenchmarkHistory(seed.benchmark, nav)
  return calculateRiskMetrics(nav, bench)
}

/**
 * Fund NAV merged with its benchmark on matching dates, for charting.
 * Returns max-period data; the client chart windows it.
 */
export async function getNavWithBenchmark(
  schemeCode: string,
): Promise<{ benchmarkName: string; points: { date: string; nav: number; benchmark: number | null }[] }> {
  if (isSupabaseConfigured()) return db.getNavWithBenchmark(schemeCode)
  const seed = MOCK_SCHEMES.find((s) => s.schemeCode === schemeCode)
  const nav = navFor(schemeCode)
  if (!seed || nav.length === 0) return { benchmarkName: 'Benchmark', points: [] }
  const bench = generateBenchmarkHistory(seed.benchmark, nav)
  const benchMap = new Map(bench.map((p) => [p.date, p.nav]))
  return {
    benchmarkName: seed.benchmark,
    points: nav.map((p) => ({
      date: p.date,
      nav: p.nav,
      benchmark: benchMap.get(p.date) ?? null,
    })),
  }
}

export async function getManager(
  managerId: string,
): Promise<Manager | null> {
  if (isSupabaseConfigured()) return db.getManager(managerId)
  const m = MOCK_MANAGERS.find((x) => x.id === managerId)
  if (!m) return null
  const schemes = MOCK_SCHEMES.filter((s) =>
    s.managerIds.includes(managerId),
  ).map(publicScheme)
  return { ...m, currentSchemes: schemes }
}

export async function getManagers(
  search?: string,
  limit = 200,
): Promise<Manager[]> {
  if (isSupabaseConfigured()) return db.getManagers(search, limit)
  return MOCK_MANAGERS.map((m) => ({
    ...m,
    currentSchemes: MOCK_SCHEMES.filter((s) => s.managerIds.includes(m.id)).map(publicScheme),
  }))
}

export async function getManagerCareer(
  managerId: string,
): Promise<import('@/lib/types').CareerEntry[]> {
  if (isSupabaseConfigured()) return db.getManagerCareer(managerId)
  return []
}

export async function getAmcs(): Promise<import('@/lib/types').AMC[]> {
  if (isSupabaseConfigured()) return db.getAmcs()
  return []
}

export async function getAmcDetail(
  amcId: string,
): Promise<{ amc: import('@/lib/types').AMC; schemes: Scheme[]; managers: Manager[] } | null> {
  if (isSupabaseConfigured()) return db.getAmcDetail(amcId)
  return null
}

export async function getStockHolders(
  name: string,
): Promise<import('@/lib/types').StockHolders | null> {
  if (isSupabaseConfigured()) return db.getStockHolders(name)
  return null
}

export async function getNamedBenchmark(name: string): Promise<NavPoint[]> {
  if (isSupabaseConfigured()) return db.getNamedBenchmark(name)
  return []
}

export async function getEtfFunds(): Promise<import('@/lib/types').ETFScheme[]> {
  if (isSupabaseConfigured()) return db.getEtfFunds()
  return []
}

export async function getCategoryFlows(): Promise<import('@/lib/types').CategoryFlow[]> {
  if (isSupabaseConfigured()) return db.getCategoryFlows()
  return []
}

export async function getNfos(
  monthsWindow = 36,
): Promise<import('@/lib/data/db').NfoScheme[]> {
  if (isSupabaseConfigured()) return db.getNfos(monthsWindow)
  return []
}

function round(n: number | null): number {
  if (n == null) return 0
  return Math.round(n * 100) / 100
}
