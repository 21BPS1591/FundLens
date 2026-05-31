'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { X } from 'lucide-react'
import type { SchemeListItem } from '@/lib/types'

/**
 * Lets the user pick up to `max` funds. Selection is encoded into the `codes`
 * URL param (comma-separated scheme codes) so the server page can render
 * results. Fetches the fund universe once from /api/funds.
 */
export function FundPicker({ max = 4, min = 2 }: { max?: number; min?: number }) {
  const router = useRouter()
  const params = useSearchParams()
  const [universe, setUniverse] = useState<SchemeListItem[]>([])

  const selected = (params.get('codes') ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)

  useEffect(() => {
    let active = true
    fetch('/api/funds?limit=100')
      .then((r) => r.json())
      .then((d) => {
        if (active) setUniverse(d.funds ?? [])
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  function commit(codes: string[]) {
    const sp = new URLSearchParams(params.toString())
    if (codes.length) sp.set('codes', codes.join(','))
    else sp.delete('codes')
    router.replace(`?${sp.toString()}`, { scroll: false })
  }

  function add(code: string) {
    if (selected.includes(code) || selected.length >= max) return
    commit([...selected, code])
  }
  function remove(code: string) {
    commit(selected.filter((c) => c !== code))
  }

  const nameOf = (code: string) =>
    universe.find((u) => u.schemeCode === code)?.schemeName ?? code
  const available = universe.filter((u) => !selected.includes(u.schemeCode))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {selected.map((code) => (
          <Badge key={code} variant="secondary" className="gap-1 py-1 pl-2.5 pr-1">
            <span className="max-w-[220px] truncate">{nameOf(code)}</span>
            <button
              onClick={() => remove(code)}
              className="rounded-full p-0.5 hover:bg-background/50"
              aria-label={`Remove ${nameOf(code)}`}
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
        {selected.length === 0 && (
          <span className="text-sm text-muted-foreground">No funds selected yet.</span>
        )}
      </div>

      {selected.length < max && (
        <Select value="" onValueChange={(v) => v && add(v)}>
          <SelectTrigger className="max-w-md">
            <SelectValue placeholder={`Add a fund (${selected.length}/${max})`} />
          </SelectTrigger>
          <SelectContent>
            {available.map((u) => (
              <SelectItem key={u.schemeCode} value={u.schemeCode}>
                {u.schemeName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {selected.length < min && (
        <p className="text-xs text-muted-foreground">
          Select at least {min} funds to see results.
        </p>
      )}
    </div>
  )
}

export default FundPicker
