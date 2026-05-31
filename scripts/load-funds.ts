/**
 * One-time real-data loader.
 *   npx tsx scripts/load-funds.ts
 *
 * Pulls real scheme metadata + NAV history from mfapi.in (an AMFI mirror) for a
 * curated set of well-known funds across categories, and upserts amcs / schemes
 * / nav_history via the Supabase service client. NAV is trimmed to ~6 years.
 *
 * This is genuine AMFI data (no mock). Fields mfapi doesn't expose
 * (expense_ratio, aum) are left NULL — to be enriched later from AMFI scheme
 * details. benchmark/risk/fund_type are derived from the real category.
 */

import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const raw = readFileSync(resolve(__dirname, '../.env.local'), 'utf8')
for (const line of raw.split('\n')) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
)

const YEARS_OF_NAV = 6
const MS = 86_400_000

// Curated real funds — matched by name fragment + "Direct Plan - Growth".
const WANT: string[] = [
  'Parag Parikh Flexi Cap Fund',
  'HDFC Flexi Cap Fund',
  'Quant Flexi Cap Fund',
  'Kotak Flexicap Fund',
  'Axis Bluechip Fund',
  'Mirae Asset Large Cap Fund',
  'ICICI Prudential Bluechip Fund',
  'Canara Robeco Bluechip Equity Fund',
  'Nippon India Large Cap Fund',
  'HDFC Mid-Cap Opportunities Fund',
  'Kotak Emerging Equity Fund',
  'Motilal Oswal Midcap Fund',
  'Mirae Asset Midcap Fund',
  'PGIM India Midcap Opportunities Fund',
  'SBI Small Cap Fund',
  'Nippon India Small Cap Fund',
  'Axis Small Cap Fund',
  'Quant Small Cap Fund',
  'HDFC Small Cap Fund',
  'Mirae Asset ELSS Tax Saver Fund',
  'Quant ELSS Tax Saver Fund',
  'Parag Parikh ELSS Tax Saver Fund',
  'Canara Robeco ELSS Tax Saver',
  'UTI Nifty 50 Index Fund',
  'HDFC Index Fund Nifty 50 Plan',
  'ICICI Prudential Nifty 50 Index Fund',
  'Motilal Oswal Nifty Midcap 150 Index Fund',
  'ICICI Prudential Balanced Advantage Fund',
  'HDFC Balanced Advantage Fund',
  'SBI Equity Hybrid Fund',
  'ICICI Prudential Equity & Debt Fund',
  'HDFC Liquid Fund',
  'SBI Liquid Fund',
  'ICICI Prudential Corporate Bond Fund',
  'HDFC Short Term Debt Fund',
]

