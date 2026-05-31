/**
 * Standalone alert-engine runner for GitHub Actions / local use.
 *   npx tsx scripts/run-alerts.ts [--dry-run]
 * (When deployed, Vercel Cron / pg_cron can hit /api/cron/alerts instead.)
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
try {
  const raw = readFileSync(resolve(__dirname, '../.env.local'), 'utf8')
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
  }
} catch {}

async function main() {
  const { runAlertChecks } = await import('../lib/alerts/engine')
  const dryRun = process.argv.includes('--dry-run')
  const result = await runAlertChecks({ dryRun })
  console.log(JSON.stringify(result, null, 2))
}
main().catch((e) => {
  console.error('FAILED:', e instanceof Error ? e.message : e)
  process.exit(1)
})
