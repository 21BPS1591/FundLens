/**
 * Adds real index funds / ETFs to the universe (NAV from mfapi.in).
 *   npx tsx scripts/load-index-funds.ts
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

const YEARS = 6, MS = 86_400_000
const WANT = [
  'HDFC Index Fund Nifty 50 Plan',
  'ICICI Prudential Nifty 50 Index Fund',
  'UTI Nifty Next 50 Index Fund',
  'Axis Nifty 100 Index Fund',
  'Motilal Oswal Nifty Midcap 150 Index Fund',
  'Nippon India Nifty Smallcap 250 Index Fund',
  'Motilal Oswal Nifty 500 Index Fund',
  'HDFC Index Fund S&P BSE Sensex Plan',
]

function slug(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }
function toIso(d: string) { const [dd, mm, yy] = d.split('-'); return `${yy}-${mm}-${dd}` }
function benchmarkFor(name: string): string {
  const s = name.toLowerCase()
  if (s.includes('next 50')) return 'Nifty Next 50 TRI'
  if (s.includes('midcap 150')) return 'Nifty Midcap 150 TRI'
  if (s.includes('smallcap 250')) return 'Nifty Smallcap 250 TRI'
  if (s.includes('nifty 100')) return 'Nifty 100 TRI'
  if (s.includes('nifty 500')) return 'Nifty 500 TRI'
  if (s.includes('sensex')) return 'Sensex TRI'
  return 'Nifty 50 TRI'
}
async function getJson<T>(url: string): Promise<T> { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status}`); return r.json() as Promise<T> }

async function main() {
  const list = await getJson<{ schemeCode: number; schemeName: string }[]>('https://api.mfapi.in/mf')
  const cutoff = Date.now() - YEARS * 365 * MS
  for (const want of WANT) {
    const wl = want.toLowerCase()
    const match = list.find((x) => x.schemeName.toLowerCase().includes(wl) && x.schemeName.toLowerCase().includes('direct') && x.schemeName.toLowerCase().includes('growth'))
    if (!match) { console.log(`  ! no match: ${want}`); continue }
    const detail = await getJson<{ meta: { fund_house: string; scheme_name: string; scheme_code?: number; isin_growth: string | null }; data: { date: string; nav: string }[] }>(`https://api.mfapi.in/mf/${match.schemeCode}`)
    const meta = detail.meta
    const amcCode = slug(meta.fund_house)
    await sb.from('amcs').upsert({ amc_code: amcCode, amc_name: meta.fund_house }, { onConflict: 'amc_code' })
    const { data: amc } = await sb.from('amcs').select('id').eq('amc_code', amcCode).single()
    const navAsc = [...detail.data].reverse()
    await sb.from('schemes').upsert({
      scheme_code: String(meta.scheme_code ?? match.schemeCode),
      scheme_name: meta.scheme_name, amc_id: amc?.id ?? null,
      category: 'Equity', sub_category: 'Index Fund', plan_type: 'Direct', option_type: 'Growth',
      launch_date: toIso(navAsc[0].date), benchmark: benchmarkFor(meta.scheme_name),
      risk_level: 'Very High', isin: meta.isin_growth, fund_type: /etf/i.test(meta.scheme_name) ? 'ETF' : 'Index', is_active: true,
    }, { onConflict: 'scheme_code' })
    const { data: scheme } = await sb.from('schemes').select('id').eq('scheme_code', String(meta.scheme_code ?? match.schemeCode)).single()
    const navRows = navAsc.filter((p) => new Date(toIso(p.date)).getTime() >= cutoff).map((p) => ({ scheme_id: scheme!.id, date: toIso(p.date), nav: Number(p.nav) })).filter((r) => r.nav > 0)
    for (let i = 0; i < navRows.length; i += 1000) await sb.from('nav_history').upsert(navRows.slice(i, i + 1000), { onConflict: 'scheme_id,date' })
    console.log(`  + ${meta.scheme_name.slice(0, 46).padEnd(46)} ${navRows.length} navs`)
  }
  console.log('Done.')
}
main().catch((e) => { console.error('FAILED:', e.message ?? e); process.exit(1) })
