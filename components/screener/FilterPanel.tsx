'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const CATEGORIES = ['Equity', 'Debt', 'Hybrid', 'Solution-Oriented']
const SUB_CATEGORIES = [
  'Large Cap Fund', 'Flexi Cap Fund', 'Mid Cap Fund', 'Small Cap Fund',
  'Index Fund', 'ELSS', 'Liquid Fund',
]
const FUND_TYPES = ['Active', 'Index', 'ETF']
const RISK_LEVELS = ['Low', 'Moderate', 'High', 'Very High']
const PLAN_TYPES = ['Direct', 'Regular']
const SORTS = [
  { value: 'aum', label: 'AUM' },
  { value: 'expense_ratio', label: 'Expense ratio' },
  { value: 'returns_1y', label: '1Y return' },
  { value: 'returns_3y', label: '3Y return' },
]

const ANY = '__any__'

export function FilterPanel() {
  const router = useRouter()
  const params = useSearchParams()

  function set(key: string, value: string | null | undefined) {
    const sp = new URLSearchParams(params.toString())
    if (value && value !== ANY) sp.set(key, value)
    else sp.delete(key)
    router.replace(`?${sp.toString()}`, { scroll: false })
  }

  const val = (key: string) => params.get(key) ?? ANY

  function Dropdown({
    label,
    paramKey,
    options,
  }: {
    label: string
    paramKey: string
    options: { value: string; label: string }[] | string[]
  }) {
    const opts = options.map((o) =>
      typeof o === 'string' ? { value: o, label: o } : o,
    )
    return (
      <div className="space-y-1.5">
        <Label className="text-xs">{label}</Label>
        <Select value={val(paramKey)} onValueChange={(v) => set(paramKey, v)}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Any" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any</SelectItem>
            {opts.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    )
  }

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <Dropdown label="Category" paramKey="category" options={CATEGORIES} />
      <Dropdown label="Sub-category" paramKey="sub_category" options={SUB_CATEGORIES} />
      <Dropdown label="Fund type" paramKey="fund_type" options={FUND_TYPES} />
      <Dropdown label="Risk level" paramKey="risk_level" options={RISK_LEVELS} />
      <Dropdown label="Plan type" paramKey="plan_type" options={PLAN_TYPES} />

      <div className="space-y-1.5">
        <Label className="text-xs">Max expense ratio (%)</Label>
        <Input
          type="number"
          step="0.05"
          min="0"
          defaultValue={params.get('expense_ratio_max') ?? ''}
          onBlur={(e) => set('expense_ratio_max', e.target.value || undefined)}
          placeholder="e.g. 1.0"
          className="h-9"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">Min AUM (₹ Cr)</Label>
        <Input
          type="number"
          step="100"
          min="0"
          defaultValue={params.get('aum_min') ?? ''}
          onBlur={(e) => set('aum_min', e.target.value || undefined)}
          placeholder="e.g. 1000"
          className="h-9"
        />
      </div>

      <Dropdown label="Sort by" paramKey="sort_by" options={SORTS} />

      <button
        onClick={() => router.replace('/screener', { scroll: false })}
        className="w-full rounded-md border py-2 text-sm hover:bg-muted"
      >
        Reset filters
      </button>
    </div>
  )
}

export default FilterPanel
