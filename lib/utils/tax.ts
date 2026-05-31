// ============================================================
// LTCG / STCG tax logic (Indian equity & debt MFs, post Budget 2024).
// ============================================================

export const LTCG_RATE = 0.125 // 12.5% on equity LTCG above exemption
export const LTCG_EXEMPTION = 125000 // ₹1.25 lakh annual exemption
export const STCG_RATE = 0.2 // 20% on equity held < 1 year

const MS_PER_DAY = 86_400_000

export type FundTaxType = 'equity' | 'debt'
export type GainType = 'LTCG' | 'STCG' | 'slab'

/**
 * Classify a gain by holding period and fund type.
 * Equity: > 1 year = LTCG, otherwise STCG.
 * Debt (post Apr 2023): always taxed at slab regardless of holding period.
 */
export function classifyGain(
  purchaseDate: string,
  currentDate: string,
  fundType: FundTaxType,
): GainType {
  if (fundType === 'debt') return 'slab'
  const held =
    (new Date(currentDate).getTime() - new Date(purchaseDate).getTime()) /
    MS_PER_DAY
  return held > 365 ? 'LTCG' : 'STCG'
}

export interface TaxHolding {
  units: number
  purchaseDate: string
  purchaseNav: number
  currentNav: number
  fundType: FundTaxType
  /** Optional slab rate (decimal) for debt holdings; defaults to 0.30. */
  slabRate?: number
}

/**
 * Aggregate tax across holdings.
 * - Equity LTCG: pooled, then ₹1.25L exemption applied once, then 12.5%.
 * - Equity STCG: 20%.
 * - Debt: taxed at the holding's slab rate (default 30%); surfaced under stcg
 *   pool only via estimatedTax, not the equity LTCG/STCG figures.
 */
export function calculateTax(
  holdings: TaxHolding[],
  currentDate: string = new Date().toISOString().slice(0, 10),
): { ltcg: number; stcg: number; estimatedTax: number } {
  let ltcgGains = 0
  let stcgGains = 0
  let debtTax = 0

  for (const h of holdings) {
    const gain = (h.currentNav - h.purchaseNav) * h.units
    const kind = classifyGain(h.purchaseDate, currentDate, h.fundType)
    if (kind === 'LTCG') ltcgGains += gain
    else if (kind === 'STCG') stcgGains += gain
    else debtTax += Math.max(0, gain) * (h.slabRate ?? 0.3)
  }

  const taxableLtcg = Math.max(0, ltcgGains - LTCG_EXEMPTION)
  const ltcgTax = taxableLtcg * LTCG_RATE
  const stcgTax = Math.max(0, stcgGains) * STCG_RATE

  return {
    ltcg: Math.round(ltcgGains),
    stcg: Math.round(stcgGains),
    estimatedTax: Math.round(ltcgTax + stcgTax + debtTax),
  }
}

/** ELSS unlock date = purchase date + 3 years. */
export function elssUnlockDate(purchaseDate: string): string {
  const d = new Date(purchaseDate)
  d.setFullYear(d.getFullYear() + 3)
  return d.toISOString().slice(0, 10)
}
