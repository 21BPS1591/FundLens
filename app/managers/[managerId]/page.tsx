import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getManager, getManagerCareer } from '@/lib/data/funds'
import { CareerTimeline } from '@/components/manager/CareerTimeline'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Disclaimer } from '@/components/shared/Disclaimer'
import { formatAum, formatPercent } from '@/lib/utils/format'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ managerId: string }>
}) {
  const { managerId } = await params
  const m = await getManager(managerId)
  return { title: m ? `${m.name} — FundLens` : 'Manager — FundLens' }
}

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')
}

export default async function ManagerPage({
  params,
}: {
  params: Promise<{ managerId: string }>
}) {
  const { managerId } = await params
  const [manager, career] = await Promise.all([
    getManager(managerId),
    getManagerCareer(managerId),
  ])
  if (!manager) notFound()

  const schemeCodeByName: Record<string, string> = {}
  for (const s of manager.currentSchemes) schemeCodeByName[s.schemeName] = s.schemeCode

  const totalAum = manager.currentSchemes.reduce((sum, s) => sum + (s.aum || 0), 0)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 flex items-start gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-muted text-xl font-semibold">
          {initials(manager.name)}
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{manager.name}</h1>
          {manager.education && (
            <p className="mt-1 text-sm text-muted-foreground">{manager.education}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <Badge variant="secondary">{manager.currentSchemes.length} funds managed</Badge>
            {totalAum > 0 && <Badge variant="outline">{formatAum(totalAum)} total AUM</Badge>}
          </div>
        </div>
      </div>

      {manager.bio && (
        <Card className="mb-6">
          <CardHeader><CardTitle className="text-base">Background</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground">{manager.bio}</CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Currently Managing</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {manager.currentSchemes.map((s) => (
                <li key={s.schemeCode}>
                  <Link href={`/funds/${s.schemeCode}`} className="block rounded-md border p-3 transition-colors hover:bg-muted/50">
                    <p className="text-sm font-medium">{s.schemeName.replace(/ - Direct.*$/, '')}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {s.subCategory} · {formatAum(s.aum)} · ER {formatPercent(s.expenseRatio)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Career Timeline</CardTitle></CardHeader>
          <CardContent>
            <CareerTimeline entries={career} schemeCodeByName={schemeCodeByName} />
          </CardContent>
        </Card>
      </div>

      <Disclaimer />
    </div>
  )
}
