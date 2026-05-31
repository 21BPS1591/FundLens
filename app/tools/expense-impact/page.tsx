import { ExpenseImpactCalculator } from '@/components/tools/ExpenseImpactCalculator'
import { Disclaimer } from '@/components/shared/Disclaimer'

export const metadata = { title: 'Expense Ratio Impact — FundLens' }

export default function ExpenseImpactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Expense Ratio Impact Calculator</h1>
        <p className="text-sm text-muted-foreground">
          See how much a difference in expense ratio costs you over time, assuming the
          same gross return.
        </p>
      </div>
      <ExpenseImpactCalculator />
      <Disclaimer />
    </div>
  )
}
