'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { formatMonth, formatPercent } from '@/lib/utils/format'

export function MarketCapChart({
  data,
}: {
  data: { month: string; large: number; mid: number; small: number; other: number }[]
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
          <XAxis dataKey="month" tickFormatter={(m) => formatMonth(m as string)} tick={{ fontSize: 11 }} minTickGap={20} />
          <YAxis tick={{ fontSize: 11 }} width={40} unit="%" />
          <Tooltip labelFormatter={(m) => formatMonth(m as string)} formatter={(v, n) => [formatPercent(Number(v)), n]} />
          <Legend />
          <Bar dataKey="large" name="Large" stackId="a" fill="#2563eb" isAnimationActive={false} />
          <Bar dataKey="mid" name="Mid" stackId="a" fill="#16a34a" isAnimationActive={false} />
          <Bar dataKey="small" name="Small" stackId="a" fill="#ea580c" isAnimationActive={false} />
          <Bar dataKey="other" name="Other" stackId="a" fill="#94a3b8" radius={[3, 3, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default MarketCapChart
