// ============================================================
// Real Supabase queries (service-role, server-only).
// lib/data/funds.ts routes here when Supabase is configured.
// Column mapping: DB snake_case -> app camelCase.
// ============================================================

import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServiceClient } from '@/lib/supabase/server'
import type {
  Scheme,
  SchemeListItem,
  Manager,
  NavPoint,
  ReturnPoint,
  Holding,
  MarketCapType,
  RiskMetrics,
  CashDeployment,
  AMC,
  ETFScheme,
} from '@/lib/types'
import { calculatePeriodReturn, RETURN_PERIODS } from '@/lib/utils/returns'
import { calculateRiskMetrics, calculateTrackingError } from '@/lib/utils/risk'
import type { ListFundsParams } from '@/lib/data/funds'

const MS_PER_DAY = 86_400_000

function db(): SupabaseClient {
  return createServiceClient() as unknown as SupabaseClient
}

// --- row mappers -----------------------------------------------------------

interface SchemeRow {
  id: string
  scheme_code: string
  scheme_name: string
  amc_id: string | null
  category: string | null
  sub_category: string | null
  plan_type: string | null
  fund_type: string | null
  expense_ratio: number | null
  aum: number | null
  benchmark: string | null
  risk_level: string | null
  launch_date: string | null
  amcs?: { amc_name: string } | { amc_name: string }[] | null
}

function amcName(row: SchemeRow): string {
  const a = row.amcs
  if (!a) return ''
  return Array.isArray(a) ? (a[0]?.amc_name ?? '') : a.amc_name
}

function mapScheme(row: SchemeRow): Scheme {
  return {
    id: row.id,
    schemeCode: row.scheme_code,
    schemeName: row.scheme_name,
    amcName: amcName(row),
    category: row.category ?? '',
    subCategory: row.sub_category ?? '',
    planType: (row.plan_type as Scheme['planType']) ?? 'Direct',
    fundType: (row.fund_type as Scheme['fundType']) ?? 'Active',
    expenseRatio: Number(row.expense_ratio ?? 0),
    aum: Number(row.aum ?? 0),
    benchmark: row.benchmark ?? '',
    riskLevel: row.risk_level ?? '',
    launchDate: row.launch_date ?? '',
  }
}

const SCHEME_SELECT = '*, amcs(amc_name)'

// --- internal helpers ------------------------------------------------------

async function getSchemeRow(schemeCode: string): Promise<SchemeRow | null> {
  const { data, error } = await db()
    .from('schemes')
    .select(SCHEME_SELECT)
    .eq('scheme_code', schemeCode)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return (data as SchemeRow) ?? null
}

/** All NAV points for a scheme id, ascending by date. */
const PAGE = 1000

