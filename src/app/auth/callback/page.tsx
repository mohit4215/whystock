'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseBrowser } from '@/lib/db/supabase-client'
import toast from 'react-hot-toast'

export default function AuthCallbackPage() {
  const router = useRouter()
  const [status, setStatus] = useState('Completing Google Sign-In...')

  useEffect(() => {
    async function finalizeOAuth() {
      const sb = getSupabaseBrowser()
      if (!sb) {
        setStatus('Supabase client not configured.')
        return
      }

      const { data, error } = await sb.auth.getSession()
      if (error || !data.session?.access_token) {
        setStatus('Google Sign-In cancelled or expired.')
        setTimeout(() => router.push('/'), 1500)
        return
      }

      const res = await fetch('/api/auth/oauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: data.session.access_token }),
      })

      if (res.ok) {
        toast.success('Signed in with Google!')
        window.location.href = '/portfolio'
      } else {
        setStatus('Failed to create session. Please try again.')
        setTimeout(() => router.push('/'), 2000)
      }
    }

    finalizeOAuth()
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center pt-20">
      <div className="glass-card p-8 text-center space-y-3 max-w-sm w-full">
        <div className="w-10 h-10 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-semibold text-text-primary">{status}</p>
      </div>
    </div>
  )
}
