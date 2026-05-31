'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { X } from 'lucide-react'
import { formatNav, formatPercent } from '@/lib/utils/format'
import type { WatchlistEntry } from '@/lib/data/watchlist'

export function WatchlistCard({ entry }: { entry: WatchlistEntry }) {
  const router = useRouter()
  const [managerChange, setManagerChange] = useState(entry.alertManagerChange)
  const [topHoldingExit, setTopHoldingExit] = useState(entry.alertTopHoldingExit)
  const [cashThreshold, setCashThreshold] = useState(
    entry.alertCashThreshold != null ? String(entry.alertCashThreshold) : '',
  )
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState(false)

  async function patch(body: Record<string, unknown>) {
    setSaving(true)
    try {
      const res = await fetch(`/api/watchlist/${entry.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      toast.success('Alert settings saved')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    setRemoving(true)
    try {
      const res = await fetch(`/api/watchlist/${entry.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error((await res.json()).error)
      toast.success('Removed from watchlist')
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to remove')
      setRemoving(false)
    }
  }

  return (
    <Card className={removing ? 'opacity-50' : ''}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/funds/${entry.scheme.schemeCode}`} className="text-sm font-semibold hover:underline">
              {entry.scheme.schemeName}
            </Link>
            <p className="text-xs text-muted-foreground">{entry.scheme.amcName}</p>
          </div>
          <button onClick={remove} disabled={removing} className="rounded-full p-1 text-muted-foreground hover:bg-muted" aria-label="Remove">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span><span className="text-muted-foreground">NAV </span><span className="font-medium">{formatNav(entry.lastNav)}</span></span>
          <span>
            <span className="text-muted-foreground">1M </span>
            <span className={`font-medium ${(entry.return1m ?? 0) < 0 ? 'text-red-600' : 'text-green-600'}`}>
              {formatPercent(entry.return1m, true)}
            </span>
          </span>
          <Badge variant="outline" className="text-[10px]">{entry.scheme.subCategory}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 border-t pt-3">
        <p className="text-xs font-medium text-muted-foreground">Email alerts {saving && '· saving…'}</p>
        <div className="flex items-center justify-between">
          <Label htmlFor={`mgr-${entry.id}`} className="text-xs font-normal">Fund manager changes</Label>
          <Switch
            id={`mgr-${entry.id}`}
            checked={managerChange}
            onCheckedChange={(v) => { setManagerChange(v); patch({ alertManagerChange: v }) }}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor={`top-${entry.id}`} className="text-xs font-normal">A top-5 holding exits</Label>
          <Switch
            id={`top-${entry.id}`}
            checked={topHoldingExit}
            onCheckedChange={(v) => { setTopHoldingExit(v); patch({ alertTopHoldingExit: v }) }}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`cash-${entry.id}`} className="text-xs font-normal">Cash % crosses</Label>
          <div className="flex items-center gap-1">
            <Input
              id={`cash-${entry.id}`}
              type="number"
              min="0" max="100" step="1"
              value={cashThreshold}
              onChange={(e) => setCashThreshold(e.target.value)}
              onBlur={() => patch({ alertCashThreshold: cashThreshold === '' ? null : Number(cashThreshold) })}
              className="h-8 w-20 text-xs"
              placeholder="off"
            />
            <span className="text-xs text-muted-foreground">%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default WatchlistCard
