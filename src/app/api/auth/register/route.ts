import { NextRequest, NextResponse } from 'next/server'
import { registerNewUser, SESSION_COOKIE_NAME } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, email, password, tradingStyle, defaultCapital, riskPerTradePct, preferredBroker } = body

    if (!name || !email) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 })
    }

    const { user, token } = await registerNewUser({
      name,
      email,
      password,
      tradingStyle,
      defaultCapital: defaultCapital ? Number(defaultCapital) : undefined,
      riskPerTradePct: riskPerTradePct ? Number(riskPerTradePct) : undefined,
      preferredBroker,
    })

    const { passwordHash, ...safeUser } = user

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
    return NextResponse.json({ error: err.message || 'Registration failed' }, { status: 400 })
  }
}
