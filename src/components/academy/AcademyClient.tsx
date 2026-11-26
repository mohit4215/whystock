'use client'

import { useState } from 'react'
import { GraduationCap, BookOpen, ShieldAlert, TrendingUp, CheckCircle2, ArrowRight, Lightbulb, Calculator, HelpCircle } from 'lucide-react'
import Link from 'next/link'

interface Lesson {
  title: string
  content: string
  takeaways: string[]
}

interface Module {
  id: string
  number: number
  title: string
  subtitle: string
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  badgeColor: string
  accentColor: string
  description: string
  icon: any
  lessons: Lesson[]
  quiz?: {
    question: string
    options: string[]
    correct: number
    explanation: string
  }
}

export function AcademyClient() {
  const [activeModuleId, setActiveModuleId] = useState<string>('module-1')
  const [selectedQuizAnswer, setSelectedQuizAnswer] = useState<number | null>(null)
  const [showQuizResult, setShowQuizResult] = useState(false)

  // Interactive Mini Calculator in Module 2
  const [simCapital, setSimCapital] = useState(50000)
  const [simRiskPct, setSimRiskPct] = useState(2)
  const [simPrice, setSimPrice] = useState(1500)
  const [simAtr, setSimAtr] = useState(30)

  const simRiskAmount = (simCapital * simRiskPct) / 100
  const simStopLoss = Math.max(0, simPrice - 2 * simAtr)
  const simRiskPerShare = simPrice - simStopLoss
  const simQty = simRiskPerShare > 0 ? Math.floor(simRiskAmount / simRiskPerShare) : 0

  const modules: Module[] = [
    {
      id: 'module-1',
      number: 1,
      title: 'The Basics: Market Foundations',
      subtitle: 'Understanding exchanges, order types, and trading sessions',
      level: 'BEGINNER',
      badgeColor: 'bg-bull/15 text-bull border-bull/30',
      accentColor: '#00FFA3',
      description: 'Learn how the Indian stock market functions, how orders get matched on NSE/BSE, and master foundational concepts.',
      icon: BookOpen,
      lessons: [
        {
          title: 'How NSE & BSE Work in India',
          content: 'The National Stock Exchange (NSE) and Bombay Stock Exchange (BSE) are electronic order-driven markets. When you buy shares, settlement occurs on a T+1 rolling basis (Trade date + 1 business day), directly transferred to your CDSL or NSDL Demat account.',
          takeaways: [
            'NSE represents the largest liquidity pool (NIFTY 50)',
            'Trading hours are strictly 9:15 AM to 3:30 PM IST',
            'Pre-market price discovery happens between 9:00 AM and 9:08 AM',
          ],
        },
        {
          title: 'Order Types: Market vs Limit vs Stop-Loss',
          content: 'Executing trades correctly prevents slippage. A Market Order fills immediately at best available bid/ask. A Limit Order guarantees your execution price or better. A Stop-Loss (SL) triggers a market or limit order once price breaches your invalidation level.',
          takeaways: [
            'Avoid Market Orders on low-liquidity mid/smallcaps',
            'Always use SL-L (Stop Loss Limit) or GTT to protect against sudden gap downs',
            'Never place trades without a pre-calculated invalidation point',
          ],
        },
      ],
      quiz: {
        question: 'What is the standard trade settlement cycle in the Indian stock market today?',
        options: ['T+3 Days', 'T+2 Days', 'T+1 Day', 'Instant Real-time'],
        correct: 2,
        explanation: 'Indian exchanges operate on a world-class T+1 rolling settlement cycle for equities.',
      },
    },
    {
      id: 'module-2',
      number: 2,
      title: 'Risk Logic & Position Sizing',
      subtitle: 'The math behind safe quantity and the 2% Golden Rule',
      level: 'INTERMEDIATE',
      badgeColor: 'bg-brand-500/15 text-brand-400 border-brand-500/30',
      accentColor: '#00D4FF',
      description: 'The difference between gamblers and profitable traders is position sizing. Master the 2% rule and 2x ATR volatility sizing.',
      icon: ShieldAlert,
      lessons: [
        {
          title: 'The 2% Golden Rule of Capital Preservation',
          content: 'Professional funds never risk more than 1% to 2% of total trading account on any single trade. If you have ₹50,000 capital, your maximum acceptable loss is ₹1,000. This ensures that even after a 5-trade losing streak, 90% of your capital remains intact.',
          takeaways: [
            'Risk is defined as: Risk Amount = Capital × Risk %',
            'Never increase position size to recover losses (revenge trading)',
            'Longevity in trading is 100% determined by risk control, not win rate',
          ],
        },
        {
          title: 'Volatility-Based Stop Loss with ATR (Average True Range)',
          content: 'Arbitrary stop loss percentages (e.g., rigid 2% drop) get stopped out by normal market noise. HiTrade uses 14-period ATR (Average True Range) to measure actual stock volatility. By setting the Stop Loss at 2x ATR below entry, you stay outside the noise zone.',
          takeaways: [
            'ATR measures the average daily high-low movement',
            'Stop Loss = Entry Price − (2 × ATR)',
            'Safe Quantity = Risk Amount ÷ (2 × ATR)',
          ],
        },
      ],
      quiz: {
        question: 'If your capital is ₹1,00,000 with a 2% risk rule, and the distance to your 2x ATR stop loss is ₹50 per share, how many shares can you safely buy?',
        options: ['200 shares', '40 shares', '20 shares', '100 shares'],
        correct: 1,
        explanation: 'Risk Amount = ₹1,00,000 × 2% = ₹2,000. Risk per share = ₹50. Safe Quantity = ₹2,000 ÷ ₹50 = 40 shares!',
      },
    },
    {
      id: 'module-3',
      number: 3,
      title: 'Technicals: 9/21 EMA & Candlestick Systems',
      subtitle: 'Reading trend momentum, crossovers, and support zones',
      level: 'ADVANCED',
      badgeColor: 'bg-warn/15 text-warn border-warn/30',
      accentColor: '#FFB038',
      description: 'Master trend identification with Exponential Moving Averages, RSI divergence setups, and high-probability candlestick triggers.',
      icon: TrendingUp,
      lessons: [
        {
          title: 'The HiTrade 9 EMA & 21 EMA Dynamic Trend Filter',
          content: 'The 9 EMA reflects short-term momentum, while the 21 EMA represents the intermediate trend. When 9 EMA crosses above 21 EMA and price stays above both, buyers are firmly in control. Pullbacks into the 9/21 EMA zone often offer the lowest-risk entry points.',
          takeaways: [
            'Bullish confirmation: 9 EMA > 21 EMA with rising slope',
            'Entry on pullback: Buy when price touches 9 or 21 EMA and rejects with a bullish wick',
            'Exit/Trail: Trail stop loss along the 21 EMA',
          ],
        },
        {
          title: 'Synthesizing Volume and Institutional Delivery',
          content: 'A technical breakout is only as credible as the money behind it. Check the Delivery Percentage! If a stock rises 3% on high volume but delivery is only 15%, it is mostly intraday speculation. If delivery is 50%+, institutional funds (FII/DII) are accumulating.',
          takeaways: [
            'Always verify breakouts with 2x+ average volume',
            'High delivery % (>45%) indicates real investment holding',
            'Combine RSI (50-70 zone) with 9/21 EMA for strong continuation trades',
          ],
        },
      ],
      quiz: {
        question: 'What does a high price breakout accompanied by very low delivery percentage (<15%) typically indicate?',
        options: [
          'Long-term institutional accumulation',
          'Intraday speculative churn with higher fakeout risk',
          'Guaranteed gap-up next morning',
          'Stock entering an illiquid freeze',
        ],
        correct: 1,
        explanation: 'Low delivery percentage during price spikes indicates intraday traders closing positions before 3:30 PM, lacking long-term institutional backing.',
      },
    },
  ]

  const activeModule = modules.find((m) => m.id === activeModuleId) || modules[0]

  return (
    <div className="space-y-10">
      {/* Hero Header */}
      <div className="relative overflow-hidden glass-card p-8 md:p-12 border-brand-500/20">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/15 border border-brand-500/30 text-brand-400 text-xs font-bold uppercase tracking-wider mb-4">
            <GraduationCap className="w-4 h-4" /> HiTrade Academy
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-text-primary tracking-tight leading-tight">
            The Interactive Trading & <span className="gradient-text">Risk Copilot Academy</span>
          </h1>
          <p className="text-text-secondary text-base sm:text-lg mt-3 leading-relaxed">
            Move from guesswork to disciplined, mathematical trading. Master order execution, volatility-adjusted position sizing, and indicator synergy.
          </p>
        </div>
      </div>

      {/* Module Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {modules.map((mod) => {
          const isActive = mod.id === activeModuleId
          const Icon = mod.icon
          return (
            <button
              key={mod.id}
              onClick={() => {
                setActiveModuleId(mod.id)
                setSelectedQuizAnswer(null)
                setShowQuizResult(false)
              }}
              className={`p-6 rounded-2xl border text-left transition-all relative overflow-hidden ${
                isActive
                  ? 'glass-card border-brand-500 bg-brand-500/[0.08] shadow-lg shadow-brand-500/10'
                  : 'glass-card-hover border-white/[0.08] bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${mod.badgeColor}`}>
                  {mod.level}
                </span>
                <span className="text-xs text-text-muted font-bold font-mono">MODULE 0{mod.number}</span>
              </div>
              <div className="flex items-center gap-2.5 my-2">
                <div className="p-2 rounded-lg bg-white/[0.05] text-brand-400">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-text-primary">{mod.title.split(':')[0]}</h3>
              </div>
              <p className="text-xs text-text-secondary leading-relaxed mt-1 line-clamp-2">{mod.subtitle}</p>
            </button>
          )
        })}
      </div>

      {/* Active Module Content */}
      <div className="glass-card p-6 sm:p-8 space-y-8 border-white/[0.08]">
        {/* Module Header */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${activeModule.badgeColor}`}>
                {activeModule.level}
              </span>
              <span className="text-xs font-mono text-text-muted uppercase tracking-wider">
                Module {activeModule.number} of 3
              </span>
            </div>
            <h2 className="text-2xl font-black text-text-primary">{activeModule.title}</h2>
            <p className="text-sm text-text-secondary mt-1">{activeModule.description}</p>
          </div>
          <Link
            href="/scanners"
            className="self-start md:self-auto px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-bold text-text-primary border border-white/[0.1] transition-all flex items-center gap-1.5"
          >
            Open Live Scanners <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Lessons Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {activeModule.lessons.map((lesson, idx) => (
            <div key={idx} className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center text-xs font-bold font-mono">
                  {idx + 1}
                </span>
                <h3 className="font-bold text-text-primary text-base">{lesson.title}</h3>
              </div>
              <p className="text-sm text-text-secondary leading-relaxed">{lesson.content}</p>
              <div className="pt-2 border-t border-white/[0.05] space-y-2">
                <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
                  Key Rules to Remember:
                </span>
                {lesson.takeaways.map((point, pIdx) => (
                  <div key={pIdx} className="flex items-start gap-2 text-xs text-text-primary">
                    <CheckCircle2 className="w-4 h-4 text-bull shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Special Feature: Interactive Position Sizing Lab for Module 2 */}
        {activeModule.id === 'module-2' && (
          <div className="p-6 rounded-2xl bg-brand-500/[0.04] border border-brand-500/20 space-y-5">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-brand-400" />
              <div>
                <h3 className="font-bold text-base text-text-primary">Interactive Position Sizing Lab</h3>
                <p className="text-xs text-text-muted">Test how changes in your account capital and volatility affect your safe shares</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="text-xs text-text-muted font-bold block mb-1">Capital (₹)</label>
                <input
                  type="number"
                  value={simCapital}
                  onChange={(e) => setSimCapital(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.1] text-text-primary text-sm font-semibold"
                />
              </div>
              <div>
                <label className="text-xs text-text-muted font-bold block mb-1">Risk Tolerance ({simRiskPct}%)</label>
                <input
                  type="range"
                  min="0.5"
                  max="5"
                  step="0.5"
                  value={simRiskPct}
                  onChange={(e) => setSimRiskPct(Number(e.target.value))}
                  className="w-full accent-brand-500 mt-2"
                />
              </div>
              <div>
                <label className="text-xs text-text-muted font-bold block mb-1">Stock Price (₹)</label>
                <input
                  type="number"
                  value={simPrice}
                  onChange={(e) => setSimPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.1] text-text-primary text-sm font-semibold"
                />
              </div>
              <div>
                <label className="text-xs text-text-muted font-bold block mb-1">14-Day ATR (₹)</label>
                <input
                  type="number"
                  value={simAtr}
                  onChange={(e) => setSimAtr(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.1] text-text-primary text-sm font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/[0.06]">
              <div className="p-3 rounded-xl bg-white/[0.03]">
                <span className="text-[10px] text-text-muted uppercase font-bold">Max Risk Loss</span>
                <div className="text-lg font-bold text-warn mt-0.5">₹{simRiskAmount.toFixed(0)}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03]">
                <span className="text-[10px] text-text-muted uppercase font-bold">Stop Loss (2x ATR)</span>
                <div className="text-lg font-bold text-bear mt-0.5">₹{simStopLoss.toFixed(1)}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03]">
                <span className="text-[10px] text-text-muted uppercase font-bold">Risk Per Share</span>
                <div className="text-lg font-bold text-text-primary mt-0.5">₹{simRiskPerShare.toFixed(1)}</div>
              </div>
              <div className="p-3 rounded-xl bg-bull/15 border border-bull/30">
                <span className="text-[10px] text-bull uppercase font-bold">Safe Quantity</span>
                <div className="text-xl font-black text-bull mt-0.5">{simQty} Units</div>
              </div>
            </div>
          </div>
        )}

        {/* Knowledge Check / Interactive Quiz */}
        {activeModule.quiz && (
          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.08] space-y-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-brand-400" />
              <h3 className="font-bold text-base text-text-primary">Quick Comprehension Check</h3>
            </div>
            <p className="text-sm font-medium text-text-primary">{activeModule.quiz.question}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeModule.quiz.options.map((opt, oIdx) => {
                const isSelected = selectedQuizAnswer === oIdx
                const isCorrect = showQuizResult && oIdx === activeModule.quiz?.correct
                const isWrong = showQuizResult && isSelected && oIdx !== activeModule.quiz?.correct

                return (
                  <button
                    key={oIdx}
                    onClick={() => {
                      setSelectedQuizAnswer(oIdx)
                      setShowQuizResult(true)
                    }}
                    className={`p-3.5 rounded-xl border text-left text-xs font-semibold transition-all ${
                      isCorrect
                        ? 'bg-bull/20 border-bull text-bull'
                        : isWrong
                        ? 'bg-bear/20 border-bear text-bear'
                        : isSelected
                        ? 'bg-brand-500/20 border-brand-500 text-brand-400'
                        : 'bg-white/[0.03] border-white/[0.07] text-text-secondary hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="font-mono text-text-muted mr-2">{String.fromCharCode(65 + oIdx)}.</span>
                    {opt}
                  </button>
                )
              })}
            </div>

            {showQuizResult && (
              <div
                className={`p-4 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
                  selectedQuizAnswer === activeModule.quiz.correct
                    ? 'bg-bull/10 border-bull/20 text-bull'
                    : 'bg-warn/10 border-warn/20 text-warn'
                }`}
              >
                <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block mb-0.5">
                    {selectedQuizAnswer === activeModule.quiz.correct ? 'Correct!' : 'Review this concept:'}
                  </span>
                  {activeModule.quiz.explanation}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