async function navBySchemeId(schemeId: string): Promise<NavPoint[]> {
  // Paginate: PostgREST caps a single response at 1000 rows, and funds have
  // several thousand NAV points. Fetch all pages so "latest" is truly latest.
  const out: NavPoint[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db()
      .from('nav_history')
      .select('date, nav')
      .eq('scheme_id', schemeId)
      .order('date', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    const rows = data ?? []
    out.push(...rows.map((r) => ({ date: r.date as string, nav: Number(r.nav) })))
    if (rows.length < PAGE) break
  }
  return out
}

async function benchmarkSeries(
  name: string,
  fromDate?: string,
): Promise<NavPoint[]> {
  if (!name) return []
  const out: NavPoint[] = []
  for (let from = 0; ; from += PAGE) {
    let q = db()
      .from('benchmark_nav')
      .select('date, value')
      .eq('benchmark_name', name)
      .order('date', { ascending: true })
      .range(from, from + PAGE - 1)
    if (fromDate) q = q.gte('date', fromDate)
    const { data, error } = await q
    if (error) throw new Error(error.message)
    const rows = data ?? []
    out.push(...rows.map((r) => ({ date: r.date as string, nav: Number(r.value) })))
    if (rows.length < PAGE) break
  }
  return out
}

function windowNav(nav: NavPoint[], period?: string): NavPoint[] {
  if (!period || period === 'max' || nav.length === 0) return nav
  const days = RETURN_PERIODS[period]
  if (!days) return nav
  const cutoff = new Date(nav[nav.length - 1].date).getTime() - days * MS_PER_DAY
  return nav.filter((p) => new Date(p.date).getTime() >= cutoff)
}

// --- public query functions (mirror funds.ts contracts) -------------------

export async function listFunds(
  params: ListFundsParams,
): Promise<{ funds: SchemeListItem[]; total: number }> {
  let q = db().from('schemes').select(SCHEME_SELECT).eq('is_active', true)

  if (params.search)
    q = q.or(`scheme_name.ilike.%${params.search}%`)
  if (params.category) q = q.eq('category', params.category)
  if (params.subCategory) q = q.eq('sub_category', params.subCategory)
  if (params.planType) q = q.eq('plan_type', params.planType)
  if (params.riskLevel) q = q.eq('risk_level', params.riskLevel)
  if (params.fundType) q = q.eq('fund_type', params.fundType)
  if (params.expenseRatioMax != null)
    q = q.lte('expense_ratio', params.expenseRatioMax)
  if (params.aumMin != null) q = q.gte('aum', params.aumMin)
  if (params.aumMax != null) q = q.lte('aum', params.aumMax)

  const { data, error } = await q
  if (error) throw new Error(error.message)
  let rows = (data as SchemeRow[]).map(mapScheme)

  // AMC-name search is applied in JS (PostgREST can't OR across a join easily).
  if (params.search) {
    const ql = params.search.toLowerCase()
    rows = rows.filter(
      (r) =>
        r.schemeName.toLowerCase().includes(ql) ||
        r.amcName.toLowerCase().includes(ql),
    )
  }

  // Attach returns (needed for cards + return-based sorting).
  const enriched: SchemeListItem[] = await Promise.all(
    rows.map(async (r) => {
      const nav = await navBySchemeId(r.id)
      return {
        ...r,
        returns1y: calculatePeriodReturn(nav, '1y'),
        returns3y: calculatePeriodReturn(nav, '3y'),
        returns5y: calculatePeriodReturn(nav, '5y'),
      }
    }),
  )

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
  enriched.sort((a, b) => (keyOf(a) - keyOf(b)) * dir)

  const total = enriched.length
  const offset = params.offset ?? 0
  const limit = params.limit ?? 20
  return { funds: enriched.slice(offset, offset + limit), total }
}

export async function getScheme(schemeCode: string): Promise<Scheme | null> {
  const row = await getSchemeRow(schemeCode)
  return row ? mapScheme(row) : null
}

export async function getSchemeWithManagers(
  schemeCode: string,
): Promise<{ fund: Scheme; managers: Manager[] } | null> {
  const row = await getSchemeRow(schemeCode)
  if (!row) return null
  const { data, error } = await db()
    .from('scheme_managers')
    .select('manager_id, end_date, fund_managers(*)')
    .eq('scheme_id', row.id)
    .is('end_date', null)
  if (error) throw new Error(error.message)

  const managers: Manager[] = (data ?? [])
    .map((r) => {
      const fm = (r as { fund_managers: ManagerRow | ManagerRow[] }).fund_managers
      const m = Array.isArray(fm) ? fm[0] : fm
      return m ? mapManager(m) : null
    })
    .filter((m): m is Manager => m !== null)

  return { fund: mapScheme(row), managers }
}

export async function getNavHistory(
  schemeCode: string,
  period?: string,
): Promise<NavPoint[]> {
  const row = await getSchemeRow(schemeCode)
  if (!row) return []
  return windowNav(await navBySchemeId(row.id), period)
}

export async function getBenchmarkHistory(
  schemeCode: string,
  period?: string,
): Promise<{ name: string; series: NavPoint[] } | null> {
  const row = await getSchemeRow(schemeCode)
  if (!row) return null
  const nav = windowNav(await navBySchemeId(row.id), period)
  const from = nav[0]?.date
  return { name: row.benchmark ?? '', series: await benchmarkSeries(row.benchmark ?? '', from) }
}

/** A benchmark series by exact name (e.g. "Nifty 50 TRI"), oldest first. */
export async function getNamedBenchmark(name: string): Promise<NavPoint[]> {
  return benchmarkSeries(name)
}

export async function getReturns(schemeCode: string): Promise<ReturnPoint[]> {
  const row = await getSchemeRow(schemeCode)
  if (!row) return []
  const nav = await navBySchemeId(row.id)
  if (nav.length === 0) return []
  const bench = await benchmarkSeries(row.benchmark ?? '', nav[0]?.date)
  const benchMap = new Map(bench.map((p) => [p.date, p.nav]))

  return Object.keys(RETURN_PERIODS).map((period) => {
    const value = calculatePeriodReturn(nav, period)
    const benchAligned = nav
      .filter((p) => benchMap.has(p.date))
      .map((p) => ({ date: p.date, nav: benchMap.get(p.date)! }))
    const benchmarkValue =
      benchAligned.length > 1 ? calculatePeriodReturn(benchAligned, period) : null
    return {
      period,
      value: round(value),
      benchmarkValue: benchmarkValue == null ? null : round(benchmarkValue),
    }
  })
}

export async function getHoldings(
  schemeCode: string,
  month: string,
): Promise<Holding[]> {
  const row = await getSchemeRow(schemeCode)
  if (!row) return []
  const { data, error } = await db()
    .from('holdings')
    .select('stock_name, isin, sector, market_cap_type, weight, month')
    .eq('scheme_id', row.id)
    .eq('month', month)
    .order('weight', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => ({
    stockName: r.stock_name as string,
    isin: (r.isin as string) ?? undefined,
    sector: (r.sector as string) ?? '',
    marketCapType: (r.market_cap_type as MarketCapType) ?? 'Other',
    weight: Number(r.weight),
    month: r.month as string,
  }))
}

/** Distinct holdings months for a scheme, newest first (one row per month). */
export async function getHoldingMonths(schemeCode: string): Promise<string[]> {
  const row = await getSchemeRow(schemeCode)
  if (!row) return []
  const { data, error } = await db()
    .from('cash_deployment')
    .select('month')
    .eq('scheme_id', row.id)
    .order('month', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => r.month as string)
}

/** Monthly AUM history (₹ Cr), oldest → newest. */
export async function getAumHistory(
  schemeCode: string,
): Promise<{ month: string; aum: number }[]> {
  const row = await getSchemeRow(schemeCode)
  if (!row) return []
  const { data, error } = await db()
    .from('aum_history')
    .select('month, aum')
    .eq('scheme_id', row.id)
    .order('month', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => ({ month: r.month as string, aum: Number(r.aum) }))
}

/** Cash/asset-allocation trend, oldest → newest (last `limit` months). */
export async function getCashTrend(
  schemeCode: string,
  limit = 12,
): Promise<CashDeployment[]> {
  const row = await getSchemeRow(schemeCode)
  if (!row) return []
  const { data, error } = await db()
    .from('cash_deployment')
    .select('month, equity_pct, debt_pct, cash_pct, other_pct')
    .eq('scheme_id', row.id)
    .order('month', { ascending: false })
    .limit(limit)
  if (error) throw new Error(error.message)
  return (data ?? [])
    .map((r) => ({
      month: r.month as string,
      equityPct: Number(r.equity_pct),
      debtPct: Number(r.debt_pct),
      cashPct: Number(r.cash_pct),
      otherPct: Number(r.other_pct),
    }))
    .reverse()
}

export async function getRiskMetrics(
  schemeCode: string,
): Promise<RiskMetrics | null> {
  const row = await getSchemeRow(schemeCode)
  if (!row) return null
  const nav = await navBySchemeId(row.id)
  const bench = await benchmarkSeries(row.benchmark ?? '', nav[0]?.date)
  return calculateRiskMetrics(nav, bench)
}

export async function getNavWithBenchmark(schemeCode: string): Promise<{
  benchmarkName: string
  points: { date: string; nav: number; benchmark: number | null }[]
}> {
  const row = await getSchemeRow(schemeCode)
  if (!row) return { benchmarkName: 'Benchmark', points: [] }
  const nav = await navBySchemeId(row.id)
  const bench = await benchmarkSeries(row.benchmark ?? '', nav[0]?.date)
  const benchMap = new Map(bench.map((p) => [p.date, p.nav]))
  return {
    benchmarkName: row.benchmark ?? 'Benchmark',
    points: nav.map((p) => ({
      date: p.date,
      nav: p.nav,
      benchmark: benchMap.get(p.date) ?? null,
    })),
  }
}

interface ManagerRow {
  id: string
  name: string
  experience_years: number | null
  education: string | null
  bio: string | null
  photo_url: string | null
}

function mapManager(m: ManagerRow): Manager {
  return {
    id: m.id,
    name: m.name,
    experienceYears: Number(m.experience_years ?? 0),
    education: m.education ?? '',
    bio: m.bio ?? '',
    photoUrl: m.photo_url ?? undefined,
    currentSchemes: [],
  }
}

export async function getManager(managerId: string): Promise<Manager | null> {
  const { data, error } = await db()
    .from('fund_managers')
    .select('*')
    .eq('id', managerId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const manager = mapManager(data as ManagerRow)

  const { data: links } = await db()
    .from('scheme_managers')
    .select('schemes(' + SCHEME_SELECT + ')')
    .eq('manager_id', managerId)
    .is('end_date', null)

  manager.currentSchemes = (links ?? [])
    .map((r) => {
      const s = (r as unknown as { schemes: SchemeRow | SchemeRow[] }).schemes
      const row = Array.isArray(s) ? s[0] : s
      return row ? mapScheme(row) : null
    })
    .filter((s): s is Scheme => s !== null)

  return manager
}

/** A manager's tenure across schemes (newest first), for the career timeline. */
export async function getManagerCareer(
  managerId: string,
): Promise<import('@/lib/types').CareerEntry[]> {
  const { data, error } = await db()
    .from('scheme_managers')
    .select('start_date, end_date, schemes(' + SCHEME_SELECT + ')')
    .eq('manager_id', managerId)
    .order('start_date', { ascending: false })
  if (error) throw new Error(error.message)
  const out: import('@/lib/types').CareerEntry[] = []
  for (const r of data ?? []) {
    const rec = r as unknown as {
      start_date: string | null
      end_date: string | null
      schemes: SchemeRow | SchemeRow[]
    }
    const row = Array.isArray(rec.schemes) ? rec.schemes[0] : rec.schemes
    if (!row) continue
    const scheme = mapScheme(row)
    out.push({
      amcName: scheme.amcName,
      schemeName: scheme.schemeName,
      startDate: rec.start_date ?? '',
      endDate: rec.end_date ?? undefined,
      isCurrentRole: !rec.end_date,
    })
  }
  return out
}

/** Managers who currently manage at least one tracked scheme. */
export async function getManagers(
  search?: string,
  limit = 200,
): Promise<Manager[]> {
  let q = db().from('fund_managers').select('*').order('name').limit(limit)
  if (search) q = q.ilike('name', `%${search}%`)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  const managers = (data ?? []).map((m) => mapManager(m as ManagerRow))
  if (managers.length === 0) return []

  const ids = managers.map((m) => m.id)
  const { data: links } = await db()
    .from('scheme_managers')
    .select('manager_id, schemes(' + SCHEME_SELECT + ')')
    .in('manager_id', ids)
    .is('end_date', null)

  const byManager = new Map<string, Scheme[]>()
  for (const r of links ?? []) {
    const rec = r as unknown as { manager_id: string; schemes: SchemeRow | SchemeRow[] }
    const row = Array.isArray(rec.schemes) ? rec.schemes[0] : rec.schemes
    if (!row) continue
    const arr = byManager.get(rec.manager_id) ?? []
    arr.push(mapScheme(row))
    byManager.set(rec.manager_id, arr)
  }
  for (const m of managers) m.currentSchemes = byManager.get(m.id) ?? []
  return managers.filter((m) => m.currentSchemes.length > 0)
}

// --- NFO tracker -----------------------------------------------------------

export interface NfoScheme extends Scheme {
  sinceLaunchReturn: number | null
  benchmarkReturn: number | null
}

/** Funds launched within `monthsWindow` months, with since-launch performance. */
export async function getNfos(monthsWindow = 36): Promise<NfoScheme[]> {
  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - monthsWindow)
  const cutoffIso = cutoff.toISOString().slice(0, 10)

  const { data, error } = await db()
    .from('schemes')
    .select(SCHEME_SELECT)
    .gte('launch_date', cutoffIso)
    .eq('is_active', true)
    .order('launch_date', { ascending: false })
  if (error) throw new Error(error.message)

  const out: NfoScheme[] = []
  for (const row of data ?? []) {
    const scheme = mapScheme(row as SchemeRow)
    const nav = await navBySchemeId(scheme.id)
    let sinceLaunchReturn: number | null = null
    let benchmarkReturn: number | null = null
    if (nav.length > 1 && nav[0].nav > 0) {
      sinceLaunchReturn = round(((nav[nav.length - 1].nav - nav[0].nav) / nav[0].nav) * 100)
      const bench = scheme.benchmark ? await benchmarkSeries(scheme.benchmark, nav[0].date) : []
      if (bench.length > 1) {
        const benchMap = new Map(bench.map((p) => [p.date, p.nav]))
        const aligned = nav.filter((p) => benchMap.has(p.date)).map((p) => benchMap.get(p.date)!)
        if (aligned.length > 1 && aligned[0] > 0) {
          benchmarkReturn = round(((aligned[aligned.length - 1] - aligned[0]) / aligned[0]) * 100)
        }
      }
    }
    out.push({ ...scheme, sinceLaunchReturn, benchmarkReturn })
  }
  return out
}

// --- Category AUM flows ----------------------------------------------------

export async function getCategoryFlows(): Promise<import('@/lib/types').CategoryFlow[]> {
  const { data, error } = await db()
    .from('category_flows')
    .select('month, category, gross_inflow, gross_outflow, net_flow, aum')
    .order('month', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => ({
    month: r.month as string,
    category: r.category as string,
    grossInflow: Number(r.gross_inflow ?? 0),
    grossOutflow: Number(r.gross_outflow ?? 0),
    netFlow: Number(r.net_flow ?? 0),
    aum: Number(r.aum ?? 0),
  }))
}

// --- ETF / index tracker ---------------------------------------------------

export async function getEtfFunds(): Promise<ETFScheme[]> {
  const { data, error } = await db()
    .from('schemes')
    .select(SCHEME_SELECT)
    .in('fund_type', ['Index', 'ETF'])
    .eq('is_active', true)
  if (error) throw new Error(error.message)

  const out: ETFScheme[] = []
  for (const row of data ?? []) {
    const scheme = mapScheme(row as SchemeRow)
    const nav = await navBySchemeId(scheme.id)
    const bench = scheme.benchmark ? await benchmarkSeries(scheme.benchmark, nav[0]?.date) : []
    const trackingError = bench.length > 1 ? calculateTrackingError(nav, bench) : 0
    out.push({ ...scheme, trackingError, indexTracked: scheme.benchmark })
  }
  return out.sort((a, b) => a.trackingError - b.trackingError)
}

// --- Smart money: stock holders -------------------------------------------

export async function getStockHolders(
  name: string,
): Promise<import('@/lib/types').StockHolders | null> {
  const { data, error } = await db()
    .from('holdings')
    .select('stock_name, month, weight, sector, schemes(scheme_code, scheme_name, aum)')
    .ilike('stock_name', name)
    .order('month', { ascending: false })
  if (error) throw new Error(error.message)
  if (!data || data.length === 0) return null

  type Row = {
    stock_name: string
    month: string
    weight: number
    sector: string | null
    schemes:
      | { scheme_code: string; scheme_name: string; aum: number | null }
      | { scheme_code: string; scheme_name: string; aum: number | null }[]
  }
  const rows = data as unknown as Row[]
  const schemeOf = (r: Row) => (Array.isArray(r.schemes) ? r.schemes[0] : r.schemes)

  const byMonth = new Map<string, Row[]>()
  for (const r of rows) {
    const arr = byMonth.get(r.month) ?? []
    arr.push(r)
    byMonth.set(r.month, arr)
  }
  const months = [...byMonth.keys()].sort()
  const latest = months[months.length - 1]
  const prevMonth = months[months.length - 2]

  const trend = months.map((m) => {
    let totalValue = 0
    let totalWeight = 0
    for (const r of byMonth.get(m)!) {
      const sc = schemeOf(r)
      const aum = Number(sc?.aum ?? 0)
      const w = Number(r.weight)
      totalWeight += w
      totalValue += (w / 100) * aum
    }
    return {
      month: m,
      fundCount: byMonth.get(m)!.length,
      totalWeight: Math.round(totalWeight * 100) / 100,
      totalValue: Math.round(totalValue * 100) / 100,
    }
  })

  const prevByScheme = new Map<string, number>()
  if (prevMonth) {
    for (const r of byMonth.get(prevMonth)!) {
      const sc = schemeOf(r)
      if (sc) prevByScheme.set(sc.scheme_code, Number(r.weight))
    }
  }

  const funds = byMonth
    .get(latest)!
    .map((r) => {
      const sc = schemeOf(r)
      const aum = Number(sc?.aum ?? 0)
      const w = Number(r.weight)
      const prevW = sc ? prevByScheme.get(sc.scheme_code) : undefined
      return {
        schemeName: sc?.scheme_name ?? '',
        schemeCode: sc?.scheme_code ?? '',
        weight: w,
        aum,
        valueHeld: Math.round((w / 100) * aum * 100) / 100,
        change: prevW != null ? Math.round((w - prevW) * 100) / 100 : null,
      }
    })
    .sort((a, b) => b.valueHeld - a.valueHeld)

  return {
    stockName: rows[0].stock_name,
    sector: rows[0].sector,
    month: latest,
    totalMFOwnership: Math.round(funds.reduce((s, f) => s + f.valueHeld, 0) * 100) / 100,
    fundCount: funds.length,
    funds,
    trend,
  }
}

// --- Fund houses (AMCs) ----------------------------------------------------

export async function getAmcs(): Promise<AMC[]> {
  const { data: amcs, error } = await db().from('amcs').select('*').order('amc_name')
  if (error) throw new Error(error.message)
  const { data: schemes } = await db()
    .from('schemes')
    .select('amc_id, aum')
    .eq('is_active', true)
  const { data: links } = await db()
    .from('scheme_managers')
    .select('manager_id, schemes(amc_id)')
    .is('end_date', null)

  const aumByAmc = new Map<string, number>()
  const countByAmc = new Map<string, number>()
  for (const s of schemes ?? []) {
    const id = s.amc_id as string
    if (!id) continue
    countByAmc.set(id, (countByAmc.get(id) ?? 0) + 1)
    if (s.aum != null) aumByAmc.set(id, (aumByAmc.get(id) ?? 0) + Number(s.aum))
  }
  const managersByAmc = new Map<string, Set<string>>()
  for (const l of links ?? []) {
    const rec = l as unknown as { manager_id: string; schemes: { amc_id: string } | { amc_id: string }[] }
    const sc = Array.isArray(rec.schemes) ? rec.schemes[0] : rec.schemes
    if (!sc?.amc_id) continue
    const set = managersByAmc.get(sc.amc_id) ?? new Set()
    set.add(rec.manager_id)
    managersByAmc.set(sc.amc_id, set)
  }

  return (amcs ?? [])
    .map((a) => ({
      id: a.id as string,
      amcName: a.amc_name as string,
      website: (a.website as string) ?? '',
      totalAum: Math.round((aumByAmc.get(a.id as string) ?? 0) * 100) / 100,
      schemeCount: countByAmc.get(a.id as string) ?? 0,
      managerCount: managersByAmc.get(a.id as string)?.size ?? 0,
    }))
    .filter((a) => a.schemeCount > 0)
    .sort((x, y) => y.totalAum - x.totalAum)
}

export async function getAmcDetail(
  amcId: string,
): Promise<{ amc: AMC; schemes: Scheme[]; managers: Manager[] } | null> {
  const { data: amcRow } = await db().from('amcs').select('*').eq('id', amcId).maybeSingle()
  if (!amcRow) return null

  const { data: schemeRows } = await db()
    .from('schemes')
    .select(SCHEME_SELECT)
    .eq('amc_id', amcId)
    .eq('is_active', true)
  const schemes = (schemeRows ?? [])
    .map((r) => mapScheme(r as SchemeRow))
    .sort((a, b) => b.aum - a.aum)

  const { data: links } = await db()
    .from('scheme_managers')
    .select('fund_managers(*), schemes!inner(amc_id)')
    .eq('schemes.amc_id', amcId)
    .is('end_date', null)
  const seen = new Set<string>()
  const managers: Manager[] = []
  for (const l of links ?? []) {
    const fm = (l as { fund_managers: ManagerRow | ManagerRow[] }).fund_managers
    const m = Array.isArray(fm) ? fm[0] : fm
    if (m && !seen.has(m.id)) {
      seen.add(m.id)
      managers.push(mapManager(m))
    }
  }

  const amc: AMC = {
    id: amcRow.id as string,
    amcName: amcRow.amc_name as string,
    website: (amcRow.website as string) ?? '',
    totalAum: Math.round(schemes.reduce((s, x) => s + (x.aum || 0), 0) * 100) / 100,
    schemeCount: schemes.length,
    managerCount: managers.length,
  }
  return { amc, schemes, managers }
}

function round(n: number | null): number {
  if (n == null) return 0
  return Math.round(n * 100) / 100
}
