'use client'

import { useEffect, useState } from 'react'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { formatCurrency, formatPercent, formatDate } from '@/lib/utils/format'
import type { SchemeListItem } from '@/lib/types'

interface SIPResponse {
  xirr: number
  totalInvested: number
  currentValue: number
  absoluteReturn: number
  lumpSumEquivalentCAGR: number
  startDate: string
  chartData: { date: string; invested: number; value: number }[]
}

export function SIPCalculator() {
  const [funds, setFunds] = useState<SchemeListItem[]>([])
  const [schemeCode, setSchemeCode] = useState('')
  const [monthlyAmount, setMonthlyAmount] = useState('10000')
  const [years, setYears] = useState('5')
  const [result, setResult] = useState<SIPResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/funds?limit=100')
      .then((r) => r.json())
      .then((d) => setFunds(d.funds ?? []))
      .catch(() => {})
  }, [])

  async function calculate() {
    if (!schemeCode) {
      setError('Please select a fund.')
      return
    }
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await fetch('/api/tools/sip-returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schemeCode,
          monthlyAmount: Number(monthlyAmount),
          years: Number(years),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Calculation failed')
      setResult(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Calculation failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">SIP Inputs</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-3">
            <Label className="text-xs">Fund</Label>
            <Select value={schemeCode} onValueChange={(v) => v && setSchemeCode(v)}>
              <SelectTrigger><SelectValue placeholder="Select a fund…" /></SelectTrigger>
              <SelectContent>
                {funds.map((f) => (
                  <SelectItem key={f.schemeCode} value={f.schemeCode}>{f.schemeName}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Monthly SIP (₹)</Label>
            <Input type="number" min="500" step="500" value={monthlyAmount}
              onChange={(e) => setMonthlyAmount(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Duration (years)</Label>
            <Input type="number" min="1" max="20" value={years}
              onChange={(e) => setYears(e.target.value)} />
          </div>
          <div className="flex items-end">
            <button onClick={calculate} disabled={loading}
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
              {loading ? 'Calculating…' : 'Calculate'}
            </button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/20">
          {error}
        </p>
      )}

      {result && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric label="Total invested" value={formatCurrency(result.totalInvested)} />
            <Metric label="Current value" value={formatCurrency(result.currentValue)} accent />
            <Metric label="XIRR" value={formatPercent(result.xirr, true)} accent />
            <Metric label="Absolute return" value={formatPercent(result.absoluteReturn, true)} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Invested vs Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={result.chartData} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="date" tickFormatter={(d) => formatDate(d as string)} minTickGap={48} tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={64} tickFormatter={(v) => `₹${(Number(v) / 100000).toFixed(1)}L`} />
                    <Tooltip labelFormatter={(d) => formatDate(d as string)} formatter={(v) => formatCurrency(Number(v))} />
                    <Legend />
                    <Area type="monotone" dataKey="invested" name="Invested" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.25} isAnimationActive={false} />
                    <Area type="monotone" dataKey="value" name="Value" stroke="#2563eb" fill="#2563eb" fillOpacity={0.2} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <p className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
            XIRR is the correct metric for SIP investments. Simple CAGR assumes a lump sum and
            overstates SIP returns. For reference, a one-time lump sum of the same total invested
            on {formatDate(result.startDate)} would have grown at a CAGR of{' '}
            {formatPercent(result.lumpSumEquivalentCAGR)}.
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

export default SIPCalculator
