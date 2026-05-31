'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { X } from 'lucide-react'
import type { Manager } from '@/lib/types'

export function ManagerPicker({ max = 3, min = 2 }: { max?: number; min?: number }) {
  const router = useRouter()
  const params = useSearchParams()
  const [managers, setManagers] = useState<Manager[]>([])

  const selected = (params.get('ids') ?? '').split(',').map((c) => c.trim()).filter(Boolean)

  useEffect(() => {
    fetch('/api/managers?limit=300').then((r) => r.json()).then((d) => setManagers(d.managers ?? [])).catch(() => {})
  }, [])

  function commit(ids: string[]) {
    const sp = new URLSearchParams(params.toString())
    if (ids.length) sp.set('ids', ids.join(','))
    else sp.delete('ids')
    router.replace(`?${sp.toString()}`, { scroll: false })
  }
  const nameOf = (id: string) => managers.find((m) => m.id === id)?.name ?? id
  const available = managers.filter((m) => !selected.includes(m.id))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {selected.map((id) => (
          <Badge key={id} variant="secondary" className="gap-1 py-1 pl-2.5 pr-1">
            <span className="max-w-[200px] truncate">{nameOf(id)}</span>
            <button onClick={() => commit(selected.filter((x) => x !== id))} className="rounded-full p-0.5 hover:bg-background/50" aria-label="Remove">
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
        {selected.length === 0 && <span className="text-sm text-muted-foreground">No managers selected yet.</span>}
      </div>
      {selected.length < max && (
        <Select value="" onValueChange={(v) => v && !selected.includes(v) && commit([...selected, v])}>
          <SelectTrigger className="max-w-md"><SelectValue placeholder={`Add a manager (${selected.length}/${max})`} /></SelectTrigger>
          <SelectContent>
            {available.map((m) => <SelectItem key={m.id} value={m.id}>{m.name} ({m.currentSchemes.length})</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      {selected.length < min && <p className="text-xs text-muted-foreground">Select at least {min} managers to compare.</p>}
    </div>
  )
}

export default ManagerPicker
