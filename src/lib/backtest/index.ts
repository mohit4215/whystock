import type { OHLCV } from '@/lib/types'
import { calculateEMA, calculateRSI, calculateATR } from '@/lib/market-data/technical-calculator'

export type BacktestStrategyId = 'ema_9_21_atr' | 'rsi_mean_reversion' | 'ema_20_50_swing'

export interface BacktestTrade {
  entryDate: string
  exitDate: string
  entryPrice: number
  exitPrice: number
  pnlPct: number
  pnlAmount: number
  exitReason: 'Target Hit' | 'Stop Loss' | 'Signal Exit' | 'Open Position'
  daysHeld: number
}

export interface EquityPoint {
  date: string
  equity: number
  benchmark: number
}

export interface BacktestResult {
  symbol: string
  strategyId: BacktestStrategyId
  strategyName: string
  candlesAnalyzed: number
  startDate: string
  endDate: string
  initialCapital: number
  finalCapital: number
  totalReturnPct: number
  buyAndHoldReturnPct: number
  totalTrades: number
  winningTrades: number
  losingTrades: number
  winRatePct: number
  profitFactor: number
  maxDrawdownPct: number
  avgWinPct: number
  avgLossPct: number
  equityCurve: EquityPoint[]
  trades: BacktestTrade[]
}

export const STRATEGY_META: Record<BacktestStrategyId, { name: string; description: string }> = {
  ema_9_21_atr: {
    name: 'HiTrade 9/21 EMA + 2× ATR Stop',
    description: 'Enters when 9 EMA crosses above 21 EMA. Exits on 2× ATR stop-loss, 1:2.5 target, or bearish 9/21 cross.',
  },
  rsi_mean_reversion: {
    name: 'RSI(14) Oversold Mean Reversion',
    description: 'Enters when RSI(14) recovers above 35 from oversold. Exits when RSI hits 68+ or 2× ATR stop-loss triggers.',
  },
  ema_20_50_swing: {
    name: '20/50 EMA Swing Trend Rider',
    description: 'Captures medium-term swings on 20/50 EMA bullish crossover with a 2.5× ATR protective stop.',
  },
}

function calculateRollingRSI(closes: number[], period = 14): number[] {
  const rsiArr: number[] = new Array(closes.length).fill(50)
  for (let i = period + 1; i < closes.length; i++) {
    rsiArr[i] = calculateRSI(closes.slice(0, i + 1), period)
  }
  return rsiArr
}

