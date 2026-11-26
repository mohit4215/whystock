'use client'

import React, { useState } from 'react'
import { X, User, Mail, Lock, Shield, ArrowRight, CheckCircle2, Briefcase, Zap } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { TradingStyle } from '@/lib/auth/types'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { user, demoAccounts, switchUser, login, register } = useAuth()
  const [tab, setTab] = useState<'switch' | 'login' | 'register'>('switch')

  // Login form state
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // Register form state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tradingStyle, setTradingStyle] = useState<TradingStyle>('swing')
  const [defaultCapital, setDefaultCapital] = useState('500000')
  const [riskPerTradePct, setRiskPerTradePct] = useState('2')
  const [preferredBroker, setPreferredBroker] = useState<'zerodha' | 'upstox' | 'groww' | 'dhan'>('zerodha')
  const [submitting, setSubmitting] = useState(false)

  if (!isOpen) return null

  const handleSwitch = async (uid: string) => {
    setSubmitting(true)
    await switchUser(uid)
    setSubmitting(false)
    onClose()
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const ok = await login(loginEmail, loginPassword)
    setSubmitting(false)
    if (ok) onClose()
  }

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const ok = await register({
      name,
      email,
      password,
      tradingStyle,
      defaultCapital: Number(defaultCapital),
      riskPerTradePct: Number(riskPerTradePct),
      preferredBroker,
    })
    setSubmitting(false)
    if (ok) onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg glass-card border border-white/[0.12] p-6 shadow-2xl rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-primary">Account &amp; Multi-User Session</h2>
              <p className="text-xs text-text-muted">Manage your isolated trader profile and cloud data</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/[0.08] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 gap-1 bg-white/[0.04] p-1 rounded-xl mt-4 text-xs font-semibold">
          <button
            onClick={() => setTab('switch')}
            className={`py-2 rounded-lg transition-all ${
              tab === 'switch' ? 'bg-brand-500 text-white shadow-glow-blue' : 'text-text-muted hover:text-text-primary'
            }`}
          >
            ⚡ Switch Account
          </button>
          <button
            onClick={() => setTab('login')}
            className={`py-2 rounded-lg transition-all ${
              tab === 'login' ? 'bg-brand-500 text-white shadow-glow-blue' : 'text-text-muted hover:text-text-primary'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => setTab('register')}
            className={`py-2 rounded-lg transition-all ${
              tab === 'register' ? 'bg-brand-500 text-white shadow-glow-blue' : 'text-text-muted hover:text-text-primary'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Tab 1: Demo Account Switcher */}
        {tab === 'switch' && (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-text-muted">
              Select an account to instantly switch session context. Each user possesses completely isolated watchlists, portfolio positions, and risk metrics.
            </p>

            <div className="space-y-2">
              {demoAccounts.map((acc) => {
                const isActive = user?.id === acc.id
                return (
                  <button
                    key={acc.id}
                    disabled={submitting}
                    onClick={() => handleSwitch(acc.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between ${
                      isActive
                        ? 'bg-brand-500/15 border-brand-500/50 shadow-glow-blue/20'
                        : 'bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.06] hover:border-white/[0.12]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500/30 to-violet-500/30 border border-white/10 flex items-center justify-center font-bold text-sm text-text-primary">
                        {acc.name.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-text-primary">{acc.name}</span>
                          {acc.role === 'pro' && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-brand-500/20 text-brand-400 border border-brand-500/30">
                              PRO
                            </span>
                          )}
                          {isActive && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-bull/20 text-bull border border-bull/30 flex items-center gap-1">
                              <CheckCircle2 className="w-2.5 h-2.5" /> ACTIVE
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-muted flex items-center gap-2 mt-0.5">
                          <span>{acc.email}</span>
                          <span>•</span>
                          <span className="capitalize">{acc.tradingStyle}</span>
                          <span>•</span>
                          <span>₹{(acc.defaultCapital / 100000).toFixed(1)}L Capital</span>
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-text-primary" />
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Login */}
        {tab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                  type="email"
                  required
                  placeholder="trader@stocklens.ai"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 mt-2 rounded-xl bg-brand-500 hover:bg-brand-600 font-semibold text-sm text-white shadow-glow-blue transition-all"
            >
              {submitting ? 'Signing in...' : 'Sign In to Account'}
            </button>
          </form>
        )}

        {/* Tab 3: Register */}
        {tab === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Email</label>
                <input
                  type="email"
                  required
                  placeholder="rahul@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="Choose a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm text-text-primary focus:outline-none focus:border-brand-500/50"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-text-muted mb-1">Trading Style</label>
                <select
                  value={tradingStyle}
                  onChange={(e) => setTradingStyle(e.target.value as TradingStyle)}
                  className="w-full px-2 py-2 rounded-xl bg-surface border border-white/[0.08] text-xs text-text-primary focus:outline-none focus:border-brand-500/50"
                >
                  <option value="swing">Swing</option>
                  <option value="intraday">Intraday</option>
                  <option value="positional">Positional</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-text-muted mb-1">Capital (₹)</label>
                <input
                  type="number"
                  value={defaultCapital}
                  onChange={(e) => setDefaultCapital(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-xs text-text-primary focus:outline-none focus:border-brand-500/50"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-text-muted mb-1">Risk %</label>
                <input
                  type="number"
                  step="0.5"
                  value={riskPerTradePct}
                  onChange={(e) => setRiskPerTradePct(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-xs text-text-primary focus:outline-none focus:border-brand-500/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-text-muted mb-1">Preferred Broker Bridge</label>
              <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
                {(['zerodha', 'upstox', 'groww', 'dhan'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setPreferredBroker(b)}
                    className={`py-1.5 rounded-lg capitalize border font-medium transition-all ${
                      preferredBroker === b
                        ? 'bg-brand-500/20 border-brand-500 text-brand-400 font-semibold'
                        : 'bg-white/[0.02] border-white/[0.06] text-text-muted'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 mt-2 rounded-xl bg-brand-500 hover:bg-brand-600 font-semibold text-sm text-white shadow-glow-blue transition-all"
            >
              {submitting ? 'Creating Profile...' : 'Create Account & Portfolio'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
