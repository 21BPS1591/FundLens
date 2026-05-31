'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'
import { formatPercent } from '@/lib/utils/format'

const COLORS = [
  '#2563eb', '#16a34a', '#ea580c', '#9333ea', '#0891b2',
  '#ca8a04', '#dc2626', '#4f46e5', '#059669', '#db2777',
]

export function SectorDonut({
  data,
}: {
  data: { sector: string; weight: number }[]
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="weight"
            nameKey="sector"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={1}
            isAnimationActive={false}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => formatPercent(Number(v))} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

export default SectorDonut
