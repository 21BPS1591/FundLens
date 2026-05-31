/**
 * Loads real benchmark series into `benchmark_nav`.
 *   npx tsx scripts/load-benchmarks.ts
 *
 * Methodology: each Nifty benchmark is represented by a real, low-cost DIRECT
 * index fund that tracks it (NAV pulled from mfapi.in). A growth index fund's
 * NAV tracks its index's Total Return (gross of a ~0.2-0.5% expense), so it is
 * a faithful, fully real investable proxy for the TRI. Absolute level doesn't
 * matter — all downstream math (returns, beat rate, alpha) uses NAV ratios.
 *
 * benchmark_name values match those assigned to schemes in load-funds.ts.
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

const YEARS = 6
const MS = 86_400_000

// benchmark_name -> ordered candidate index-fund name fragments (Direct Growth).
const BENCHMARKS: Record<string, string[]> = {
  'Nifty 50 TRI': ['UTI Nifty 50 Index Fund', 'HDFC Index Fund Nifty 50', 'ICICI Prudential Nifty 50 Index'],
  'Nifty 100 TRI': ['ICICI Prudential Nifty 100 Index Fund', 'Nifty 100 Index Fund'],
  'Nifty 500 TRI': ['Motilal Oswal Nifty 500 Index Fund', 'HDFC NIFTY 500 Index Fund', 'Nifty 500 Index Fund'],
  'Nifty Midcap 150 TRI': ['Motilal Oswal Nifty Midcap 150 Index Fund', 'Nippon India Nifty Midcap 150 Index', 'Nifty Midcap 150 Index Fund'],
  'Nifty Smallcap 250 TRI': ['Nippon India Nifty Smallcap 250 Index', 'Motilal Oswal Nifty Smallcap 250 Index', 'Nifty Smallcap 250 Index Fund'],
}

interface MfListItem { schemeCode: number; schemeName: string }
interface MfDetail { meta: { scheme_name: string }; data: { date: string; nav: string }[] }

function toIso(d: string): string {
  const [dd, mm, yy] = d.split('-')
  return `${yy}-${mm}-${dd}`
}
async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r.json() as Promise<T>
}

async function main() {
  console.log('Fetching scheme directory …')
  const list = await getJson<MfListItem[]>('https://api.mfapi.in/mf')
  const cutoff = Date.now() - YEARS * 365 * MS

  for (const [benchName, candidates] of Object.entries(BENCHMARKS)) {
    let code: number | null = null
    let resolvedName = ''
    for (const frag of candidates) {
      const f = frag.toLowerCase()
      const match = list.find(
        (x) =>
          x.schemeName.toLowerCase().includes(f) &&
          x.schemeName.toLowerCase().includes('direct') &&
          x.schemeName.toLowerCase().includes('growth'),
      )
      if (match) { code = match.schemeCode; resolvedName = match.schemeName; break }
    }
    if (!code) { console.log(`  ! no proxy fund for "${benchName}"`); continue }

    const detail = await getJson<MfDetail>(`https://api.mfapi.in/mf/${code}`)
    const rows = [...detail.data]
      .reverse()
      .filter((p) => new Date(toIso(p.date)).getTime() >= cutoff)
      .map((p) => ({ benchmark_name: benchName, date: toIso(p.date), value: Number(p.nav) }))
      .filter((r) => Number.isFinite(r.value) && r.value > 0)

    for (let i = 0; i < rows.length; i += 1000) {
      await supabase.from('benchmark_nav').upsert(rows.slice(i, i + 1000), { onConflict: 'benchmark_name,date' })
    }
    console.log(`  ✓ ${benchName.padEnd(24)} ← ${resolvedName.slice(0, 40).padEnd(40)} ${rows.length} pts`)
  }
  console.log('\nDone.')
}

main().catch((e) => { console.error('FAILED:', e); process.exit(1) })
