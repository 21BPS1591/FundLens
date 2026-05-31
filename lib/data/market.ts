// ============================================================
// Market-level analytics computed from fund NAVs.
// ============================================================

import 'server-only'
import { listFunds, getNavHistory } from '@/lib/data/funds'

export interface CategoryPerformance {
  categories: string[]
  years: number[]
  // matrix[category][year] = average calendar-year return (%) or null
  matrix: Record<string, Record<number, number | null>>
}

function calendarYearReturn(nav: { date: string; nav: number }[], year: number): number | null {
  const inYear = nav
    .filter((p) => new Date(p.date).getFullYear() === year)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  if (inYear.length < 2) return null
  const first = inYear[0].nav
  const last = inYear[inYear.length - 1].nav
  return first > 0 ? ((last - first) / first) * 100 : null
}

/**
 * Year-by-year average return per sub-category (equity-style cyclicality).
 * Averages the calendar-year return of all tracked funds in each category.
 */
export async function getCategoryPerformance(): Promise<CategoryPerformance> {
  const { funds } = await listFunds({ limit: 200 })

  // Per scheme: calendar-year returns.
  const perScheme = await Promise.all(
    funds.map(async (f) => {
      const nav = await getNavHistory(f.schemeCode, 'max')
      const years = new Map<number, number>()
      if (nav.length > 1) {
        const ys = new Set(nav.map((p) => new Date(p.date).getFullYear()))
        for (const y of ys) {
          const r = calendarYearReturn(nav, y)
          if (r != null) years.set(y, r)
        }
      }
      return { category: f.subCategory, years }
    }),
  )

  const yearSet = new Set<number>()
  const byCat = new Map<string, Map<number, number[]>>()
  for (const s of perScheme) {
    if (!s.category) continue
    const cat = byCat.get(s.category) ?? new Map<number, number[]>()
    for (const [y, r] of s.years) {
      yearSet.add(y)
      const arr = cat.get(y) ?? []
      arr.push(r)
      cat.set(y, arr)
    }
    byCat.set(s.category, cat)
  }

  const years = [...yearSet].sort()
  const categories = [...byCat.keys()].sort()
  const matrix: Record<string, Record<number, number | null>> = {}
  for (const cat of categories) {
    matrix[cat] = {}
    const cm = byCat.get(cat)!
    for (const y of years) {
      const arr = cm.get(y)
      matrix[cat][y] = arr && arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100 : null
    }
  }
  return { categories, years, matrix }
}
