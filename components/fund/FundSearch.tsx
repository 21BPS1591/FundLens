'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Input } from '@/components/ui/input'

/** Search box that syncs a `search` query param into the URL (debounced). */
export function FundSearch({ placeholder = 'Search by fund or AMC name…' }) {
  const router = useRouter()
  const params = useSearchParams()
  const [value, setValue] = useState(params.get('search') ?? '')
  const [, startTransition] = useTransition()

  function update(next: string) {
    setValue(next)
    const sp = new URLSearchParams(params.toString())
    if (next) sp.set('search', next)
    else sp.delete('search')
    sp.delete('offset')
    startTransition(() => {
      router.replace(`?${sp.toString()}`, { scroll: false })
    })
  }

  return (
    <Input
      value={value}
      onChange={(e) => update(e.target.value)}
      placeholder={placeholder}
      className="max-w-md"
      aria-label="Search funds"
    />
  )
}

export default FundSearch
