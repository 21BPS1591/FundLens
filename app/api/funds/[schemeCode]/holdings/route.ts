import { NextRequest, NextResponse } from 'next/server'
import { getHoldings, getScheme } from '@/lib/data/funds'
import { LATEST_HOLDINGS_MONTH } from '@/lib/data/mock'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ schemeCode: string }> },
) {
  const { schemeCode } = await params
  if (!(await getScheme(schemeCode))) {
    return NextResponse.json({ error: 'Fund not found' }, { status: 404 })
  }
  const monthParam = req.nextUrl.searchParams.get('month')
  const month = monthParam ? `${monthParam}-01`.slice(0, 10) : LATEST_HOLDINGS_MONTH
  const holdings = await getHoldings(schemeCode, month)
  return NextResponse.json({ holdings, month })
}
