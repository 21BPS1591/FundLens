import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  getSchemeWithManagers,
  getReturns,
  getRiskMetrics,
  getNavWithBenchmark,
  getHoldings,
  getCashTrend,
} from '@/lib/data/funds'
import { LATEST_HOLDINGS_MONTH } from '@/lib/data/mock'
import {
  getRollingReturns,
  getDrawdownAnalysis,
  getConsistencyAnalysis,
  getBullBearAlpha,
  getAumVsPerformance,
} from '@/lib/data/analytics'
import { AumPerformanceChart } from '@/components/charts/AumPerformanceChart'
import {
  getConcentration,
  getHoldingsChanges,
  getSectorRotation,
  getTurnover,
  getStyleDrift,
} from '@/lib/data/holdings-analytics'
import { CashTrendChart } from '@/components/charts/CashTrendChart'
import { SectorRotationChart } from '@/components/charts/SectorRotationChart'
import { TurnoverChart } from '@/components/charts/TurnoverChart'
import { MarketCapChart } from '@/components/charts/MarketCapChart'
import { HoldingsChanges } from '@/components/fund/HoldingsChanges'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Disclaimer } from '@/components/shared/Disclaimer'
import { NavChart } from '@/components/charts/NavChart'
import { SectorDonut } from '@/components/charts/SectorDonut'
import { RollingReturnsChart } from '@/components/charts/RollingReturnsChart'
import { AddToWatchlistButton } from '@/components/watchlist/AddToWatchlistButton'
import { createClient } from '@/lib/supabase/server'
import { isWatched } from '@/lib/data/watchlist'
import { ReturnsTable } from '@/components/fund/ReturnsTable'
import { HoldingsTable } from '@/components/fund/HoldingsTable'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { formatAum, formatPercent, formatDate, formatMonth } from '@/lib/utils/format'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ schemeCode: string }>
}) {
  const { schemeCode } = await params
  const data = await getSchemeWithManagers(schemeCode)
  return { title: data ? `${data.fund.schemeName} — FundLens` : 'Fund — FundLens' }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-semibold">{value}</dd>
    </div>
  )
}

function quartileClass(q: number): string {
  switch (q) {
    case 1: return 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300'
    case 2: return 'bg-lime-100 text-lime-800 dark:bg-lime-950/40 dark:text-lime-300'
    case 3: return 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
    default: return 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300'
  }
}

