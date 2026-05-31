import { getScheme } from '@/lib/data/funds'
import { computeOverlap, getOverlapTrend } from '@/lib/data/overlap-service'
import { FundPicker } from '@/components/shared/FundPicker'
import { OverlapBar } from '@/components/charts/OverlapBar'
import { MultiLineChart } from '@/components/charts/MultiLineChart'
import { Disclaimer } from '@/components/shared/Disclaimer'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatPercent } from '@/lib/utils/format'

export const metadata = { title: 'Overlap Analyzer — FundLens' }

function severity(pct: number): { label: string; cls: string } {
  if (pct > 50) return { label: 'High overlap', cls: 'text-red-600' }
  if (pct >= 30) return { label: 'Moderate overlap', cls: 'text-amber-600' }
  return { label: 'Low overlap', cls: 'text-green-600' }
}

export default async function OverlapPage({
  searchParams,
}: {
  searchParams: Promise<{ codes?: string }>
}) {
  const sp = await searchParams
  const codes = (sp.codes ?? '').split(',').map((c) => c.trim()).filter(Boolean).slice(0, 5)

  const validCodes: string[] = []
  for (const c of codes) if (await getScheme(c)) validCodes.push(c)
  const ready = validCodes.length >= 2

  const result = ready ? await computeOverlap(validCodes) : null
  const sev = result ? severity(result.overallOverlap) : null

  const barData =
    result?.pairwise.map((p) => ({
      label: `${shortName(p.schemeNameA)} ↔ ${shortName(p.schemeNameB)}`,
      overlapPct: p.overlapPct,
    })) ?? []

  // Highest-overlap pair for the factual banner.
  const topPair = result?.pairwise.slice().sort((a, b) => b.overlapPct - a.overlapPct)[0]

  // Overlap trend over time (only meaningful for a single pair with history).
  const trend = ready && validCodes.length === 2 ? await getOverlapTrend(validCodes[0], validCodes[1]) : []
  const trendChart = trend.map((t) => ({ date: t.month, Overlap: t.overlapPct }))
  const trendShift =
    trend.length >= 2 ? Math.round((trend[trend.length - 1].overlapPct - trend[0].overlapPct) * 100) / 100 : null

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Portfolio Overlap Analyzer</h1>
        <p className="text-sm text-muted-foreground">
          Select 2–5 funds to see how much their portfolios share.
        </p>
      </div>

      <div className="mb-8">
        <FundPicker max={5} min={2} />
      </div>

      {!ready ? (
        <p className="py-12 text-center text-muted-foreground">
          Select at least two funds to analyze overlap.
        </p>
      ) : (
        result && (
          <>
            <Card className="mb-6">
              <CardContent className="flex flex-col items-center py-8">
                <p className="text-sm text-muted-foreground">Average pairwise overlap</p>
                <p className={`mt-1 text-6xl font-bold ${sev!.cls}`}>
                  {formatPercent(result.overallOverlap)}
                </p>
                <p className={`mt-1 text-sm font-medium ${sev!.cls}`}>{sev!.label}</p>
              </CardContent>
            </Card>

            {topPair && (
              <div className="mb-6 rounded-lg border-l-4 border-amber-500 bg-amber-50 p-4 text-sm dark:bg-amber-950/20">
                {topPair.schemeNameA} and {topPair.schemeNameB} share{' '}
                <span className="font-semibold">{formatPercent(topPair.overlapPct)}</span> of
                their holdings.
              </div>
            )}

            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="text-base">Pairwise Overlap</CardTitle>
              </CardHeader>
              <CardContent>
                <OverlapBar data={barData} />
              </CardContent>
            </Card>

            {trendChart.length >= 2 && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="text-base">Overlap Trend Over Time</CardTitle>
                </CardHeader>
                <CardContent>
                  {trendShift != null && Math.abs(trendShift) >= 3 && (
                    <div className="mb-3 rounded-md border-l-4 border-amber-500 bg-amber-50 p-3 text-sm dark:bg-amber-950/20">
                      Overlap has {trendShift > 0 ? 'risen' : 'fallen'} from{' '}
                      {formatPercent(trend[0].overlapPct)} to {formatPercent(trend[trend.length - 1].overlapPct)}{' '}
                      over the tracked period.
                    </div>
                  )}
                  <MultiLineChart data={trendChart} series={['Overlap']} height={260} />
                </CardContent>
              </Card>
            )}

            <Card className="mb-6 overflow-x-auto">
              <CardHeader>
                <CardTitle className="text-base">
                  Common Holdings
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    present in 2+ selected funds
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {result.commonHoldings.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No holdings are shared across the selected funds.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Stock</TableHead>
                        <TableHead>Sector</TableHead>
                        <TableHead className="text-right">In funds</TableHead>
                        <TableHead className="text-right">Max weight</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.commonHoldings.map((c) => (
                        <TableRow key={c.stockName}>
                          <TableCell className="font-medium">{c.stockName}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{c.sector}</TableCell>
                          <TableCell className="text-right">{c.presentInFunds.length}</TableCell>
                          <TableCell className="text-right">
                            {formatPercent(Math.max(...Object.values(c.weights)))}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        )
      )}

      <Disclaimer />
    </div>
  )
}

function shortName(name: string): string {
  return name.replace(/ - Direct.*$/, '').replace(/ Fund$/, '')
}
