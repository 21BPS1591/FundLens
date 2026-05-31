import { NextResponse } from 'next/server'
import { getScheme, getNavHistory } from '@/lib/data/funds'
import { elssUnlockDate } from '@/lib/utils/tax'

export async function POST(req: Request) {
  let body: { schemeCode?: string; monthlyAmount?: number; startDate?: string; months?: number }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const { schemeCode, monthlyAmount, startDate, months } = body
  if (!schemeCode || !monthlyAmount || monthlyAmount <= 0 || !startDate || !months || months <= 0) {
    return NextResponse.json({ error: 'schemeCode, monthlyAmount, startDate and months are required' }, { status: 400 })
  }

  const scheme = await getScheme(schemeCode)
  if (!scheme) return NextResponse.json({ error: 'Fund not found' }, { status: 404 })
  const nav = await getNavHistory(schemeCode, 'max')
  if (nav.length < 2) return NextResponse.json({ error: 'Not enough NAV history' }, { status: 422 })

  const sorted = [...nav].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  const latest = sorted[sorted.length - 1]
  const today = latest.date // treat latest NAV date as "now"

  const installments = []
  const cursor = new Date(startDate)
  let totalInvested = 0
  let totalUnits = 0

  for (let i = 0; i < months; i++) {
    const target = cursor.getTime()
    const point = sorted.find((p) => new Date(p.date).getTime() >= target)
    if (!point || point.nav <= 0) break
    const units = monthlyAmount / point.nav
    const unlockDate = elssUnlockDate(point.date)
    const isLocked = new Date(unlockDate).getTime() > new Date(today).getTime()
    totalInvested += monthlyAmount
    totalUnits += units
    installments.push({
      purchaseDate: point.date,
      purchaseNav: point.nav,
      units: Math.round(units * 10000) / 10000,
      unlockDate,
      isLocked,
      currentValue: Math.round(units * latest.nav),
    })
    cursor.setMonth(cursor.getMonth() + 1)
  }

  const lockedValue = Math.round(installments.filter((x) => x.isLocked).reduce((s, x) => s + x.currentValue, 0))
  return NextResponse.json({
    schemeName: scheme.schemeName,
    totalInvested: Math.round(totalInvested),
    currentValue: Math.round(totalUnits * latest.nav),
    lockedValue,
    unlockedValue: Math.round(totalUnits * latest.nav) - lockedValue,
    asOf: today,
    installments,
  })
}
