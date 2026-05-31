'use client'

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { formatMonth, formatPercent } from '@/lib/utils/format'
import type { CashDeployment } from '@/lib/types'

export function CashTrendChart({ data }: { data: CashDeployment[] }) {
  const rows = data.map((d) => ({
    month: d.month,
    Equity: d.equityPct,
    Debt: d.debtPct,
    Cash: d.cashPct,
    Other: d.otherPct,
  }))
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -4 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis dataKey="month" tickFormatter={(m) => formatMonth(m as string)} tick={{ fontSize: 11 }} minTickGap={24} />
          <YAxis tick={{ fontSize: 11 }} width={40} unit="%" />
          <Tooltip labelFormatter={(m) => formatMonth(m as string)} formatter={(v, n) => [formatPercent(Number(v)), n]} />
          <Legend />
          <Line type="monotone" dataKey="Equity" stroke="#2563eb" dot={false} strokeWidth={2} isAnimationActive={false} />
          <Line type="monotone" dataKey="Debt" stroke="#16a34a" dot={false} strokeWidth={2} isAnimationActive={false} />
          <Line type="monotone" dataKey="Cash" stroke="#ea580c" dot={false} strokeWidth={2} isAnimationActive={false} />
          <Line type="monotone" dataKey="Other" stroke="#94a3b8" dot={false} strokeWidth={1.5} strokeDasharray="4 3" isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default CashTrendChart
