import { NextResponse } from 'next/server'
import { getScheme, getReturns, getNavHistory } from '@/lib/data/funds'

export async function POST(req: Request) {
  let body: { schemeCodes?: string[] }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const codes = body.schemeCodes ?? []
  if (codes.length < 2 || codes.length > 4) {
    return NextResponse.json(
      { error: 'Provide between 2 and 4 scheme codes' },
      { status: 400 },
    )
  }

  const funds = []
  for (const code of codes) {
    const scheme = await getScheme(code)
    if (!scheme) {
      return NextResponse.json(
        { error: `Fund not found: ${code}` },
        { status: 404 },
      )
    }
    funds.push({
      ...scheme,
      returns: await getReturns(code),
      nav: await getNavHistory(code, 'max'),
    })
  }

  return NextResponse.json({ funds })
}
