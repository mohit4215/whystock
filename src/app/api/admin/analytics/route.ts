import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/auth'
import { getAnalyticsSummary } from '@/lib/db'

export const dynamic = 'force-dynamic'

const OWNER_EMAILS = ['mohit@stocklens.ai', 'mohit4215@gmail.com', 'mohitagarwal4215@gmail.com']

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req)
    const adminKey = req.headers.get('x-admin-key')
    const expectedKey = process.env.ADMIN_ACCESS_KEY || 'MohitAdmin@2026'

    const isOwner =
      Boolean(user && (user.role === 'admin' || OWNER_EMAILS.includes(user.email.toLowerCase()))) ||
      Boolean(adminKey && adminKey === expectedKey)

    if (!isOwner) {
      return NextResponse.json(
        { error: 'Admin access required. Please sign in as the owner or enter the Admin Passkey.' },
        { status: 401 }
      )
    }

    const summary = await getAnalyticsSummary()
    return NextResponse.json(summary)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
