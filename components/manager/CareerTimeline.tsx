import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils/format'
import type { CareerEntry } from '@/lib/types'

/** Vertical timeline of a manager's scheme tenures, newest first. */
export function CareerTimeline({
  entries,
  schemeCodeByName,
}: {
  entries: CareerEntry[]
  schemeCodeByName?: Record<string, string>
}) {
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">No tenure history available.</p>
  }
  return (
    <ol className="relative ml-3 border-l">
      {entries.map((e, i) => {
        const code = schemeCodeByName?.[e.schemeName]
        return (
          <li key={`${e.schemeName}-${i}`} className="mb-5 ml-5">
            <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-background bg-primary" />
            <div className="flex flex-wrap items-center gap-2">
              {code ? (
                <Link href={`/funds/${code}`} className="text-sm font-medium hover:underline">
                  {e.schemeName.replace(/ - Direct.*$/, '')}
                </Link>
              ) : (
                <span className="text-sm font-medium">{e.schemeName.replace(/ - Direct.*$/, '')}</span>
              )}
              {e.isCurrentRole && (
                <Badge variant="secondary" className="text-[10px]">Current</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{e.amcName}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Managing since {formatDate(e.startDate)}
              {e.endDate ? ` · until ${formatDate(e.endDate)}` : ''}
            </p>
          </li>
        )
      })}
    </ol>
  )
}

export default CareerTimeline
