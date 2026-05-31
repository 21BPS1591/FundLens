import { NextResponse } from 'next/server'
import { getAmcs } from '@/lib/data/funds'

export async function GET() {
  const amcs = await getAmcs()
  return NextResponse.json({ amcs })
}
