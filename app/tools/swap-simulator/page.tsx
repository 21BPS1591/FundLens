import { SwapSimulator } from '@/components/tools/SwapSimulator'
import { Disclaimer } from '@/components/shared/Disclaimer'

export const metadata = { title: 'Swap Simulator — FundLens' }

export default function SwapSimulatorPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">What If I Swap?</h1>
        <p className="text-sm text-muted-foreground">
          See how the same investment would have grown in two different funds from a chosen
          start date. Factual comparison only.
        </p>
      </div>
      <SwapSimulator />
      <Disclaimer />
    </div>
  )
}
