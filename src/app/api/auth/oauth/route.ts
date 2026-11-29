import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/db/supabase'
import { findDBUserByEmail, saveDBUser, recordTrafficEvent } from '@/lib/db'
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth'
import { UserProfile } from '@/lib/auth/types'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { accessToken } = await req.json()
    if (!accessToken) {
      return NextResponse.json({ error: 'Access token is required' }, { status: 400 })
    }

    const sb = getSupabaseAdmin()
    if (!sb) {
      return NextResponse.json({ error: 'Supabase is not configured' }, { status: 500 })
    }

    const { data, error } = await sb.auth.getUser(accessToken)
    if (error || !data.user || !data.user.email) {
      return NextResponse.json({ error: error?.message || 'Invalid OAuth user' }, { status: 401 })
    }

    const sbUser = data.user
    const email = sbUser.email!.toLowerCase().trim()
    const displayName =
      sbUser.user_metadata?.full_name ||
      sbUser.user_metadata?.name ||
      email.split('@')[0]

    let user = await findDBUserByEmail(email)
    const isNewUser = !user

    if (!user) {
      user = {
        id: `user_${sbUser.id}`,
        name: displayName,
        email,
        role: 'trader',
        avatar: sbUser.user_metadata?.avatar_url,
        tradingStyle: 'swing',
        defaultCapital: 500000,
        riskPerTradePct: 2.0,
        preferredBroker: 'zerodha',
        createdAt: new Date().toISOString(),
      }
      await saveDBUser(user)
    }

    await recordTrafficEvent({
      userId: user.id,
      userName: user.name,
      sessionId: req.cookies.get('stocklens_vid')?.value || user.id,
      path: '/auth/google',
      eventType: isNewUser ? 'user_signup' : 'user_login',
      userAgent: req.headers.get('user-agent') || undefined,
    })

    const token = createSessionToken(user.id)
    const { passwordHash, ...safeUser } = user as UserProfile

    const res = NextResponse.json({ success: true, user: safeUser })
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    })

    return res
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'OAuth failed' }, { status: 500 })
  }
}
