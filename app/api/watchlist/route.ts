import { NextResponse } from 'next/server'
import { getWatchlist, addToWatchlist } from '@/lib/data/watchlist'

export async function GET() {
  try {
    const items = await getWatchlist()
    return NextResponse.json({ items })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed'
    const status = msg === 'Not authenticated' ? 401 : 500
    return NextResponse.json({ error: msg }, { status })
  }
}

export async function POST(req: Request) {
  let body: {
    schemeCode?: string
    alertManagerChange?: boolean
    alertCashThreshold?: number | null
    alertTopHoldingExit?: boolean
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  if (!body.schemeCode) {
    return NextResponse.json({ error: 'schemeCode is required' }, { status: 400 })
  }
  try {
    const item = await addToWatchlist({
      schemeCode: body.schemeCode,
      alertManagerChange: body.alertManagerChange,
      alertCashThreshold: body.alertCashThreshold,
      alertTopHoldingExit: body.alertTopHoldingExit,
    })
    return NextResponse.json({ item })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed'
    const status = msg === 'Not authenticated' ? 401 : 500
    return NextResponse.json({ error: msg }, { status })
  }
}
