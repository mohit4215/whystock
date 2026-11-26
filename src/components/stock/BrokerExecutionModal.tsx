'use client'

import { useState } from 'react'
import { Zap, X, Copy, ExternalLink, ShieldCheck, Check, ArrowRight, DollarSign } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  OrderPayload,
  generateZerodhaBasketUrl,
  generateUpstoxOrderUrl,
  generateGrowwUrl,
  generateDhanUrl,
  formatGTTInstructions,
} from '@/lib/broker'

interface Props {
  isOpen: boolean
  onClose: () => void
  symbol: string
  price: number
  safeQty: number
  stopLoss: number
  target: number
}

export function BrokerExecutionModal({
  isOpen,
  onClose,
  symbol,
  price,
  safeQty,
  stopLoss,
  target,
}: Props) {
  const [productType, setProductType] = useState<'CNC' | 'MIS'>('CNC')
  const [orderType, setOrderType] = useState<'LIMIT' | 'MARKET'>('LIMIT')
  const [copied, setCopied] = useState(false)

  if (!isOpen) return null

  const orderPayload: OrderPayload = {
    symbol,
    exchange: 'NSE',
    quantity: Math.max(1, safeQty),
    price,
    stopLoss,
    target,
    productType,
    orderType,
  }

  const totalCost = +(orderPayload.price * orderPayload.quantity).toFixed(2)
  const maxRisk = +((orderPayload.price - orderPayload.stopLoss) * orderPayload.quantity).toFixed(2)

  const handleCopyGTT = () => {
    const text = formatGTTInstructions(orderPayload)
    navigator.clipboard.writeText(text)
    setCopied(true)
    toast.success('GTT Order specs copied to clipboard!')
    setTimeout(() => setCopied(false), 3000)
  }

  const handleZerodhaExecute = () => {
    // Open Zerodha Kite Basket in new window
    const url = generateZerodhaBasketUrl(orderPayload)
    window.open(url, '_blank')
    toast.success('Opening Zerodha Kite Basket...')
  }

  const handleUpstoxExecute = () => {
    const url = generateUpstoxOrderUrl(orderPayload)
    window.open(url, '_blank')
    toast.success('Opening Upstox Order Window...')
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-card max-w-lg w-full p-6 relative border-brand-500/30 animate-slide-up shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/[0.05] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-white/[0.08]">
          <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center border border-brand-500/30">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-black text-text-primary">1-Click Broker Order Execution</h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-bull/15 text-bull border border-bull/30">
                HiTrade Bridge
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-0.5">
              Execute mathematical position size directly on your preferred Indian broker
            </p>
          </div>
        </div>

        {/* Order Parameter Summary */}
        <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-3 mb-5">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <div>
              <span className="font-black text-text-primary text-base">{symbol}</span>
              <span className="text-xs text-brand-400 ml-1.5 font-semibold">NSE</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-text-muted block">Safe Quantity</span>
              <span className="text-base font-black text-bull">{orderPayload.quantity} Units</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="p-2 rounded-lg bg-white/[0.02]">
              <span className="text-[10px] text-text-muted uppercase block font-semibold">Entry Limit</span>
              <span className="font-bold text-text-primary">₹{price.toFixed(2)}</span>
            </div>
            <div className="p-2 rounded-lg bg-bear/10 border border-bear/20">
              <span className="text-[10px] text-bear uppercase block font-semibold">Stop Loss</span>
              <span className="font-bold text-bear">₹{stopLoss.toFixed(2)}</span>
            </div>
            <div className="p-2 rounded-lg bg-bull/10 border border-bull/20">
              <span className="text-[10px] text-bull uppercase block font-semibold">Target (1:2)</span>
              <span className="font-bold text-bull">₹{target.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1 text-text-secondary">
            <span>Capital Required: <b>₹{totalCost.toLocaleString('en-IN')}</b></span>
            <span>Max Capped Risk: <b className="text-warn">₹{maxRisk.toLocaleString('en-IN')}</b></span>
          </div>
        </div>

        {/* Configuration Toggles */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div>
            <label className="text-[11px] font-bold text-text-muted uppercase block mb-1.5">Product Type</label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setProductType('CNC')}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                  productType === 'CNC'
                    ? 'bg-brand-500/20 text-brand-400 border border-brand-500/40'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                CNC (Delivery)
              </button>
              <button
                type="button"
                onClick={() => setProductType('MIS')}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                  productType === 'MIS'
                    ? 'bg-brand-500/20 text-brand-400 border border-brand-500/40'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                MIS (Intraday)
              </button>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-text-muted uppercase block mb-1.5">Order Type</label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setOrderType('LIMIT')}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                  orderType === 'LIMIT'
                    ? 'bg-brand-500/20 text-brand-400 border border-brand-500/40'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                LIMIT
              </button>
              <button
                type="button"
                onClick={() => setOrderType('MARKET')}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                  orderType === 'MARKET'
                    ? 'bg-brand-500/20 text-brand-400 border border-brand-500/40'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                MARKET
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          <button
            onClick={handleZerodhaExecute}
            className="w-full py-3 px-4 rounded-xl bg-[#e05638]/20 hover:bg-[#e05638]/30 border border-[#e05638]/50 text-white font-bold text-xs sm:text-sm flex items-center justify-between transition-all group shadow-lg shadow-[#e05638]/10"
          >
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#e05638] animate-pulse" />
              Execute on <b>Zerodha Kite</b>
            </span>
            <span className="text-xs text-[#e05638] font-bold group-hover:translate-x-1 transition-transform flex items-center gap-1">
              Kite Basket <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            onClick={handleUpstoxExecute}
            className="w-full py-3 px-4 rounded-xl bg-[#592d8f]/25 hover:bg-[#592d8f]/35 border border-[#8e52df]/50 text-white font-bold text-xs sm:text-sm flex items-center justify-between transition-all group"
          >
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8e52df]" />
              Execute on <b>Upstox Pro</b>
            </span>
            <span className="text-xs text-[#b98af8] font-bold group-hover:translate-x-1 transition-transform flex items-center gap-1">
              Upstox Order <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => window.open(generateGrowwUrl(symbol), '_blank')}
              className="py-2.5 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-text-secondary hover:text-text-primary flex items-center justify-center gap-1.5 transition-colors"
            >
              Open in Groww <ExternalLink className="w-3 h-3 text-text-muted" />
            </button>
            <button
              onClick={() => window.open(generateDhanUrl(symbol), '_blank')}
              className="py-2.5 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-text-secondary hover:text-text-primary flex items-center justify-center gap-1.5 transition-colors"
            >
              Open in Dhan <ExternalLink className="w-3 h-3 text-text-muted" />
            </button>
          </div>

          <button
            onClick={handleCopyGTT}
            className="w-full py-2.5 px-4 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] text-xs text-text-muted hover:text-text-primary flex items-center justify-center gap-2 transition-colors mt-2"
          >
            {copied ? <Check className="w-4 h-4 text-bull" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied GTT Trigger Parameters!' : 'Copy GTT OCO (Stop-Loss & Target) Parameters'}
          </button>
        </div>
      </div>
    </div>
  )
}
