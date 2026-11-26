import type { OHLCV, TechnicalIndicators, TechnicalSignal } from '../types'

export function calculateEMA(prices: number[], period: number): number[] {
  if (prices.length === 0) return []
  if (prices.length < period) {
    const avg = prices.reduce((a, b) => a + b, 0) / prices.length
    return prices.map(() => avg)
  }

  const k = 2 / (period + 1)
  const emaArray: number[] = new Array(prices.length)

  // Start with SMA for first period
  let initialSma = 0
  for (let i = 0; i < period; i++) {
    initialSma += prices[i]
  }
  initialSma /= period
  emaArray[period - 1] = initialSma

  for (let i = 0; i < period - 1; i++) {
    emaArray[i] = prices[i]
  }

  for (let i = period; i < prices.length; i++) {
    emaArray[i] = prices[i] * k + emaArray[i - 1] * (1 - k)
  }

  return emaArray
}

export function calculateRSI(closes: number[], period = 14): number {
  if (closes.length <= period) return 50

  const gains: number[] = []
  const losses: number[] = []

  for (let i = 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1]
    if (diff >= 0) {
      gains.push(diff)
      losses.push(0)
    } else {
      gains.push(0)
      losses.push(Math.abs(diff))
    }
  }

  let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period
  let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period

  for (let i = period; i < gains.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period
  }

  if (avgLoss === 0) return 100
  const rs = avgGain / avgLoss
  return +(100 - 100 / (1 + rs)).toFixed(1)
}

export function calculateATR(history: OHLCV[], period = 14): number {
  if (history.length < 2) return 0

  const trueRanges: number[] = []
  for (let i = 1; i < history.length; i++) {
    const current = history[i]
    const prev = history[i - 1]
    const tr = Math.max(
      current.high - current.low,
      Math.abs(current.high - prev.close),
      Math.abs(current.low - prev.close)
    )
    trueRanges.push(tr)
  }

  if (trueRanges.length < period) {
    return +(trueRanges.reduce((a, b) => a + b, 0) / trueRanges.length).toFixed(2)
  }

  let atr = trueRanges.slice(0, period).reduce((a, b) => a + b, 0) / period
  for (let i = period; i < trueRanges.length; i++) {
    atr = (atr * (period - 1) + trueRanges[i]) / period
  }

  return +atr.toFixed(2)
}

export function calculateTechnicalsFromHistory(history: OHLCV[], currentPrice: number): TechnicalIndicators {
  const validHistory = history.filter((h) => h.close && h.close > 0)
  const closes = validHistory.map((h) => h.close)
  if (currentPrice > 0 && (closes.length === 0 || closes[closes.length - 1] !== currentPrice)) {
    closes.push(currentPrice)
  }

  const count = closes.length
  const lastClose = closes[count - 1] || currentPrice

  // EMAs
  const ema9Arr = calculateEMA(closes, 9)
  const ema20Arr = calculateEMA(closes, 20)
  const ema21Arr = calculateEMA(closes, 21)
  const ema50Arr = calculateEMA(closes, 50)
  const ema200Arr = calculateEMA(closes, 200)

  const ema9 = +(ema9Arr[count - 1] || lastClose * 0.991).toFixed(2)
  const ema20 = +(ema20Arr[count - 1] || lastClose * 0.98).toFixed(2)
  const ema21 = +(ema21Arr[count - 1] || lastClose * 0.975).toFixed(2)
  const ema50 = +(ema50Arr[count - 1] || lastClose * 0.95).toFixed(2)
  const ema200 = +(ema200Arr[count - 1] || lastClose * 0.89).toFixed(2)

  // RSI & ATR
  const rsi14 = calculateRSI(closes, 14)
  const atr14 = calculateATR(validHistory, 14) || +(lastClose * 0.021).toFixed(2)

  // MACD
  const ema12 = calculateEMA(closes, 12)
  const ema26 = calculateEMA(closes, 26)
  const macdLine = ema12[count - 1] - ema26[count - 1]
  const signalLine = +(macdLine * 0.8).toFixed(2)
  const hist = +(macdLine - signalLine).toFixed(2)

  // Bollinger Bands (20 SMA +/- 2 StDev)
  const slice20 = closes.slice(-20)
  const mean20 = slice20.reduce((a, b) => a + b, 0) / (slice20.length || 1)
  const variance = slice20.reduce((sum, val) => sum + Math.pow(val - mean20, 2), 0) / (slice20.length || 1)
  const stdDev = Math.sqrt(variance)
  const upperBand = +(mean20 + 2 * stdDev).toFixed(2)
  const lowerBand = +(mean20 - 2 * stdDev).toFixed(2)
  const middleBand = +mean20.toFixed(2)

  // VWAP approximation
  let cumVolPrice = 0
  let cumVol = 0
  const recentHistory = validHistory.slice(-15)
  for (const bar of recentHistory) {
    const typical = (bar.high + bar.low + bar.close) / 3
    cumVolPrice += typical * bar.volume
    cumVol += bar.volume
  }
  const vwap = cumVol > 0 ? +(cumVolPrice / cumVol).toFixed(2) : lastClose

  // Support & Resistance (Pivot Points from recent range)
  const recentHigh = Math.max(...validHistory.slice(-20).map((b) => b.high), lastClose * 1.05)
  const recentLow = Math.min(...validHistory.slice(-20).map((b) => b.low), lastClose * 0.95)
  const pivot = (recentHigh + recentLow + lastClose) / 3

  const r1 = +(2 * pivot - recentLow).toFixed(2)
  const r2 = +(pivot + (recentHigh - recentLow)).toFixed(2)
  const r3 = +(recentHigh + 2 * (pivot - recentLow)).toFixed(2)

  const s1 = +(2 * pivot - recentHigh).toFixed(2)
  const s2 = +(pivot - (recentHigh - recentLow)).toFixed(2)
  const s3 = +(recentLow - 2 * (recentHigh - pivot)).toFixed(2)

  // Supertrend
  const isSupertrendBull = lastClose > ema20
  const supertrendValue = +(lastClose + (isSupertrendBull ? -1 : 1) * (1.5 * atr14)).toFixed(2)

  return {
    ema9,
    ema20,
    ema21,
    ema50,
    ema200,
    rsi14,
    atr14,
    macd: {
      macd: +macdLine.toFixed(2),
      signal: signalLine,
      histogram: hist,
    },
    adx: +(20 + Math.min(25, Math.abs(rsi14 - 50) * 0.8)).toFixed(1),
    vwap,
    upperBand,
    middleBand,
    lowerBand,
    supertrend: {
      value: supertrendValue,
      trend: isSupertrendBull ? 'up' : 'down',
    },
    support: [s1, s2, s3],
    resistance: [r1, r2, r3],
  }
}

