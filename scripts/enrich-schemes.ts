/**
 * Enriches schemes with real AUM, expense ratio, and portfolio turnover from
 * each fund's public scheme page.
 *   npx tsx scripts/enrich-schemes.ts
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
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function searchId(name: string): Promise<string | null> {
  const url = `https://groww.in/v1/api/search/v3/query/global/st_query?query=${encodeURIComponent(name)}&web=true`
  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!res.ok) return null
  const d = (await res.json()) as { data?: { content?: { sub_entity_type?: string; search_id?: string }[] } }
  return d.data?.content?.find((c) => c.sub_entity_type === 'Scheme' && c.search_id)?.search_id ?? null
}

function num(re: RegExp, html: string): number | null {
  const m = html.match(re)
  if (!m) return null
  const n = Number(m[1])
  return Number.isFinite(n) ? n : null
}

function cleanName(name: string): string {
  return name
    .replace(/\s*[-–]\s*(Direct|Regular|Growth|IDCW|Plan|Option).*$/i, '')
    .replace(/\s+Fund.*$/i, ' Fund')
    .trim()
}

async function main() {
  const { data: schemes } = await sb.from('schemes').select('id, scheme_code, scheme_name').order('scheme_name')
  if (!schemes) return
  let updated = 0
  let cleared = 0
  for (const s of schemes) {
    const code = String(s.scheme_code)
    const sid = await searchId(`${cleanName(s.scheme_name as string)} Direct Growth`)
    let aum: number | null = null
    let expense: number | null = null
    let turnover: number | null = null

    if (sid) {
      const html = await (await fetch(`https://groww.in/mutual-funds/${sid}`, { headers: { 'User-Agent': UA } })).text()
      // Verify the page is actually OUR scheme before trusting numbers.
      const isOurs = new RegExp(`"scheme_code":\\s*"?${code}"?`).test(html)
      // Main fund object: benchmark_name → aum → expense_ratio appear together.
      const bm = html.match(/"benchmark_name":\s*"[^"]*"/)
      if (isOurs && bm && bm.index != null) {
        const block = html.slice(bm.index, bm.index + 600)
        const a = num(/"aum":\s*([0-9.]+)/, block)
        const e = num(/"expense_ratio":\s*"?([0-9.]+)"?/, block)
        turnover = num(/"portfolio_turnover":\s*([0-9.]+)/, block)
        if (a != null && a > 0) aum = Math.round(a * 100) / 100
        if (e != null && e >= 0 && e <= 3) expense = e // sane direct-plan range
      }
    }

    if (aum != null || expense != null) {
      await sb.from('schemes').update({ aum, expense_ratio: expense }).eq('id', s.id)
      updated++
      console.log(`  ✓ ${(s.scheme_name as string).slice(0, 42).padEnd(42)} AUM ${aum ?? '-'} Cr, ER ${expense ?? '-'}%, turn ${turnover ?? '-'}`)
    } else {
      // Could not verify — clear any previously-written (possibly wrong) values.
      await sb.from('schemes').update({ aum: null, expense_ratio: null }).eq('id', s.id)
      cleared++
      console.log(`  · ${(s.scheme_name as string).slice(0, 42)} — unverified, cleared`)
    }
    await sleep(250)
  }
  console.log(`\nDone. ${updated} enriched, ${cleared} cleared (unverified).`)
}
main().catch((e) => { console.error('FAILED:', e.message ?? e); process.exit(1) })
