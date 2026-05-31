import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Disclaimer } from '@/components/shared/Disclaimer'

const FEATURES = [
  { href: '/funds', title: 'Fund Explorer', desc: 'Search and browse mutual funds with returns, AUM, and expense ratios.' },
  { href: '/screener', title: 'Advanced Screener', desc: 'Filter the universe by category, risk, expense ratio, AUM, and returns.' },
  { href: '/compare', title: 'Compare Funds', desc: 'Put 2–4 funds side by side across every metric and an indexed NAV chart.' },
  { href: '/overlap', title: 'Overlap Analyzer', desc: 'See how much two to five funds actually share in their portfolios.' },
  { href: '/fund-houses', title: 'Fund Houses', desc: 'AMC dashboards: tracked AUM, categories, and fund managers.' },
  { href: '/managers', title: 'Fund Managers', desc: 'Manager profiles, career timelines, and head-to-head comparison.' },
  { href: '/etf', title: 'Index Funds & ETFs', desc: 'Index trackers ranked by tracking error, expense ratio, and AUM.' },
  { href: '/nfo', title: 'NFO Tracker', desc: 'Recently launched funds and how they’ve performed since inception.' },
  { href: '/market/flows', title: 'Market Intelligence', desc: 'Category performance heatmap and monthly net flows by category.' },
  { href: '/tools', title: 'Calculators', desc: 'SIP XIRR, expense impact, swap simulator, and ELSS lock-in tools.' },
]

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <section className="mb-14 text-center">
        <p className="mb-3 text-sm font-medium uppercase tracking-wider text-muted-foreground">
          India’s Deepest Mutual Fund Analytics
        </p>
        <h1 className="mx-auto max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-5xl">
          Bloomberg for Mutual Funds.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-balance text-muted-foreground">
          Deep research, fund comparisons, overlap detection, and manager
          intelligence. A research platform — never buy/sell recommendations.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/funds"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Explore Funds
          </Link>
          <Link
            href="/screener"
            className="rounded-md border px-5 py-2.5 text-sm font-medium hover:bg-muted"
          >
            Open Screener
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <Link key={f.href} href={f.href}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">{f.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {f.desc}
              </CardContent>
            </Card>
          </Link>
        ))}
      </section>

      <Disclaimer />
    </div>
  )
}
