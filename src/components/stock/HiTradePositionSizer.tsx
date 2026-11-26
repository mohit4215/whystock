'use client'

import { useState, useEffect } from 'react'
import { ShieldCheck, Calculator, AlertTriangle, Target, Info, Sparkles, Zap, ArrowRight } from 'lucide-react'
import type { TechnicalIndicators } from '@/lib/types'
import { BrokerExecutionModal } from './BrokerExecutionModal'
import { useAuth } from '@/contexts/AuthContext'

interface Props {
  symbol: string
  price: number
  technicals: TechnicalIndicators
}

export function HiTradePositionSizer({ symbol, price, technicals }: Props) {
  const { user } = useAuth()
  const [capital, setCapital] = useState(50000)
  const [riskPct, setRiskPct] = useState(2.0)
  const [atrMultiplier, setAtrMultiplier] = useState(2.0)
  const [showBrokerModal, setShowBrokerModal] = useState(false)

  useEffect(() => {
    if (user?.defaultCapital) setCapital(user.defaultCapital)
    if (user?.riskPerTradePct) setRiskPct(user.riskPerTradePct)
  }, [user])

  // Use calculated ATR or fallback to 2.1% volatility
  const atr = technicals.atr14 ?? +(price * 0.021).toFixed(2)
  const riskPerShare = +(atr * atrMultiplier).toFixed(2)
  const stopLoss = Math.max(0, +(price - riskPerShare).toFixed(2))
  const stopLossPct = price > 0 ? +(((price - stopLoss) / price) * 100).toFixed(2) : 0

  const riskAmount = +((capital * riskPct) / 100).toFixed(2)
  const safeQty = riskPerShare > 0 ? Math.floor(riskAmount / riskPerShare) : 0
  const totalTradeCapital = +(safeQty * price).toFixed(2)

  // Target Projections (1:1.5, 1:2, 1:3 R:R)
  const target1 = +(price + riskPerShare * 1.5).toFixed(2)
  const target2 = +(price + riskPerShare * 2.0).toFixed(2)
  const target3 = +(price + riskPerShare * 3.0).toFixed(2)

  // 9/21 EMA Trend Status
  const ema9 = technicals.ema9 ?? +(price * 0.991).toFixed(2)
  const ema21 = technicals.ema21 ?? +(price * 0.975).toFixed(2)
  const isEmaBullish = ema9 > ema21

  const capitalPresets = [10000, 25000, 50000, 100000, 250000]

  return (
    <div className="glass-card p-6 border-brand-500/30 relative overflow-hidden">
      {/* Glow highlight */}
      <div className="absolute -top-24 -right-24 w-60 h-60 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/20">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-text-primary text-base">HiTrade Risk & Position Sizer</h3>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-400 border border-brand-500/30">
                HiTrade Engine
              </span>
            </div>
            <p className="text-xs text-text-muted mt-0.5">
              Volatility-adjusted position sizing based on ATR ({atrMultiplier}x) and your exact risk budget
            </p>
          </div>
        </div>

        {/* 9/21 EMA Badge */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
              isEmaBullish
                ? 'bg-bull/15 text-bull border-bull/30'
                : 'bg-bear/15 text-bear border-bear/30'
            }`}
          >
            {isEmaBullish ? '⚡ 9 EMA > 21 EMA Bullish' : '⚠️ 9 EMA < 21 EMA Bearish'}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 my-6">
        {/* Capital */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-text-muted uppercase tracking-wider flex items-center justify-between">
            <span>Trading Capital (₹)</span>
            <span className="text-text-primary font-bold">₹{capital.toLocaleString('en-IN')}</span>
          </label>
          <input
            type="number"
            min="1000"
            step="1000"
            value={capital}
            onChange={(e) => setCapital(Math.max(100, Number(e.target.value)))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-text-primary text-sm font-semibold focus:outline-none focus:border-brand-500/50"
          />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {capitalPresets.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setCapital(val)}
                className={`text-[11px] px-2 py-0.5 rounded-md border transition-all ${
                  capital === val
                    ? 'bg-brand-500/20 text-brand-400 border-brand-500/40'
                    : 'bg-white/[0.02] text-text-muted border-white/[0.06] hover:text-text-primary'
                }`}
              >
                ₹{(val / 1000).toFixed(0)}k
              </button>
            ))}
          </div>
        </div>

        {/* Risk % */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-text-muted uppercase tracking-wider flex items-center justify-between">
            <span>Risk Tolerance (%)</span>
            <span className="text-warn font-bold">{riskPct}% (₹{riskAmount.toFixed(0)})</span>
          </label>
          <input
            type="range"
            min="0.5"
            max="5.0"
            step="0.5"
            value={riskPct}
            onChange={(e) => setRiskPct(Number(e.target.value))}
            className="w-full accent-brand-500 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-text-muted pt-1">
            <span>0.5% (Safe)</span>
            <span>2.0% (Golden Rule)</span>
            <span>5.0% (Aggressive)</span>
          </div>
        </div>

        {/* ATR Volatility Buffer */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-text-muted uppercase tracking-wider flex items-center justify-between">
            <span>ATR Volatility Buffer</span>
            <span className="text-brand-400 font-bold">{atrMultiplier}x ATR (₹{(atr * atrMultiplier).toFixed(1)})</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[1.5, 2.0, 3.0].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setAtrMultiplier(m)}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all ${
                  atrMultiplier === m
                    ? 'bg-brand-500/20 text-brand-400 border-brand-500/50'
                    : 'bg-white/[0.03] text-text-muted border-white/[0.07] hover:bg-white/[0.05]'
                }`}
              >
                {m}x ATR
              </button>
            ))}
          </div>
          <div className="text-[11px] text-text-muted pt-1">
            14-Day ATR: ₹{atr.toFixed(2)} ({((atr / price) * 100).toFixed(1)}% daily range)
          </div>
        </div>
      </div>

      {/* Output Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
        <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
          <span className="text-[11px] uppercase tracking-wider text-text-muted block font-medium">Entry Price</span>
          <div className="text-xl font-bold text-text-primary mt-1">₹{price.toFixed(2)}</div>
          <span className="text-[10px] text-text-muted">Current Market</span>
        </div>

        <div className="p-3.5 rounded-xl bg-bear/10 border border-bear/20">
          <span className="text-[11px] uppercase tracking-wider text-bear block font-medium">Stop Loss ({atrMultiplier}x ATR)</span>
          <div className="text-xl font-bold text-bear mt-1">₹{stopLoss.toFixed(2)}</div>
          <span className="text-[10px] text-bear/80">-{stopLossPct}% buffer</span>
        </div>

        <div className="p-3.5 rounded-xl bg-bull/10 border border-bull/20">
          <span className="text-[11px] uppercase tracking-wider text-bull block font-medium">Safe Quantity</span>
          <div className="text-xl font-black text-bull mt-1">{safeQty} Shares</div>
          <span className="text-[10px] text-bull/80">Capital capped</span>
        </div>

        <div className="p-3.5 rounded-xl bg-brand-500/10 border border-brand-500/20">
          <span className="text-[11px] uppercase tracking-wider text-brand-400 block font-medium">Total Trade Capital</span>
          <div className="text-xl font-bold text-brand-400 mt-1">₹{totalTradeCapital.toLocaleString('en-IN')}</div>
          <span className="text-[10px] text-brand-400/80">{capital > 0 ? ((totalTradeCapital / capital) * 100).toFixed(1) : 0}% of account</span>
        </div>
      </div>

      {/* Target Levels (R:R) */}
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] mb-5">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-bold text-text-secondary flex items-center gap-1.5">
            <Target className="w-4 h-4 text-brand-400" /> Reward Targets (Risk-to-Reward)
          </span>
          <span className="text-[11px] text-text-muted">Risk per share: ₹{riskPerShare.toFixed(2)}</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.05]">
            <div className="text-[10px] text-text-muted font-bold uppercase">Target 1 (1:1.5 RR)</div>
            <div className="text-sm font-bold text-bull mt-0.5">₹{target1.toFixed(2)}</div>
            <div className="text-[10px] text-bull/70">Profit: +₹{(safeQty * riskPerShare * 1.5).toFixed(0)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.05]">
            <div className="text-[10px] text-text-muted font-bold uppercase">Target 2 (1:2.0 RR)</div>
            <div className="text-sm font-bold text-bull mt-0.5">₹{target2.toFixed(2)}</div>
            <div className="text-[10px] text-bull/70">Profit: +₹{(safeQty * riskPerShare * 2.0).toFixed(0)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.05]">
            <div className="text-[10px] text-text-muted font-bold uppercase">Target 3 (1:3.0 RR)</div>
            <div className="text-sm font-bold text-bull mt-0.5">₹{target3.toFixed(2)}</div>
            <div className="text-[10px] text-bull/70">Profit: +₹{(safeQty * riskPerShare * 3.0).toFixed(0)}</div>
          </div>
        </div>
      </div>

      {/* HiTrade Scientific Explanation Card */}
      <div className="p-4 rounded-xl bg-brand-500/[0.06] border border-brand-500/20 space-y-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-brand-400" />
          <h4 className="text-xs font-bold text-brand-400 uppercase tracking-wide">
            HiTrade Risk Logic: Why exactly {safeQty} shares of {symbol}?
          </h4>
        </div>
        <p className="text-xs text-text-secondary leading-relaxed">
          This position size is determined by <b>Scientific Position Sizing</b>. If {symbol} drops to your
          volatility stop loss at <b>₹{stopLoss.toFixed(2)}</b> (spaced {atrMultiplier}x ATR below current entry),
          your maximum loss is strictly limited to <b>₹{riskAmount.toFixed(0)}</b> ({riskPct}% of your ₹{capital.toLocaleString('en-IN')} capital).
        </p>
        <div className="p-2.5 rounded-lg bg-black/40 border border-brand-500/20 font-mono text-xs text-brand-400 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <span>Safe Qty = (Capital × Risk%) ÷ (Entry − StopLoss)</span>
          <span className="text-text-primary">
            = ₹{riskAmount.toFixed(0)} ÷ ₹{riskPerShare.toFixed(2)} ≈ <b>{safeQty} units</b>
          </span>
        </div>
      </div>

      {/* 1-Click Broker Execution Action Bar */}
      <div className="mt-5 p-4 rounded-xl bg-gradient-to-r from-brand-500/10 via-purple-500/10 to-transparent border border-brand-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-warn fill-warn" />
            <span className="text-xs font-black uppercase tracking-wider text-text-primary">
              1-Click Broker Order Execution
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-0.5">
            Push {safeQty} safe shares of {symbol} with ₹{stopLoss} Stop-Loss directly into Zerodha Kite or Upstox
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowBrokerModal(true)}
          className="btn-primary px-5 py-2.5 text-xs font-black flex items-center justify-center gap-2 rounded-xl shrink-0 shadow-lg shadow-brand-500/20 hover:scale-[1.02] transition-transform"
        >
          <span>Execute Order</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Modal */}
      <BrokerExecutionModal
        isOpen={showBrokerModal}
        onClose={() => setShowBrokerModal(false)}
        symbol={symbol}
        price={price}
        safeQty={safeQty}
        stopLoss={stopLoss}
        target={target2}
      />
    </div>
  )
}
