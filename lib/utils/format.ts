// ============================================================
// Number, date, currency formatters.
// Per PRD: NAV -> 4 decimals, percentages -> 2 decimals,
// AUM -> 2 decimals in crores. Use Intl.NumberFormat throughout.
// ============================================================

const inr = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
})

/** AUM in crores, e.g. 12450 -> "₹12,450 Cr". */
export function formatAum(croresValue: number | null | undefined): string {
  if (croresValue == null || Number.isNaN(croresValue)) return '—'
  return `₹${inr.format(Math.round(croresValue * 100) / 100)} Cr`
}

/** Plain rupee amount, e.g. 125000 -> "₹1,25,000". */
export function formatCurrency(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—'
  return `₹${inr.format(Math.round(value))}`
}

/** NAV to 4 decimals, e.g. 123.4567. */
export function formatNav(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—'
  return value.toLocaleString('en-IN', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  })
}

/** Percentage to 2 decimals with sign, e.g. 12.34 -> "12.34%". */
export function formatPercent(
  value: number | null | undefined,
  withSign = false,
): string {
  if (value == null || Number.isNaN(value)) return '—'
  const rounded = Math.round(value * 100) / 100
  const sign = withSign && rounded > 0 ? '+' : ''
  return `${sign}${rounded.toFixed(2)}%`
}

/** Date as "15 Apr 2026". Accepts ISO string or Date. */
export function formatDate(input: string | Date | null | undefined): string {
  if (!input) return '—'
  const d = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

/** Month label "Apr 2026" from a YYYY-MM or ISO date. */
export function formatMonth(input: string | Date | null | undefined): string {
  if (!input) return '—'
  const raw = typeof input === 'string' && /^\d{4}-\d{2}$/.test(input)
    ? `${input}-01`
    : input
  const d = typeof raw === 'string' ? new Date(raw) : raw
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}
