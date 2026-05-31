/**
 * Read-only Supabase connectivity + schema check.
 *   npx tsx scripts/check-db.ts
 * Confirms credentials work and the migration created the expected tables.
 */

import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const __dirname = dirname(fileURLToPath(import.meta.url))
try {
  const raw = readFileSync(resolve(__dirname, '../.env.local'), 'utf8')
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
} catch {}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY

if (!url || !key) {
  console.error('❌ Missing URL or service key in .env.local')
  process.exit(1)
}
console.log(`Connecting to ${url} …`)

const supabase = createClient(url, key, { auth: { persistSession: false } })

const TABLES = [
  'amcs', 'schemes', 'nav_history', 'benchmark_nav', 'holdings',
  'cash_deployment', 'aum_history', 'category_flows', 'fund_managers',
  'scheme_managers', 'overlap_cache', 'watchlists', 'watchlist_items',
  'alert_log', 'public_lists', 'public_list_items',
]

async function main() {
  let ok = 0
  let missing = 0
  for (const t of TABLES) {
    // Use a real GET select (NOT head:true — HEAD 404s don't surface errors).
    const { data, error } = await supabase.from(t).select('*').limit(1)
    const count = data?.length ?? 0
    if (error) {
      console.log(`  ✗ ${t.padEnd(20)} ${error.message}`)
      missing++
    } else {
      console.log(`  ✓ ${t.padEnd(20)} ${count ?? 0} rows`)
      ok++
    }
  }
  console.log(`\n${ok}/${TABLES.length} tables reachable, ${missing} missing/errored.`)
  if (missing > 0) {
    console.log('→ Run supabase/migrations/0001_init.sql in the SQL editor.')
    process.exit(2)
  }
  console.log('✅ Connection works and schema is in place.')
}

main().catch((e) => {
  console.error('❌ Connection failed:', e instanceof Error ? e.message : e)
  process.exit(1)
})
