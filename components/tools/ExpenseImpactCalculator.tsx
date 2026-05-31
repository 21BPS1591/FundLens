'use client'

import { useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { formatCurrency, formatPercent } from '@/lib/utils/format'

/**
 * Compares the final value of two funds with identical gross return but
 * different expense ratios. Classic case: Regular (1.8%) vs Direct (0.4%).
 */
export function ExpenseImpactCalculator() {
  const [amount, setAmount] = useState('100000')
  const [years, setYears] = useState('15')
  const [grossReturn, setGrossReturn] = useState('12')
  const [expenseA, setExpenseA] = useState('1.8')
  const [expenseB, setExpenseB] = useState('0.4')

  const { chart, finalA, finalB, diff } = useMemo(() => {
    const P = Number(amount) || 0
    const Y = Math.max(0, Number(years) || 0)
    const g = (Number(grossReturn) || 0) / 100
    const netA = g - (Number(expenseA) || 0) / 100
    const netB = g - (Number(expenseB) || 0) / 100
    const data: { year: number; 'Higher expense': number; 'Lower expense': number }[] = []
    for (let y = 0; y <= Y; y++) {
      data.push({
        year: y,
        'Higher expense': Math.round(P * Math.pow(1 + netA, y)),
        'Lower expense': Math.round(P * Math.pow(1 + netB, y)),
      })
    }
    const fA = P * Math.pow(1 + netA, Y)
    const fB = P * Math.pow(1 + netB, Y)
    return { chart: data, finalA: fA, finalB: fB, diff: fB - fA }
  }, [amount, years, grossReturn, expenseA, expenseB])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="text-base">Inputs</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <Field label="Investment (₹)" value={amount} onChange={setAmount} step="10000" />
          <Field label="Horizon (years)" value={years} onChange={setYears} step="1" />
          <Field label="Gross return (%)" value={grossReturn} onChange={setGrossReturn} step="0.5" />
          <Field label="Expense A (%)" value={expenseA} onChange={setExpenseA} step="0.1" />
          <Field label="Expense B (%)" value={expenseB} onChange={setExpenseB} step="0.1" />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Metric label={`Fund A (${expenseA}% expense)`} value={formatCurrency(finalA)} />
        <Metric label={`Fund B (${expenseB}% expense)`} value={formatCurrency(finalB)} accent />
        <Metric label="You keep extra" value={formatCurrency(diff)} accent />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Compound growth divergence</CardTitle></CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} unit="y" />
                <YAxis tick={{ fontSize: 11 }} width={64} tickFormatter={(v) => `₹${(Number(v) / 100000).toFixed(1)}L`} />
                <Tooltip formatter={(v) => formatCurrency(Number(v))} labelFormatter={(l) => `Year ${l}`} />
                <Legend />
                <Line type="monotone" dataKey="Lower expense" stroke="#16a34a" dot={false} strokeWidth={2} isAnimationActive={false} />
                <Line type="monotone" dataKey="Higher expense" stroke="#dc2626" dot={false} strokeWidth={2} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <p className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
        Assuming the same gross return, the lower expense ratio leaves you with{' '}
        <span className="font-semibold text-foreground">{formatCurrency(diff)}</span> more over{' '}
        {years} years — a {formatPercent(finalA > 0 ? (diff / finalA) * 100 : 0)} difference.
        The most common real-world case is a Regular plan (≈1.8%) versus its Direct plan (≈0.4%).
      </p>
    </div>
  )
}

function Field({ label, value, onChange, step }: { label: string; value: string; onChange: (v: string) => void; step: string }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Input type="number" value={value} step={step} onChange={(e) => onChange(e.target.value)} />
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

export default ExpenseImpactCalculator
