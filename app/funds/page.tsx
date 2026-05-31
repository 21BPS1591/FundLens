import Link from 'next/link'
import { listFunds, type ListFundsParams } from '@/lib/data/funds'
import { FundCard } from '@/components/fund/FundCard'
import { FundSearch } from '@/components/fund/FundSearch'
import { Disclaimer } from '@/components/shared/Disclaimer'
import { Badge } from '@/components/ui/badge'

export const metadata = { title: 'Funds — FundLens' }

const PAGE_SIZE = 20

const CATEGORY_CHIPS = ['Equity', 'Debt', 'Hybrid']
const PLAN_CHIPS = ['Direct', 'Regular']

export default async function FundsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const sp = await searchParams
  const offset = Number(sp.offset ?? 0) || 0
  const params: ListFundsParams = {
    search: sp.search,
    category: sp.category,
    planType: sp.plan_type,
    limit: PAGE_SIZE,
    offset,
  }
  const { funds, total } = await listFunds(params)

  const buildHref = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams()
    const merged = { ...sp, ...patch }
    for (const [k, v] of Object.entries(merged)) if (v) next.set(k, v)
    return `/funds?${next.toString()}`
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Funds</h1>
        <p className="text-sm text-muted-foreground">
          {total} fund{total === 1 ? '' : 's'} in the universe.
        </p>
      </div>

      <div className="mb-4">
        <FundSearch />
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link href={buildHref({ category: undefined, plan_type: undefined, offset: undefined })}>
          <Badge variant={!sp.category && !sp.plan_type ? 'default' : 'outline'}>
            All
          </Badge>
        </Link>
        {CATEGORY_CHIPS.map((c) => (
          <Link key={c} href={buildHref({ category: c, offset: undefined })}>
            <Badge variant={sp.category === c ? 'default' : 'outline'}>{c}</Badge>
          </Link>
        ))}
        <span className="mx-1 text-muted-foreground">|</span>
        {PLAN_CHIPS.map((p) => (
          <Link key={p} href={buildHref({ plan_type: p, offset: undefined })}>
            <Badge variant={sp.plan_type === p ? 'default' : 'outline'}>{p}</Badge>
          </Link>
        ))}
      </div>

      {funds.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          No funds match your filters.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {funds.map((f) => (
            <FundCard key={f.schemeCode} fund={f} />
          ))}
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className="mt-8 flex items-center justify-between">
          {offset > 0 ? (
            <Link
              href={buildHref({ offset: String(Math.max(0, offset - PAGE_SIZE)) })}
              className="rounded-md border px-4 py-2 text-sm hover:bg-muted"
            >
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-muted-foreground">
            {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}
          </span>
          {offset + PAGE_SIZE < total ? (
            <Link
              href={buildHref({ offset: String(offset + PAGE_SIZE) })}
              className="rounded-md border px-4 py-2 text-sm hover:bg-muted"
            >
              Next →
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}

      <Disclaimer />
    </div>
  )
}
