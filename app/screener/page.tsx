import Link from 'next/link'
import { listFunds, type ListFundsParams } from '@/lib/data/funds'
import { FilterPanel } from '@/components/screener/FilterPanel'
import { Disclaimer } from '@/components/shared/Disclaimer'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { formatAum, formatPercent } from '@/lib/utils/format'

export const metadata = { title: 'Screener — FundLens' }

function num(v: string | undefined): number | undefined {
  if (v == null || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

function ret(value: number | null | undefined) {
  const v = value ?? null
  return (
    <span className={v != null && v < 0 ? 'text-red-600' : 'text-green-600'}>
      {formatPercent(v, true)}
    </span>
  )
}

export default async function ScreenerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const sp = await searchParams
  const params: ListFundsParams = {
    category: sp.category,
    subCategory: sp.sub_category,
    fundType: sp.fund_type,
    riskLevel: sp.risk_level,
    planType: sp.plan_type,
    expenseRatioMax: num(sp.expense_ratio_max),
    aumMin: num(sp.aum_min),
    sortBy: (sp.sort_by as ListFundsParams['sortBy']) ?? 'aum',
    sortOrder: (sp.sort_order as 'asc' | 'desc') ?? 'desc',
    limit: 100,
  }
  const { funds, total } = await listFunds(params)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Advanced Screener</h1>
        <p className="text-sm text-muted-foreground">
          {total} fund{total === 1 ? '' : 's'} match your filters.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside>
          <FilterPanel />
        </aside>

        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fund</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead className="text-right">Expense</TableHead>
                <TableHead className="text-right">AUM</TableHead>
                <TableHead className="text-right">1Y</TableHead>
                <TableHead className="text-right">3Y</TableHead>
                <TableHead className="text-right">5Y</TableHead>
                <TableHead>Risk</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {funds.map((f) => (
                <TableRow key={f.schemeCode} className="hover:bg-muted/50">
                  <TableCell className="max-w-[260px]">
                    <Link
                      href={`/funds/${f.schemeCode}`}
                      className="font-medium hover:underline"
                    >
                      {f.schemeName}
                    </Link>
                    <div className="text-xs text-muted-foreground">{f.amcName}</div>
                  </TableCell>
                  <TableCell className="text-xs">{f.subCategory}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px]">
                      {f.planType}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">{formatPercent(f.expenseRatio)}</TableCell>
                  <TableCell className="text-right">{formatAum(f.aum)}</TableCell>
                  <TableCell className="text-right">{ret(f.returns1y)}</TableCell>
                  <TableCell className="text-right">{ret(f.returns3y)}</TableCell>
                  <TableCell className="text-right">{ret(f.returns5y)}</TableCell>
                  <TableCell className="text-xs">{f.riskLevel}</TableCell>
                </TableRow>
              ))}
              {funds.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="py-12 text-center text-muted-foreground">
                    No funds match your filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Disclaimer />
    </div>
  )
}
