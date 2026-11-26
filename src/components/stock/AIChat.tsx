'use client'

import { useState, useRef, useEffect } from 'react'
import { MessageCircle, Send, User, Sparkles, Bot } from 'lucide-react'
import { clsx } from 'clsx'

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  isLive?: boolean
}

interface Props {
  symbol: string
  stockName: string
}

const QUICK_QUESTIONS = [
  'What is the support level?',
  'Is this a good buy?',
  'What is the stop loss?',
  'What target is possible?',
  'What does RSI tell us?',
]

export function AIChat({ symbol, stockName }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `Hi! I'm StockLens AI. Ask me anything about **${stockName}** (${symbol}) — support & resistance levels, volatility stop-loss, targets, or momentum indicators.`,
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async (question?: string) => {
    const q = question || input.trim()
    if (!q || loading) return
    setInput('')

    const userMsg: Message = { role: 'user', content: q, timestamp: new Date() }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content })),
          symbol,
          stockName,
        }),
      })

      if (!res.ok) {
        throw new Error(`API error: ${res.status}`)
      }

      const data = await res.json()
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply || 'No response received.',
          timestamp: new Date(),
          isLive: data.live,
        },
      ])
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Unable to connect to AI engine. Please check your network connection or verify that the API route is running.\n\n⚠️ Error: ${err.message}`,
          timestamp: new Date(),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="glass-card flex flex-col h-[520px]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand-500/20 flex items-center justify-center">
            <MessageCircle className="w-4 h-4 text-brand-400" />
          </div>
          <div>
            <div className="font-semibold text-sm text-text-primary">StockLens AI Chat</div>
            <div className="text-xs text-text-muted flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-bull rounded-full animate-pulse" />
              Real-time Copilot for {symbol}
            </div>
          </div>
        </div>
        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/[0.05] text-text-muted border border-white/[0.08]">
          GPT-4o API
        </span>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={clsx('flex gap-2.5', msg.role === 'user' ? 'flex-row-reverse' : 'flex-row')}
          >
            <div
              className={clsx(
                'w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                msg.role === 'assistant' ? 'bg-brand-500/20' : 'bg-white/10'
              )}
            >
              {msg.role === 'assistant' ? (
                <Sparkles className="w-3.5 h-3.5 text-brand-400" />
              ) : (
                <User className="w-3.5 h-3.5 text-text-muted" />
              )}
            </div>
            <div
              className={clsx(
                'max-w-[85%] p-3.5 rounded-xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap',
                msg.role === 'user'
                  ? 'bg-brand-500/20 text-text-primary border border-brand-500/30'
                  : 'bg-white/[0.04] text-text-secondary border border-white/[0.06]'
              )}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-2.5">
            <div className="w-7 h-7 rounded-full bg-brand-500/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-brand-400 animate-pulse" />
            </div>
            <div className="bg-white/[0.05] rounded-xl p-3 flex items-center gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 bg-brand-400/60 rounded-full animate-pulse"
                  style={{ animationDelay: `${i * 200}ms` }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Questions Chips */}
      <div className="px-4 py-2 border-t border-white/[0.05] flex gap-1.5 overflow-x-auto scrollbar-none">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => send(q)}
            disabled={loading}
            className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-text-muted hover:text-text-primary border border-white/[0.06] transition-colors shrink-0 disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
        className="p-3 border-t border-white/[0.06] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask about ${symbol}…`}
          disabled={loading}
          className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-500/50"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="btn-primary p-2.5 rounded-xl shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  )
}
