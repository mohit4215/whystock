import YahooFinance from 'yahoo-finance2'
import type { FullStockData, MarketOverview, ScannerResult, AIMarketSummary, StockQuote, OHLCV } from '../types'
import { getMockStockData, getMockMarketOverview, getMockScannerResults, getMockAIMarketSummary } from './mock-data'
import { searchNSEUniverse, findNSEStock } from './nse-universe'
import { calculateTechnicalsFromHistory, generateSignalsFromTechnicals } from './technical-calculator'

const yf = new YahooFinance({ suppressNotices: ['yahooSurvey'] })

export class YahooFinanceProvider {
  async getStockData(symbol: string): Promise<FullStockData> {
    const cleanSym = symbol.trim().toUpperCase()
    const nseSymbol = cleanSym.endsWith('.NS') || cleanSym.endsWith('.BO') ? cleanSym : `${cleanSym}.NS`

    try {
      const [quoteRes, chartRes] = await Promise.all([
        yf.quote(nseSymbol),
        yf.chart(nseSymbol, {
          period1: new Date(Date.now() - 365 * 86400000), // ~1 full year daily candles
          interval: '1d',
        }),
      ])

      const fallbackMock = getMockStockData(cleanSym)
      const nseMeta = findNSEStock(cleanSym)

      const price = +(quoteRes.regularMarketPrice || quoteRes.ask || fallbackMock.quote.price).toFixed(2)
      const prevClose = +(quoteRes.regularMarketPreviousClose || price).toFixed(2)
      const change = +(quoteRes.regularMarketChange || price - prevClose).toFixed(2)
      const changePercent = +(quoteRes.regularMarketChangePercent || (change / prevClose) * 100).toFixed(2)

      const quote: StockQuote = {
        symbol: cleanSym,
        name: nseMeta?.name || quoteRes.shortName || quoteRes.longName || `${cleanSym} Limited`,
        exchange: 'NSE',
        price,
        change,
        changePercent,
        open: +(quoteRes.regularMarketOpen || price).toFixed(2),
        high: +(quoteRes.regularMarketDayHigh || price).toFixed(2),
        low: +(quoteRes.regularMarketDayLow || price).toFixed(2),
        previousClose: prevClose,
        volume: quoteRes.regularMarketVolume || 1000000,
        avgVolume10d: quoteRes.averageDailyVolume10Day || 1200000,
        avgVolume30d: quoteRes.averageDailyVolume3Month || 1000000,
        avgVolume90d: quoteRes.averageDailyVolume3Month || 900000,
        marketCap: quoteRes.marketCap || price * 100000000,
        week52High: +(quoteRes.fiftyTwoWeekHigh || price * 1.25).toFixed(2),
        week52Low: +(quoteRes.fiftyTwoWeekLow || price * 0.75).toFixed(2),
        sector: fallbackMock.quote.sector,
        industry: fallbackMock.quote.industry,
        pe: quoteRes.trailingPE ? +quoteRes.trailingPE.toFixed(1) : fallbackMock.quote.pe,
        pb: quoteRes.priceToBook ? +quoteRes.priceToBook.toFixed(2) : fallbackMock.quote.pb,
        eps: quoteRes.epsTrailingTwelveMonths ? +quoteRes.epsTrailingTwelveMonths.toFixed(2) : fallbackMock.quote.eps,
        dividendYield: quoteRes.dividendYield ? +(quoteRes.dividendYield * 100).toFixed(2) : fallbackMock.quote.dividendYield,
        beta: quoteRes.beta ? +quoteRes.beta.toFixed(2) : fallbackMock.quote.beta,
        timestamp: Date.now(),
      }

      // Convert Chart Quotes to OHLCV History
      const rawQuotes = chartRes.quotes || []
      const history: OHLCV[] = rawQuotes
        .filter((q) => q.close !== null && q.close !== undefined)
        .map((q) => ({
          date: new Date(q.date).toISOString().split('T')[0],
          open: +(q.open ?? q.close ?? price).toFixed(2),
          high: +(q.high ?? q.close ?? price).toFixed(2),
          low: +(q.low ?? q.close ?? price).toFixed(2),
          close: +(q.close ?? price).toFixed(2),
          volume: q.volume || 100000,
        }))

      // Calculate Real Technical Indicators from Historical Candles
      const technicals = calculateTechnicalsFromHistory(
        history.length > 0 ? history : fallbackMock.history,
        price
      )

      // Generate Live Signals
      const signals = generateSignalsFromTechnicals(price, changePercent, technicals)

      const bullish = changePercent > 0
      const is9_21Bull = (technicals.ema9 ?? price) > (technicals.ema21 ?? price)

      return {
        quote,
        history: history.length >= 10 ? history : fallbackMock.history,
        technicals,
        signals,
        patterns: fallbackMock.patterns,
        news: fallbackMock.news,
        options: {
          ...fallbackMock.options,
          maxPain: +(technicals.middleBand || price).toFixed(2),
        },
        delivery: fallbackMock.delivery,
        fundamentals: {
          ...fallbackMock.fundamentals,
          pe: quote.pe,
          pb: quote.pb,
          eps: quote.eps,
        },
        sector: fallbackMock.sector,
        peers: fallbackMock.peers,
        aiAnalysis: {
          ...fallbackMock.aiAnalysis,
          summary: `${quote.name} is trading at ₹${quote.price} (${bullish ? '+' : ''}${quote.changePercent}%). Technical structure reflects a ${is9_21Bull ? 'bullish 9/21 EMA trend' : 'cautious alignment'} with 14-day RSI at ${technicals.rsi14}.`,
          whyMoving: `Live market action reflects ${bullish ? 'buying interest with price holding above key dynamic support' : 'profit booking pressure near overhead resistance'}. Volume is recorded at ${(quote.volume / 1000000).toFixed(2)}M shares with 2x ATR volatility stop-loss calculated at ₹${(price - 2 * (technicals.atr14 ?? price * 0.02)).toFixed(2)}.`,
        },
      }
    } catch (err: any) {
      console.warn(`YahooFinance failed for ${symbol}, falling back to mock provider:`, err.message)
      return getMockStockData(symbol)
    }
  }

