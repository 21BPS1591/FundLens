/**
 * Loads recent NFO funds (real 2023–2026 launches) for the NFO tracker.
 *   npx tsx scripts/load-nfo-funds.ts
 *
 * For a newly launched fund, its first NAV date IS its true inception, so
 * launch_date is accurate (unlike older funds whose history we cap at 6y).
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const __dirname = dirname(fileURLToPath(import.meta.url))
try {
  for (const line of readFileSync(resolve(__dirname, '../.env.local'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
  }
} catch {}
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })

const WANT = [
  'Bajaj Finserv Flexi Cap Fund',
  'Bajaj Finserv Large and Mid Cap Fund',
  'Bajaj Finserv Multi Cap Fund',
  'Bajaj Finserv Large Cap Fund',
  'Helios Flexi Cap Fund',
  'Helios Mid Cap Fund',
  'Helios Large & Mid Cap Fund',
  'WhiteOak Capital Flexi Cap Fund',
  'WhiteOak Capital Mid Cap Fund',
  'Zerodha Nifty LargeMidcap 250 Index Fund',
  'Zerodha ELSS Tax Saver Nifty LargeMidcap 250 Index Fund',
  'Bandhan Innovation Fund',
  'Motilal Oswal Nifty 500 Momentum 50 Index Fund',
  'Old Bridge Focused Equity Fund',
  'SBI Innovative Opportunities Fund',
  'HDFC Manufacturing Fund',
  'ICICI Prudential Energy Opportunities Fund',
  'Kotak Nifty India Tourism Index Fund',
  'Tata Nifty India Tourism Index Fund',
  'Mahindra Manulife Manufacturing Fund',
  'Nippon India Nifty 500 Momentum 50 Index Fund',
  'Edelweiss Business Cycle Fund',
  'Quant Manufacturing Fund',
]

function slug(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }
function toIso(d: string) { const [dd, mm, yy] = d.split('-'); return `${yy}-${mm}-${dd}` }
function parseCategory(raw: string): { category: string; sub: string } {
  const parts = (raw || '').split(' - ')
  const head = (parts[0] || '').replace(/ Scheme$/i, '').trim()
  const sub = (parts[1] || parts[0] || '').trim()
  const category = /equity/i.test(head) ? 'Equity' : /debt/i.test(head) ? 'Debt' : /hybrid/i.test(head) ? 'Hybrid' : head || 'Other'
  return { category, sub: sub || category }
}
function benchmarkFor(sub: string): string {
  const s = sub.toLowerCase()
  if (s.includes('small')) return 'Nifty Smallcap 250 TRI'
  if (s.includes('mid')) return 'Nifty Midcap 150 TRI'
  if (s.includes('large')) return 'Nifty 100 TRI'
  if (s.includes('flexi') || s.includes('multi') || s.includes('elss') || s.includes('momentum') || s.includes('innovation') || s.includes('thematic') || s.includes('sectoral') || s.includes('focused') || s.includes('value')) return 'Nifty 500 TRI'
  return 'Nifty 500 TRI'
}
async function getJson<T>(url: string): Promise<T | null> { try { const r = await fetch(url); if (!r.ok) return null; return r.json() as Promise<T> } catch { return null } }

async function main() {
  let loaded = 0
  for (const want of WANT) {
    const results = await getJson<{ schemeCode: number; schemeName: string }[]>(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(want)}`)
    const match = results?.find((x) => x.schemeName.toLowerCase().includes('direct') && x.schemeName.toLowerCase().includes('growth'))
    if (!match) { console.log(`  ! no match: ${want}`); continue }
    const detail = await getJson<{ meta: { fund_house: string; scheme_name: string; scheme_code?: number; scheme_category: string; isin_growth: string | null }; data: { date: string; nav: string }[] }>(`https://api.mfapi.in/mf/${match.schemeCode}`)
    if (!detail || detail.data.length < 2) { console.log(`  ! no data: ${want}`); continue }
    const meta = detail.meta
    const amcCode = slug(meta.fund_house)
    await sb.from('amcs').upsert({ amc_code: amcCode, amc_name: meta.fund_house }, { onConflict: 'amc_code' })
    const { data: amc } = await sb.from('amcs').select('id').eq('amc_code', amcCode).single()
    const navAsc = [...detail.data].reverse()
    const inception = toIso(navAsc[0].date)
    const { category, sub } = parseCategory(meta.scheme_category)
    const isIndex = /index|nifty|sensex|momentum/i.test(meta.scheme_name)
    await sb.from('schemes').upsert({
      scheme_code: String(meta.scheme_code ?? match.schemeCode),
      scheme_name: meta.scheme_name, amc_id: amc?.id ?? null,
      category, sub_category: sub, plan_type: 'Direct', option_type: 'Growth',
      launch_date: inception, benchmark: benchmarkFor(sub),
      risk_level: 'Very High', isin: meta.isin_growth, fund_type: isIndex ? 'Index' : 'Active', is_active: true,
    }, { onConflict: 'scheme_code' })
    const { data: scheme } = await sb.from('schemes').select('id').eq('scheme_code', String(meta.scheme_code ?? match.schemeCode)).single()
    const navRows = navAsc.map((p) => ({ scheme_id: scheme!.id, date: toIso(p.date), nav: Number(p.nav) })).filter((r) => r.nav > 0)
    for (let i = 0; i < navRows.length; i += 1000) await sb.from('nav_history').upsert(navRows.slice(i, i + 1000), { onConflict: 'scheme_id,date' })
    loaded++
    console.log(`  + ${meta.scheme_name.slice(0, 44).padEnd(44)} launched ${inception}, ${navRows.length} navs`)
  }
  console.log(`\nDone. ${loaded} NFO funds loaded.`)
}
main().catch((e) => { console.error('FAILED:', e.message ?? e); process.exit(1) })
