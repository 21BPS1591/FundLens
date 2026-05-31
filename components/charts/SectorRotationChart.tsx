'use client'

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { formatMonth, formatPercent } from '@/lib/utils/format'

const COLORS = [
  '#2563eb', '#16a34a', '#ea580c', '#9333ea', '#0891b2',
  '#ca8a04', '#dc2626', '#4f46e5', '#94a3b8',
]

export function SectorRotationChart({
  sectors,
  data,
}: {
  sectors: string[]
  data: Record<string, number | string>[]
}) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -4 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis dataKey="month" tickFormatter={(m) => formatMonth(m as string)} tick={{ fontSize: 11 }} minTickGap={24} />
          <YAxis tick={{ fontSize: 11 }} width={40} unit="%" />
          <Tooltip labelFormatter={(m) => formatMonth(m as string)} formatter={(v, n) => [formatPercent(Number(v)), n]} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {sectors.map((s, i) => (
            <Area
              key={s}
              type="monotone"
              dataKey={s}
              stackId="1"
              stroke={COLORS[i % COLORS.length]}
              fill={COLORS[i % COLORS.length]}
              fillOpacity={0.7}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export default SectorRotationChart
