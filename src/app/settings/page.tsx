'use client'

import React, { useState, useEffect } from 'react'
import { Settings, User, Bell, Key, Shield, LogOut, RefreshCw, CheckCircle, Wallet, ArrowRight, Send } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { AuthModal } from '@/components/auth/AuthModal'
import { AlertConfigModal } from '@/components/alerts/AlertConfigModal'
import toast from 'react-hot-toast'

export default function SettingsPage() {
  const { user, logout, switchUser } = useAuth()
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [showAlertModal, setShowAlertModal] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [tradingStyle, setTradingStyle] = useState('swing')
  const [defaultCapital, setDefaultCapital] = useState('500000')
  const [riskPerTradePct, setRiskPerTradePct] = useState('2')
  const [preferredBroker, setPreferredBroker] = useState('zerodha')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setEmail(user.email || '')
      setTradingStyle(user.tradingStyle || 'swing')
      setDefaultCapital(String(user.defaultCapital || 500000))
      setRiskPerTradePct(String(user.riskPerTradePct || 2))
      setPreferredBroker(user.preferredBroker || 'zerodha')
    }
  }, [user])

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setTimeout(() => {
      setSaving(false)
      toast.success('Trader preferences updated successfully!')
    }, 400)
  }

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-text-primary tracking-tight flex items-center gap-2.5">
              <Settings className="w-8 h-8 text-brand-400" /> Account &amp; Settings
            </h1>
            <p className="text-text-muted text-sm mt-1">
              Multi-user trader isolation, risk management parameters, and API credentials
            </p>
          </div>
          <button
            onClick={() => setShowAuthModal(true)}
            className="px-4 py-2 rounded-xl bg-brand-500/15 border border-brand-500/30 text-brand-400 hover:bg-brand-500/25 text-xs font-semibold flex items-center gap-2 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Switch Account
          </button>
        </div>

        {/* Current Active Account Banner */}
        <div className="glass-card p-6 border border-brand-500/30 bg-gradient-to-r from-brand-500/10 via-transparent to-transparent flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-500 to-indigo-600 flex items-center justify-center font-black text-xl text-white shadow-glow-blue">
              {user?.name ? user.name.charAt(0) : 'U'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-text-primary">{user?.name || 'Guest Trader'}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-500/20 text-brand-400 border border-brand-500/30 uppercase">
                  {user?.role || 'trader'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-bull/20 text-bull border border-bull/30 flex items-center gap-1">
                  <CheckCircle className="w-2.5 h-2.5" /> ACTIVE SESSION
                </span>
              </div>
              <p className="text-xs text-text-muted mt-0.5">
                {user?.email} • User ID: <span className="font-mono text-text-secondary">{user?.id}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => logout()}
              className="px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-bear/10 hover:text-bear border border-white/[0.08] text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Profile & Risk Preferences Form */}
        <form onSubmit={handleSavePreferences} className="glass-card p-6 space-y-5">
          <div className="section-title">
            <User className="w-4 h-4 text-brand-400" /> Trader Profile &amp; Risk Sizing
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Email Address</label>
              <input
                type="email"
                disabled
                value={email}
                className="w-full px-3 py-2 rounded-xl bg-white/[0.02] border border-white/[0.04] text-sm text-text-muted cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Default Trading Style</label>
              <select
                value={tradingStyle}
                onChange={(e) => setTradingStyle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
              >
                <option value="swing">Swing Trading (Multi-day)</option>
                <option value="intraday">Intraday (Same-day)</option>
                <option value="positional">Positional (Weeks/Months)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Account Capital (₹)</label>
              <input
                type="number"
                value={defaultCapital}
                onChange={(e) => setDefaultCapital(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Max Risk Per Trade (%)</label>
              <input
                type="number"
                step="0.5"
                value={riskPerTradePct}
                onChange={(e) => setRiskPerTradePct(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-muted mb-2">Default Broker Bridge</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
              {(['zerodha', 'upstox', 'groww', 'dhan'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setPreferredBroker(b)}
                  className={`py-2 rounded-xl capitalize border font-medium transition-all ${
                    preferredBroker === b
                      ? 'bg-brand-500/20 border-brand-500 text-brand-400 font-semibold shadow-glow-blue/20'
                      : 'bg-white/[0.02] border-white/[0.06] text-text-muted hover:text-text-primary'
                  }`}
                >
                  {b === 'zerodha' ? 'Zerodha Kite' : b === 'upstox' ? 'Upstox Pro' : b === 'groww' ? 'Groww' : 'Dhan'}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 font-semibold text-sm text-white shadow-glow-blue transition-all"
            >
              {saving ? 'Saving...' : 'Save Trader Preferences'}
            </button>
          </div>
        </form>

        {/* API Key Configuration */}
        <div className="glass-card p-6 space-y-4">
          <div className="section-title">
            <Key className="w-4 h-4 text-warn" /> Custom API Credentials
          </div>
          <p className="text-xs text-text-muted">
            The platform is preconfigured with OpenAI GPT-4o and Yahoo Finance live market data. You can override with personal API keys anytime.
          </p>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">OpenAI API Key</label>
              <input
                type="password"
                placeholder="sk-proj-••••••••••••••••"
                defaultValue="sk-proj-..."
                className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
              />
            </div>
          </div>
        </div>

        {/* Notification Channels */}
        <div className="glass-card p-6 space-y-4">
          <div className="section-title">
            <Bell className="w-4 h-4 text-bull" /> Live Trading Alerts &amp; Channels
          </div>

          {/* Telegram / Webhook Launcher Card */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-brand-500/10 border border-brand-500/30">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center text-white shadow-glow-blue">
                <Send className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-text-primary">Telegram &amp; Webhook Signal Engine</div>
                <div className="text-xs text-text-muted">Instant signals for 9/21 EMA breakouts, Stop Loss &amp; Targets</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAlertModal(true)}
              className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-xs font-bold text-white shadow-glow-blue transition-all"
            >
              Configure Bot
            </button>
          </div>

          <div className="space-y-3">
            {[
              { title: 'Browser Push Notifications', desc: 'Instant alerts when stock triggers 9/21 EMA breakout or RSI oversold' },
              { title: 'AI Daily Market Digest', desc: 'Receive AI market analysis every trading day at 4:00 PM IST' },
              { title: 'Portfolio Risk Warning', desc: 'Alert when any portfolio holding breaks below 200 EMA support' },
            ].map((n, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                <div>
                  <div className="text-sm font-semibold text-text-primary">{n.title}</div>
                  <div className="text-xs text-text-muted">{n.desc}</div>
                </div>
                <input type="checkbox" defaultChecked className="w-4 h-4 accent-brand-500 rounded cursor-pointer" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      <AlertConfigModal isOpen={showAlertModal} onClose={() => setShowAlertModal(false)} />
    </div>
  )
}
