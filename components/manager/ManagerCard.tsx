import Link from 'next/link'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Manager } from '@/lib/types'

export function ManagerCard({ manager }: { manager: Manager }) {
  return (
    <Link href={`/managers/${manager.id}`} className="block">
      <Card className="h-full transition-shadow hover:shadow-md">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
              {initials(manager.name)}
            </div>
            <div>
              <h3 className="text-sm font-semibold leading-tight">{manager.name}</h3>
              <p className="text-xs text-muted-foreground">
                {manager.currentSchemes.length} fund
                {manager.currentSchemes.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {manager.education && (
            <p className="mb-2 line-clamp-1 text-xs text-muted-foreground">{manager.education}</p>
          )}
          <div className="flex flex-wrap gap-1">
            {manager.currentSchemes.slice(0, 3).map((s) => (
              <Badge key={s.schemeCode} variant="outline" className="max-w-[160px] truncate text-[10px]">
                {s.schemeName.replace(/ - Direct.*$/, '')}
              </Badge>
            ))}
            {manager.currentSchemes.length > 3 && (
              <Badge variant="secondary" className="text-[10px]">
                +{manager.currentSchemes.length - 3}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')
}

export default ManagerCard
