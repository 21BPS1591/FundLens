import Link from 'next/link'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { formatPercent } from '@/lib/utils/format'
import type { Holding } from '@/lib/types'

export function HoldingsTable({
  holdings,
  limit = 10,
}: {
  holdings: Holding[]
  limit?: number
}) {
  const rows = holdings.slice(0, limit)
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Stock</TableHead>
          <TableHead>Sector</TableHead>
          <TableHead>Cap</TableHead>
          <TableHead className="text-right">Weight</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((h) => (
          <TableRow key={h.stockName}>
            <TableCell className="font-medium">
              {h.marketCapType === 'Cash' || h.marketCapType === 'Debt' ? (
                h.stockName
              ) : (
                <Link
                  href={`/stocks/${encodeURIComponent(h.stockName)}`}
                  className="hover:underline"
                >
                  {h.stockName}
                </Link>
              )}
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">{h.sector}</TableCell>
            <TableCell>
              <Badge variant="outline" className="text-[10px]">
                {h.marketCapType}
              </Badge>
            </TableCell>
            <TableCell className="text-right">{formatPercent(h.weight)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export default HoldingsTable