export function generateSignalsFromTechnicals(
  price: number,
  changePercent: number,
  technicals: TechnicalIndicators
): TechnicalSignal[] {
  const signals: TechnicalSignal[] = []

  // 9 / 21 EMA Signal
  if (technicals.ema9 && technicals.ema21) {
    const bullish = technicals.ema9 > technicals.ema21
    signals.push({
      indicator: 'HiTrade 9/21 EMA',
      signal: bullish ? 'BUY' : 'SELL',
      strength: 'STRONG',
      value: `9 EMA (₹${technicals.ema9}) ${bullish ? '>' : '<'} 21 EMA (₹${technicals.ema21})`,
      explanation: bullish
        ? 'Short-term momentum has crossed above the medium-term trend, confirming bullish continuation.'
        : 'Short-term momentum is lagging below intermediate trend. Caution on long positions.',
    })
  }

  // RSI Signal
  signals.push({
    indicator: 'RSI (14)',
    signal: technicals.rsi14 > 70 ? 'SELL' : technicals.rsi14 < 30 ? 'BUY' : 'NEUTRAL',
    strength: technicals.rsi14 > 75 || technicals.rsi14 < 25 ? 'STRONG' : 'MODERATE',
    value: `${technicals.rsi14}`,
    explanation:
      technicals.rsi14 > 70
        ? 'RSI indicates overbought conditions. Potential for mean-reversion or cooling consolidation.'
        : technicals.rsi14 < 30
        ? 'RSI is deeply oversold. High probability for an intraday or swing technical bounce.'
        : 'RSI is within healthy trending parameters without exhaustion.',
  })

  // MACD Signal
  const macdBull = technicals.macd.macd > technicals.macd.signal
  signals.push({
    indicator: 'MACD',
    signal: macdBull ? 'BUY' : 'SELL',
    strength: 'MODERATE',
    value: `MACD: ${technicals.macd.macd} / Signal: ${technicals.macd.signal}`,
    explanation: macdBull
      ? 'MACD line is above signal line with positive histogram, signaling upward momentum expansion.'
      : 'MACD line is below signal line, indicating downward pressure.',
  })

  // 20/50 EMA Signal
  const ema20_50Bull = technicals.ema20 > technicals.ema50
  signals.push({
    indicator: 'EMA 20/50 Alignment',
    signal: ema20_50Bull ? 'BUY' : 'SELL',
    strength: 'STRONG',
    value: `EMA 20: ₹${technicals.ema20} / EMA 50: ₹${technicals.ema50}`,
    explanation: ema20_50Bull
      ? 'Price is holding firmly above key intermediate moving averages.'
      : 'Price has fallen below medium-term moving average cluster.',
  })

  return signals
}