  async getMarketOverview(): Promise<MarketOverview> {
    try {
      const [nifty, sensex, bankNifty, vix] = await Promise.all([
        yf.quote('^NSEI').catch(() => null),
        yf.quote('^BSESN').catch(() => null),
        yf.quote('^NSEBANK').catch(() => null),
        yf.quote('^INDIAVIX').catch(() => null),
      ])

      const fallback = getMockMarketOverview()

      return {
        ...fallback,
        nifty: nifty
          ? {
              name: 'NIFTY 50',
              value: +(nifty.regularMarketPrice || fallback.nifty.value).toFixed(2),
              change: +(nifty.regularMarketChange || fallback.nifty.change).toFixed(2),
              changePercent: +(nifty.regularMarketChangePercent || fallback.nifty.changePercent).toFixed(2),
              high: +(nifty.regularMarketDayHigh || fallback.nifty.high).toFixed(2),
              low: +(nifty.regularMarketDayLow || fallback.nifty.low).toFixed(2),
            }
          : fallback.nifty,
        sensex: sensex
          ? {
              name: 'SENSEX',
              value: +(sensex.regularMarketPrice || fallback.sensex.value).toFixed(2),
              change: +(sensex.regularMarketChange || fallback.sensex.change).toFixed(2),
              changePercent: +(sensex.regularMarketChangePercent || fallback.sensex.changePercent).toFixed(2),
              high: +(sensex.regularMarketDayHigh || fallback.sensex.high).toFixed(2),
              low: +(sensex.regularMarketDayLow || fallback.sensex.low).toFixed(2),
            }
          : fallback.sensex,
        bankNifty: bankNifty
          ? {
              name: 'BANK NIFTY',
              value: +(bankNifty.regularMarketPrice || fallback.bankNifty.value).toFixed(2),
              change: +(bankNifty.regularMarketChange || fallback.bankNifty.change).toFixed(2),
              changePercent: +(bankNifty.regularMarketChangePercent || fallback.bankNifty.changePercent).toFixed(2),
              high: +(bankNifty.regularMarketDayHigh || fallback.bankNifty.high).toFixed(2),
              low: +(bankNifty.regularMarketDayLow || fallback.bankNifty.low).toFixed(2),
            }
          : fallback.bankNifty,
        indiaVix: vix ? +(vix.regularMarketPrice || fallback.indiaVix).toFixed(2) : fallback.indiaVix,
        vixChange: vix ? +(vix.regularMarketChange || fallback.vixChange).toFixed(2) : fallback.vixChange,
      }
    } catch {
      return getMockMarketOverview()
    }
  }

  async getScannerResults(scannerType: string): Promise<ScannerResult[]> {
    return getMockScannerResults(scannerType)
  }

  async getAIMarketSummary(): Promise<AIMarketSummary> {
    return getMockAIMarketSummary()
  }

  async searchSymbols(query: string): Promise<{ symbol: string; name: string; exchange: string }[]> {
    return searchNSEUniverse(query, 10)
  }
}
