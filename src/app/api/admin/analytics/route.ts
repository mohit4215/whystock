import { NextResponse } from 'next/server'
import { getAnalyticsSummary } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const summary = await getAnalyticsSummary()
    return NextResponse.json(summary)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
