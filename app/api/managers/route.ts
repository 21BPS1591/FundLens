import { NextRequest, NextResponse } from 'next/server'
import { getManagers } from '@/lib/data/funds'

export async function GET(req: NextRequest) {
  const search = req.nextUrl.searchParams.get('search') ?? undefined
  const limit = Number(req.nextUrl.searchParams.get('limit') ?? 200) || 200
  const managers = await getManagers(search, limit)
  return NextResponse.json({ managers })
}
