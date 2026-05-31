import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatPercent } from '@/lib/utils/format'
import type { ReturnPoint } from '@/lib/types'

const LABELS: Record<string, string> = {
  '1m': '1M', '3m': '3M', '6m': '6M', '1y': '1Y', '3y': '3Y', '5y': '5Y', '10y': '10Y',
}

function cell(v: number | null) {
  if (v == null || v === 0) return <span className="text-muted-foreground">—</span>
  return (
    <span className={v < 0 ? 'text-red-600' : 'text-green-600'}>
      {formatPercent(v, true)}
    </span>
  )
}

/** Returns vs benchmark, side by side. Periods >= 1Y are annualised (CAGR). */
export function ReturnsTable({ returns }: { returns: ReturnPoint[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Period</TableHead>
          <TableHead className="text-right">Fund</TableHead>
          <TableHead className="text-right">Benchmark</TableHead>
          <TableHead className="text-right">Difference</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {returns.map((r) => {
          const diff =
            r.benchmarkValue != null ? r.value - r.benchmarkValue : null
          return (
            <TableRow key={r.period}>
              <TableCell className="font-medium">{LABELS[r.period] ?? r.period}</TableCell>
              <TableCell className="text-right">{cell(r.value)}</TableCell>
              <TableCell className="text-right">{cell(r.benchmarkValue)}</TableCell>
              <TableCell className="text-right">{cell(diff)}</TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

export default ReturnsTable
