import Link from 'next/link'
import { getManagers } from '@/lib/data/funds'
import { ManagerCard } from '@/components/manager/ManagerCard'
import { FundSearch } from '@/components/fund/FundSearch'
import { Disclaimer } from '@/components/shared/Disclaimer'

export const metadata = { title: 'Fund Managers — FundLens' }

export default async function ManagersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>
}) {
  const sp = await searchParams
  const managers = await getManagers(sp.search)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Fund Managers</h1>
          <p className="text-sm text-muted-foreground">
            {managers.length} manager{managers.length === 1 ? '' : 's'} across tracked funds.
          </p>
        </div>
        <Link href="/managers/compare" className="rounded-md border px-4 py-2 text-sm hover:bg-muted">
          Compare managers →
        </Link>
      </div>

      <div className="mb-6">
        <FundSearch placeholder="Search managers by name…" />
      </div>

      {managers.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">No managers match your search.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {managers.map((m) => (
            <ManagerCard key={m.id} manager={m} />
          ))}
        </div>
      )}

      <Disclaimer />
    </div>
  )
}
