import { NextResponse } from 'next/server'
import { getAmcDetail } from '@/lib/data/funds'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ amcId: string }> },
) {
  const { amcId } = await params
  const data = await getAmcDetail(amcId)
  if (!data) return NextResponse.json({ error: 'Fund house not found' }, { status: 404 })
  return NextResponse.json(data)
}
