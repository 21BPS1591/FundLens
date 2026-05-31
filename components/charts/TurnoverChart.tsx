'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { formatMonth, formatPercent } from '@/lib/utils/format'

export function TurnoverChart({ data }: { data: { month: string; turnover: number }[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
          <XAxis dataKey="month" tickFormatter={(m) => formatMonth(m as string)} tick={{ fontSize: 11 }} minTickGap={20} />
          <YAxis tick={{ fontSize: 11 }} width={40} unit="%" />
          <Tooltip labelFormatter={(m) => formatMonth(m as string)} formatter={(v) => [formatPercent(Number(v)), 'Turnover']} />
          <Bar dataKey="turnover" fill="#9333ea" radius={[3, 3, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default TurnoverChart
