import { NextResponse } from 'next/server'
import { getConsistencyAnalysis } from '@/lib/data/analytics'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ schemeCode: string }> },
) {
  const { schemeCode } = await params
  const result = await getConsistencyAnalysis(schemeCode)
  if (!result) return NextResponse.json({ error: 'Fund not found' }, { status: 404 })
  return NextResponse.json(result)
}