interface MfListItem { schemeCode: number; schemeName: string }
interface MfDetail {
  meta: {
    fund_house: string
    scheme_category: string
    scheme_code: number
    scheme_name: string
    isin_growth: string | null
  }
  data: { date: string; nav: string }[]
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

/** "Equity Scheme - Flexi Cap Fund" -> { category, subCategory }. */
function parseCategory(raw: string): { category: string; sub: string } {
  const parts = raw.split(' - ')
  const head = (parts[0] || '').replace(/ Scheme$/i, '').trim()
  const sub = (parts[1] || parts[0] || '').trim()
  const category =
    /equity/i.test(head) ? 'Equity'
    : /debt/i.test(head) ? 'Debt'
    : /hybrid/i.test(head) ? 'Hybrid'
    : /solution/i.test(head) ? 'Solution-Oriented'
    : /other/i.test(head) ? 'Other'
    : head || 'Other'
  return { category, sub: sub || category }
}

function benchmarkFor(sub: string): string {
  const s = sub.toLowerCase()
  if (s.includes('small')) return 'Nifty Smallcap 250 TRI'
  if (s.includes('mid')) return 'Nifty Midcap 150 TRI'
  if (s.includes('large') || s.includes('bluechip')) return 'Nifty 100 TRI'
  if (s.includes('flexi') || s.includes('multi') || s.includes('elss') || s.includes('tax')) return 'Nifty 500 TRI'
  if (s.includes('nifty 50') || s.includes('index')) return 'Nifty 50 TRI'
  if (s.includes('hybrid') || s.includes('balanced') || s.includes('equity & debt')) return 'CRISIL Hybrid 35+65 Aggressive Index'
  if (s.includes('liquid') || s.includes('debt') || s.includes('bond') || s.includes('duration')) return 'CRISIL Liquid Debt Index'
  return 'Nifty 500 TRI'
}

function riskFor(category: string, sub: string): string {
  const s = sub.toLowerCase()
  if (category === 'Debt') return s.includes('liquid') ? 'Low to Moderate' : 'Moderate'
  if (category === 'Hybrid') return 'High'
  if (s.includes('small')) return 'Very High'
  if (s.includes('mid')) return 'Very High'
  return 'Very High'
}

function toIso(ddmmyyyy: string): string {
  const [d, m, y] = ddmmyyyy.split('-')
  return `${y}-${m}-${d}`
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json() as Promise<T>
}

async function main() {
  console.log('Fetching full scheme list from mfapi.in …')
  const list = await getJson<MfListItem[]>('https://api.mfapi.in/mf')
  console.log(`  ${list.length} schemes in directory`)

  // Resolve each wanted fund to its Direct-Growth scheme code.
  const codes: number[] = []
  for (const want of WANT) {
    const wl = want.toLowerCase()
    const match = list.find(
      (x) =>
        x.schemeName.toLowerCase().includes(wl) &&
        x.schemeName.toLowerCase().includes('direct') &&
        x.schemeName.toLowerCase().includes('growth'),
    )
    if (match) codes.push(match.schemeCode)
    else console.log(`  ! no match for "${want}"`)
  }
  console.log(`Resolved ${codes.length}/${WANT.length} funds.`)

  const cutoff = Date.now() - YEARS_OF_NAV * 365 * MS
  const amcByName = new Map<string, string>() // name -> amc_code

  for (const code of codes) {
    let detail: MfDetail
    try {
      detail = await getJson<MfDetail>(`https://api.mfapi.in/mf/${code}`)
    } catch (e) {
      console.log(`  ! fetch failed for ${code}: ${(e as Error).message}`)
      continue
    }
    const meta = detail.meta
    if (!meta?.scheme_name || detail.data.length === 0) continue

    // --- AMC ---
    const amcName = meta.fund_house
    const amcCode = slug(amcName)
    if (!amcByName.has(amcName)) {
      await supabase.from('amcs').upsert({ amc_code: amcCode, amc_name: amcName }, { onConflict: 'amc_code' })
      amcByName.set(amcName, amcCode)
    }
    const { data: amcRow } = await supabase.from('amcs').select('id').eq('amc_code', amcCode).single()
    const amcId = amcRow?.id ?? null

    // --- Scheme ---
    const { category, sub } = parseCategory(meta.scheme_category)
    const navAsc = [...detail.data].reverse() // mfapi is newest-first
    const launch = toIso(navAsc[0].date)
    const isIndex = /index|nifty|sensex/i.test(meta.scheme_name)

    await supabase.from('schemes').upsert(
      {
        scheme_code: String(meta.scheme_code),
        scheme_name: meta.scheme_name,
        amc_id: amcId,
        category,
        sub_category: sub,
        plan_type: 'Direct',
        option_type: 'Growth',
        launch_date: launch,
        benchmark: benchmarkFor(sub),
        risk_level: riskFor(category, sub),
        isin: meta.isin_growth,
        fund_type: isIndex ? 'Index' : 'Active',
        is_active: true,
      },
      { onConflict: 'scheme_code' },
    )
    const { data: schemeRow } = await supabase.from('schemes').select('id').eq('scheme_code', String(meta.scheme_code)).single()
    const schemeId = schemeRow?.id
    if (!schemeId) continue

    // --- NAV history (last YEARS_OF_NAV years) ---
    const navRows = navAsc
      .filter((p) => new Date(toIso(p.date)).getTime() >= cutoff)
      .map((p) => ({ scheme_id: schemeId, date: toIso(p.date), nav: Number(p.nav) }))
      .filter((r) => Number.isFinite(r.nav) && r.nav > 0)

    for (let i = 0; i < navRows.length; i += 1000) {
      await supabase.from('nav_history').upsert(navRows.slice(i, i + 1000), { onConflict: 'scheme_id,date' })
    }
    console.log(`  ✓ ${meta.scheme_name.slice(0, 48).padEnd(48)} ${navRows.length} navs`)
  }

  console.log('\nDone.')
}

main().catch((e) => {
  console.error('FAILED:', e)
  process.exit(1)
})
