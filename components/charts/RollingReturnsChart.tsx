'use client'

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts'
import { formatDate, formatPercent } from '@/lib/utils/format'

export function RollingReturnsChart({
  data,
  showBenchmark = false,
}: {
  data: { date: string; return: number; benchmarkReturn: number | null }[]
  showBenchmark?: boolean
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -4 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis dataKey="date" tickFormatter={(d) => formatDate(d as string)} minTickGap={48} tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} width={48} unit="%" />
          <Tooltip
            labelFormatter={(d) => formatDate(d as string)}
            formatter={(v, name) => [formatPercent(Number(v)), name]}
          />
          <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="2 2" />
          <Legend />
          <Line type="monotone" dataKey="return" name="Fund" stroke="#2563eb" dot={false} strokeWidth={2} isAnimationActive={false} />
          {showBenchmark && (
            <Line type="monotone" dataKey="benchmarkReturn" name="Benchmark" stroke="#94a3b8" dot={false} strokeWidth={1.5} strokeDasharray="4 3" isAnimationActive={false} connectNulls />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default RollingReturnsChart
