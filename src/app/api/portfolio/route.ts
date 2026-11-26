import { NextRequest, NextResponse } from 'next/server'
import { getDBHoldings, addDBHolding, removeDBHolding } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { marketData } from '@/lib/market-data'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const rawHoldings = await getDBHoldings(user.id)

    // Hydrate each holding with live market price and compute P&L
    const hydrated = await Promise.all(
      rawHoldings.map(async (h) => {
        try {
          const stock = await marketData.getStockData(h.symbol)
          const livePrice = stock.quote.price
          const currentValue = livePrice * h.qty
          const invested = h.avgCost * h.qty
          const pnl = currentValue - invested
          const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0

          return {
            symbol: h.symbol,
            name: stock.quote.name || h.name,
            qty: h.qty,
            avgCost: h.avgCost,
            price: livePrice,
            currentValue: +currentValue.toFixed(2),
            investedValue: +invested.toFixed(2),
            pnl: +pnl.toFixed(2),
            pnlPct: +pnlPct.toFixed(2),
            sector: h.sector || stock.quote.sector || 'General',
            weight: 0,
            risk: 'low' as 'low' | 'medium' | 'high',
          }
        } catch {
          const invested = h.avgCost * h.qty
          return {
            symbol: h.symbol,
            name: h.name,
            qty: h.qty,
            avgCost: h.avgCost,
            price: h.avgCost,
            currentValue: invested,
            investedValue: invested,
            pnl: 0,
            pnlPct: 0,
            sector: h.sector || 'General',
            weight: 0,
            risk: 'low' as 'low' | 'medium' | 'high',
          }
        }
      })
    )

    const totalPortfolioValue = hydrated.reduce((acc, h) => acc + h.currentValue, 0)
    const totalInvested = hydrated.reduce((acc, h) => acc + h.investedValue, 0)
    const totalPnl = totalPortfolioValue - totalInvested
    const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0

    // Compute weights & risk rating
    const holdingsWithWeights = hydrated.map((h) => {
      const weight = totalPortfolioValue > 0 ? Math.round((h.currentValue / totalPortfolioValue) * 100) : 0
      const risk: 'low' | 'medium' | 'high' = weight > 40 ? 'high' : weight > 25 ? 'medium' : 'low'
      return {
        ...h,
        weight,
        risk,
      }
    })

    return NextResponse.json({
      userId: user.id,
      userName: user.name,
      holdings: holdingsWithWeights,
      summary: {
        totalValue: +totalPortfolioValue.toFixed(2),
        totalInvested: +totalInvested.toFixed(2),
        totalPnl: +totalPnl.toFixed(2),
        totalPnlPct: +totalPnlPct.toFixed(2),
      },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    const body = await req.json()
    const { symbol, name, qty, avgCost, sector } = body

    if (!symbol || !qty || !avgCost) {
      return NextResponse.json(
        { error: 'Symbol, quantity, and average cost are required' },
        { status: 400 }
      )
    }

    const holdings = await addDBHolding(
      {
        symbol,
        name: name || `${symbol} Limited`,
        qty: Number(qty),
        avgCost: Number(avgCost),
        sector,
      },
      user.id
    )

    return NextResponse.json({ success: true, holdings, userId: user.id })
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

    const holdings = await removeDBHolding(symbol, user.id)
    return NextResponse.json({ success: true, holdings, userId: user.id })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
