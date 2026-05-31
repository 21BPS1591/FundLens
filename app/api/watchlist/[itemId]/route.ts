import { NextResponse } from 'next/server'
import { removeWatchlistItem, updateWatchlistItem } from '@/lib/data/watchlist'

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ itemId: string }> },
) {
  const { itemId } = await params
  let body: {
    alertManagerChange?: boolean
    alertCashThreshold?: number | null
    alertTopHoldingExit?: boolean
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  try {
    await updateWatchlistItem(itemId, body)
    return NextResponse.json({ success: true })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed'
    const status = msg === 'Not authenticated' ? 401 : 500
    return NextResponse.json({ error: msg }, { status })
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ itemId: string }> },
) {
  const { itemId } = await params
  try {
    await removeWatchlistItem(itemId)
    return NextResponse.json({ success: true })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed'
    const status = msg === 'Not authenticated' ? 401 : 500
    return NextResponse.json({ error: msg }, { status })
  }
}
