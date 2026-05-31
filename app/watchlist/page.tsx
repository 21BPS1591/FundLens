import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getWatchlist } from '@/lib/data/watchlist'
import { WatchlistCard } from '@/components/watchlist/WatchlistCard'
import { Disclaimer } from '@/components/shared/Disclaimer'

export const metadata = { title: 'Watchlist — FundLens' }
export const dynamic = 'force-dynamic'

export default async function WatchlistPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/watchlist')

  const entries = await getWatchlist()

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">My Watchlist</h1>
        <p className="text-sm text-muted-foreground">
          Track funds and get email alerts on notable changes. Signed in as {user.email}.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-lg border py-16 text-center">
          <p className="text-muted-foreground">Your watchlist is empty.</p>
          <Link href="/funds" className="mt-3 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Browse funds
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {entries.map((e) => (
            <WatchlistCard key={e.id} entry={e} />
          ))}
        </div>
      )}

      <Disclaimer />
    </div>
  )
}
