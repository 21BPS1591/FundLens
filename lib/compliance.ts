// ============================================================
// Compliance — FundLens is a research/analytics platform, NOT advisory.
// Prohibited advisory language must never be rendered or saved.
// ============================================================

/**
 * Prohibited phrases (case-insensitive, whole-word where sensible).
 * Per PRD section 13. Used to validate user-generated text (list notes,
 * descriptions) and Creator Mode output before saving/rendering.
 */
export const PROHIBITED_PHRASES: string[] = [
  'buy',
  'sell',
  'switch',
  'invest now',
  'best fund',
  'top fund',
  'recommended',
  'recommend',
  'you should',
  'consider investing',
  'this fund is good',
  'this fund is bad',
  'strong',
  'weak',
  'avoid',
  'hold',
]

const PATTERNS = PROHIBITED_PHRASES.map(
  (p) => new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'),
)

export interface ComplianceCheck {
  ok: boolean
  violations: string[]
}

/** Return all prohibited phrases found in `text`. */
export function findProhibitedPhrases(text: string): string[] {
  if (!text) return []
  const found: string[] = []
  for (let i = 0; i < PATTERNS.length; i++) {
    if (PATTERNS[i].test(text)) found.push(PROHIBITED_PHRASES[i])
  }
  return found
}

/** True (ok) when text contains no prohibited advisory language. */
export function checkCompliance(text: string): ComplianceCheck {
  const violations = findProhibitedPhrases(text)
  return { ok: violations.length === 0, violations }
}

export const DISCLAIMER_TEXT =
  'Disclaimer: FundLens provides analytics and research only. ' +
  'This is not investment advice. ' +
  'Mutual fund investments are subject to market risks.'
