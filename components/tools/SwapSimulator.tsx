'use client'

import { useEffect, useState } from 'react'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MultiLineChart } from '@/components/charts/MultiLineChart'
import { formatCurrency, formatPercent, formatDate } from '@/lib/utils/format'
import type { SchemeListItem } from '@/lib/types'

interface SwapResult {
  fromName: string
  toName: string
  startDate: string
  fromValue: number
  toValue: number
  fromCAGR: number
  toCAGR: number
  difference: number
  chartData: { date: string; from: number; to: number }[]
}

export function SwapSimulator() {
  const [funds, setFunds] = useState<SchemeListItem[]>([])
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('100000')
  const [startDate, setStartDate] = useState('2021-01-01')
  const [result, setResult] = useState<SwapResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/funds?limit=100').then((r) => r.json()).then((d) => setFunds(d.funds ?? [])).catch(() => {})
  }, [])

  async function run() {
    if (!from || !to || from === to) {
      setError('Pick two different funds.')
      return
    }
    setLoading(true); setError(null); setResult(null)
    try {
      const res = await fetch('/api/tools/swap-simulator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromSchemeCode: from, toSchemeCode: to, amount: Number(amount), startDate }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResult(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed')
    } finally {
      setLoading(false)
    }
  }

  const chart = result?.chartData.map((p) => ({ date: p.date, [result.fromName]: p.from, [result.toName]: p.to })) ?? []

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="text-base">Compare two funds from a start date</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Fund A (from)</Label>
            <Select value={from} onValueChange={(v) => v && setFrom(v)}>
              <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>{funds.map((f) => <SelectItem key={f.schemeCode} value={f.schemeCode}>{f.schemeName}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Fund B (to)</Label>
            <Select value={to} onValueChange={(v) => v && setTo(v)}>
              <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>{funds.map((f) => <SelectItem key={f.schemeCode} value={f.schemeCode}>{f.schemeName}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Amount (₹)</Label>
            <Input type="number" min="1000" step="10000" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Start date</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <button onClick={run} disabled={loading} className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
              {loading ? 'Simulating…' : 'Simulate'}
            </button>
          </div>
        </CardContent>
      </Card>

      {error && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/20">{error}</p>}

      {result && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Metric label={`${short(result.fromName)} value`} value={formatCurrency(result.fromValue)} sub={`CAGR ${formatPercent(result.fromCAGR)}`} />
            <Metric label={`${short(result.toName)} value`} value={formatCurrency(result.toValue)} sub={`CAGR ${formatPercent(result.toCAGR)}`} accent />
            <Metric label="Difference" value={formatCurrency(result.difference)} sub={result.difference >= 0 ? 'Fund B ahead' : 'Fund A ahead'} accent={result.difference >= 0} />
          </div>
          <Card>
            <CardHeader><CardTitle className="text-base">Value of {formatCurrency(Number(amount))} from {formatDate(result.startDate)}</CardTitle></CardHeader>
            <CardContent>
              <MultiLineChart data={chart} series={[result.fromName, result.toName]} />
            </CardContent>
          </Card>
          <p className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
            Factual historical comparison only — not a recommendation. Past performance does not
            indicate future results.
          </p>
        </>
      )}
    </div>
  )
}

function short(name: string) { return name.replace(/ - Direct.*$/, '').replace(/ Fund$/, '') }

function Metric({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${accent ? 'text-primary' : ''}`}>{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </div>
  )
}

export default SwapSimulator
