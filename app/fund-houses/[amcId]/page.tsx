import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getAmcDetail } from '@/lib/data/funds'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Disclaimer } from '@/components/shared/Disclaimer'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { formatAum, formatPercent } from '@/lib/utils/format'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ amcId: string }>
}) {
  const { amcId } = await params
  const d = await getAmcDetail(amcId)
  return { title: d ? `${d.amc.amcName} — FundLens` : 'Fund House — FundLens' }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-semibold">{value}</dd>
    </div>
  )
}

export default async function FundHousePage({
  params,
}: {
  params: Promise<{ amcId: string }>
}) {
  const { amcId } = await params
  const data = await getAmcDetail(amcId)
  if (!data) notFound()
  const { amc, schemes, managers } = data

  // Category breakdown.
  const byCat = new Map<string, { count: number; aum: number }>()
  for (const s of schemes) {
    const c = byCat.get(s.category) ?? { count: 0, aum: 0 }
    c.count++
    c.aum += s.aum || 0
    byCat.set(s.category, c)
  }
  const categories = [...byCat.entries()].sort((a, b) => b[1].aum - a[1].aum)

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">{amc.amcName}</h1>
        {amc.website && (
          <a href={amc.website} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
            {amc.website.replace(/^https?:\/\//, '')}
          </a>
        )}
      </div>

      <dl className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Tracked funds" value={String(amc.schemeCount)} />
        <Stat label="Managers" value={String(amc.managerCount)} />
        <Stat label="Tracked AUM" value={amc.totalAum > 0 ? formatAum(amc.totalAum) : '—'} />
        <Stat label="Categories" value={String(categories.length)} />
      </dl>

      {/* Category breakdown */}
      <Card className="mb-6">
        <CardHeader><CardTitle className="text-base">By Category</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {categories.map(([cat, v]) => (
              <Badge key={cat} variant="outline" className="text-xs">
                {cat}: {v.count} fund{v.count === 1 ? '' : 's'}
                {v.aum > 0 ? ` · ${formatAum(v.aum)}` : ''}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Managers */}
      {managers.length > 0 && (
        <Card className="mb-6">
          <CardHeader><CardTitle className="text-base">Fund Managers</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {managers.map((m) => (
                <Link key={m.id} href={`/managers/${m.id}`}>
                  <Badge variant="secondary" className="text-xs hover:bg-secondary/70">{m.name}</Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Schemes */}
      <Card className="overflow-x-auto">
        <CardHeader><CardTitle className="text-base">Funds</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fund</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Expense</TableHead>
                <TableHead className="text-right">AUM</TableHead>
                <TableHead>Risk</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schemes.map((s) => (
                <TableRow key={s.schemeCode} className="hover:bg-muted/50">
                  <TableCell>
                    <Link href={`/funds/${s.schemeCode}`} className="font-medium hover:underline">
                      {s.schemeName.replace(/ - Direct.*$/, '')}
                    </Link>
                  </TableCell>
                  <TableCell className="text-xs">{s.subCategory}</TableCell>
                  <TableCell className="text-right">{s.expenseRatio > 0 ? formatPercent(s.expenseRatio) : '—'}</TableCell>
                  <TableCell className="text-right">{s.aum > 0 ? formatAum(s.aum) : '—'}</TableCell>
                  <TableCell className="text-xs">{s.riskLevel}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Disclaimer />
    </div>
  )
}
