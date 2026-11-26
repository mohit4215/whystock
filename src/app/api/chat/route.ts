import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { CHAT_SYSTEM_PROMPT } from '@/lib/ai/prompts'
import { getMockStockData } from '@/lib/market-data/mock-data'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { messages, symbol, stockName } = body

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages array is required' }, { status: 400 })
    }

    const apiKey = process.env.OPENAI_API_KEY?.trim()
    const lastUserMessage = messages[messages.length - 1]?.content || ''

    // Optional context injection if symbol is provided
    let stockContext = ''
    if (symbol) {
      try {
        const stockData = getMockStockData(symbol)
        const q = stockData.quote
        const t = stockData.technicals
        stockContext = `\n\nCURRENT STOCK CONTEXT FOR ${q.name} (${q.symbol}):
- Price: ₹${q.price} (${q.changePercent > 0 ? '+' : ''}${q.changePercent.toFixed(2)}%)
- 52W High: ₹${q.week52High}, 52W Low: ₹${q.week52Low}
- Volume: ${(q.volume / 1000000).toFixed(2)}M (30d avg: ${(q.avgVolume30d / 1000000).toFixed(2)}M)
- RSI (14): ${t.rsi14}
- 9 EMA: ₹${t.ema9 ?? (q.price * 0.991).toFixed(2)}, 21 EMA: ₹${t.ema21 ?? (q.price * 0.975).toFixed(2)}
- 20 EMA: ₹${t.ema20}, 50 EMA: ₹${t.ema50}, 200 EMA: ₹${t.ema200}
- Key Resistance: ₹${t.resistance.join(', ₹')}
- Key Support: ₹${t.support.join(', ₹')}
- Supertrend: ${t.supertrend.trend.toUpperCase()} (₹${t.supertrend.value})
- Sector: ${q.sector}`
      } catch {
        // If symbol not in mock data, proceed without detailed context
      }
    }

    if (apiKey) {
      try {
        const openai = new OpenAI({ apiKey })

        const systemMessage = {
          role: 'system' as const,
          content: `${CHAT_SYSTEM_PROMPT}${stockContext}`,
        }

        const formattedMessages = messages.map((m: any) => ({
          role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
          content: m.content,
        }))

        const completion = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [systemMessage, ...formattedMessages],
          temperature: 0.7,
          max_tokens: 600,
        })

        const reply = completion.choices[0]?.message?.content || 'No response generated.'
        return NextResponse.json({ reply, model: 'gpt-4o-mini', live: true })
      } catch (err: any) {
        console.warn('OpenAI API call failed, falling back to local copilot:', err.message)
        // If quota exceeded or network issue, proceed to local contextual engine below
      }
    }

    // Dynamic contextual fallback when API key is not yet set
    const qLower = lastUserMessage.toLowerCase()
    let reply = ''

    if (symbol) {
      const stockData = getMockStockData(symbol)
      const { quote, technicals } = stockData
      const isBullish = (technicals.ema9 ?? quote.price) > (technicals.ema21 ?? quote.price)

      if (qLower.includes('support') || qLower.includes('level')) {
        reply = `For **${quote.name} (${quote.symbol})**, key immediate support sits at **₹${technicals.support[0]}** (matching EMA 20/50 support). Major institutional support is at **₹${technicals.support[1]}** (near EMA 200). If price breaks below ₹${technicals.support[0]}, watch for consolidation before taking fresh entries.\n\n⚠️ Educational analysis only, not financial advice.`
      } else if (qLower.includes('buy') || qLower.includes('good') || qLower.includes('entry')) {
        reply = `**${quote.symbol}** is currently trading at **₹${quote.price}** (${quote.changePercent > 0 ? '+' : ''}${quote.changePercent}% today). Technical momentum shows a ${isBullish ? 'bullish 9 > 21 EMA configuration with RSI at ' + technicals.rsi14 : 'cautious alignment near support'}. If considering an entry, look for pullbacks toward ₹${technicals.ema20} with a stop loss below ₹${technicals.support[0]}.\n\n⚠️ Always calculate position size to cap risk to 1-2% of total capital. Not financial advice.`
      } else if (qLower.includes('stop') || qLower.includes('loss') || qLower.includes('risk')) {
        const atr = technicals.atr14 ?? +(quote.price * 0.021).toFixed(2)
        const stopLoss = (quote.price - 2 * atr).toFixed(2)
        reply = `Using HiTrade's 2x ATR volatility formula, the suggested dynamic Stop-Loss for **${quote.symbol}** is **₹${stopLoss}** (ATR: ₹${atr}). This gives the trade sufficient room to breathe without getting shaken out by normal intraday noise.\n\n⚠️ Not financial advice.`
      } else if (qLower.includes('target') || qLower.includes('resistance')) {
        reply = `Upside targets for **${quote.symbol}**: Target 1 is at immediate resistance **₹${technicals.resistance[0]}** (+${(((technicals.resistance[0] - quote.price) / quote.price) * 100).toFixed(1)}%). If broken with sustained volume, Target 2 is **₹${technicals.resistance[1]}**.\n\n⚠️ Targets are technical projections, not guarantees.`
      } else if (qLower.includes('rsi') || qLower.includes('momentum')) {
        reply = `Current 14-day RSI for **${quote.symbol}** is **${technicals.rsi14}**. This indicates ${technicals.rsi14 > 70 ? 'overbought territory (caution on fresh longs)' : technicals.rsi14 < 30 ? 'oversold conditions (potential bounce setup)' : 'healthy momentum in the neutral-to-bullish zone'}.\n\n⚠️ Check multi-timeframe alignment before entering.`
      } else {
        reply = `Based on current technicals for **${quote.name} (${quote.symbol})**, price is at **₹${quote.price}** with ${isBullish ? 'bullish momentum' : 'consolidation'}. Key support: ₹${technicals.support[0]}, Resistance: ₹${technicals.resistance[0]}.\n\n💡 *Tip: Add your \`OPENAI_API_KEY\` in \`.env.local\` to unlock live GPT-4o conversational AI capabilities!*\n\n⚠️ Educational only, not financial advice.`
      }
    } else {
      reply = `I am StockLens AI, your Indian stock market analyst. Ask me about any NSE stock (support, resistance, stop loss, targets, or indicators).\n\n💡 *Tip: Add your \`OPENAI_API_KEY\` in \`.env.local\` to connect live GPT-4o!*\n\n⚠️ Educational only, not financial advice.`
    }

    return NextResponse.json({ reply, model: 'local-copilot-engine', live: false })
  } catch (error: any) {
    console.error('Chat API Error:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to process chat query' },
      { status: 500 }
    )
  }
}
