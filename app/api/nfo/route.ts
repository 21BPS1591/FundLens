import { NextRequest, NextResponse } from 'next/server'
import { getNfos } from '@/lib/data/funds'

export async function GET(req: NextRequest) {
  const months = Number(req.nextUrl.searchParams.get('months') ?? 36) || 36
  const nfos = await getNfos(months)
  return NextResponse.json({ nfos })
}
