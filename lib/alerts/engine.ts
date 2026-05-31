// ============================================================
// Watchlist alert engine.
// Runs monthly (after the holdings fetch). For each watchlist item it checks
// the enabled alert conditions against the latest data, de-duplicates against
// alert_log (one alert per type/scheme/user/data-month), sends a factual email
// via Resend, and records the send.
//
// Self-contained (no 'server-only' import) so it runs in a Next route OR a
// standalone script / GitHub Action. Uses the service role (background job).
// ============================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { sendEmail, alertEmailHtml } from '@/lib/email/resend'

export interface AlertRunResult {
  checked: number
  triggered: number
  sent: number
  skippedDuplicate: number
  details: {
    user: string
    scheme: string
    type: string
    headline: string
    sent: boolean
    error?: string
  }[]
}

type AlertType = 'cash_threshold' | 'top_holding_exit' | 'manager_change'

function svc(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY
  if (!url || !key) throw new Error('Supabase service credentials missing')
  return createClient(url, key, { auth: { persistSession: false } })
}

export async function runAlertChecks(
  opts: { dryRun?: boolean } = {},
): Promise<AlertRunResult> {
  const dryRun = opts.dryRun ?? false
  const sb = svc()
  const result: AlertRunResult = {
    checked: 0, triggered: 0, sent: 0, skippedDuplicate: 0, details: [],
  }

  const { data: items, error } = await sb
    .from('watchlist_items')
    .select(
      'id, scheme_id, alert_manager_change, alert_cash_threshold, alert_top_holding_exit, ' +
      'watchlists(user_id), schemes(scheme_code, scheme_name)',
    )
  if (error) throw new Error(error.message)

  const emailCache = new Map<string, string | null>()
  async function emailOf(userId: string): Promise<string | null> {
    if (emailCache.has(userId)) return emailCache.get(userId)!
    const { data } = await sb.auth.admin.getUserById(userId)
    const email = data.user?.email ?? null
    emailCache.set(userId, email)
    return email
  }

  for (const raw of items ?? []) {
    // PostgREST returns embedded relations as objects (or arrays).
    const item = raw as unknown as {
      id: string
      scheme_id: string
      alert_manager_change: boolean
      alert_cash_threshold: number | null
      alert_top_holding_exit: boolean
      watchlists: { user_id: string } | { user_id: string }[]
      schemes: { scheme_code: string; scheme_name: string } | { scheme_code: string; scheme_name: string }[]
    }
    const wl = Array.isArray(item.watchlists) ? item.watchlists[0] : item.watchlists
    const scheme = Array.isArray(item.schemes) ? item.schemes[0] : item.schemes
    if (!wl?.user_id || !scheme) continue
    result.checked++

    const triggers: { type: AlertType; headline: string; body: string; period: string }[] = []

    // 1) Cash threshold
    if (item.alert_cash_threshold != null) {
      const { data: cash } = await sb
        .from('cash_deployment')
        .select('month, cash_pct')
        .eq('scheme_id', item.scheme_id)
        .order('month', { ascending: false })
        .limit(1)
      const row = cash?.[0]
      if (row && Number(row.cash_pct) >= item.alert_cash_threshold) {
        triggers.push({
          type: 'cash_threshold',
          period: row.month as string,
          headline: `Cash allocation reached ${Number(row.cash_pct).toFixed(2)}%`,
          body: `As of ${row.month}, ${scheme.scheme_name} held ${Number(row.cash_pct).toFixed(2)}% in cash, at or above your alert level of ${item.alert_cash_threshold}%.`,
        })
      }
    }

    // 2) Top-5 holding exit (compare latest two holdings months)
    if (item.alert_top_holding_exit) {
      const exit = await detectTopHoldingExit(sb, item.scheme_id)
      if (exit) {
        triggers.push({
          type: 'top_holding_exit',
          period: exit.month,
          headline: `A top holding exited the portfolio`,
          body: `${exit.names.join(', ')} ${exit.names.length > 1 ? 'were' : 'was'} among the top holdings as of ${exit.prevMonth} but ${exit.names.length > 1 ? 'are' : 'is'} no longer in ${scheme.scheme_name}'s portfolio as of ${exit.month}.`,
        })
      }
    }

    // 3) Manager change — requires manager data (not yet available). No-op.

    for (const t of triggers) {
      result.triggered++
      const email = await emailOf(wl.user_id)
      const detail = `${t.period}: ${t.headline}`

      // De-dupe: already alerted this type for this scheme+user for this period?
      const { data: existing } = await sb
        .from('alert_log')
        .select('id')
        .eq('user_id', wl.user_id)
        .eq('scheme_id', item.scheme_id)
        .eq('alert_type', t.type)
        .ilike('alert_detail', `%${t.period}%`)
        .limit(1)
      if (existing && existing.length > 0) {
        result.skippedDuplicate++
        result.details.push({ user: email ?? wl.user_id, scheme: scheme.scheme_name, type: t.type, headline: t.headline, sent: false })
        continue
      }

      let sent = false
      let errMsg: string | undefined
      if (!dryRun) {
        if (email) {
          const r = await sendEmail({
            to: email,
            subject: `FundLens: ${scheme.scheme_name} — ${t.headline}`,
            html: alertEmailHtml({ fundName: scheme.scheme_name, headline: t.headline, body: t.body }),
            text: t.body,
          })
          sent = r.ok
          errMsg = r.error
        } else {
          errMsg = 'no email on file'
        }
        await sb.from('alert_log').insert({
          user_id: wl.user_id,
          scheme_id: item.scheme_id,
          alert_type: t.type,
          alert_detail: detail,
        })
      }
      if (sent) result.sent++
      result.details.push({ user: email ?? wl.user_id, scheme: scheme.scheme_name, type: t.type, headline: t.headline, sent, error: errMsg })
    }
  }

  return result
}

async function detectTopHoldingExit(
  sb: SupabaseClient,
  schemeId: string,
): Promise<{ month: string; prevMonth: string; names: string[] } | null> {
  const { data: months } = await sb
    .from('cash_deployment')
    .select('month')
    .eq('scheme_id', schemeId)
    .order('month', { ascending: false })
    .limit(2)
  if (!months || months.length < 2) return null
  const [cur, prev] = [months[0].month as string, months[1].month as string]

  const top = async (month: string) =>
    (
      await sb
        .from('holdings')
        .select('stock_name, weight')
        .eq('scheme_id', schemeId)
        .eq('month', month)
        .order('weight', { ascending: false })
        .limit(5)
    ).data ?? []
  const curAll = (
    await sb.from('holdings').select('stock_name').eq('scheme_id', schemeId).eq('month', cur)
  ).data ?? []
  const curSet = new Set(curAll.map((r) => r.stock_name as string))
  const prevTop = await top(prev)
  const exited = prevTop
    .filter((h) => !curSet.has(h.stock_name as string))
    .map((h) => h.stock_name as string)
  return exited.length ? { month: cur, prevMonth: prev, names: exited } : null
}
