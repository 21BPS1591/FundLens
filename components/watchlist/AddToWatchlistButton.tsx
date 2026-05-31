'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Star } from 'lucide-react'

export function AddToWatchlistButton({
  schemeCode,
  isLoggedIn,
  initialWatched,
}: {
  schemeCode: string
  isLoggedIn: boolean
  initialWatched: boolean
}) {
  const router = useRouter()
  const [watched, setWatched] = useState(initialWatched)
  const [loading, setLoading] = useState(false)
  const [itemId, setItemId] = useState<string | null>(null)

  if (!isLoggedIn) {
    return (
      <a
        href={`/login?next=/funds/${schemeCode}`}
        className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
      >
        <Star className="h-4 w-4" /> Sign in to track
      </a>
    )
  }

  async function toggle() {
    setLoading(true)
    try {
      if (!watched) {
        const res = await fetch('/api/watchlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ schemeCode }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        setItemId(data.item.id)
        setWatched(true)
        toast.success('Added to watchlist')
      } else {
        // Need the item id; if we don't have it (page load watched), refresh via list.
        let id = itemId
        if (!id) {
          const list = await (await fetch('/api/watchlist')).json()
          id = list.items?.find((i: { scheme: { schemeCode: string }; id: string }) => i.scheme.schemeCode === schemeCode)?.id ?? null
        }
        if (id) {
          const res = await fetch(`/api/watchlist/${id}`, { method: 'DELETE' })
          if (!res.ok) throw new Error((await res.json()).error)
        }
        setItemId(null)
        setWatched(false)
        toast.success('Removed from watchlist')
      }
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors disabled:opacity-50 ${
        watched ? 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950/30' : 'hover:bg-muted'
      }`}
    >
      <Star className={`h-4 w-4 ${watched ? 'fill-amber-500 text-amber-500' : ''}`} />
      {watched ? 'In watchlist' : 'Add to watchlist'}
    </button>
  )
}

export default AddToWatchlistButton
