'use client'

import { useState, useEffect } from 'react'
import { Eye, Plus, Star, Trash2, Bell, Search, X, RefreshCw, Sparkles, TrendingUp, TrendingDown, User, Send } from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import { AlertConfigModal } from '@/components/alerts/AlertConfigModal'

interface WatchlistItem {
  symbol: string
  name: string
  price: number
  change: number
  targetPrice?: number
  stopLoss?: number
  alertActive: boolean
  addedAt?: string
}

export function WatchlistClient() {
  const { user } = useAuth()
  const [items, setItems] = useState<WatchlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [showAlertModal, setShowAlertModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Add stock form state
  const [newSymbol, setNewSymbol] = useState('')
  const [newName, setNewName] = useState('')
  const [newTarget, setNewTarget] = useState('')
  const [newStop, setNewStop] = useState('')
  const [symbolSuggestions, setSymbolSuggestions] = useState<{ symbol: string; name: string }[]>([])

  const fetchWatchlist = async () => {
    try {
      const res = await fetch('/api/watchlist')
      if (res.ok) {
        const data = await res.json()
        setItems(data.items || [])
      }
    } catch {
      toast.error('Failed to load watchlist from server')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchWatchlist()
  }, [])

  // Autocomplete search inside add modal
  useEffect(() => {
    const q = newSymbol.trim()
    if (!q || q.length < 1) {
      setSymbolSuggestions([])
      return
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=5`)
        if (res.ok) {
          const data = await res.json()
          setSymbolSuggestions(data.results || [])
        }
      } catch {}
    }, 120)

    return () => clearTimeout(timer)
  }, [newSymbol])

  const toggleAlert = async (symbol: string) => {
    try {
      const res = await fetch('/api/watchlist', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol }),
      })
      if (res.ok) {
        const data = await res.json()
        setItems((prev) =>
          prev.map((i) => (i.symbol === symbol ? { ...i, alertActive: !i.alertActive } : i))
        )
        const updated = items.find((i) => i.symbol === symbol)
        toast.success(`Alerts ${!updated?.alertActive ? 'enabled' : 'disabled'} for ${symbol}`)
      }
    } catch {
      toast.error('Failed to update alert state')
    }
  }

  const removeItem = async (symbol: string) => {
    try {
      const res = await fetch(`/api/watchlist?symbol=${encodeURIComponent(symbol)}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.symbol !== symbol))
        toast.success(`Removed ${symbol} from watchlist`)
      }
    } catch {
      toast.error('Failed to remove item')
    }
  }

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault()
    const sym = newSymbol.trim().toUpperCase()
    if (!sym) return

    try {
      const res = await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: sym,
          name: newName || `${sym} Limited`,
          targetPrice: newTarget ? Number(newTarget) : undefined,
          stopLoss: newStop ? Number(newStop) : undefined,
        }),
      })

      if (res.ok) {
        toast.success(`Added ${sym} to watchlist`)
        setNewSymbol('')
        setNewName('')
        setNewTarget('')
        setNewStop('')
        setSymbolSuggestions([])
        setShowModal(false)
        fetchWatchlist()
      } else {
        toast.error('Failed to save stock')
      }
    } catch {
      toast.error('Error adding stock')
    }
  }

  const filteredItems = items.filter(
    (i) =>
      i.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-black text-text-primary tracking-tight">Watchlist</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-bull/15 text-bull border border-bull/30">
              Live Synced
            </span>
            {user && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-brand-500/15 text-brand-400 border border-brand-500/25 flex items-center gap-1">
                <User className="w-3 h-3" /> {user.name}
              </span>
            )}
          </div>
          <p className="text-text-muted text-sm mt-1">
            Track key stocks with live prices, dynamic Stop Loss levels, and AI breakout alerts
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowAlertModal(true)}
            className="btn-ghost px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-brand-500/30 text-brand-400 bg-brand-500/10 hover:bg-brand-500/20 transition-all shadow-glow-blue/10"
            title="Configure Telegram and Webhook Live Alerts"
          >
            <Bell className="w-3.5 h-3.5" /> Telegram Alerts
          </button>
          <button
            onClick={() => {
              setRefreshing(true)
              fetchWatchlist()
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
            <Plus className="w-4 h-4" /> Add Stock
          </button>
        </div>
      </div>

      {/* Search Filter */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter saved stocks…"
          className="w-full pl-10 pr-4 py-2 rounded-xl text-xs sm:text-sm bg-white/[0.04] border border-white/[0.08] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-500/50"
        />
      </div>

      {/* Main Table */}
      <div className="glass-card overflow-hidden border border-white/[0.08]">
        {loading ? (
          <div className="p-12 text-center text-text-muted text-sm flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-brand-400" /> Loading live watchlist...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Eye className="w-10 h-10 text-text-muted mx-auto opacity-40" />
            <h3 className="font-bold text-base text-text-primary">No stocks in watchlist</h3>
            <p className="text-xs text-text-muted max-w-sm mx-auto">
              Add your favorite NSE stocks to track real-time price action and AI signals
            </p>
            <button onClick={() => setShowModal(true)} className="btn-primary px-4 py-2 text-xs rounded-xl mt-2">
              Add First Stock
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-text-muted">
                  <th className="py-3.5 px-5 font-semibold">Stock</th>
                  <th className="py-3.5 px-4 font-semibold">Live Price</th>
                  <th className="py-3.5 px-4 font-semibold">Target Price</th>
                  <th className="py-3.5 px-4 font-semibold">Stop Loss</th>
                  <th className="py-3.5 px-4 font-semibold">AI Alerts</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {filteredItems.map((stock) => {
                  const isUp = (stock.change ?? 0) >= 0
                  return (
                    <tr key={stock.symbol} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="py-4 px-5">
                        <Link href={`/stock/${stock.symbol}`} className="block">
                          <span className="font-bold text-text-primary text-sm group-hover:text-brand-400 transition-colors">
                            {stock.symbol}
                          </span>
                          <p className="text-xs text-text-secondary truncate max-w-[220px]">{stock.name}</p>
                        </Link>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-bold text-text-primary tabular-nums text-sm">
                          ₹{stock.price?.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </div>
                        <span
                          className={`text-xs font-semibold flex items-center gap-0.5 ${
                            isUp ? 'text-bull' : 'text-bear'
                          }`}
                        >
                          {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          {isUp ? '+' : ''}
                          {stock.change?.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-4 px-4 tabular-nums text-text-secondary text-xs">
                        {stock.targetPrice ? (
                          <span className="text-bull font-semibold">₹{stock.targetPrice.toLocaleString('en-IN')}</span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-4 px-4 tabular-nums text-text-secondary text-xs">
                        {stock.stopLoss ? (
                          <span className="text-bear font-semibold">₹{stock.stopLoss.toLocaleString('en-IN')}</span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <button
                          onClick={() => toggleAlert(stock.symbol)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                            stock.alertActive
                              ? 'bg-bull/15 text-bull border border-bull/25 hover:bg-bull/25'
                              : 'bg-white/5 text-text-muted border border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <Bell className="w-3 h-3" /> {stock.alertActive ? 'Active' : 'Off'}
                        </button>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/stock/${stock.symbol}`}
                            className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-brand-500/20 text-xs font-semibold text-text-secondary hover:text-brand-400 border border-white/[0.06] transition-colors"
                          >
                            Analyze
                          </Link>
                          <button
                            onClick={() => removeItem(stock.symbol)}
                            className="p-1.5 text-text-muted hover:text-bear hover:bg-bear/10 rounded-lg transition-colors"
                            title="Remove"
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

      {/* Add Symbol Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card max-w-md w-full p-6 relative border-white/[0.14] animate-slide-up shadow-2xl">
            <button
              onClick={() => {
                setShowModal(false)
                setSymbolSuggestions([])
              }}
              className="absolute top-4 right-4 p-1 rounded-lg text-text-muted hover:text-text-primary"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-text-primary mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-brand-400" /> Add to Watchlist
            </h3>

            <form onSubmit={addItem} className="space-y-4">
              <div className="relative">
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  Stock Symbol (2,225+ NSE Stocks)
                </label>
                <input
                  type="text"
                  required
                  value={newSymbol}
                  onChange={(e) => setNewSymbol(e.target.value)}
                  placeholder="e.g. TATAMOTORS, INFY, ZOMATO..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/[0.1] text-sm text-text-primary focus:outline-none focus:border-brand-500 font-semibold"
                />

                {/* Autocomplete Dropdown */}
                {symbolSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 glass-card border border-white/[0.15] rounded-xl overflow-hidden shadow-2xl z-50 max-h-48 overflow-y-auto bg-surface/95">
                    {symbolSuggestions.map((s) => (
                      <button
                        key={s.symbol}
                        type="button"
                        onClick={() => {
                          setNewSymbol(s.symbol)
                          setNewName(s.name)
                          setSymbolSuggestions([])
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
                  <label className="block text-xs font-semibold text-text-muted mb-1">Target Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    placeholder="e.g. 1500"
                    className="w-full px-3.5 py-2 rounded-xl bg-white/[0.05] border border-white/[0.1] text-xs text-text-primary focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Stop Loss (₹)</label>
                  <input
                    type="number"
                    step="any"
                    value={newStop}
                    onChange={(e) => setNewStop(e.target.value)}
                    placeholder="e.g. 1320"
                    className="w-full px-3.5 py-2 rounded-xl bg-white/[0.05] border border-white/[0.1] text-xs text-text-primary focus:outline-none focus:border-brand-500"
                  />
                </div>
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
                  Save Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AlertConfigModal isOpen={showAlertModal} onClose={() => setShowAlertModal(false)} />
    </div>
  )
}
