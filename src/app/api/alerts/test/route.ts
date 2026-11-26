import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getUserAlertConfig, addDBAlertToHistory } from '@/lib/db'
import { dispatchAlert } from '@/lib/alerts'
import { AlertPayload } from '@/lib/alerts/types'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const body = await req.json().catch(() => ({}))

    const config = body.config || (await getUserAlertConfig(user.id))

    const testAlert: AlertPayload = {
      symbol: body.symbol || 'RELIANCE',
      name: body.name || 'Reliance Industries Ltd',
      triggerType: 'test',
      title: '9/21 EMA Bullish Momentum Breakout Confirmed',
      message:
        'HiTrade 9 EMA crossed above 21 EMA with 2.4x volume surge. Stop Loss: ₹2,880. Target 1: ₹3,100 (1:2 R:R).',
      price: body.price || 2985.5,
      level: 2980.0,
      action: 'BUY',
      timestamp: new Date().toISOString(),
    }

    const results = await dispatchAlert(config, testAlert)
    await addDBAlertToHistory(testAlert, user.id)

    const hasTelegramError = results.telegram && !results.telegram.success
    const hasWebhookError = results.webhook && !results.webhook.success

    if (hasTelegramError && hasWebhookError) {
      return NextResponse.json(
        {
          success: false,
          error: `Telegram: ${results.telegram?.error}. Webhook: ${results.webhook?.error}`,
          results,
        },
        { status: 400 }
      )
    }

    if (hasTelegramError) {
      return NextResponse.json(
        { success: false, error: results.telegram?.error, results },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Test trading alert dispatched successfully!',
      results,
      alert: testAlert,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
