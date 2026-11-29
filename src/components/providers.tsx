'use client'

import { ReactNode } from 'react'
import { AuthProvider } from '@/contexts/AuthContext'
import { TrafficTracker } from '@/components/analytics/TrafficTracker'

interface ProvidersProps {
  children: ReactNode
}

export function Providers({ children }: ProvidersProps) {
  return (
    <AuthProvider>
      <TrafficTracker />
      {children}
    </AuthProvider>
  )
}
