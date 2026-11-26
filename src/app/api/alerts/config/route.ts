import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getUserAlertConfig, saveUserAlertConfig, getDBAlertHistory } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const config = await getUserAlertConfig(user.id)
    const history = await getDBAlertHistory(user.id)

    return NextResponse.json({ config, history, userId: user.id })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const body = await req.json()

    const saved = await saveUserAlertConfig(body, user.id)
    return NextResponse.json({ success: true, config: saved })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
