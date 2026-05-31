import Link from 'next/link'
import { getScheme, getReturns, getNavHistory } from '@/lib/data/funds'
import { computeOverlap } from '@/lib/data/overlap-service'
import { FundPicker } from '@/components/shared/FundPicker'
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
import { formatAum, formatPercent, formatDate } from '@/lib/utils/format'
import type { Scheme, ReturnPoint } from '@/lib/types'

export const metadata = { title: 'Compare Funds — FundLens' }

const RETURN_PERIODS = ['1y', '3y', '5y']
const MS_PER_DAY = 86_400_000

interface ComparedFund {
  scheme: Scheme
  returns: ReturnPoint[]
  nav: { date: string; nav: number }[]
}

/** Align funds' NAV to a common date axis (rebased to 100 at the shared start). */
function buildIndexedSeries(funds: ComparedFund[]) {
  // Common window: latest start, over the last 3 years if available.
  const starts = funds.map((f) => (f.nav.length ? new Date(f.nav[0].date).getTime() : 0))
  const latestEnd = Math.max(
    ...funds.map((f) => (f.nav.length ? new Date(f.nav[f.nav.length - 1].date).getTime() : 0)),
  )
  const start = Math.max(...starts, latestEnd - 3 * 365 * MS_PER_DAY)

  // Use the first fund's dates (in-window) as the axis.
  const axis = funds[0].nav.filter((p) => new Date(p.date).getTime() >= start)
  const base: Record<string, number> = {}
  const maps = funds.map((f) => new Map(f.nav.map((p) => [p.date, p.nav])))

  return axis.map((p) => {
    const row: Record<string, number | string | null> = { date: p.date }
    funds.forEach((f, i) => {
      const nav = maps[i].get(p.date) ?? null
      if (nav != null && base[f.scheme.schemeCode] == null) {
        base[f.scheme.schemeCode] = nav
      }
      const b = base[f.scheme.schemeCode]
      row[f.scheme.schemeName] =
        nav != null && b ? Math.round((nav / b) * 10000) / 100 : null
    })
    return row
  })
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ codes?: string }>
}) {
  const sp = await searchParams
  const codes = (sp.codes ?? '').split(',').map((c) => c.trim()).filter(Boolean).slice(0, 4)

  const funds: ComparedFund[] = []
  for (const code of codes) {
    const scheme = await getScheme(code)
    if (!scheme) continue
    funds.push({
      scheme,
      returns: await getReturns(code),
      nav: await getNavHistory(code, 'max'),
    })
  }

  const ready = funds.length >= 2
  const indexed = ready ? buildIndexedSeries(funds) : []
  const overlap = ready ? await computeOverlap(funds.map((f) => f.scheme.schemeCode)) : null

  const retVal = (f: ComparedFund, period: string) =>
    f.returns.find((r) => r.period === period)?.value ?? null

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Compare Funds</h1>
        <p className="text-sm text-muted-foreground">
          Put 2–4 funds side by side across every metric.
        </p>
      </div>

      <div className="mb-8">
        <FundPicker max={4} min={2} />
      </div>

      {!ready ? (
        <p className="py-12 text-center text-muted-foreground">
          Select at least two funds to compare.
        </p>
      ) : (
        <>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Indexed NAV (rebased to 100)</CardTitle>
            </CardHeader>
            <CardContent>
              <MultiLineChart data={indexed} series={funds.map((f) => f.scheme.schemeName)} />
            </CardContent>
          </Card>

          <Card className="mb-6 overflow-x-auto">
            <CardHeader>
              <CardTitle className="text-base">Side by Side</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Metric</TableHead>
                    {funds.map((f) => (
                      <TableHead key={f.scheme.schemeCode} className="min-w-[160px]">
                        <Link href={`/funds/${f.scheme.schemeCode}`} className="hover:underline">
                          {f.scheme.schemeName}
                        </Link>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <Row label="AMC" values={funds.map((f) => f.scheme.amcName)} />
                  <Row label="Category" values={funds.map((f) => f.scheme.subCategory)} />
                  <Row label="Plan" values={funds.map((f) => f.scheme.planType)} />
                  <Row label="Expense ratio" values={funds.map((f) => formatPercent(f.scheme.expenseRatio))} />
                  <Row label="AUM" values={funds.map((f) => formatAum(f.scheme.aum))} />
                  <Row label="Risk" values={funds.map((f) => f.scheme.riskLevel)} />
                  <Row label="Benchmark" values={funds.map((f) => f.scheme.benchmark)} />
                  <Row label="Launch" values={funds.map((f) => formatDate(f.scheme.launchDate))} />
                  {RETURN_PERIODS.map((p) => (
                    <Row
                      key={p}
                      label={`${p.toUpperCase()} return`}
                      values={funds.map((f) => formatPercent(retVal(f, p), true))}
                    />
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {overlap && overlap.pairwise.length > 0 && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="text-base">Holdings Overlap</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm">
                  {overlap.pairwise.map((p, i) => (
                    <li key={i} className="flex items-center justify-between border-b py-1.5 last:border-0">
                      <span className="text-muted-foreground">
                        {p.schemeNameA} ↔ {p.schemeNameB}
                      </span>
                      <span className="font-semibold">{formatPercent(p.overlapPct)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}

      <Disclaimer />
    </div>
  )
}

function Row({ label, values }: { label: string; values: string[] }) {
  return (
    <TableRow>
      <TableCell className="font-medium text-muted-foreground">{label}</TableCell>
      {values.map((v, i) => (
        <TableCell key={i}>{v}</TableCell>
      ))}
    </TableRow>
  )
}
