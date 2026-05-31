import { NextResponse } from 'next/server'
import { getStockHolders } from '@/lib/data/funds'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ stockName: string }> },
) {
  const { stockName } = await params
  const result = await getStockHolders(decodeURIComponent(stockName))
  if (!result) {
    return NextResponse.json({ error: 'No fund holdings found for this stock' }, { status: 404 })
  }
  return NextResponse.json(result)
}
