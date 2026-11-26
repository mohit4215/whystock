import { NextRequest, NextResponse } from 'next/server'
import { searchNSEUniverse } from '@/lib/market-data/nse-universe'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q') || ''
  const limit = Math.min(25, Math.max(1, parseInt(searchParams.get('limit') || '10', 10)))

  if (!q.trim()) {
    return NextResponse.json({ results: [] })
  }

  const results = searchNSEUniverse(q, limit)
  return NextResponse.json({
    query: q,
    count: results.length,
    results,
  })
}
