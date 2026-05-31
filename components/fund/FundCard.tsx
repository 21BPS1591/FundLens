import Link from 'next/link'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatAum, formatPercent } from '@/lib/utils/format'
import type { SchemeListItem } from '@/lib/types'

export function FundCard({ fund }: { fund: SchemeListItem }) {
  return (
    <Link href={`/funds/${fund.schemeCode}`} className="block">
      <Card className="h-full transition-shadow hover:shadow-md">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold leading-snug line-clamp-2">
              {fund.schemeName}
            </h3>
            <Badge variant="secondary" className="shrink-0 text-[10px]">
              {fund.fundType}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">{fund.amcName}</p>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="mb-3 flex flex-wrap gap-1">
            <Badge variant="outline" className="text-[10px]">
              {fund.subCategory}
            </Badge>
            <Badge variant="outline" className="text-[10px]">
              {fund.planType}
            </Badge>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <dt className="text-muted-foreground">Expense</dt>
              <dd className="font-medium">{formatPercent(fund.expenseRatio)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">AUM</dt>
              <dd className="font-medium">{formatAum(fund.aum)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">1Y</dt>
              <dd
                className={`font-medium ${
                  (fund.returns1y ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {formatPercent(fund.returns1y, true)}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </Link>
  )
}

export default FundCard
