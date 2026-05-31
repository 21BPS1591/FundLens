import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Disclaimer } from '@/components/shared/Disclaimer'

export const metadata = { title: 'Tools — FundLens' }

const TOOLS = [
  { href: '/tools/sip-calculator', title: 'SIP Calculator', desc: 'Historical SIP returns for any fund, measured with XIRR.' },
  { href: '/tools/expense-impact', title: 'Expense Ratio Impact', desc: 'How much a difference in expense ratio costs you over time.' },
  { href: '/tools/swap-simulator', title: 'What If I Swap?', desc: 'Compare how an investment would have grown in two funds.' },
  { href: '/tools/elss-lockin', title: 'ELSS Lock-in Tracker', desc: 'See which of your ELSS SIP installments are still in the 3-year lock-in.' },
]

export default function ToolsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Tools</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {TOOLS.map((t) => (
          <Link key={t.href} href={t.href}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader><CardTitle className="text-lg">{t.title}</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground">{t.desc}</CardContent>
            </Card>
          </Link>
        ))}
      </div>
      <Disclaimer />
    </div>
  )
}
