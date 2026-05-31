'use client'

import { useMemo, useState } from 'react'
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
import { formatDate, formatNav } from '@/lib/utils/format'

export interface NavChartPoint {
  date: string
  nav: number
  benchmark?: number | null
}

const PERIODS: { key: string; label: string; days: number | null }[] = [
  { key: '1y', label: '1Y', days: 365 },
  { key: '3y', label: '3Y', days: 1095 },
  { key: '5y', label: '5Y', days: 1825 },
  { key: 'max', label: 'Max', days: null },
]

const MS_PER_DAY = 86_400_000

/**
 * NAV line chart with a benchmark overlay and a period selector.
 * Both series are rebased to 100 at the start of the selected window so the
 * fund and its benchmark are visually comparable.
 */
export function NavChart({
  data,
  benchmarkName = 'Benchmark',
  showBenchmark = true,
}: {
  data: NavChartPoint[]
  benchmarkName?: string
  showBenchmark?: boolean
}) {
  const [period, setPeriod] = useState<string>('1y')

  const view = useMemo(() => {
    if (data.length === 0) return []
    const cfg = PERIODS.find((p) => p.key === period)!
    const last = new Date(data[data.length - 1].date).getTime()
    const windowed = cfg.days
      ? data.filter((d) => new Date(d.date).getTime() >= last - cfg.days! * MS_PER_DAY)
      : data
    if (windowed.length === 0) return []
    const baseNav = windowed[0].nav
    const baseBench = windowed.find((d) => d.benchmark != null)?.benchmark ?? null
    return windowed.map((d) => ({
      date: d.date,
      Fund: baseNav ? Math.round((d.nav / baseNav) * 10000) / 100 : d.nav,
      Benchmark:
        showBenchmark && d.benchmark != null && baseBench
          ? Math.round((d.benchmark / baseBench) * 10000) / 100
          : null,
    }))
  }, [data, period, showBenchmark])

  return (
    <div className="w-full">
      <div className="mb-3 flex gap-1">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`rounded-md px-3 py-1 text-sm transition-colors ${
              period === p.key
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/70'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={view} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="date"
              tickFormatter={(d) => formatDate(d)}
              minTickGap={48}
              tick={{ fontSize: 11 }}
            />
            <YAxis
              tick={{ fontSize: 11 }}
              domain={['auto', 'auto']}
              width={48}
              tickFormatter={(v) => `${v}`}
            />
            <Tooltip
              labelFormatter={(d) => formatDate(d as string)}
              formatter={(value, name) => [
                `${formatNav(Number(value))} (rebased to 100)`,
                name,
              ]}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="Fund"
              stroke="#2563eb"
              dot={false}
              strokeWidth={2}
              isAnimationActive={false}
            />
            {showBenchmark && (
              <Line
                type="monotone"
                dataKey="Benchmark"
                name={benchmarkName}
                stroke="#94a3b8"
                dot={false}
                strokeWidth={1.5}
                strokeDasharray="4 3"
                isAnimationActive={false}
                connectNulls
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default NavChart
