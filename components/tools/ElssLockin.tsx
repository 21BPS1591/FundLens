'use client'

import { useEffect, useState } from 'react'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { formatCurrency, formatDate, formatNav } from '@/lib/utils/format'
import type { SchemeListItem } from '@/lib/types'

interface Installment {
  purchaseDate: string
  purchaseNav: number
  units: number
  unlockDate: string
  isLocked: boolean
  currentValue: number
}
interface Result {
  schemeName: string
  totalInvested: number
  currentValue: number
  lockedValue: number
  unlockedValue: number
  asOf: string
  installments: Installment[]
}

export function ElssLockin() {
  const [funds, setFunds] = useState<SchemeListItem[]>([])
  const [schemeCode, setSchemeCode] = useState('')
  const [monthlyAmount, setMonthlyAmount] = useState('12500')
  const [startDate, setStartDate] = useState('2023-04-01')
  const [months, setMonths] = useState('12')
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/funds?sub_category=ELSS&limit=100')
      .then((r) => r.json())
      .then((d) => {
        const elss = (d.funds ?? []).filter((f: SchemeListItem) => /elss|tax saver/i.test(f.schemeName) || /elss/i.test(f.subCategory))
        setFunds(elss.length ? elss : d.funds ?? [])
      })
      .catch(() => {})
  }, [])

  // Fallback: load all funds and filter to ELSS/tax-saver by name.
  useEffect(() => {
    if (funds.length === 0) {
      fetch('/api/funds?limit=100').then((r) => r.json()).then((d) => {
        setFunds((d.funds ?? []).filter((f: SchemeListItem) => /elss|tax saver/i.test(f.schemeName)))
      }).catch(() => {})
    }
  }, [funds.length])

  async function run() {
    if (!schemeCode) { setError('Select an ELSS fund.'); return }
    setLoading(true); setError(null); setResult(null)
    try {
      const res = await fetch('/api/tools/elss-lockin', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schemeCode, monthlyAmount: Number(monthlyAmount), startDate, months: Number(months) }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResult(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="text-base">ELSS SIP details</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
            <Label className="text-xs">ELSS Fund</Label>
            <Select value={schemeCode} onValueChange={(v) => v && setSchemeCode(v)}>
              <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>{funds.map((f) => <SelectItem key={f.schemeCode} value={f.schemeCode}>{f.schemeName.replace(/ - Direct.*$/, '')}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label className="text-xs">Monthly (₹)</Label><Input type="number" value={monthlyAmount} onChange={(e) => setMonthlyAmount(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Start date</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Installments</Label><Input type="number" value={months} onChange={(e) => setMonths(e.target.value)} /></div>
          <div className="sm:col-span-2 lg:col-span-4">
            <button onClick={run} disabled={loading} className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">{loading ? 'Calculating…' : 'Calculate lock-in'}</button>
          </div>
        </CardContent>
      </Card>

      {error && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/20">{error}</p>}

      {result && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric label="Invested" value={formatCurrency(result.totalInvested)} />
            <Metric label="Current value" value={formatCurrency(result.currentValue)} accent />
            <Metric label="Still locked" value={formatCurrency(result.lockedValue)} />
            <Metric label="Unlocked" value={formatCurrency(result.unlockedValue)} accent />
          </div>
          <Card className="overflow-x-auto">
            <CardHeader><CardTitle className="text-base">Per-installment lock-in (as of {formatDate(result.asOf)})</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Purchase</TableHead>
                    <TableHead className="text-right">NAV</TableHead>
                    <TableHead className="text-right">Units</TableHead>
                    <TableHead>Unlocks</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.installments.map((x) => (
                    <TableRow key={x.purchaseDate}>
                      <TableCell>{formatDate(x.purchaseDate)}</TableCell>
                      <TableCell className="text-right">{formatNav(x.purchaseNav)}</TableCell>
                      <TableCell className="text-right">{x.units.toFixed(3)}</TableCell>
                      <TableCell>{formatDate(x.unlockDate)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={x.isLocked ? 'text-amber-600' : 'text-green-600'}>
                          {x.isLocked ? 'Locked' : 'Unlocked'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatCurrency(x.currentValue)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <p className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
            Each ELSS SIP installment is locked for 3 years from its own purchase date. This shows
            which installments are still locked. Informational only.
          </p>
        </>
      )}
    </div>
  )
}

function Metric({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${accent ? 'text-primary' : ''}`}>{value}</p>
    </div>
  )
}

export default ElssLockin