export default async function FundPage({
  params,
}: {
  params: Promise<{ schemeCode: string }>
}) {
  const { schemeCode } = await params
  const data = await getSchemeWithManagers(schemeCode)
  if (!data) notFound()
  const { fund, managers } = data

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [
    returns, risk, navData, holdings, rolling, drawdown, consistency, watched,
    concentration, holdingsChanges, sectorRotation, cashTrend,
  ] = await Promise.all([
    getReturns(schemeCode),
    getRiskMetrics(schemeCode),
    getNavWithBenchmark(schemeCode),
    getHoldings(schemeCode),
    getRollingReturns(schemeCode, '1y'),
    getDrawdownAnalysis(schemeCode),
    getConsistencyAnalysis(schemeCode),
    user ? isWatched(schemeCode) : Promise.resolve(false),
    getConcentration(schemeCode),
    getHoldingsChanges(schemeCode),
    getSectorRotation(schemeCode),
    getCashTrend(schemeCode),
  ])
  const [bullBear, turnover, styleDrift, aumVsPerf] = await Promise.all([
    getBullBearAlpha(schemeCode),
    getTurnover(schemeCode),
    getStyleDrift(schemeCode),
    getAumVsPerformance(schemeCode),
  ])

  // Aggregate sector weights for the donut.
  const sectorMap = new Map<string, number>()
  for (const h of holdings) {
    sectorMap.set(h.sector, (sectorMap.get(h.sector) ?? 0) + h.weight)
  }
  const sectors = [...sectorMap.entries()]
    .map(([sector, weight]) => ({ sector, weight: Math.round(weight * 100) / 100 }))
    .sort((a, b) => b.weight - a.weight)

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{fund.category}</Badge>
          <Badge variant="outline">{fund.subCategory}</Badge>
          <Badge variant="outline">{fund.planType}</Badge>
          <Badge variant="outline">{fund.fundType}</Badge>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{fund.schemeName}</h1>
            <p className="text-sm text-muted-foreground">{fund.amcName}</p>
          </div>
          <AddToWatchlistButton
            schemeCode={fund.schemeCode}
            isLoggedIn={Boolean(user)}
            initialWatched={watched}
          />
        </div>
      </div>

      {/* Overview stats */}
      <dl className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="AUM" value={formatAum(fund.aum)} />
        <Stat label="Expense ratio" value={formatPercent(fund.expenseRatio)} />
        <Stat label="Risk" value={fund.riskLevel} />
        <Stat label="Benchmark" value={fund.benchmark} />
        <Stat label="Launch" value={formatDate(fund.launchDate)} />
        <Stat
          label="Manager"
          value={managers[0]?.name ?? '—'}
        />
      </dl>

      {managers.length > 0 && (
        <p className="mb-8 text-sm text-muted-foreground">
          Managed by{' '}
          {managers.map((m, i) => (
            <span key={m.id}>
              <Link href={`/managers/${m.id}`} className="font-medium text-foreground hover:underline">
                {m.name}
              </Link>
              {i < managers.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>
      )}

      {/* NAV chart */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">NAV vs Benchmark (rebased to 100)</CardTitle>
        </CardHeader>
        <CardContent>
          <NavChart data={navData.points} benchmarkName={navData.benchmarkName} />
        </CardContent>
      </Card>

      {/* Returns */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Returns vs Benchmark</CardTitle>
        </CardHeader>
        <CardContent>
          <ReturnsTable returns={returns} />
          <p className="mt-3 text-xs text-muted-foreground">
            Periods of 1 year and above are annualised (CAGR); shorter periods are
            absolute returns.
          </p>
        </CardContent>
      </Card>

      {/* Risk metrics */}
      {risk && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Risk Metrics</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <Stat label="Std deviation" value={`${formatPercent(risk.standardDeviation)}`} />
              <Stat label="Sharpe ratio" value={risk.sharpeRatio.toFixed(2)} />
              <Stat label="Sortino ratio" value={risk.sortinoRatio.toFixed(2)} />
              <Stat label="Alpha" value={formatPercent(risk.alpha, true)} />
              <Stat label="Beta" value={risk.beta.toFixed(2)} />
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">
              Computed from daily returns over available history, annualised.
              Risk-free rate assumed at 6.5%.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Rolling returns */}
      {rolling && rolling.rollingReturns.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Rolling 1-Year Returns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat label="Average rolling 1Y" value={formatPercent(rolling.averageReturn)} />
              <Stat
                label="Beat benchmark"
                value={rolling.beatRate != null ? `${formatPercent(rolling.beatRate)} of periods` : '—'}
              />
              <Stat label="Data points" value={String(rolling.rollingReturns.length)} />
            </div>
            <RollingReturnsChart
              data={rolling.rollingReturns}
              showBenchmark={rolling.beatRate != null}
            />
            <p className="mt-3 text-xs text-muted-foreground">
              Each point is the annualised return of a 1-year holding period ending on that
              date. {rolling.beatRate == null && 'Benchmark comparison will appear once index data is loaded.'}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Drawdown */}
      {drawdown && drawdown.maxDrawdown > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Drawdown Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat label="Max drawdown" value={formatPercent(-drawdown.maxDrawdown)} />
              <Stat
                label="Peak → trough"
                value={`${formatDate(drawdown.maxDrawdownPeriod.from)} → ${formatDate(drawdown.maxDrawdownPeriod.to)}`}
              />
              <Stat
                label="Recovery"
                value={drawdown.recoveryDays > 0 ? `${drawdown.recoveryDays} days` : 'Not yet recovered'}
              />
            </div>
            {drawdown.crashPeriods.length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Crash period</TableHead>
                    <TableHead className="text-right">Fund drawdown</TableHead>
                    <TableHead className="text-right">Benchmark</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {drawdown.crashPeriods.map((c) => (
                    <TableRow key={c.name}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell className="text-right text-red-600">{formatPercent(-c.drawdown)}</TableCell>
                      <TableCell className="text-right">
                        {c.benchmarkDrawdown > 0 ? formatPercent(-c.benchmarkDrawdown) : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Consistency */}
      {consistency && consistency.quartileHistory.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Consistency vs Peers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 grid grid-cols-2 gap-3">
              <Stat
                label="Consistency score"
                value={`${formatPercent(consistency.consistencyScore)} of periods in top half`}
              />
              <Stat label="Years tracked" value={String(consistency.quartileHistory.length)} />
            </div>
            <div className="flex flex-wrap gap-2">
              {consistency.quartileHistory.map((q) => (
                <div
                  key={q.year}
                  className={`flex h-14 w-16 flex-col items-center justify-center rounded-md text-xs font-medium ${quartileClass(q.quartile)}`}
                  title={`${q.year}: quartile ${q.quartile}`}
                >
                  <span className="opacity-70">{q.year}</span>
                  <span className="text-sm">Q{q.quartile}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Quartile rank within its sub-category each calendar year (Q1 = top 25%).
              Consistency score is the share of rolling 1-year periods this fund placed in the
              top half of its peers.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Holdings */}
      {holdings.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Top Holdings
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  {formatMonth(LATEST_HOLDINGS_MONTH)}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <HoldingsTable holdings={holdings} limit={10} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sector Allocation</CardTitle>
            </CardHeader>
            <CardContent>
              <SectorDonut data={sectors} />
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Portfolio holdings for this fund haven’t been loaded yet.
          </CardContent>
        </Card>
      )}

      {/* Concentration (HHI) */}
      {concentration && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">Concentration Risk</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Top 5 holdings" value={formatPercent(concentration.top5Weight)} />
              <Stat label="Top 10 holdings" value={formatPercent(concentration.top10Weight)} />
              <Stat label="Holdings" value={String(concentration.holdingCount)} />
              <Stat label={`HHI (${concentration.classification})`} value={String(concentration.hhi)} />
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">
              Herfindahl-Hirschman Index = sum of squared holding weights. Low &lt; 500,
              Moderate 500–1500, High &gt; 1500. Higher means a more concentrated portfolio.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Holdings change tracker */}
      {holdingsChanges && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">Holdings Changes</CardTitle>
          </CardHeader>
          <CardContent>
            <HoldingsChanges {...holdingsChanges} />
          </CardContent>
        </Card>
      )}

      {/* Sector rotation */}
      {sectorRotation && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">Sector Rotation</CardTitle>
          </CardHeader>
          <CardContent>
            {sectorRotation.shift && (
              <div className="mb-3 rounded-md border-l-4 border-blue-500 bg-blue-50 p-3 text-sm dark:bg-blue-950/20">
                {sectorRotation.shift.sector} allocation moved from{' '}
                {formatPercent(sectorRotation.shift.from)} to{' '}
                {formatPercent(sectorRotation.shift.to)} over the period.
              </div>
            )}
            <SectorRotationChart sectors={sectorRotation.sectors} data={sectorRotation.data} />
          </CardContent>
        </Card>
      )}

      {/* Cash deployment trend */}
      {cashTrend.length > 1 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">Asset Allocation Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <CashTrendChart data={cashTrend} />
            <p className="mt-3 text-xs text-muted-foreground">
              Equity / debt / cash / other allocation over recent months, from monthly
              portfolio disclosures.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Style drift */}
      {styleDrift && styleDrift.trend.some((t) => t.large + t.mid + t.small > 0) && (
        <Card className="mt-6">
          <CardHeader><CardTitle className="text-base">Market-Cap Allocation & Style Drift</CardTitle></CardHeader>
          <CardContent>
            {styleDrift.isDrifting && styleDrift.mandate && (
              <div className="mb-3 rounded-md border-l-4 border-amber-500 bg-amber-50 p-3 text-sm dark:bg-amber-950/20">
                This fund&apos;s {styleDrift.mandate.capType} exposure is{' '}
                {formatPercent(styleDrift.latest[styleDrift.mandate.capType.split(' ')[0].toLowerCase() as 'large' | 'mid' | 'small'])}{' '}
                — below the SEBI guideline of ≥{styleDrift.mandate.minPct}% for this category.
              </div>
            )}
            <MarketCapChart data={styleDrift.trend} />
            <p className="mt-3 text-xs text-muted-foreground">
              Holdings classified by AMFI market-cap categorization (Large = top 100 by market
              cap, Mid = 101–250, Small = 251+). &ldquo;Other&rdquo; includes unclassified and
              foreign equity.
            </p>
          </CardContent>
        </Card>
      )}

      {/* AUM vs performance */}
      {aumVsPerf && aumVsPerf.points.length >= 3 && (
        <Card className="mt-6">
          <CardHeader><CardTitle className="text-base">AUM vs Performance</CardTitle></CardHeader>
          <CardContent>
            <AumPerformanceChart points={aumVsPerf.points} />
            <p className="mt-3 text-xs text-muted-foreground">
              Each point is a month: fund AUM (x) versus its trailing 1-year return (y).
              {aumVsPerf.correlation != null && (
                <> Correlation between size and return over this window: {aumVsPerf.correlation}.</>
              )}{' '}
              A decline in performance as AUM grows is a commonly observed pattern in mid and
              small cap funds due to liquidity constraints.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Portfolio turnover */}
      {turnover && (
        <Card className="mt-6">
          <CardHeader><CardTitle className="text-base">Portfolio Turnover</CardTitle></CardHeader>
          <CardContent>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat label="Avg monthly" value={formatPercent(turnover.averageMonthly)} />
              <Stat label="Annualised" value={formatPercent(turnover.annualised)} />
              <Stat label="Activity" value={turnover.classification} />
            </div>
            <TurnoverChart data={turnover.trend} />
            <p className="mt-3 text-xs text-muted-foreground">
              Share of the portfolio sold each month (from holdings changes). Higher turnover
              implies higher transaction costs and potential tax drag. Low &lt; 25% annual,
              Moderate 25–75%, High &gt; 75%.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Bull/bear alpha split */}
      {bullBear && (bullBear.bullAlpha != null || bullBear.bearAlpha != null) && (
        <Card className="mt-6">
          <CardHeader><CardTitle className="text-base">Alpha in Bull vs Bear Years</CardTitle></CardHeader>
          <CardContent>
            <div className="mb-4 grid grid-cols-2 gap-3">
              <Stat
                label="Avg alpha · bull years"
                value={bullBear.bullAlpha != null ? formatPercent(bullBear.bullAlpha, true) : '—'}
              />
              <Stat
                label="Avg alpha · bear/flat years"
                value={bullBear.bearAlpha != null ? formatPercent(bullBear.bearAlpha, true) : '—'}
              />
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Year</TableHead>
                  <TableHead>Regime</TableHead>
                  <TableHead className="text-right">Fund</TableHead>
                  <TableHead className="text-right">Benchmark</TableHead>
                  <TableHead className="text-right">Alpha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bullBear.years.map((y) => {
                  const alpha = Math.round((y.fundReturn - y.benchmarkReturn) * 100) / 100
                  return (
                    <TableRow key={y.year}>
                      <TableCell className="font-medium">{y.year}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={
                          y.regime === 'Bull' ? 'text-green-600' : y.regime === 'Bear' ? 'text-red-600' : 'text-muted-foreground'
                        }>{y.regime}</Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatPercent(y.fundReturn, true)}</TableCell>
                      <TableCell className="text-right">{formatPercent(y.benchmarkReturn, true)}</TableCell>
                      <TableCell className={`text-right ${alpha < 0 ? 'text-red-600' : 'text-green-600'}`}>{formatPercent(alpha, true)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <p className="mt-3 text-xs text-muted-foreground">
              Years classified by Nifty 50 calendar return (&gt;15% bull, &lt;5% bear). A fund
              with alpha mainly in bull years is high-beta rather than consistently skilled.
            </p>
          </CardContent>
        </Card>
      )}

      <Disclaimer />
    </div>
  )
}
