import { NextRequest, NextResponse } from 'next/server'
import { listFunds, type ListFundsParams } from '@/lib/data/funds'

function num(v: string | null): number | undefined {
  if (v == null || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams
    const params: ListFundsParams = {
      search: sp.get('search') ?? undefined,
      category: sp.get('category') ?? undefined,
      subCategory: sp.get('sub_category') ?? undefined,
      planType: sp.get('plan_type') ?? undefined,
      riskLevel: sp.get('risk_level') ?? undefined,
      fundType: sp.get('fund_type') ?? undefined,
      expenseRatioMax: num(sp.get('expense_ratio_max')),
      aumMin: num(sp.get('aum_min')),
      aumMax: num(sp.get('aum_max')),
      managerId: sp.get('manager_id') ?? undefined,
      limit: num(sp.get('limit')) ?? 20,
      offset: num(sp.get('offset')) ?? 0,
      sortBy: (sp.get('sort_by') as ListFundsParams['sortBy']) ?? undefined,
      sortOrder: (sp.get('sort_order') as 'asc' | 'desc') ?? undefined,
    }
    const result = await listFunds(params)
    return NextResponse.json(result)
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to list funds' },
      { status: 500 },
    )
  }
}
