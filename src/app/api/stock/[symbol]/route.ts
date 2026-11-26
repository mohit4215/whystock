import { NextRequest, NextResponse } from 'next/server'
import { marketData } from '@/lib/market-data'

export const dynamic = 'force-dynamic'

export async function GET(
  req: NextRequest,
  { params }: { params: { symbol: string } }
) {
  try {
    const symbol = params.symbol.toUpperCase()
    const data = await marketData.getStockData(symbol)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error(`Error in /api/stock/${params.symbol}:`, error)
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch stock data' },
      { status: 500 }
    )
  }
}
