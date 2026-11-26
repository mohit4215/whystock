'use client'

import React, { useState, useEffect } from 'react'
import { X, Bell, Send, CheckCircle2, AlertTriangle, ShieldCheck, HelpCircle, ExternalLink, RefreshCw, Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import { UserAlertConfig, DEFAULT_ALERT_CONFIG } from '@/lib/alerts/types'

interface Props {
  isOpen: boolean
  onClose: () => void
}

export function AlertConfigModal({ isOpen, onClose }: Props) {
  const [config, setConfig] = useState<UserAlertConfig>(DEFAULT_ALERT_CONFIG)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [scanning, setScanning] = useState(false)

  useEffect(() => {
    if (isOpen) {
      fetch('/api/alerts/config')
        .then((res) => res.json())
        .then((data) => {
          if (data.config) setConfig(data.config)
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/alerts/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      })
      if (res.ok) {
        toast.success('Alert settings saved successfully!')
        onClose()
      } else {
        toast.error('Failed to save settings')
      }
    } catch {
      toast.error('Network error saving alert settings')
    } finally {
      setSaving(false)
    }
  }

  const handleTestAlert = async () => {
    setTesting(true)
    try {
      const res = await fetch('/api/alerts/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        toast.success('🎉 Test alert sent successfully to your Telegram / Webhook!')
      } else {
        toast.error(data.error || 'Failed to dispatch test alert')
      }
    } catch {
      toast.error('Network error sending test alert')
    } finally {
      setTesting(false)
    }
  }

  const handleScanWatchlist = async () => {
    setScanning(true)
    try {
      const res = await fetch('/api/alerts/scan', { method: 'POST' })
      const data = await res.json()
      if (res.ok && data.success) {
        toast.success(
          `Scanned ${data.scannedCount} watchlist stocks. Triggered ${data.triggeredCount} live signals!`
        )
      } else {
        toast.error(data.error || 'Watchlist scan failed')
      }
    } catch {
      toast.error('Network error scanning watchlist')
    } finally {
      setScanning(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-xl glass-card border border-white/[0.12] p-6 shadow-2xl rounded-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-500 to-indigo-600 flex items-center justify-center text-white shadow-glow-blue">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-primary">Live Trading Alerts &amp; Telegram Bot</h2>
              <p className="text-xs text-text-muted">Instant signals for 9/21 EMA crossovers, Target hits, and Stop Loss triggers</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/[0.08] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-5">
          {/* Telegram Bot Setup */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base">📱</span>
                <span className="font-semibold text-sm text-text-primary">Telegram Signal Channel / Bot</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.telegramEnabled}
                  onChange={(e) => setConfig({ ...config, telegramEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-white/[0.1] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-500"></div>
              </label>
            </div>

            {config.telegramEnabled && (
              <div className="space-y-3 pt-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-text-muted">Telegram Bot Token</label>
                    <a
                      href="https://t.me/BotFather"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-brand-400 hover:underline flex items-center gap-1"
                    >
                      Get token from @BotFather <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                  <input
                    type="password"
                    placeholder="e.g. 123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                    value={config.telegramBotToken || ''}
                    onChange={(e) => setConfig({ ...config, telegramBotToken: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-xs font-mono text-text-primary focus:outline-none focus:border-brand-500/50"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-text-muted">Telegram Chat / Channel ID</label>
                    <a
                      href="https://t.me/userinfobot"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-brand-400 hover:underline flex items-center gap-1"
                    >
                      Find Chat ID via @userinfobot <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. 987654321 or @your_trading_channel"
                    value={config.telegramChatId || ''}
                    onChange={(e) => setConfig({ ...config, telegramChatId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-xs font-mono text-text-primary focus:outline-none focus:border-brand-500/50"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Webhook Setup (Discord / Slack / Zapier) */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base">🔗</span>
                <span className="font-semibold text-sm text-text-primary">Webhook Dispatch (Discord / Slack / API)</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.webhookEnabled}
                  onChange={(e) => setConfig({ ...config, webhookEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-white/[0.1] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-500"></div>
              </label>
            </div>

            {config.webhookEnabled && (
              <div className="pt-2">
                <label className="block text-xs font-semibold text-text-muted mb-1">Webhook URL</label>
                <input
                  type="url"
                  placeholder="https://discord.com/api/webhooks/... or https://hooks.slack.com/..."
                  value={config.webhookUrl || ''}
                  onChange={(e) => setConfig({ ...config, webhookUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-xs font-mono text-text-primary focus:outline-none focus:border-brand-500/50"
                />
              </div>
            )}
          </div>

          {/* Alert Trigger Rules */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-text-muted uppercase tracking-wider">
              Trigger Rules
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                { key: 'notifyEmaCrossover', label: '⚡ 9/21 EMA Momentum Breakouts' },
                { key: 'notifyTargetHit', label: '🎯 Target Price Reached' },
                { key: 'notifyStopLoss', label: '🛑 Stop Loss Breached' },
                { key: 'notifyRsiExtreme', label: '🌊 RSI Extreme (≤ 32 Oversold)' },
              ].map(({ key, label }) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.04] cursor-pointer hover:bg-white/[0.05] transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={(config as any)[key]}
                    onChange={(e) => setConfig({ ...config, [key]: e.target.checked } as any)}
                    className="w-4 h-4 accent-brand-500 rounded cursor-pointer"
                  />
                  <span className="font-medium text-text-secondary">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleTestAlert}
                disabled={testing}
                className="flex-1 sm:flex-none px-3 py-2 rounded-xl bg-brand-500/15 border border-brand-500/30 text-brand-400 hover:bg-brand-500/25 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                {testing ? 'Sending...' : '⚡ Test Alert'}
              </button>

              <button
                type="button"
                onClick={handleScanWatchlist}
                disabled={scanning}
                className="flex-1 sm:flex-none px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
                {scanning ? 'Scanning...' : 'Scan Watchlist'}
              </button>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 font-bold text-xs text-white shadow-glow-blue transition-all"
            >
              {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
