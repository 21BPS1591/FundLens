'use client'

import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis,
} from 'recharts'
import { formatAum, formatPercent, formatMonth } from '@/lib/utils/format'

export function AumPerformanceChart({
  points,
}: {
  points: { month: string; aum: number; return1y: number }[]
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            type="number" dataKey="aum" name="AUM" tick={{ fontSize: 11 }}
            tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k Cr`} domain={['auto', 'auto']}
          />
          <YAxis type="number" dataKey="return1y" name="1Y return" tick={{ fontSize: 11 }} unit="%" width={44} domain={['auto', 'auto']} />
          <ZAxis range={[60, 60]} />
          <Tooltip
            cursor={{ strokeDasharray: '3 3' }}
            formatter={(v, n) => (n === 'AUM' ? formatAum(Number(v)) : formatPercent(Number(v)))}
            labelFormatter={() => ''}
            content={({ payload }) => {
              const p = payload?.[0]?.payload as { month: string; aum: number; return1y: number } | undefined
              if (!p) return null
              return (
                <div className="rounded-md border bg-background p-2 text-xs shadow">
                  <div className="font-medium">{formatMonth(p.month)}</div>
                  <div>AUM: {formatAum(p.aum)}</div>
                  <div>1Y return: {formatPercent(p.return1y)}</div>
                </div>
              )
            }}
          />
          <Scatter data={points} fill="#2563eb" isAnimationActive={false} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}

export default AumPerformanceChart
