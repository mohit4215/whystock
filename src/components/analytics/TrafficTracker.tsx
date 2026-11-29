'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

export function TrafficTracker() {
  const pathname = usePathname()
  const lastTrackedRef = useRef<string | null>(null)

  useEffect(() => {
    if (!pathname || pathname === lastTrackedRef.current) return
    lastTrackedRef.current = pathname

    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: pathname }),
    }).catch(() => {})
  }, [pathname])

  return null
}
