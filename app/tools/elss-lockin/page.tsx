import { ElssLockin } from '@/components/tools/ElssLockin'
import { Disclaimer } from '@/components/shared/Disclaimer'

export const metadata = { title: 'ELSS Lock-in Tracker — FundLens' }

export default function ElssLockinPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">ELSS Lock-in Tracker</h1>
        <p className="text-sm text-muted-foreground">
          Each ELSS SIP installment is locked for 3 years from its purchase date. See which
          installments are still locked and which have unlocked.
        </p>
      </div>
      <ElssLockin />
      <Disclaimer />
    </div>
  )
}
