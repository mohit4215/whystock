'use client'

import { useState, useMemo } from 'react'
import {
  FlaskConical,
  TrendingUp,
  TrendingDown,
  Award,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  BarChart3,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import type { OHLCV } from '@/lib/types'
import {
  runStrategyBacktest,
  STRATEGY_META,
  type BacktestStrategyId,
} from '@/lib/backtest'

interface Props {
  symbol: string
  history: OHLCV[]
}

export function StrategyBacktester({ symbol, history }: Props) {
  const [strategy, setStrategy] = useState<BacktestStrategyId>('ema_9_21_atr')
  const [capital, setCapital] = useState<number>(100000)
  const [showTrades, setShowTrades] = useState<boolean>(false)

  const result = useMemo(
    () => runStrategyBacktest(symbol, history, strategy, capital),
    [symbol, history, strategy, capital]
  )

  const beatBenchmark = result.totalReturnPct >= result.buyAndHoldReturnPct
  const alphaDiff = +(result.totalReturnPct - result.buyAndHoldReturnPct).toFixed(2)
  const isPositive = result.totalReturnPct >= 0

  return (
    <div className="glass-card p-6 border-brand-500/25 relative overflow-hidden">
      {/* Subtle Top Glow */}
      <div className="absolute -top-24 -left-24 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-text-primary">
                Proof Before You Trade — Live Backtester
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                {result.candlesAnalyzed} Sessions Verified
              </span>
            </div>
            <p className="text-xs text-text-muted mt-0.5">
              {STRATEGY_META[strategy].description}
            </p>
          </div>
        </div>

        {/* Alpha Comparison Pill */}
        <div
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border shrink-0 flex items-center gap-1.5 ${
            beatBenchmark
              ? 'bg-bull/15 text-bull border-bull/30'
              : 'bg-white/[0.04] text-text-secondary border-white/[0.08]'
          }`}
        >
          {beatBenchmark ? (
            <>
              <Award className="w-3.5 h-3.5" /> Beat Buy &amp; Hold by +{alphaDiff}%
            </>
          ) : (
            <>
              <BarChart3 className="w-3.5 h-3.5" /> Buy &amp; Hold: {result.buyAndHoldReturnPct}%
            </>
          )}
        </div>
      </div>

      {/* Strategy & Capital Controls */}
      <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(STRATEGY_META) as BacktestStrategyId[]).map((id) => (
            <button
              key={id}
              onClick={() => setStrategy(id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                strategy === id
                  ? 'bg-brand-500 text-white border-brand-400 shadow-glow-blue'
                  : 'bg-white/[0.04] text-text-secondary border-white/[0.06] hover:bg-white/[0.08]'
              }`}
            >
              {id === 'ema_9_21_atr'
                ? '⚡ 9/21 EMA + 2× ATR'
                : id === 'rsi_mean_reversion'
                ? '🌊 RSI Oversold Bounce'
                : '📈 20/50 EMA Swing'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-text-muted mr-1">Test Capital:</span>
          {[100000, 500000, 1000000].map((cap) => (
            <button
              key={cap}
              onClick={() => setCapital(cap)}
              className={`px-2.5 py-1 rounded-lg font-semibold border transition-colors ${
                capital === cap
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                  : 'bg-white/[0.03] text-text-muted border-white/[0.06] hover:text-text-primary'
              }`}
            >
              ₹{cap === 100000 ? '1L' : cap === 500000 ? '5L' : '10L'}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Key Performance Metrics */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-text-muted font-medium">Strategy Return</div>
          <div
            className={`text-xl font-black mt-0.5 tabular-nums flex items-center gap-1 ${
              isPositive ? 'text-bull' : 'text-bear'
            }`}
          >
            {isPositive ? '+' : ''}
            {result.totalReturnPct}%
            {isPositive ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
          </div>
          <div className="text-[11px] text-text-muted mt-0.5 tabular-nums">
            Final: ₹{result.finalCapital.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-text-muted font-medium">Win Rate</div>
          <div className="text-xl font-black text-text-primary mt-0.5 tabular-nums">
            {result.winRatePct}%
          </div>
          <div className="text-[11px] text-text-muted mt-0.5">
            {result.winningTrades}W / {result.losingTrades}L ({result.totalTrades} trades)
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-text-muted font-medium">Profit Factor</div>
          <div
            className={`text-xl font-black mt-0.5 tabular-nums ${
              result.profitFactor >= 1.5
                ? 'text-bull'
                : result.profitFactor >= 1.0
                ? 'text-warn'
                : 'text-bear'
            }`}
          >
            {result.profitFactor}×
          </div>
          <div className="text-[11px] text-text-muted mt-0.5 tabular-nums">
            Avg Win: +{result.avgWinPct}%
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-text-muted font-medium flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-warn" /> Max Drawdown
          </div>
          <div className="text-xl font-black text-bear mt-0.5 tabular-nums">
            -{result.maxDrawdownPct}%
          </div>
          <div className="text-[11px] text-text-muted mt-0.5 tabular-nums">
            Avg Loss: {result.avgLossPct}%
          </div>
        </div>
      </div>

      {/* Equity Curve Chart */}
      {result.equityCurve.length > 0 && (
        <div className="mt-5 p-4 rounded-xl bg-white/[0.02] border border-white/[0.05]">
          <div className="flex items-center justify-between mb-3 text-xs">
            <span className="font-semibold text-text-secondary">
              Equity Curve ({result.startDate} → {result.endDate})
            </span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Strategy
              </span>
              <span className="flex items-center gap-1.5 text-text-muted">
                <span className="w-2.5 h-0.5 bg-slate-400" /> Buy &amp; Hold
              </span>
            </div>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={result.equityCurve}>
                <defs>
                  <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  tickFormatter={(v) => v.slice(5)}
                  minTickGap={30}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  domain={['auto', 'auto']}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                  width={55}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#131722',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                  formatter={(value: any, name: string) => [
                    `₹${Number(value).toLocaleString('en-IN')}`,
                    name === 'equity' ? 'Strategy Equity' : 'Buy & Hold',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="benchmark"
                  stroke="#64748b"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  fill="transparent"
                />
                <Area
                  type="monotone"
                  dataKey="equity"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#equityGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Expandable Historical Trade Log */}
      <div className="mt-4">
        <button
          onClick={() => setShowTrades(!showTrades)}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-semibold text-text-secondary transition-colors"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-brand-400" />
            Inspect Historical Backtest Trades ({result.trades.length} executed)
          </span>
          {showTrades ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showTrades && (
          <div className="mt-3 overflow-x-auto rounded-xl border border-white/[0.06]">
            {result.trades.length === 0 ? (
              <div className="p-4 text-center text-xs text-text-muted">
                No entry signals triggered for this strategy in the analyzed window.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.04] text-text-muted uppercase text-[10px]">
                  <tr>
                    <th className="px-3 py-2.5">Entry Date</th>
                    <th className="px-3 py-2.5">Exit Date</th>
                    <th className="px-3 py-2.5">Entry ₹</th>
                    <th className="px-3 py-2.5">Exit ₹</th>
                    <th className="px-3 py-2.5">Return</th>
                    <th className="px-3 py-2.5">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {result.trades.slice(0, 12).map((t, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.02]">
                      <td className="px-3 py-2 font-mono text-text-secondary">{t.entryDate}</td>
                      <td className="px-3 py-2 font-mono text-text-secondary">{t.exitDate}</td>
                      <td className="px-3 py-2 tabular-nums">₹{t.entryPrice}</td>
                      <td className="px-3 py-2 tabular-nums">₹{t.exitPrice}</td>
                      <td
                        className={`px-3 py-2 font-bold tabular-nums ${
                          t.pnlPct >= 0 ? 'text-bull' : 'text-bear'
                        }`}
                      >
                        {t.pnlPct >= 0 ? '+' : ''}
                        {t.pnlPct}%
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            t.exitReason === 'Target Hit'
                              ? 'bg-bull/15 text-bull'
                              : t.exitReason === 'Stop Loss'
                              ? 'bg-bear/15 text-bear'
                              : 'bg-white/[0.06] text-text-muted'
                          }`}
                        >
                          {t.exitReason}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
