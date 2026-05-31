import { formatPercent, formatMonth } from '@/lib/utils/format'
import type { Holding, HoldingChange } from '@/lib/types'

interface Props {
  from: string
  to: string
  added: Holding[]
  removed: Holding[]
  increased: HoldingChange[]
  reduced: HoldingChange[]
}

function Column({
  title,
  color,
  rows,
}: {
  title: string
  color: string
  rows: { name: string; detail: string }[]
}) {
  return (
    <div>
      <h4 className={`mb-2 text-xs font-semibold uppercase tracking-wide ${color}`}>
        {title} ({rows.length})
      </h4>
      <ul className="space-y-1.5">
        {rows.length === 0 ? (
          <li className="text-xs text-muted-foreground">None</li>
        ) : (
          rows.map((r) => (
            <li key={r.name} className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate">{r.name}</span>
              <span className="shrink-0 font-medium text-muted-foreground">{r.detail}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

export function HoldingsChanges({ from, to, added, removed, increased, reduced }: Props) {
  return (
    <div>
      <p className="mb-4 text-xs text-muted-foreground">
        {formatMonth(from)} → {formatMonth(to)} · changes ≥ 0.5% of portfolio
      </p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Column
          title="Added"
          color="text-green-600"
          rows={added.map((h) => ({ name: h.stockName, detail: formatPercent(h.weight) }))}
        />
        <Column
          title="Increased"
          color="text-emerald-600"
          rows={increased.map((c) => ({ name: c.stockName, detail: formatPercent(c.change, true) }))}
        />
        <Column
          title="Reduced"
          color="text-orange-600"
          rows={reduced.map((c) => ({ name: c.stockName, detail: formatPercent(c.change, true) }))}
        />
        <Column
          title="Removed"
          color="text-red-600"
          rows={removed.map((h) => ({ name: h.stockName, detail: formatPercent(-h.weight, true) }))}
        />
      </div>
    </div>
  )
}

export default HoldingsChanges
