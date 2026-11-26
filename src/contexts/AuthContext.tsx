'use client'

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { UserProfile, RegisterData } from '@/lib/auth/types'
import toast from 'react-hot-toast'

interface AuthContextType {
  user: UserProfile | null
  demoAccounts: UserProfile[]
  loading: boolean
  login: (email: string, password?: string) => Promise<boolean>
  register: (data: RegisterData) => Promise<boolean>
  switchUser: (userId: string) => Promise<boolean>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [demoAccounts, setDemoAccounts] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me')
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
        setDemoAccounts(data.demoAccounts || [])
      }
    } catch (err) {
      console.error('Failed to load user session:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = async (email: string, password?: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (res.ok && data.user) {
        setUser(data.user)
        toast.success(`Welcome back, ${data.user.name}!`)
        window.location.reload()
        return true
      } else {
        toast.error(data.error || 'Login failed')
        return false
      }
    } catch {
      toast.error('Network error during login')
      return false
    }
  }

  const register = async (data: RegisterData): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const respData = await res.json()
      if (res.ok && respData.user) {
        setUser(respData.user)
        toast.success(`Account created! Welcome, ${respData.user.name}`)
        window.location.reload()
        return true
      } else {
        toast.error(respData.error || 'Registration failed')
        return false
      }
    } catch {
      toast.error('Network error during registration')
      return false
    }
  }

  const switchUser = async (userId: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      })
      const data = await res.json()
      if (res.ok && data.user) {
        setUser(data.user)
        toast.success(`Switched account to ${data.user.name}`)
        window.location.reload()
        return true
      } else {
        toast.error(data.error || 'Failed to switch user')
        return false
      }
    } catch {
      toast.error('Network error switching user')
      return false
    }
  }

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      toast.success('Logged out')
      window.location.reload()
    } catch {
      toast.error('Failed to log out')
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        demoAccounts,
        loading,
        login,
        register,
        switchUser,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
