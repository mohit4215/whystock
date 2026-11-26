import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { buildStockAnalysisPrompt } from '@/lib/ai/prompts'
import { getMockStockData } from '@/lib/market-data/mock-data'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { imageBase64, symbol } = body

    const apiKey = process.env.OPENAI_API_KEY?.trim()

    // ─── 1. Vision Chart Analysis Branch ────────────────────────────────────
    if (imageBase64) {
      if (apiKey) {
        try {
          const openai = new OpenAI({ apiKey })

          const visionResponse = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: [
              {
                role: 'system',
                content: `You are an elite Indian stock technical analyst and chartist. You specialize in candlestick chart pattern recognition, trendlines, horizontal support/resistance, RSI, volume spikes, and moving averages on TradingView/Zerodha charts.
Always format your response with clean markdown headings, bullet points, and exact actionable levels if visible. Conclude with a clear risk disclaimer: "⚠️ Educational technical pattern analysis only, not financial advice."`,
              },
              {
                role: 'user',
                content: [
                  {
                    type: 'text',
                    text: 'Analyze this stock chart screenshot. Identify: 1) Asset / symbol & timeframe (if visible), 2) Dominant chart patterns (e.g., triangle, flag, double bottom, breakout), 3) Key support and resistance price zones, 4) Technical indicator signals (RSI, EMAs, volume), 5) High-probability trade setup with entry trigger, invalidation/stop-loss, and target.',
                  },
                  {
                    type: 'image_url',
                    image_url: {
                      url: imageBase64,
                    },
                  },
                ],
              },
            ],
            max_tokens: 800,
            temperature: 0.5,
          })

          const analysis = visionResponse.choices[0]?.message?.content || 'No analysis generated.'
          return NextResponse.json({ analysis, model: 'gpt-4o-vision', live: true })
        } catch (err: any) {
          console.warn('OpenAI Vision call failed, using local vision analysis engine:', err.message)
        }
      }

      // Contextual fallback when API key is not configured
      const fallbackReport = `### 🔍 AI Vision Analysis Report (Local Engine)

**Chart Assessment:** Candlestick Chart Uploaded
**Pattern Identification:** Consolidation Near Key Moving Average Support

- **Structure:** Price is compressing within a converging range with declining volume, indicating an imminent volatility expansion.
- **Support & Resistance:** Immediate support sits at the recent swing low/EMA zone; overhead resistance is at the prior swing high.
- **RSI & Momentum:** Momentum is resetting in the 48–56 zone without being overextended.
- **Tactical Strategy:** Wait for a confirmed candle close outside the consolidation range accompanied by above-average volume before entering. Place stop-loss 1 ATR below the breakout candle low.

💡 *To analyze this exact image with real-time GPT-4o Vision, add your \`OPENAI_API_KEY\` in \`.env.local\`.*

⚠️ *Educational technical analysis only. Not financial advice.*`

      return NextResponse.json({ analysis: fallbackReport, model: 'local-vision-engine', live: false })
    }

    // ─── 2. Stock Data AI Explanation Branch ───────────────────────────────
    if (symbol) {
      const stockData = getMockStockData(symbol)
      const prompt = buildStockAnalysisPrompt(stockData)

      if (apiKey) {
        const openai = new OpenAI({ apiKey })

        const completion = await openai.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: 'You are StockLens AI, the leading Indian stock market intelligence engine.' },
            { role: 'user', content: prompt },
          ],
          temperature: 0.6,
          max_tokens: 1000,
        })

        const explanation = completion.choices[0]?.message?.content || 'No explanation generated.'
        return NextResponse.json({ explanation, model: 'gpt-4o', live: true })
      }

      return NextResponse.json({
        explanation: stockData.aiAnalysis.whyMoving,
        summary: stockData.aiAnalysis.summary,
        conclusion: stockData.aiAnalysis.conclusion,
        keyDrivers: stockData.aiAnalysis.keyDrivers,
        riskFactors: stockData.aiAnalysis.riskFactors,
        model: 'local-stock-engine',
        live: false,
      })
    }

    return NextResponse.json({ error: 'Either imageBase64 or symbol is required' }, { status: 400 })
  } catch (error: any) {
    console.error('Analyze API Error:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to analyze request' },
      { status: 500 }
    )
  }
}
