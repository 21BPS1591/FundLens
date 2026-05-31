import { NextRequest, NextResponse } from 'next/server'
import { getNavHistory, getScheme } from '@/lib/data/funds'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ schemeCode: string }> },
) {
  const { schemeCode } = await params
  if (!(await getScheme(schemeCode))) {
    return NextResponse.json({ error: 'Fund not found' }, { status: 404 })
  }
  const period = req.nextUrl.searchParams.get('period') ?? '1y'
  const nav = await getNavHistory(schemeCode, period)
  return NextResponse.json({ nav })
}
