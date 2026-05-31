import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getStockHolders } from '@/lib/data/funds'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Disclaimer } from '@/components/shared/Disclaimer'
import { StockOwnershipChart } from '@/components/charts/StockOwnershipChart'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { formatAum, formatPercent, formatMonth } from '@/lib/utils/format'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ stockName: string }>
}) {
  const { stockName } = await params
  return { title: `${decodeURIComponent(stockName)} — Smart Money — FundLens` }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-lg font-semibold">{value}</dd>
    </div>
  )
}

export default async function StockPage({
  params,
}: {
  params: Promise<{ stockName: string }>
}) {
  const { stockName } = await params
  const data = await getStockHolders(decodeURIComponent(stockName))
  if (!data) notFound()

  const accumulating = data.funds.filter((f) => f.change != null && f.change > 0.05)
  const reducing = data.funds.filter((f) => f.change != null && f.change < -0.05)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Smart Money</p>
        <h1 className="text-2xl font-bold tracking-tight">{data.stockName}</h1>
        {data.sector && <p className="text-sm text-muted-foreground">{data.sector}</p>}
      </div>

      <dl className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Tracked MF ownership" value={formatAum(data.totalMFOwnership)} />
        <Stat label="Funds holding" value={String(data.fundCount)} />
        <Stat label="As of" value={formatMonth(data.month)} />
      </dl>

      {(accumulating.length > 0 || reducing.length > 0) && (
        <div className="mb-6 flex flex-wrap gap-3 text-sm">
          {accumulating.length > 0 && (
            <div className="rounded-md border-l-4 border-green-500 bg-green-50 p-3 dark:bg-green-950/20">
              <span className="font-medium text-green-700">Accumulating:</span>{' '}
              {accumulating.map((f) => f.schemeName.replace(/ - Direct.*$/, '')).join(', ')}
            </div>
          )}
          {reducing.length > 0 && (
            <div className="rounded-md border-l-4 border-orange-500 bg-orange-50 p-3 dark:bg-orange-950/20">
              <span className="font-medium text-orange-700">Reducing:</span>{' '}
              {reducing.map((f) => f.schemeName.replace(/ - Direct.*$/, '')).join(', ')}
            </div>
          )}
        </div>
      )}

      {data.trend.length > 1 && (
        <Card className="mb-6">
          <CardHeader><CardTitle className="text-base">Tracked MF Ownership Over Time</CardTitle></CardHeader>
          <CardContent><StockOwnershipChart data={data.trend} /></CardContent>
        </Card>
      )}

      <Card className="overflow-x-auto">
        <CardHeader><CardTitle className="text-base">Funds Holding {data.stockName}</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fund</TableHead>
                <TableHead className="text-right">Weight</TableHead>
                <TableHead className="text-right">MoM change</TableHead>
                <TableHead className="text-right">Fund AUM</TableHead>
                <TableHead className="text-right">Value held</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.funds.map((f) => (
                <TableRow key={f.schemeCode} className="hover:bg-muted/50">
                  <TableCell>
                    <Link href={`/funds/${f.schemeCode}`} className="font-medium hover:underline">
                      {f.schemeName.replace(/ - Direct.*$/, '')}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right">{formatPercent(f.weight)}</TableCell>
                  <TableCell className="text-right">
                    {f.change == null ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <Badge variant="outline" className={f.change >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {formatPercent(f.change, true)}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">{f.aum > 0 ? formatAum(f.aum) : '—'}</TableCell>
                  <TableCell className="text-right">{f.aum > 0 ? formatAum(f.valueHeld) : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="mt-3 text-xs text-muted-foreground">
            Value held = fund weight × fund AUM. Covers only funds with holdings data loaded
            in FundLens, so it understates total market ownership.
          </p>
        </CardContent>
      </Card>

      <Disclaimer />
    </div>
  )
}
