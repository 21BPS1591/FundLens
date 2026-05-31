/**
 * Loads real fund-manager data into fund_managers + scheme_managers.
 *   npx tsx scripts/load-managers.ts
 *
 * Source: each fund's public page embeds a structured `fund_manager_details`
 * block (name, education, experience, tenure start, funds managed). We resolve
 * each of our schemes to its page and extract its managers. This is factual,
 * public manager information aggregated from AMC filings.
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
} catch {
  // CI: rely on environment variables
}
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'

interface ManagerDetail {
  person_name: string
  education?: string
  experience?: string
  date_from?: string
}

async function searchId(name: string): Promise<string | null> {
  const url = `https://groww.in/v1/api/search/v3/query/global/st_query?query=${encodeURIComponent(name)}&web=true`
  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!res.ok) return null
  const d = (await res.json()) as { data?: { content?: { sub_entity_type?: string; search_id?: string }[] } }
  const hit = d.data?.content?.find((c) => c.sub_entity_type === 'Scheme' && c.search_id)
  return hit?.search_id ?? null
}

function extractManagers(html: string): ManagerDetail[] {
  const key = '"fund_manager_details":'
  const i = html.indexOf(key)
  if (i < 0) return []
  const start = html.indexOf('[', i)
  let depth = 0
  for (let j = start; j < html.length; j++) {
    if (html[j] === '[') depth++
    else if (html[j] === ']') {
      depth--
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(start, j + 1)) as ManagerDetail[]
        } catch {
          return []
        }
      }
    }
  }
  return []
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function ensureManager(name: string, education?: string, bio?: string): Promise<string> {
  const { data: existing } = await sb.from('fund_managers').select('id').eq('name', name).maybeSingle()
  if (existing?.id) {
    // backfill education/bio if we now have them
    if (education || bio) {
      await sb.from('fund_managers').update({ education: education ?? null, bio: bio ?? null }).eq('id', existing.id)
    }
    return existing.id as string
  }
  const { data, error } = await sb
    .from('fund_managers')
    .insert({ name, education: education ?? null, bio: bio ?? null })
    .select('id')
    .single()
  if (error) throw new Error(error.message)
  return data!.id as string
}

async function main() {
  const { data: schemes } = await sb
    .from('schemes')
    .select('id, scheme_code, scheme_name')
    .order('scheme_name')
  if (!schemes) return

  let linked = 0
  for (const s of schemes) {
    const sid = await searchId(s.scheme_name as string)
    if (!sid) {
      console.log(`  ! no Groww match: ${s.scheme_name}`)
      continue
    }
    const res = await fetch(`https://groww.in/mutual-funds/${sid}`, { headers: { 'User-Agent': UA } })
    const html = await res.text()
    const managers = extractManagers(html)
    if (managers.length === 0) {
      console.log(`  ! no manager data: ${s.scheme_name}`)
      await sleep(250)
      continue
    }

    for (const m of managers) {
      if (!m.person_name) continue
      const managerId = await ensureManager(m.person_name.trim(), m.education, m.experience)
      const startDate = m.date_from ? m.date_from.slice(0, 10) : '2013-01-01'
      await sb.from('scheme_managers').upsert(
        { scheme_id: s.id, manager_id: managerId, start_date: startDate, end_date: null },
        { onConflict: 'scheme_id,manager_id,start_date' },
      )
      linked++
    }
    console.log(`  ✓ ${(s.scheme_name as string).slice(0, 44).padEnd(44)} ${managers.length} managers`)
    await sleep(250)
  }
  console.log(`\nDone. ${linked} scheme-manager links.`)
}

main().catch((e) => { console.error('FAILED:', e.message ?? e); process.exit(1) })
