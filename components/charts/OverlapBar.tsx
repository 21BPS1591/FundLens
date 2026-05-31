'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { formatPercent } from '@/lib/utils/format'

/** Horizontal bar chart of pairwise overlap %, colour-coded by severity. */
export function OverlapBar({
  data,
}: {
  data: { label: string; overlapPct: number }[]
}) {
  const colorFor = (v: number) =>
    v > 50 ? '#dc2626' : v >= 30 ? '#ca8a04' : '#16a34a'

  return (
    <div className="w-full" style={{ height: Math.max(120, data.length * 48) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={data}
          margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-muted" />
          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
          <YAxis
            type="category"
            dataKey="label"
            width={160}
            tick={{ fontSize: 11 }}
          />
          <Tooltip formatter={(v) => formatPercent(Number(v))} />
          <Bar dataKey="overlapPct" radius={[0, 4, 4, 0]} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell key={i} fill={colorFor(d.overlapPct)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default OverlapBar
