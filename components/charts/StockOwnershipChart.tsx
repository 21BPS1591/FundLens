'use client'

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { formatMonth, formatAum } from '@/lib/utils/format'

export function StockOwnershipChart({
  data,
}: {
  data: { month: string; totalValue: number; fundCount: number }[]
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis dataKey="month" tickFormatter={(m) => formatMonth(m as string)} tick={{ fontSize: 11 }} minTickGap={24} />
          <YAxis tick={{ fontSize: 11 }} width={64} tickFormatter={(v) => `₹${Math.round(Number(v)).toLocaleString('en-IN')}`} />
          <Tooltip labelFormatter={(m) => formatMonth(m as string)} formatter={(v) => [formatAum(Number(v)), 'MF ownership']} />
          <Line type="monotone" dataKey="totalValue" name="totalValue" stroke="#2563eb" dot={false} strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default StockOwnershipChart
