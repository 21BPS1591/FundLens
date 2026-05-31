import Link from 'next/link'
import { getEtfFunds } from '@/lib/data/funds'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Disclaimer } from '@/components/shared/Disclaimer'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { formatAum, formatPercent } from '@/lib/utils/format'

export const metadata = { title: 'Index Funds & ETFs — FundLens' }

export default async function EtfPage() {
  const funds = await getEtfFunds()

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Index Funds & ETFs</h1>
        <p className="text-sm text-muted-foreground">
          Sorted by tracking error — how closely each fund follows its index. Lower is tighter.
        </p>
      </div>

      {funds.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">No index funds tracked yet.</p>
      ) : (
        <Card className="overflow-x-auto">
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fund</TableHead>
                  <TableHead>Index</TableHead>
                  <TableHead className="text-right">Tracking error</TableHead>
                  <TableHead className="text-right">Expense</TableHead>
                  <TableHead className="text-right">AUM</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {funds.map((f) => (
                  <TableRow key={f.schemeCode} className="hover:bg-muted/50">
                    <TableCell>
                      <Link href={`/funds/${f.schemeCode}`} className="font-medium hover:underline">
                        {f.schemeName.replace(/ - Direct.*$/, '')}
                      </Link>
                      <Badge variant="outline" className="ml-2 text-[10px]">{f.fundType}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">{f.indexTracked}</TableCell>
                    <TableCell className="text-right font-medium">
                      {f.trackingError > 0 ? formatPercent(f.trackingError) : '—'}
                    </TableCell>
                    <TableCell className="text-right">{f.expenseRatio > 0 ? formatPercent(f.expenseRatio) : '—'}</TableCell>
                    <TableCell className="text-right">{f.aum > 0 ? formatAum(f.aum) : '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="mt-3 text-xs text-muted-foreground">
              Tracking error = annualised standard deviation of the fund&apos;s daily return
              difference versus its index. It requires the true index Total Return series;
              FundLens currently approximates indices with index funds, so tracking error shows
              as &ldquo;—&rdquo; until official index data is loaded.
            </p>
          </CardContent>
        </Card>
      )}

      <Disclaimer />
    </div>
  )
}
