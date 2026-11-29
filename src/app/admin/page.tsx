'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  BarChart3,
  Users,
  Activity,
  Eye,
  TrendingUp,
  RefreshCw,
  Database,
  Globe,
  Clock,
  Lock,
  KeyRound,
} from 'lucide-react'
import Link from 'next/link'
import { AuthModal } from '@/components/auth/AuthModal'

interface AnalyticsData {
  databaseMode: string
  totalUsers: number
  totalEvents: number
  events24h: number
  uniqueVisitors: number
  uniqueVisitors24h: number
  topPages: { path: string; views: number }[]
  topStocks: { symbol: string; views: number }[]
  users: {
    id: string
    name: string
    email: string
    role: string
    tradingStyle: string
    defaultCapital: number
    preferredBroker: string
    createdAt: string
    watchlistCount: number
    holdingsCount: number
  }[]
  recentEvents: {
    id: string
    userId?: string
    userName?: string
    sessionId: string
    path: string
    eventType: string
    symbol?: string
    createdAt: string
  }[]
}

export default function AdminPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [locked, setLocked] = useState(false)
  const [passkey, setPasskey] = useState('')
  const [authError, setAuthError] = useState('')
  const [showAuthModal, setShowAuthModal] = useState(false)

  const fetchAnalytics = useCallback(async (overrideKey?: string) => {
    try {
      const savedKey = overrideKey ?? (typeof window !== 'undefined' ? sessionStorage.getItem('stocklens_admin_key') || '' : '')
      const res = await fetch('/api/admin/analytics', {
        headers: savedKey ? { 'x-admin-key': savedKey } : {},
      })
      if (res.status === 401) {
        setLocked(true)
        if (overrideKey) setAuthError('Invalid admin passkey.')
        return
      }
      if (res.ok) {
        const json = await res.json()
        setData(json)
        setLocked(false)
        setAuthError('')
        if (overrideKey && typeof window !== 'undefined') {
          sessionStorage.setItem('stocklens_admin_key', overrideKey)
        }
      }
    } catch (err) {
      console.error('Failed to load analytics:', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault()
    if (!passkey.trim()) return
    setLoading(true)
    fetchAnalytics(passkey.trim())
  }

  if (!loading && locked) {
    return (
      <div className="min-h-screen pt-24 pb-16 flex items-center justify-center px-4">
        <div className="glass-card p-8 max-w-md w-full space-y-6 border border-white/[0.1]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text-primary">Admin Console Locked</h1>
              <p className="text-xs text-text-muted">Owner authentication required to view users &amp; traffic</p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Admin Passkey</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={passkey}
                  onChange={(e) => setPasskey(e.target.value)}
                  placeholder="Enter admin passkey..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
                />
              </div>
              {authError && <p className="text-xs text-bear mt-1">{authError}</p>}
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 font-semibold text-sm text-white shadow-glow-blue transition-all"
            >
              Unlock Console
            </button>
          </form>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-white/[0.08] w-full" />
            <span className="px-2.5 text-[10px] uppercase tracking-wider text-text-muted shrink-0">or</span>
            <div className="border-t border-white/[0.08] w-full" />
          </div>

          <button
            type="button"
            onClick={() => setShowAuthModal(true)}
            className="w-full py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-text-primary transition-all"
          >
            Sign In with Owner Account
          </button>
        </div>

        <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      </div>
    )
  }

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-3xl font-black text-text-primary tracking-tight flex items-center gap-2.5">
                <BarChart3 className="w-8 h-8 text-brand-400" /> Admin &amp; Traffic Console
              </h1>
              {data && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-brand-500/15 text-brand-400 border border-brand-500/30 flex items-center gap-1.5">
                  <Database className="w-3 h-3" /> {data.databaseMode}
                </span>
              )}
            </div>
            <p className="text-text-muted text-sm mt-1">
              Real-time user registrations, visitor sessions, popular NSE stocks &amp; live traffic logs
            </p>
          </div>

          <button
            onClick={() => {
              setRefreshing(true)
              fetchAnalytics()
            }}
            disabled={refreshing}
            className="btn-ghost px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border border-white/[0.08] self-start"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Live Stats
          </button>
        </div>

        {loading || !data ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="glass-card p-6 h-28 animate-pulse bg-white/[0.03]" />
            ))}
          </div>
        ) : (
          <>
            {/* Top 4 KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-text-muted">Registered Users</span>
                  <Users className="w-4 h-4 text-brand-400" />
                </div>
                <div className="text-3xl font-black text-text-primary tabular-nums">{data.totalUsers}</div>
                <div className="text-xs text-bull mt-1">Active accounts in DB</div>
              </div>

              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-text-muted">Total Page Views</span>
                  <Eye className="w-4 h-4 text-bull" />
                </div>
                <div className="text-3xl font-black text-text-primary tabular-nums">{data.totalEvents}</div>
                <div className="text-xs text-text-muted mt-1">{data.events24h} in last 24h</div>
              </div>

              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-text-muted">Unique Visitors</span>
                  <Globe className="w-4 h-4 text-warn" />
                </div>
                <div className="text-3xl font-black text-text-primary tabular-nums">{data.uniqueVisitors}</div>
                <div className="text-xs text-text-muted mt-1">{data.uniqueVisitors24h} active last 24h</div>
              </div>

              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-text-muted">Top Searched Stock</span>
                  <TrendingUp className="w-4 h-4 text-bull" />
                </div>
                <div className="text-2xl font-black text-text-primary">
                  {data.topStocks[0]?.symbol || '—'}
                </div>
                <div className="text-xs text-text-muted mt-1">
                  {data.topStocks[0] ? `${data.topStocks[0].views} views` : 'No stock views yet'}
                </div>
              </div>
            </div>

            {/* Top Pages + Top Stocks */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-card p-6 space-y-4">
                <div className="section-title">
                  <Activity className="w-4 h-4 text-brand-400" /> Top Visited Pages
                </div>
                {data.topPages.length === 0 ? (
                  <p className="text-xs text-text-muted">No traffic recorded yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.topPages.map((p) => {
                      const maxViews = data.topPages[0].views || 1
                      const pct = Math.round((p.views / maxViews) * 100)
                      return (
                        <div key={p.path} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-mono text-text-primary">{p.path}</span>
                            <span className="font-bold text-brand-400 tabular-nums">{p.views} views</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/[0.05] overflow-hidden">
                            <div
                              className="h-full bg-brand-500 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="glass-card p-6 space-y-4">
                <div className="section-title">
                  <TrendingUp className="w-4 h-4 text-bull" /> Most Viewed NSE Stocks
                </div>
                {data.topStocks.length === 0 ? (
                  <p className="text-xs text-text-muted">No stock views recorded yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.topStocks.map((s) => {
                      const maxViews = data.topStocks[0].views || 1
                      const pct = Math.round((s.views / maxViews) * 100)
                      return (
                        <div key={s.symbol} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <Link
                              href={`/stock/${s.symbol}`}
                              className="font-bold text-text-primary hover:text-brand-400"
                            >
                              {s.symbol}
                            </Link>
                            <span className="font-bold text-bull tabular-nums">{s.views} views</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/[0.05] overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Registered Users Table */}
            <div className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="section-title">
                  <Users className="w-4 h-4 text-brand-400" /> Registered Users ({data.users.length})
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-white/[0.06]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.04] text-text-muted uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Style &amp; Broker</th>
                      <th className="px-4 py-3">Capital</th>
                      <th className="px-4 py-3">Watchlist / Holdings</th>
                      <th className="px-4 py-3">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {data.users.map((u) => (
                      <tr key={u.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-semibold text-text-primary flex items-center gap-2">
                          <span>{u.name}</span>
                          {u.role === 'pro' && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-brand-500/20 text-brand-400">
                              PRO
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-text-secondary font-mono">{u.email}</td>
                        <td className="px-4 py-3 capitalize text-text-secondary">
                          {u.tradingStyle} • {u.preferredBroker}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-text-primary">
                          ₹{u.defaultCapital.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-text-secondary">
                          {u.watchlistCount} stocks • {u.holdingsCount} holdings
                        </td>
                        <td className="px-4 py-3 text-text-muted font-mono">
                          {new Date(u.createdAt).toLocaleDateString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Live Traffic Feed */}
            <div className="glass-card p-6 space-y-4">
              <div className="section-title">
                <Clock className="w-4 h-4 text-warn" /> Live Traffic &amp; Event Stream
              </div>
              <div className="font-mono text-xs space-y-2 bg-black/40 p-4 rounded-xl border border-white/[0.05] text-text-secondary max-h-80 overflow-y-auto">
                {data.recentEvents.length === 0 ? (
                  <div className="text-text-muted">Waiting for live visitor events...</div>
                ) : (
                  data.recentEvents.map((e) => (
                    <div key={e.id} className="flex flex-wrap items-center gap-2">
                      <span className="text-text-muted">
                        [{new Date(e.createdAt).toLocaleTimeString('en-IN')}]
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          e.eventType === 'user_signup'
                            ? 'bg-bull/20 text-bull'
                            : e.eventType === 'user_login'
                            ? 'bg-brand-500/20 text-brand-400'
                            : e.eventType === 'stock_view'
                            ? 'bg-warn/20 text-warn'
                            : 'bg-white/[0.08] text-text-secondary'
                        }`}
                      >
                        {e.eventType}
                      </span>
                      <span className="text-text-primary font-semibold">
                        {e.userName || 'Guest'}
                      </span>
                      <span className="text-text-muted">visited</span>
                      <span className="text-brand-400">{e.path}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
