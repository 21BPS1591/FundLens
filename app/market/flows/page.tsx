import { getCategoryPerformance } from '@/lib/data/market'
import { getCategoryFlows } from '@/lib/data/funds'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Disclaimer } from '@/components/shared/Disclaimer'
import { CategoryFlowChart } from '@/components/charts/CategoryFlowChart'
import { MultiLineChart } from '@/components/charts/MultiLineChart'
import { formatPercent, formatMonth, formatAum } from '@/lib/utils/format'

const EQUITY_CATS = /cap fund|flexi|elss|focused|value|contra|dividend yield|sectoral|thematic|multi cap/i
const TREND_CATS = ['Flexi Cap Fund', 'Large Cap Fund', 'Mid Cap Fund', 'Small Cap Fund']

export const metadata = { title: 'Market Intelligence — FundLens' }
export const dynamic = 'force-dynamic'

function cellColor(v: number | null, min: number, max: number): string {
  if (v == null) return 'bg-muted/30 text-muted-foreground'
  if (v < 0) return 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300'
  if (max === min) return 'bg-green-100 text-green-800'
  const t = (v - Math.max(0, min)) / (max - Math.max(0, min))
  if (t > 0.66) return 'bg-green-200 text-green-900 dark:bg-green-900/50 dark:text-green-200'
  if (t > 0.33) return 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300'
  return 'bg-lime-50 text-lime-800 dark:bg-lime-950/30 dark:text-lime-300'
}

export default async function MarketFlowsPage() {
  const [perf, flows] = await Promise.all([getCategoryPerformance(), getCategoryFlows()])

  const months = [...new Set(flows.map((f) => f.month))].sort()
  const latestMonth = months[months.length - 1]
  const latestEquityFlows = flows
    .filter((f) => f.month === latestMonth && EQUITY_CATS.test(f.category))
    .sort((a, b) => b.netFlow - a.netFlow)
    .map((f) => ({ category: f.category.replace(/ Fund$/, ''), netFlow: f.netFlow }))

  const trendData = months.map((m) => {
    const row: Record<string, number | string> = { date: m }
    for (const cat of TREND_CATS) {
      const f = flows.find((x) => x.month === m && x.category === cat)
      if (f) row[cat.replace(/ Fund$/, '')] = f.netFlow
    }
    return row
  })
  const trendSeries = TREND_CATS.map((c) => c.replace(/ Fund$/, '')).filter((c) => trendData.some((d) => c in d))
  const allVals = perf.categories.flatMap((c) => perf.years.map((y) => perf.matrix[c][y])).filter((v): v is number => v != null)
  const min = Math.min(...allVals, 0)
  const max = Math.max(...allVals, 0)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Market Intelligence</h1>
        <p className="text-sm text-muted-foreground">
          Year-by-year category performance, showing how leadership rotates across the cycle.
        </p>
      </div>

      <Card className="overflow-x-auto">
        <CardHeader><CardTitle className="text-base">Category Performance Heatmap</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full border-separate border-spacing-1 text-xs">
            <thead>
              <tr>
                <th className="px-2 py-1 text-left font-medium text-muted-foreground">Category</th>
                {perf.years.map((y) => (
                  <th key={y} className="px-2 py-1 text-center font-medium text-muted-foreground">{y}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {perf.categories.map((cat) => (
                <tr key={cat}>
                  <td className="whitespace-nowrap px-2 py-1 font-medium">{cat}</td>
                  {perf.years.map((y) => {
                    const v = perf.matrix[cat][y]
                    return (
                      <td key={y} className={`rounded px-2 py-1.5 text-center font-medium ${cellColor(v, min, max)}`}>
                        {v != null ? formatPercent(v) : '—'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted-foreground">
            Each cell is the average calendar-year return of tracked funds in that category.
            Greener = higher. Coverage depends on the funds tracked in FundLens.
          </p>
        </CardContent>
      </Card>

      {latestEquityFlows.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">
              Net Inflows by Equity Category
              <span className="ml-2 text-xs font-normal text-muted-foreground">{formatMonth(latestMonth)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryFlowChart data={latestEquityFlows} />
            <p className="mt-3 text-xs text-muted-foreground">
              Net inflow (green) or outflow (red) in ₹ crore, from AMFI monthly industry data.
            </p>
          </CardContent>
        </Card>
      )}

      {trendSeries.length > 0 && trendData.length > 1 && (
        <Card className="mt-6">
          <CardHeader><CardTitle className="text-base">Net Flow Trend — Major Equity Categories</CardTitle></CardHeader>
          <CardContent>
            <MultiLineChart data={trendData} series={trendSeries} />
            <p className="mt-3 text-xs text-muted-foreground">
              Monthly net inflow (₹ crore) per category. Sustained positive flows indicate
              category-level investor preference.
            </p>
          </CardContent>
        </Card>
      )}

      <Disclaimer />
    </div>
  )
}
