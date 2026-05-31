import { NextResponse } from 'next/server'
import { getScheme, getNavHistory } from '@/lib/data/funds'
import { calculateXIRR, generateSIPCashFlows } from '@/lib/utils/xirr'
import { calculateCAGR } from '@/lib/utils/returns'
import type { SIPResult } from '@/lib/types'

export async function POST(req: Request) {
  let body: { schemeCode?: string; monthlyAmount?: number; years?: number }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { schemeCode, monthlyAmount, years } = body
  if (!schemeCode || !monthlyAmount || monthlyAmount <= 0 || !years || years <= 0) {
    return NextResponse.json(
      { error: 'schemeCode, positive monthlyAmount and years are required' },
      { status: 400 },
    )
  }

  const scheme = await getScheme(schemeCode)
  if (!scheme) return NextResponse.json({ error: 'Fund not found' }, { status: 404 })

  const nav = await getNavHistory(schemeCode, 'max')
  if (nav.length < 2) {
    return NextResponse.json({ error: 'Not enough NAV history' }, { status: 422 })
  }

  const sorted = [...nav].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  const latest = sorted[sorted.length - 1]
  const start = new Date(latest.date)
  start.setFullYear(start.getFullYear() - years)
  const startDate = start.toISOString().slice(0, 10)

  // Guard: if the fund is younger than requested horizon, clamp to inception.
  const effectiveStart =
    new Date(startDate).getTime() < new Date(sorted[0].date).getTime()
      ? sorted[0].date
      : startDate

  const flows = generateSIPCashFlows(sorted, monthlyAmount, effectiveStart)
  if (flows.length < 2) {
    return NextResponse.json({ error: 'Not enough history for this horizon' }, { status: 422 })
  }

  const xirr = calculateXIRR(flows)
  const investments = flows.filter((f) => f.amount < 0)
  const totalInvested = investments.reduce((s, f) => s + -f.amount, 0)
  const currentValue = flows[flows.length - 1].amount
  const absoluteReturn = totalInvested > 0 ? ((currentValue - totalInvested) / totalInvested) * 100 : 0

  // Lump-sum equivalent CAGR: same total invested as one lump sum at the start.
  const startNav = sorted.find((p) => p.date >= effectiveStart)?.nav ?? sorted[0].nav
  const lumpUnits = totalInvested / startNav
  const lumpValue = lumpUnits * latest.nav
  const elapsedYears =
    (new Date(latest.date).getTime() - new Date(effectiveStart).getTime()) / (365 * 86_400_000)
  const lumpSumEquivalentCAGR = elapsedYears > 0 ? calculateCAGR(totalInvested, lumpValue, elapsedYears) : 0

  // Chart: invested-to-date vs portfolio value, sampled monthly.
  const chart = buildChart(sorted, monthlyAmount, effectiveStart, latest.nav)

  const result: SIPResult & { chartData: typeof chart; startDate: string } = {
    xirr: Math.round(xirr * 10000) / 100,
    totalInvested: Math.round(totalInvested),
    currentValue: Math.round(currentValue),
    absoluteReturn: Math.round(absoluteReturn * 100) / 100,
    lumpSumEquivalentCAGR: Math.round(lumpSumEquivalentCAGR * 100) / 100,
    chartData: chart,
    startDate: effectiveStart,
  }
  return NextResponse.json(result)
}

function buildChart(
  sorted: { date: string; nav: number }[],
  monthlyAmount: number,
  startDate: string,
  latestNav: number,
): { date: string; invested: number; value: number }[] {
  const out: { date: string; invested: number; value: number }[] = []
  let units = 0
  let invested = 0
  const cursor = new Date(startDate)
  const end = new Date(sorted[sorted.length - 1].date)
  while (cursor <= end) {
    const target = cursor.getTime()
    const point = sorted.find((p) => new Date(p.date).getTime() >= target)
    if (point && point.nav > 0) {
      units += monthlyAmount / point.nav
      invested += monthlyAmount
      out.push({
        date: point.date,
        invested: Math.round(invested),
        value: Math.round(units * point.nav),
      })
    }
    cursor.setMonth(cursor.getMonth() + 1)
  }
  // Final point at latest NAV.
  if (out.length) {
    out[out.length - 1] = {
      date: sorted[sorted.length - 1].date,
      invested,
      value: Math.round(units * latestNav),
    }
  }
  return out
}
