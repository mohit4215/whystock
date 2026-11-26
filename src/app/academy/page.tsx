import type { Metadata } from 'next'
import { AcademyClient } from '@/components/academy/AcademyClient'

export const metadata: Metadata = {
  title: 'HiTrade Academy — Interactive Trading & Risk Copilot',
  description: 'Learn scientific position sizing, 2x ATR volatility stop-loss math, and 9/21 EMA trend momentum in the Indian markets.',
}

export default function AcademyPage() {
  return (
    <div className="min-h-screen pt-20 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <AcademyClient />
      </div>
    </div>
  )
}
