import Link from 'next/link'
import { getAmcs } from '@/lib/data/funds'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Disclaimer } from '@/components/shared/Disclaimer'
import { formatAum } from '@/lib/utils/format'

export const metadata = { title: 'Fund Houses — FundLens' }

export default async function FundHousesPage() {
  const amcs = await getAmcs()

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Fund Houses</h1>
        <p className="text-sm text-muted-foreground">
          {amcs.length} AMC{amcs.length === 1 ? '' : 's'} across tracked funds.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {amcs.map((a) => (
          <Link key={a.id} href={`/fund-houses/${a.id}`}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-base leading-snug">{a.amcName}</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Funds</dt>
                    <dd className="font-medium">{a.schemeCount}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Managers</dt>
                    <dd className="font-medium">{a.managerCount}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Tracked AUM</dt>
                    <dd className="font-medium">{a.totalAum > 0 ? formatAum(a.totalAum) : '—'}</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        Tracked AUM sums only the funds currently in FundLens, not the AMC&apos;s entire book.
      </p>
      <Disclaimer />
    </div>
  )
}
