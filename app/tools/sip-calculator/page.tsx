import { SIPCalculator } from '@/components/tools/SIPCalculator'
import { Disclaimer } from '@/components/shared/Disclaimer'

export const metadata = { title: 'SIP Calculator — FundLens' }

export default function SIPCalculatorPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">SIP Return Calculator</h1>
        <p className="text-sm text-muted-foreground">
          Historical SIP performance for any fund, measured with XIRR — the correct
          metric for periodic investments.
        </p>
      </div>
      <SIPCalculator />
      <Disclaimer />
    </div>
  )
}
