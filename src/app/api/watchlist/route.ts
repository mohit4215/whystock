import { NextRequest, NextResponse } from 'next/server'
import {
  getDBWatchlist,
  addToDBWatchlist,
  removeFromDBWatchlist,
  toggleDBWatchlistAlert,
} from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { marketData } from '@/lib/market-data'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const rawItems = await getDBWatchlist(user.id)

    // Hydrate each item with live market price and daily change
    const hydratedItems = await Promise.all(
      rawItems.map(async (item) => {
        try {
          const stock = await marketData.getStockData(item.symbol)
          return {
            symbol: item.symbol,
            name: stock.quote.name || item.name,
            price: stock.quote.price,
            change: stock.quote.changePercent,
            targetPrice: item.targetPrice || stock.technicals.resistance[0] || +(stock.quote.price * 1.08).toFixed(2),
            stopLoss: item.stopLoss || stock.technicals.support[0] || +(stock.quote.price * 0.95).toFixed(2),
            alertActive: item.alertActive,
            addedAt: item.addedAt,
          }
        } catch {
          return {
            ...item,
            price: 1000,
            change: 0,
            targetPrice: item.targetPrice || 1100,
            stopLoss: item.stopLoss || 950,
          }
        }
      })
    )

    return NextResponse.json({ items: hydratedItems, userId: user.id, userName: user.name })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const body = await req.json()
    const { symbol, name, targetPrice, stopLoss } = body

    if (!symbol) {
      return NextResponse.json({ error: 'Symbol is required' }, { status: 400 })
    }

    const items = await addToDBWatchlist(
      {
        symbol,
        name: name || `${symbol} Limited`,
        targetPrice: targetPrice ? Number(targetPrice) : undefined,
        stopLoss: stopLoss ? Number(stopLoss) : undefined,
      },
      user.id
    )

    return NextResponse.json({ success: true, items, userId: user.id })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const { searchParams } = new URL(req.url)
    const symbol = searchParams.get('symbol')

    if (!symbol) {
      return NextResponse.json({ error: 'Symbol query parameter is required' }, { status: 400 })
    }

    const items = await removeFromDBWatchlist(symbol, user.id)
    return NextResponse.json({ success: true, items, userId: user.id })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const body = await req.json()
    const { symbol } = body

    if (!symbol) {
      return NextResponse.json({ error: 'Symbol is required' }, { status: 400 })
    }

    const items = await toggleDBWatchlistAlert(symbol, user.id)
    return NextResponse.json({ success: true, items, userId: user.id })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
