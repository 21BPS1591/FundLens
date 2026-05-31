/**
 * Seed the hosted Supabase DB with the FundLens demo dataset.
 *
 * Inserts AMCs, managers, schemes, manager assignments, ~5y of daily NAV,
 * benchmark indices, and the latest holdings + cash deployment — reusing the
 * same deterministic generators the mock fallback uses, so the DB-backed app
 * matches what you've already seen.
 *
 * Run AFTER applying supabase/migrations/0001_init.sql and filling .env.local:
 *   npm run seed
 *
 * Idempotent: every insert is an upsert keyed on the table's unique columns.
 */

import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import {
  MOCK_AMCS,
  MOCK_MANAGERS,
  MOCK_SCHEMES,
  generateNavHistory,
  generateBenchmarkHistory,
  generateHoldings,
  LATEST_HOLDINGS_MONTH,
} from '../lib/data/mock'

const __dirname = dirname(fileURLToPath(import.meta.url))

// --- minimal .env.local loader (no dependency on dotenv) -------------------
function loadEnv() {
  try {
    const raw = readFileSync(resolve(__dirname, '../.env.local'), 'utf8')
    for (const line of raw.split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  } catch {
    /* env may be provided by the shell */
  }
}
loadEnv()

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY

if (!url || !key) {
  console.error(
    'Missing Supabase credentials. Set NEXT_PUBLIC_SUPABASE_URL and ' +
      'SUPABASE_SERVICE_ROLE_KEY in .env.local first.',
  )
  process.exit(1)
}

const supabase = createClient(url, key, {
  auth: { persistSession: false },
})

async function upsert(table: string, rows: Record<string, unknown>[], onConflict: string) {
  for (let i = 0; i < rows.length; i += 500) {
    const batch = rows.slice(i, i + 500)
    const { error } = await supabase.from(table).upsert(batch, { onConflict })
    if (error) throw new Error(`${table}: ${error.message}`)
  }
}

async function main() {
  console.log(`Seeding ${url}…`)

  // 1. AMCs -----------------------------------------------------------------
  const amcCodeFor = (id: string) => id.replace('amc-', '').toUpperCase()
  await upsert(
    'amcs',
    MOCK_AMCS.map((a) => ({
      amc_code: amcCodeFor(a.id),
      amc_name: a.amcName,
      total_aum: a.totalAum,
      website: a.website,
    })),
    'amc_code',
  )
  const { data: amcRows } = await supabase.from('amcs').select('id, amc_name')
  const amcIdByName = new Map((amcRows ?? []).map((r) => [r.amc_name, r.id]))
  console.log(`  amcs: ${amcRows?.length ?? 0}`)

  // 2. Managers -------------------------------------------------------------
  await upsert(
    'fund_managers',
    MOCK_MANAGERS.map((m) => ({
      name: m.name,
      experience_years: m.experienceYears,
      education: m.education,
      bio: m.bio,
    })),
    'name',
  )
  const { data: mgrRows } = await supabase.from('fund_managers').select('id, name')
  const mgrIdByName = new Map((mgrRows ?? []).map((r) => [r.name, r.id]))
  const mockMgrNameById = new Map(MOCK_MANAGERS.map((m) => [m.id, m.name]))
  console.log(`  fund_managers: ${mgrRows?.length ?? 0}`)

  // 3. Schemes --------------------------------------------------------------
  await upsert(
    'schemes',
    MOCK_SCHEMES.map((s) => ({
      scheme_code: s.schemeCode,
      scheme_name: s.schemeName,
      amc_id: amcIdByName.get(s.amcName) ?? null,
      category: s.category,
      sub_category: s.subCategory,
      plan_type: s.planType,
      option_type: 'Growth',
      launch_date: s.launchDate,
      expense_ratio: s.expenseRatio,
      aum: s.aum,
      benchmark: s.benchmark,
      risk_level: s.riskLevel,
      fund_type: s.fundType,
      is_active: true,
    })),
    'scheme_code',
  )
  const { data: schemeRows } = await supabase
    .from('schemes')
    .select('id, scheme_code')
  const schemeIdByCode = new Map(
    (schemeRows ?? []).map((r) => [r.scheme_code, r.id]),
  )
  console.log(`  schemes: ${schemeRows?.length ?? 0}`)

  // 4. Manager assignments --------------------------------------------------
  const assignments: Record<string, unknown>[] = []
  for (const s of MOCK_SCHEMES) {
    const schemeId = schemeIdByCode.get(s.schemeCode)
    if (!schemeId) continue
    for (const mid of s.managerIds) {
      const name = mockMgrNameById.get(mid)
      const managerId = name ? mgrIdByName.get(name) : undefined
      if (managerId)
        assignments.push({
          scheme_id: schemeId,
          manager_id: managerId,
          start_date: s.launchDate,
          end_date: null,
        })
    }
  }
  if (assignments.length)
    await upsert('scheme_managers', assignments, 'scheme_id,manager_id,start_date')
  console.log(`  scheme_managers: ${assignments.length}`)

  // 5. NAV history + benchmarks --------------------------------------------
  const benchmarkSeen = new Map<string, Set<string>>() // name -> dates
  let navCount = 0
  for (const s of MOCK_SCHEMES) {
    const schemeId = schemeIdByCode.get(s.schemeCode)
    if (!schemeId) continue
    const nav = generateNavHistory(s)
    await upsert(
      'nav_history',
      nav.map((p) => ({ scheme_id: schemeId, date: p.date, nav: p.nav })),
      'scheme_id,date',
    )
    navCount += nav.length

    const bench = generateBenchmarkHistory(s.benchmark, nav)
    const seen = benchmarkSeen.get(s.benchmark) ?? new Set<string>()
    const fresh = bench.filter((p) => !seen.has(p.date))
    fresh.forEach((p) => seen.add(p.date))
    benchmarkSeen.set(s.benchmark, seen)
    if (fresh.length)
      await upsert(
        'benchmark_nav',
        fresh.map((p) => ({
          benchmark_name: s.benchmark,
          date: p.date,
          value: p.nav,
        })),
        'benchmark_name,date',
      )
  }
  console.log(`  nav_history: ${navCount}`)

  // 6. Holdings + cash deployment (latest month) ---------------------------
  let holdCount = 0
  const cashRows: Record<string, unknown>[] = []
  for (const s of MOCK_SCHEMES) {
    const schemeId = schemeIdByCode.get(s.schemeCode)
    if (!schemeId) continue
    const holdings = generateHoldings(s.schemeCode, LATEST_HOLDINGS_MONTH)
    await upsert(
      'holdings',
      holdings.map((h) => ({
        scheme_id: schemeId,
        month: LATEST_HOLDINGS_MONTH,
        stock_name: h.stockName,
        sector: h.sector,
        market_cap_type: h.marketCapType,
        weight: h.weight,
      })),
      'scheme_id,month,stock_name',
    )
    holdCount += holdings.length

    const equity = holdings
      .filter((h) => ['Large Cap', 'Mid Cap', 'Small Cap'].includes(h.marketCapType))
      .reduce((a, h) => a + h.weight, 0)
    const debt = holdings
      .filter((h) => h.marketCapType === 'Debt')
      .reduce((a, h) => a + h.weight, 0)
    const cash = holdings
      .filter((h) => h.marketCapType === 'Cash')
      .reduce((a, h) => a + h.weight, 0)
    const other = Math.max(0, 100 - equity - debt - cash)
    cashRows.push({
      scheme_id: schemeId,
      month: LATEST_HOLDINGS_MONTH,
      equity_pct: Math.round(equity * 100) / 100,
      debt_pct: Math.round(debt * 100) / 100,
      cash_pct: Math.round(cash * 100) / 100,
      other_pct: Math.round(other * 100) / 100,
    })
  }
  await upsert('cash_deployment', cashRows, 'scheme_id,month')
  console.log(`  holdings: ${holdCount}`)
  console.log(`  cash_deployment: ${cashRows.length}`)

  console.log('Seed complete ✅')
}

main().catch((e) => {
  console.error('Seed failed:', e instanceof Error ? e.message : e)
  process.exit(1)
})
