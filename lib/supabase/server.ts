// Server Supabase clients. Use in server components, API routes, and actions.
import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

/**
 * Request-scoped server client using the anon key + the user's session cookies.
 * Respects Row Level Security. Use for anything tied to the logged-in user.
 */
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // Called from a Server Component — middleware refreshes the session.
          }
        },
      },
    },
  )
}

/**
 * Service-role client (bypasses RLS). SERVER ONLY — never import into client
 * code. Use for public read APIs over shared fund data and pipeline writes.
 *
 * Uses @supabase/supabase-js directly rather than @supabase/ssr: there is no
 * session/cookie involvement, and supabase-js correctly handles the modern
 * `sb_secret_…` API key format (ssr 0.10.x mis-sends it as a JWT bearer, which
 * PostgREST rejects → silent fallback to the anon role).
 */
export function createServiceClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
}
