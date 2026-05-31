// ============================================================
// Watchlist data access.
// User-owned rows go through the request-scoped (RLS-enforced) client; scheme
// enrichment uses the service client. Every function is scoped to the signed-in
// user — callers must be in an authenticated request context.
// ============================================================

import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { getScheme, getNavHistory } from '@/lib/data/funds'
import { calculatePeriodReturn } from '@/lib/utils/returns'
import type { Scheme } from '@/lib/types'

export interface WatchlistEntry {
  id: string
  scheme: Scheme
  alertManagerChange: boolean
  alertCashThreshold: number | null
  alertTopHoldingExit: boolean
  addedAt: string
  lastNav: number | null
  return1m: number | null
}

async function requireUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  return { supabase, user }
}

/** Get (or lazily create) the signed-in user's default watchlist id. */
async function getOrCreateWatchlistId(): Promise<string> {
  const { supabase, user } = await requireUser()
  const { data: existing } = await supabase
    .from('watchlists')
    .select('id')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle()
  if (existing?.id) return existing.id as string

  const { data: created, error } = await supabase
    .from('watchlists')
    .insert({ user_id: user.id, name: 'My Watchlist' })
    .select('id')
    .single()
  if (error) throw new Error(error.message)
  return created!.id as string
}

export async function getWatchlist(): Promise<WatchlistEntry[]> {
  const { supabase } = await requireUser()
  const { data: items, error } = await supabase
    .from('watchlist_items')
    .select('id, scheme_id, alert_manager_change, alert_cash_threshold, alert_top_holding_exit, added_at')
    .order('added_at', { ascending: false })
  if (error) throw new Error(error.message)
  if (!items || items.length === 0) return []

  // Enrich each item with scheme + last NAV + 1M return (service client).
  const entries = await Promise.all(
    items.map(async (it) => {
      const scheme = await schemeById(it.scheme_id as string)
      if (!scheme) return null
      const nav = await getNavHistory(scheme.schemeCode, 'max')
      const lastNav = nav.length ? nav[nav.length - 1].nav : null
      const return1m = calculatePeriodReturn(nav, '1m')
      return {
        id: it.id as string,
        scheme,
        alertManagerChange: Boolean(it.alert_manager_change),
        alertCashThreshold: it.alert_cash_threshold as number | null,
        alertTopHoldingExit: Boolean(it.alert_top_holding_exit),
        addedAt: it.added_at as string,
        lastNav,
        return1m,
      } satisfies WatchlistEntry
    }),
  )
  return entries.filter((e): e is WatchlistEntry => e !== null)
}

export async function addToWatchlist(input: {
  schemeCode: string
  alertManagerChange?: boolean
  alertCashThreshold?: number | null
  alertTopHoldingExit?: boolean
}): Promise<{ id: string }> {
  const scheme = await getScheme(input.schemeCode)
  if (!scheme) throw new Error('Fund not found')

  const watchlistId = await getOrCreateWatchlistId()
  const { supabase } = await requireUser()
  const { data, error } = await supabase
    .from('watchlist_items')
    .upsert(
      {
        watchlist_id: watchlistId,
        scheme_id: scheme.id,
        alert_manager_change: input.alertManagerChange ?? false,
        alert_cash_threshold: input.alertCashThreshold ?? null,
        alert_top_holding_exit: input.alertTopHoldingExit ?? false,
      },
      { onConflict: 'watchlist_id,scheme_id' },
    )
    .select('id')
    .single()
  if (error) throw new Error(error.message)
  return { id: data!.id as string }
}

export async function updateWatchlistItem(
  itemId: string,
  patch: {
    alertManagerChange?: boolean
    alertCashThreshold?: number | null
    alertTopHoldingExit?: boolean
  },
): Promise<void> {
  const { supabase } = await requireUser()
  const update: Record<string, unknown> = {}
  if (patch.alertManagerChange !== undefined) update.alert_manager_change = patch.alertManagerChange
  if (patch.alertCashThreshold !== undefined) update.alert_cash_threshold = patch.alertCashThreshold
  if (patch.alertTopHoldingExit !== undefined) update.alert_top_holding_exit = patch.alertTopHoldingExit
  const { error } = await supabase.from('watchlist_items').update(update).eq('id', itemId)
  if (error) throw new Error(error.message)
}

export async function removeWatchlistItem(itemId: string): Promise<void> {
  const { supabase } = await requireUser()
  const { error } = await supabase.from('watchlist_items').delete().eq('id', itemId)
  if (error) throw new Error(error.message)
}

/** Whether the signed-in user already watches a given scheme. */
export async function isWatched(schemeCode: string): Promise<boolean> {
  try {
    const scheme = await getScheme(schemeCode)
    if (!scheme) return false
    const { supabase } = await requireUser()
    const { data } = await supabase
      .from('watchlist_items')
      .select('id')
      .eq('scheme_id', scheme.id)
      .limit(1)
      .maybeSingle()
    return Boolean(data)
  } catch {
    return false
  }
}

// --- helpers ---------------------------------------------------------------

import { createServiceClient } from '@/lib/supabase/server'

async function schemeById(schemeId: string): Promise<Scheme | null> {
  const { data } = await createServiceClient()
    .from('schemes')
    .select('scheme_code')
    .eq('id', schemeId)
    .maybeSingle()
  if (!data?.scheme_code) return null
  return getScheme(String(data.scheme_code))
}
