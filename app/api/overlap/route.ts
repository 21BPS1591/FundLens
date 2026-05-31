import { NextResponse } from 'next/server'
import { computeOverlap } from '@/lib/data/overlap-service'

export async function POST(req: Request) {
  let body: { schemeCodes?: string[]; month?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const codes = body.schemeCodes ?? []
  if (codes.length < 2 || codes.length > 5) {
    return NextResponse.json(
      { error: 'Provide between 2 and 5 scheme codes' },
      { status: 400 },
    )
  }
  try {
    const result = await computeOverlap(codes, body.month)
    return NextResponse.json(result)
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Overlap computation failed' },
      { status: 404 },
    )
  }
}
