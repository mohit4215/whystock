'use client'

import { useState, useEffect } from 'react'
import { PieChart, Sparkles, Plus, Trash2, X, RefreshCw, TrendingUp, TrendingDown, ShieldAlert, ArrowUpRight, User } from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'

interface Holding {
  symbol: string
  name: string
  qty: number
  avgCost: number
  price: number
  currentValue: number
  investedValue: number
  pnl: number
  pnlPct: number
  weight: number
  sector: string
  risk: 'low' | 'medium' | 'high'
}

interface PortfolioSummary {
  totalValue: number
  totalInvested: number
  totalPnl: number
  totalPnlPct: number
}

const SECTORS = ['Banking', 'IT', 'Energy', 'Automobile', 'Pharma', 'FMCG', 'Metals', 'Infra', 'General']

export function PortfolioClient() {
  const { user } = useAuth()
  const [holdings, setHoldings] = useState<Holding[]>([])
  const [summary, setSummary] = useState<PortfolioSummary>({
    totalValue: 0,
    totalInvested: 0,
    totalPnl: 0,
    totalPnlPct: 0,
  })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showModal, setShowModal] = useState(false)

  // Add holding form state
  const [symbol, setSymbol] = useState('')
  const [stockName, setStockName] = useState('')
  const [qty, setQty] = useState('')
  const [avgCost, setAvgCost] = useState('')
  const [sector, setSector] = useState('Banking')
  const [suggestions, setSuggestions] = useState<{ symbol: string; name: string }[]>([])

  const fetchPortfolio = async () => {
    try {
      const res = await fetch('/api/portfolio')
      if (res.ok) {
        const data = await res.json()
        setHoldings(data.holdings || [])
        if (data.summary) {
          setSummary(data.summary)
        }
      }
    } catch {
      toast.error('Failed to load portfolio')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchPortfolio()
  }, [])

  // Autocomplete search inside add modal
  useEffect(() => {
    const q = symbol.trim()
    if (!q || q.length < 1) {
      setSuggestions([])
      return
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=5`)
        if (res.ok) {
          const data = await res.json()
          setSuggestions(data.results || [])
        }
      } catch {}
    }, 120)

    return () => clearTimeout(timer)
  }, [symbol])

  const removeHolding = async (sym: string) => {
    try {
      const res = await fetch(`/api/portfolio?symbol=${encodeURIComponent(sym)}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        toast.success(`Removed ${sym} from portfolio`)
        fetchPortfolio()
      } else {
        toast.error('Failed to remove holding')
      }
    } catch {
      toast.error('Error removing holding')
    }
  }

  const addHolding = async (e: React.FormEvent) => {
    e.preventDefault()
    const sym = symbol.trim().toUpperCase()
    const quantity = parseInt(qty, 10)
    const cost = parseFloat(avgCost)
    if (!sym || !quantity || !cost) return

    try {
      const res = await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: sym,
          name: stockName || `${sym} Limited`,
          qty: quantity,
          avgCost: cost,
          sector,
        }),
      })

      if (res.ok) {
        toast.success(`Added ${sym} (${quantity} shares) to portfolio`)
        setSymbol('')
        setStockName('')
        setQty('')
        setAvgCost('')
        setSuggestions([])
        setShowModal(false)
        fetchPortfolio()
      } else {
        toast.error('Failed to add holding')
      }
    } catch {
      toast.error('Error adding holding')
    }
  }

  const isProfit = summary.totalPnl >= 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-black text-text-primary tracking-tight">Portfolio</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-bull/15 text-bull border border-bull/30">
              Live Real-Time P&amp;L
            </span>
            {user && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-brand-500/15 text-brand-400 border border-brand-500/25 flex items-center gap-1">
                <User className="w-3 h-3" /> {user.name}
              </span>
            )}
          </div>
          <p className="text-text-muted text-sm mt-1">
            Real-time portfolio valuation, risk weighting, and P&amp;L across all your holdings
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setRefreshing(true)
              fetchPortfolio()
            }}
            disabled={refreshing}
            className="btn-ghost px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-white/[0.08]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Quotes
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Holding
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Total Portfolio Value</span>
          <div className="text-2xl font-black text-text-primary mt-1.5 tabular-nums">
            ₹{summary.totalValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <span className="text-[11px] text-text-muted mt-1 block">Live market price</span>
        </div>

        <div className="glass-card p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Total Invested</span>
          <div className="text-2xl font-black text-text-primary mt-1.5 tabular-nums">
            ₹{summary.totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <span className="text-[11px] text-text-muted mt-1 block">{holdings.length} Active Positions</span>
        </div>

        <div className={`glass-card p-5 border ${isProfit ? 'border-bull/20 bg-bull/[0.03]' : 'border-bear/20 bg-bear/[0.03]'}`}>
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Total Profit / Loss</span>
          <div className={`text-2xl font-black mt-1.5 tabular-nums flex items-center gap-1 ${isProfit ? 'text-bull' : 'text-bear'}`}>
            {isProfit ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
            {isProfit ? '+' : ''}₹{summary.totalPnl.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <span className={`text-[11px] font-semibold mt-1 block ${isProfit ? 'text-bull' : 'text-bear'}`}>
            {isProfit ? '+' : ''}{summary.totalPnlPct.toFixed(2)}% overall return
          </span>
        </div>

        <div className="glass-card p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Concentration Risk</span>
          <div className="text-2xl font-black text-brand-400 mt-1.5 flex items-center gap-1.5">
            <PieChart className="w-5 h-5" />
            {holdings.some((h) => h.weight > 40) ? 'High' : 'Balanced'}
          </div>
          <span className="text-[11px] text-text-muted mt-1 block">
            {holdings.length > 0 ? `Top: ${holdings[0]?.symbol} (${holdings[0]?.weight}%)` : 'Diversified'}
          </span>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="glass-card overflow-hidden border border-white/[0.08]">
        {loading ? (
          <div className="p-12 text-center text-text-muted text-sm flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-brand-400" /> Calculating live portfolio P&amp;L...
          </div>
        ) : holdings.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <PieChart className="w-10 h-10 text-text-muted mx-auto opacity-40" />
            <h3 className="font-bold text-base text-text-primary">No positions added</h3>
            <p className="text-xs text-text-muted max-w-sm mx-auto">
              Add your purchased stocks with quantity and average price to track live real-time returns
            </p>
            <button onClick={() => setShowModal(true)} className="btn-primary px-4 py-2 text-xs rounded-xl mt-2">
              Add Position
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-text-muted">
                  <th className="py-3.5 px-5 font-semibold">Stock</th>
                  <th className="py-3.5 px-4 font-semibold">Qty</th>
                  <th className="py-3.5 px-4 font-semibold">Avg Cost</th>
                  <th className="py-3.5 px-4 font-semibold">Live Price</th>
                  <th className="py-3.5 px-4 font-semibold">Current Value</th>
                  <th className="py-3.5 px-4 font-semibold">Live P&amp;L</th>
                  <th className="py-3.5 px-4 font-semibold">Weight</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {holdings.map((h) => {
                  const isUp = h.pnl >= 0
                  return (
                    <tr key={h.symbol} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="py-4 px-5">
                        <Link href={`/stock/${h.symbol}`} className="block">
                          <span className="font-bold text-text-primary text-sm group-hover:text-brand-400 transition-colors">
                            {h.symbol}
                          </span>
                          <p className="text-xs text-text-secondary truncate max-w-[200px]">{h.name}</p>
                        </Link>
                      </td>
                      <td className="py-4 px-4 font-bold text-text-primary tabular-nums text-xs">
                        {h.qty}
                      </td>
                      <td className="py-4 px-4 tabular-nums text-text-secondary text-xs">
                        ₹{h.avgCost.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-4 px-4 tabular-nums font-bold text-text-primary text-xs">
                        ₹{h.price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-4 px-4 tabular-nums font-semibold text-text-primary text-xs">
                        ₹{(h.currentValue || h.price * h.qty).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-4 px-4">
                        <div className={`font-bold tabular-nums text-xs ${isUp ? 'text-bull' : 'text-bear'}`}>
                          {isUp ? '+' : ''}₹{h.pnl.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </div>
                        <span className={`text-[10px] font-semibold ${isUp ? 'text-bull' : 'text-bear'}`}>
                          {isUp ? '+' : ''}{h.pnlPct.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-12 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                            <div className="h-full bg-brand-500 rounded-full" style={{ width: `${Math.min(100, h.weight)}%` }} />
                          </div>
                          <span className="text-xs text-text-muted font-mono">{h.weight}%</span>
                        </div>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/stock/${h.symbol}`}
                            className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-brand-500/20 text-xs font-semibold text-text-secondary hover:text-brand-400 border border-white/[0.06] transition-colors"
                          >
                            Analyze
                          </Link>
                          <button
                            onClick={() => removeHolding(h.symbol)}
                            className="p-1.5 text-text-muted hover:text-bear hover:bg-bear/10 rounded-lg transition-colors"
                            title="Delete Position"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Holding Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card max-w-md w-full p-6 relative border-white/[0.14] animate-slide-up shadow-2xl">
            <button
              onClick={() => {
                setShowModal(false)
                setSuggestions([])
              }}
              className="absolute top-4 right-4 p-1 rounded-lg text-text-muted hover:text-text-primary"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-text-primary mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-brand-400" /> Add Portfolio Position
            </h3>

            <form onSubmit={addHolding} className="space-y-4">
              <div className="relative">
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  Stock Symbol (Search 2,225+ NSE Stocks)
                </label>
                <input
                  type="text"
                  required
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  placeholder="e.g. RELIANCE, TATAMOTORS, HDFCBANK"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/[0.1] text-sm text-text-primary focus:outline-none focus:border-brand-500 font-semibold"
                />

                {/* Suggestions Dropdown */}
                {suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 glass-card border border-white/[0.15] rounded-xl overflow-hidden shadow-2xl z-50 max-h-48 overflow-y-auto bg-surface/95">
                    {suggestions.map((s) => (
                      <button
                        key={s.symbol}
                        type="button"
                        onClick={() => {
                          setSymbol(s.symbol)
                          setStockName(s.name)
                          setSuggestions([])
                        }}
                        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-brand-500/15 border-b border-white/[0.05] last:border-0 text-left transition-colors"
                      >
                        <span className="font-bold text-text-primary text-xs">{s.symbol}</span>
                        <span className="text-[11px] text-text-secondary truncate max-w-[200px]">{s.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    placeholder="e.g. 50"
                    className="w-full px-3.5 py-2 rounded-xl bg-white/[0.05] border border-white/[0.1] text-xs text-text-primary focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Average Buy Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    min="0.1"
                    required
                    value={avgCost}
                    onChange={(e) => setAvgCost(e.target.value)}
                    placeholder="e.g. 1250"
                    className="w-full px-3.5 py-2 rounded-xl bg-white/[0.05] border border-white/[0.1] text-xs text-text-primary focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Sector</label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/[0.05] border border-white/[0.1] text-xs text-text-primary focus:outline-none focus:border-brand-500"
                >
                  {SECTORS.map((s) => (
                    <option key={s} value={s} className="bg-surface text-text-primary">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-ghost flex-1 py-2.5 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1 py-2.5 text-xs font-bold">
                  Add to Portfolio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
