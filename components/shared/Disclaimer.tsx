import { DISCLAIMER_TEXT } from '@/lib/compliance'

/**
 * Required on every data-heavy page (funds, screener, overlap, compare,
 * managers, portfolio, tools, stocks, etf, market). Renders the mandated
 * research-only disclaimer.
 */
export function Disclaimer({ className }: { className?: string }) {
  return (
    <p
      className={
        'text-xs leading-relaxed text-muted-foreground border-t pt-4 mt-8 ' +
        (className ?? '')
      }
      role="note"
    >
      {DISCLAIMER_TEXT}
    </p>
  )
}

export default Disclaimer
