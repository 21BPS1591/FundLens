import { NextRequest, NextResponse } from 'next/server'
import { getRollingReturns } from '@/lib/data/analytics'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ schemeCode: string }> },
) {
  const { schemeCode } = await params
  const window = req.nextUrl.searchParams.get('window') ?? '1y'
  const result = await getRollingReturns(schemeCode, window)
  if (!result) return NextResponse.json({ error: 'Fund not found' }, { status: 404 })
  return NextResponse.json(result)
}
