import Link from 'next/link'
import { getNfos } from '@/lib/data/funds'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Disclaimer } from '@/components/shared/Disclaimer'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { formatPercent, formatDate, formatAum } from '@/lib/utils/format'

export const metadata = { title: 'NFO Tracker — FundLens' }

function ret(v: number | null) {
  if (v == null) return <span className="text-muted-foreground">—</span>
  return <span className={v < 0 ? 'text-red-600' : 'text-green-600'}>{formatPercent(v, true)}</span>
}

export default async function NfoPage() {
  const nfos = await getNfos(36)

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">NFO Tracker</h1>
        <p className="text-sm text-muted-foreground">
          Recently launched funds and how they&apos;ve performed since inception, versus their
          benchmark.
        </p>
      </div>

      {nfos.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">No recent NFOs tracked yet.</p>
      ) : (
        <Card className="overflow-x-auto">
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fund</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Launched</TableHead>
                  <TableHead className="text-right">Since launch</TableHead>
                  <TableHead className="text-right">Benchmark</TableHead>
                  <TableHead className="text-right">vs Bench</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {nfos.map((f) => {
                  const diff = f.sinceLaunchReturn != null && f.benchmarkReturn != null
                    ? Math.round((f.sinceLaunchReturn - f.benchmarkReturn) * 100) / 100
                    : null
                  return (
                    <TableRow key={f.schemeCode} className="hover:bg-muted/50">
                      <TableCell>
                        <Link href={`/funds/${f.schemeCode}`} className="font-medium hover:underline">
                          {f.schemeName.replace(/ - Direct.*$/i, '').replace(/-Direct.*$/i, '')}
                        </Link>
                        <div className="text-xs text-muted-foreground">{f.amcName}</div>
                      </TableCell>
                      <TableCell className="text-xs">{f.subCategory}</TableCell>
                      <TableCell className="text-xs">{formatDate(f.launchDate)}</TableCell>
                      <TableCell className="text-right">{ret(f.sinceLaunchReturn)}</TableCell>
                      <TableCell className="text-right">{ret(f.benchmarkReturn)}</TableCell>
                      <TableCell className="text-right">{ret(diff)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <p className="mt-3 text-xs text-muted-foreground">
              Since-launch return is absolute (not annualised) from the fund&apos;s first NAV.
              New funds have short histories, so early performance is not indicative of long-term
              results.
            </p>
          </CardContent>
        </Card>
      )}

      <Disclaimer />
    </div>
  )
}