export function runStrategyBacktest(
  symbol: string,
  history: OHLCV[],
  strategyId: BacktestStrategyId = 'ema_9_21_atr',
  initialCapital = 100000
): BacktestResult {
  const valid = history.filter((h) => h.close > 0)
  if (valid.length < 30) {
    return {
      symbol,
      strategyId,
      strategyName: STRATEGY_META[strategyId].name,
      candlesAnalyzed: valid.length,
      startDate: valid[0]?.date || '',
      endDate: valid[valid.length - 1]?.date || '',
      initialCapital,
      finalCapital: initialCapital,
      totalReturnPct: 0,
      buyAndHoldReturnPct: 0,
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      winRatePct: 0,
      profitFactor: 0,
      maxDrawdownPct: 0,
      avgWinPct: 0,
      avgLossPct: 0,
      equityCurve: [],
      trades: [],
    }
  }

  const closes = valid.map((h) => h.close)
  const ema9 = calculateEMA(closes, 9)
  const ema20 = calculateEMA(closes, 20)
  const ema21 = calculateEMA(closes, 21)
  const ema50 = calculateEMA(closes, 50)
  const rsiArr = strategyId === 'rsi_mean_reversion' ? calculateRollingRSI(closes, 14) : []

  let equity = initialCapital
  let peakEquity = initialCapital
  let maxDrawdownPct = 0

  const firstPrice = closes[21] || closes[0]
  const trades: BacktestTrade[] = []
  const equityCurve: EquityPoint[] = []

  let inPosition = false
  let entryPrice = 0
  let entryDate = ''
  let entryIndex = 0
  let stopLoss = 0
  let targetPrice = 0

  const startIndex = strategyId === 'ema_20_50_swing' ? 50 : 22

  for (let i = startIndex; i < valid.length; i++) {
    const bar = valid[i]
    const prev = valid[i - 1]
    const localATR = calculateATR(valid.slice(Math.max(0, i - 20), i + 1), 14) || bar.close * 0.02

    if (inPosition) {
      let exitPrice: number | null = null
      let exitReason: BacktestTrade['exitReason'] = 'Signal Exit'

      // 1. Check Stop Loss hit (intraday low)
      if (bar.low <= stopLoss) {
        exitPrice = Math.min(bar.open, stopLoss)
        exitReason = 'Stop Loss'
      }
      // 2. Check Target hit (intraday high) for ATR strategy
      else if (strategyId === 'ema_9_21_atr' && targetPrice > 0 && bar.high >= targetPrice) {
        exitPrice = Math.max(bar.open, targetPrice)
        exitReason = 'Target Hit'
      }
      // 3. Check Signal Exit
      else if (strategyId === 'ema_9_21_atr' && ema9[i] < ema21[i] && ema9[i - 1] >= ema21[i - 1]) {
        exitPrice = bar.close
        exitReason = 'Signal Exit'
      } else if (strategyId === 'rsi_mean_reversion' && rsiArr[i] >= 68) {
        exitPrice = bar.close
        exitReason = 'Target Hit'
      } else if (strategyId === 'ema_20_50_swing' && ema20[i] < ema50[i] && ema20[i - 1] >= ema50[i - 1]) {
        exitPrice = bar.close
        exitReason = 'Signal Exit'
      }

      if (exitPrice !== null) {
        const pnlPct = ((exitPrice - entryPrice) / entryPrice) * 100
        const pnlAmount = equity * (pnlPct / 100)
        equity += pnlAmount

        trades.push({
          entryDate,
          exitDate: bar.date,
          entryPrice: +entryPrice.toFixed(2),
          exitPrice: +exitPrice.toFixed(2),
          pnlPct: +pnlPct.toFixed(2),
          pnlAmount: +pnlAmount.toFixed(2),
          exitReason,
          daysHeld: Math.max(1, i - entryIndex),
        })

        inPosition = false
      }
    } else {
      // Check Entry Signals
      let shouldEnter = false

      if (strategyId === 'ema_9_21_atr') {
        shouldEnter = ema9[i] > ema21[i] && ema9[i - 1] <= ema21[i - 1]
      } else if (strategyId === 'rsi_mean_reversion') {
        shouldEnter = rsiArr[i] > 35 && rsiArr[i - 1] <= 35
      } else if (strategyId === 'ema_20_50_swing') {
        shouldEnter = ema20[i] > ema50[i] && ema20[i - 1] <= ema50[i - 1]
      }

      if (shouldEnter && i < valid.length - 1) {
        inPosition = true
        entryPrice = bar.close
        entryDate = bar.date
        entryIndex = i
        const atrMult = strategyId === 'ema_20_50_swing' ? 2.5 : 2.0
        stopLoss = +(entryPrice - localATR * atrMult).toFixed(2)
        targetPrice = strategyId === 'ema_9_21_atr' ? +(entryPrice + localATR * atrMult * 2.5).toFixed(2) : 0
      }
    }

    // Track mark-to-market equity
    const markEquity = inPosition
      ? equity * (1 + (bar.close - entryPrice) / entryPrice)
      : equity

    if (markEquity > peakEquity) peakEquity = markEquity
    const dd = peakEquity > 0 ? ((peakEquity - markEquity) / peakEquity) * 100 : 0
    if (dd > maxDrawdownPct) maxDrawdownPct = dd

    const benchmarkEquity = initialCapital * (bar.close / firstPrice)
    equityCurve.push({
      date: bar.date,
      equity: +markEquity.toFixed(0),
      benchmark: +benchmarkEquity.toFixed(0),
    })
  }

  // Close open position at last bar for final reporting
  if (inPosition && valid.length > 0) {
    const lastBar = valid[valid.length - 1]
    const pnlPct = ((lastBar.close - entryPrice) / entryPrice) * 100
    const pnlAmount = equity * (pnlPct / 100)
    equity += pnlAmount

    trades.push({
      entryDate,
      exitDate: lastBar.date,
      entryPrice: +entryPrice.toFixed(2),
      exitPrice: +lastBar.close.toFixed(2),
      pnlPct: +pnlPct.toFixed(2),
      pnlAmount: +pnlAmount.toFixed(2),
      exitReason: 'Open Position',
      daysHeld: Math.max(1, valid.length - 1 - entryIndex),
    })
  }

  const wins = trades.filter((t) => t.pnlPct > 0)
  const losses = trades.filter((t) => t.pnlPct <= 0)
  const grossProfit = wins.reduce((acc, t) => acc + t.pnlAmount, 0)
  const grossLoss = Math.abs(losses.reduce((acc, t) => acc + t.pnlAmount, 0))
  const profitFactor = grossLoss > 0 ? +(grossProfit / grossLoss).toFixed(2) : grossProfit > 0 ? 9.99 : 0

  const lastClose = closes[closes.length - 1]
  const buyAndHoldReturnPct = firstPrice > 0 ? +(((lastClose - firstPrice) / firstPrice) * 100).toFixed(2) : 0
  const totalReturnPct = +(((equity - initialCapital) / initialCapital) * 100).toFixed(2)

  return {
    symbol,
    strategyId,
    strategyName: STRATEGY_META[strategyId].name,
    candlesAnalyzed: valid.length,
    startDate: valid[startIndex]?.date || valid[0].date,
    endDate: valid[valid.length - 1].date,
    initialCapital,
    finalCapital: +equity.toFixed(0),
    totalReturnPct,
    buyAndHoldReturnPct,
    totalTrades: trades.length,
    winningTrades: wins.length,
    losingTrades: losses.length,
    winRatePct: trades.length > 0 ? +((wins.length / trades.length) * 100).toFixed(1) : 0,
    profitFactor,
    maxDrawdownPct: +maxDrawdownPct.toFixed(2),
    avgWinPct: wins.length > 0 ? +(wins.reduce((a, t) => a + t.pnlPct, 0) / wins.length).toFixed(2) : 0,
    avgLossPct: losses.length > 0 ? +(losses.reduce((a, t) => a + t.pnlPct, 0) / losses.length).toFixed(2) : 0,
    equityCurve,
    trades: trades.reverse(), // Most recent first
  }
}
