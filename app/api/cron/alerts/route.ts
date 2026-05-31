import { NextRequest, NextResponse } from 'next/server'
import { runAlertChecks } from '@/lib/alerts/engine'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Monthly alert run. Protected by CRON_SECRET (sent as a Bearer token or the
 * `?key=` param). Invoked by Vercel Cron / pg_cron / GitHub Actions.
 * Pass ?dryRun=1 to evaluate without sending or logging.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  const auth = req.headers.get('authorization')?.replace('Bearer ', '')
  const key = req.nextUrl.searchParams.get('key')
  if (!secret || (auth !== secret && key !== secret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const dryRun = req.nextUrl.searchParams.get('dryRun') === '1'
  try {
    const result = await runAlertChecks({ dryRun })
    return NextResponse.json(result)
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Alert run failed' },
      { status: 500 },
    )
  }
}
