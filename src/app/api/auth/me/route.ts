import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser, getAvailableDemoUsers } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const { passwordHash, ...safeUser } = user
    const demoAccounts = await getAvailableDemoUsers()

    return NextResponse.json({
      user: safeUser,
      demoAccounts,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
