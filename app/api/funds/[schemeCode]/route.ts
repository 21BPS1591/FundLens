import { NextResponse } from 'next/server'
import { getSchemeWithManagers } from '@/lib/data/funds'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ schemeCode: string }> },
) {
  const { schemeCode } = await params
  const result = await getSchemeWithManagers(schemeCode)
  if (!result) {
    return NextResponse.json({ error: 'Fund not found' }, { status: 404 })
  }
  return NextResponse.json(result)
}
