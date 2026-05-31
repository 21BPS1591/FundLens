import { NextRequest, NextResponse } from 'next/server'
import { getManager } from '@/lib/data/funds'
import type { Manager } from '@/lib/types'

export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get('ids') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3)
  if (ids.length < 2) {
    return NextResponse.json({ error: 'Provide 2–3 manager ids' }, { status: 400 })
  }
  const managers = (await Promise.all(ids.map(getManager))).filter(
    (m): m is Manager => m !== null,
  )
  return NextResponse.json({ managers })
}
