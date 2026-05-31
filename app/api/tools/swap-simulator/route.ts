import { NextResponse } from 'next/server'
import { getScheme, getNavHistory } from '@/lib/data/funds'
import { calculateCAGR } from '@/lib/utils/returns'

const MS_PER_DAY = 86_400_000

export async function POST(req: Request) {
  let body: { fromSchemeCode?: string; toSchemeCode?: string; startDate?: string; amount?: number }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const { fromSchemeCode, toSchemeCode, startDate, amount } = body
  if (!fromSchemeCode || !toSchemeCode || !startDate || !amount || amount <= 0) {
    return NextResponse.json(
      { error: 'fromSchemeCode, toSchemeCode, startDate and positive amount are required' },
      { status: 400 },
    )
  }

  const [fromScheme, toScheme] = await Promise.all([getScheme(fromSchemeCode), getScheme(toSchemeCode)])
  if (!fromScheme || !toScheme) {
    return NextResponse.json({ error: 'Fund not found' }, { status: 404 })
  }

  const [navA, navB] = await Promise.all([
    getNavHistory(fromSchemeCode, 'max'),
    getNavHistory(toSchemeCode, 'max'),
  ])
  if (navA.length < 2 || navB.length < 2) {
    return NextResponse.json({ error: 'Not enough NAV history' }, { status: 422 })
  }

  const sortAsc = (a: { date: string }, b: { date: string }) => new Date(a.date).getTime() - new Date(b.date).getTime()
  const a = [...navA].sort(sortAsc)
  const b = [...navB].sort(sortAsc)
  const mapB = new Map(b.map((p) => [p.date, p.nav]))

  // Effective start = max(requested, both funds' inception).
  const reqStart = new Date(startDate).getTime()
  const start = Math.max(reqStart, new Date(a[0].date).getTime(), new Date(b[0].date).getTime())

  // Common dates from `start` where both funds have NAV.
  const common = a.filter((p) => new Date(p.date).getTime() >= start && mapB.has(p.date))
  if (common.length < 2) {
    return NextResponse.json({ error: 'Funds do not overlap over this period' }, { status: 422 })
  }
  const startNavA = common[0].nav
  const startNavB = mapB.get(common[0].date)!
  const unitsA = amount / startNavA
  const unitsB = amount / startNavB

  const chartData = common
    .filter((_, i) => i % Math.max(1, Math.floor(common.length / 120)) === 0)
    .map((p) => ({
      date: p.date,
      from: Math.round(unitsA * p.nav),
      to: Math.round(unitsB * mapB.get(p.date)!),
    }))
  const last = common[common.length - 1]
  const fromValue = Math.round(unitsA * last.nav)
  const toValue = Math.round(unitsB * mapB.get(last.date)!)
  if (chartData[chartData.length - 1]?.date !== last.date) {
    chartData.push({ date: last.date, from: fromValue, to: toValue })
  }

  const years = (new Date(last.date).getTime() - new Date(common[0].date).getTime()) / (365 * MS_PER_DAY)
  return NextResponse.json({
    fromName: fromScheme.schemeName,
    toName: toScheme.schemeName,
    startDate: common[0].date,
    fromValue,
    toValue,
    fromCAGR: years > 0 ? Math.round(calculateCAGR(amount, fromValue, years) * 100) / 100 : 0,
    toCAGR: years > 0 ? Math.round(calculateCAGR(amount, toValue, years) * 100) / 100 : 0,
    difference: toValue - fromValue,
    chartData,
  })
}
