import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getUserAlertConfig, getDBWatchlist, addDBAlertToHistory } from '@/lib/db'
import { dispatchAlert } from '@/lib/alerts'
import { AlertPayload } from '@/lib/alerts/types'
import { marketData } from '@/lib/market-data'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const config = await getUserAlertConfig(user.id)
    const watchlist = await getDBWatchlist(user.id)

    const triggeredAlerts: AlertPayload[] = []

    for (const item of watchlist) {
      if (!item.alertActive) continue

      try {
        const stock = await marketData.getStockData(item.symbol)
        const price = stock.quote.price
        const tech = stock.technicals

        // 1. Target Price Reached
        if (config.notifyTargetHit && item.targetPrice && price >= item.targetPrice) {
          triggeredAlerts.push({
            symbol: item.symbol,
            name: stock.quote.name || item.name,
            triggerType: 'target_reached',
            title: `Target Price Reached (₹${item.targetPrice})`,
            message: `Stock touched target level ₹${item.targetPrice} with current price at ₹${price}. Consider booking profit or trailing Stop Loss.`,
            price,
            level: item.targetPrice,
            action: 'ALERT',
            timestamp: new Date().toISOString(),
          })
        }

        // 2. Stop Loss Breached
        if (config.notifyStopLoss && item.stopLoss && price <= item.stopLoss) {
          triggeredAlerts.push({
            symbol: item.symbol,
            name: stock.quote.name || item.name,
            triggerType: 'stop_loss_breached',
            title: `Stop Loss Level Breached (₹${item.stopLoss})`,
            message: `Price fell below risk management stop loss of ₹${item.stopLoss}. Capital protection rule triggered.`,
            price,
            level: item.stopLoss,
            action: 'SELL',
            timestamp: new Date().toISOString(),
          })
        }

        // 3. 9/21 EMA Momentum Breakout
        if (config.notifyEmaCrossover && tech.ema9 && tech.ema21) {
          if (tech.ema9 > tech.ema21 && stock.quote.changePercent > 1.2) {
            triggeredAlerts.push({
              symbol: item.symbol,
              name: stock.quote.name || item.name,
              triggerType: 'ema_bullish_cross',
              title: `HiTrade 9/21 EMA Bullish Momentum Trigger`,
              message: `9 EMA (₹${tech.ema9}) > 21 EMA (₹${tech.ema21}) with ${stock.quote.changePercent}% intraday expansion. High-probability trend continuation.`,
              price,
              level: tech.ema9,
              action: 'BUY',
              timestamp: new Date().toISOString(),
            })
          }
        }

        // 4. RSI Extreme Alert
        if (config.notifyRsiExtreme && tech.rsi14) {
          if (tech.rsi14 <= 32) {
            triggeredAlerts.push({
              symbol: item.symbol,
              name: stock.quote.name || item.name,
              triggerType: 'rsi_oversold',
              title: `RSI Oversold Bounce Signal (${tech.rsi14.toFixed(1)})`,
              message: `RSI is currently ${tech.rsi14.toFixed(1)} indicating severe oversold exhaustion. Watch for mean-reversion reversal.`,
              price,
              level: tech.rsi14,
              action: 'BUY',
              timestamp: new Date().toISOString(),
            })
          }
        }
      } catch (e) {
        // Continue evaluating other stocks
      }
    }

    // Dispatch all triggered alerts
    const dispatchResults = []
    for (const alert of triggeredAlerts) {
      await addDBAlertToHistory(alert, user.id)
      const res = await dispatchAlert(config, alert)
      dispatchResults.push({ alert: alert.symbol, res })
    }

    return NextResponse.json({
      success: true,
      scannedCount: watchlist.length,
      triggeredCount: triggeredAlerts.length,
      alerts: triggeredAlerts,
      dispatchResults,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
