'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine,
} from 'recharts'
import { formatAum } from '@/lib/utils/format'

/** Horizontal bar of net inflow (+) / outflow (−) by category, ₹ crore. */
export function CategoryFlowChart({
  data,
}: {
  data: { category: string; netFlow: number }[]
}) {
  return (
    <div className="w-full" style={{ height: Math.max(160, data.length * 30) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart layout="vertical" data={data} margin={{ top: 4, right: 40, bottom: 4, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-muted" />
          <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
          <YAxis type="category" dataKey="category" width={150} tick={{ fontSize: 11 }} />
          <ReferenceLine x={0} stroke="#94a3b8" />
          <Tooltip formatter={(v) => [formatAum(Number(v)), 'Net flow']} />
          <Bar dataKey="netFlow" radius={[0, 3, 3, 0]} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.netFlow >= 0 ? '#16a34a' : '#dc2626'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default CategoryFlowChart
