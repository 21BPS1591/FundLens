import { NextResponse } from 'next/server'
import { getEtfFunds } from '@/lib/data/funds'

export async function GET() {
  const funds = await getEtfFunds()
  return NextResponse.json({ funds })
}
