import { NextRequest, NextResponse } from 'next/server'
import { marketData } from '@/lib/market-data'
import { runStrategyBacktest, BacktestStrategyId } from '@/lib/backtest'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const symbol = (searchParams.get('symbol') || 'RELIANCE').trim().toUpperCase()
    const strategy = (searchParams.get('strategy') || 'ema_9_21_atr') as BacktestStrategyId
    const capital = Number(searchParams.get('capital')) || 100000

    const stock = await marketData.getStockData(symbol)
    const result = runStrategyBacktest(symbol, stock.history, strategy, capital)

    return NextResponse.json(result)
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Backtest failed' }, { status: 500 })
  }
}
