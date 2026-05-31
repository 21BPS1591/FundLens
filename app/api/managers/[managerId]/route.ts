import { NextResponse } from 'next/server'
import { getManager, getManagerCareer } from '@/lib/data/funds'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ managerId: string }> },
) {
  const { managerId } = await params
  const manager = await getManager(managerId)
  if (!manager) {
    return NextResponse.json({ error: 'Manager not found' }, { status: 404 })
  }
  const career = await getManagerCareer(managerId)
  return NextResponse.json({ manager, schemes: manager.currentSchemes, career })
}
