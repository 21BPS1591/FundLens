import { NextResponse } from 'next/server'
import { getReturns, getScheme } from '@/lib/data/funds'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ schemeCode: string }> },
) {
  const { schemeCode } = await params
  if (!(await getScheme(schemeCode))) {
    return NextResponse.json({ error: 'Fund not found' }, { status: 404 })
  }
  const returns = await getReturns(schemeCode)
  return NextResponse.json({ returns })
}
