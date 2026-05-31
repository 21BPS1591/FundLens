import { Suspense } from 'react'
import Link from 'next/link'
import { getManager, getReturns } from '@/lib/data/funds'
import { ManagerPicker } from '@/components/manager/ManagerPicker'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Disclaimer } from '@/components/shared/Disclaimer'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { formatPercent } from '@/lib/utils/format'
import type { Manager } from '@/lib/types'

export const metadata = { title: 'Compare Managers — FundLens' }

interface ManagerStats {
  manager: Manager
  fundCount: number
  avg3yReturn: number | null
  beatRate: number | null // % of funds beating benchmark over 3Y
}

async function statsFor(manager: Manager): Promise<ManagerStats> {
  const returns = await Promise.all(
    manager.currentSchemes.map(async (s) => {
      const r = await getReturns(s.schemeCode)
      const p = r.find((x) => x.period === '3y')
      return p && p.value ? { fund: p.value, bench: p.benchmarkValue } : null
    }),
  )
  const valid = returns.filter((x): x is { fund: number; bench: number | null } => x !== null && x.fund !== 0)
  const avg3yReturn = valid.length ? Math.round((valid.reduce((s, x) => s + x.fund, 0) / valid.length) * 100) / 100 : null
  const withBench = valid.filter((x) => x.bench != null && x.bench !== 0)
  const beatRate = withBench.length
    ? Math.round((withBench.filter((x) => x.fund > (x.bench as number)).length / withBench.length) * 10000) / 100
    : null
  return { manager, fundCount: manager.currentSchemes.length, avg3yReturn, beatRate }
}

export default async function CompareManagersPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>
}) {
  const sp = await searchParams
  const ids = (sp.ids ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3)
  const managers = (await Promise.all(ids.map(getManager))).filter((m): m is Manager => m !== null)
  const ready = managers.length >= 2
  const stats = ready ? await Promise.all(managers.map(statsFor)) : []

  // Co-managed funds (present for 2+ selected managers).
  const byScheme = new Map<string, { name: string; managers: string[] }>()
  for (const m of managers) {
    for (const s of m.currentSchemes) {
      const e = byScheme.get(s.schemeCode) ?? { name: s.schemeName, managers: [] }
      e.managers.push(m.name)
      byScheme.set(s.schemeCode, e)
    }
  }
  const coManaged = [...byScheme.values()].filter((e) => e.managers.length >= 2)

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Compare Managers</h1>
        <p className="text-sm text-muted-foreground">Put 2–3 fund managers side by side.</p>
      </div>

      <div className="mb-8">
        <Suspense><ManagerPicker max={3} min={2} /></Suspense>
      </div>

      {!ready ? (
        <p className="py-12 text-center text-muted-foreground">Select at least two managers.</p>
      ) : (
        <>
          <Card className="mb-6 overflow-x-auto">
            <CardHeader><CardTitle className="text-base">Side by Side</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Metric</TableHead>
                    {stats.map((s) => (
                      <TableHead key={s.manager.id} className="min-w-[150px]">
                        <Link href={`/managers/${s.manager.id}`} className="hover:underline">{s.manager.name}</Link>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <Row label="Education" values={stats.map((s) => s.manager.education || '—')} />
                  <Row label="Funds managed" values={stats.map((s) => String(s.fundCount))} />
                  <Row label="Avg 3Y return" values={stats.map((s) => s.avg3yReturn != null ? formatPercent(s.avg3yReturn) : '—')} />
                  <Row label="Beat benchmark (3Y)" values={stats.map((s) => s.beatRate != null ? `${formatPercent(s.beatRate)} of funds` : '—')} />
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {coManaged.length > 0 && (
            <Card className="mb-6">
              <CardHeader><CardTitle className="text-base">Co-managed Funds</CardTitle></CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {coManaged.map((c) => (
                    <Badge key={c.name} variant="secondary" className="text-xs">
                      {c.name.replace(/ - Direct.*$/, '')}
                    </Badge>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  These funds are jointly managed by two or more of the selected managers.
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base">Funds Managed</CardTitle></CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {managers.map((m) => (
                  <div key={m.id}>
                    <p className="mb-2 text-sm font-semibold">{m.name}</p>
                    <ul className="space-y-1">
                      {m.currentSchemes.map((s) => (
                        <li key={s.schemeCode} className="text-xs">
                          <Link href={`/funds/${s.schemeCode}`} className="text-muted-foreground hover:text-foreground hover:underline">
                            {s.schemeName.replace(/ - Direct.*$/, '')}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Disclaimer />
    </div>
  )
}

function Row({ label, values }: { label: string; values: string[] }) {
  return (
    <TableRow>
      <TableCell className="font-medium text-muted-foreground">{label}</TableCell>
      {values.map((v, i) => <TableCell key={i}>{v}</TableCell>)}
    </TableRow>
  )
}
