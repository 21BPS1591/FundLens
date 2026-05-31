'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { formatDate } from '@/lib/utils/format'

const COLORS = ['#2563eb', '#16a34a', '#ea580c', '#9333ea', '#0891b2']

/**
 * Overlays multiple indexed series (already rebased to 100) on one chart.
 * `data` rows are keyed by series name; `series` lists the keys to draw.
 */
export function MultiLineChart({
  data,
  series,
  height = 320,
}: {
  data: Record<string, number | string | null>[]
  series: string[]
  height?: number
}) {
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            dataKey="date"
            tickFormatter={(d) => formatDate(d as string)}
            minTickGap={48}
            tick={{ fontSize: 11 }}
          />
          <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} width={48} />
          <Tooltip labelFormatter={(d) => formatDate(d as string)} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {series.map((key, i) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              stroke={COLORS[i % COLORS.length]}
              dot={false}
              strokeWidth={2}
              isAnimationActive={false}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default MultiLineChart
