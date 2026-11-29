import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { recordTrafficEvent } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { path, eventType, symbol } = body

    if (!path) {
      return NextResponse.json({ error: 'Path is required' }, { status: 400 })
    }

    const user = await getCurrentUser(req)
    let visitorId = req.cookies.get('stocklens_vid')?.value
    const isNewVisitor = !visitorId
    if (!visitorId) {
      visitorId = `vis_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
    }

    await recordTrafficEvent({
      userId: user?.id,
      userName: user?.name || 'Guest',
      sessionId: visitorId,
      path,
      eventType: eventType || (path.startsWith('/stock/') ? 'stock_view' : 'page_view'),
      symbol: symbol || (path.startsWith('/stock/') ? path.split('/stock/')[1]?.split('/')[0]?.toUpperCase() : undefined),
      userAgent: req.headers.get('user-agent') || undefined,
    })

    const res = NextResponse.json({ ok: true })
    if (isNewVisitor) {
      res.cookies.set('stocklens_vid', visitorId, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
      })
    }
    return res
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
