import { NextRequest, NextResponse } from 'next/server'
import { authenticateUser, SESSION_COOKIE_NAME } from '@/lib/auth'
import { recordTrafficEvent } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email, password } = body

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const { user, token } = await authenticateUser(email, password)
    const { passwordHash, ...safeUser } = user

    await recordTrafficEvent({
      userId: user.id,
      userName: user.name,
      sessionId: req.cookies.get('stocklens_vid')?.value || user.id,
      path: '/login',
      eventType: 'user_login',
      userAgent: req.headers.get('user-agent') || undefined,
    })

    const res = NextResponse.json({ success: true, user: safeUser, token })
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30, // 30 days
    })

    return res
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Authentication failed' }, { status: 401 })
  }
}
