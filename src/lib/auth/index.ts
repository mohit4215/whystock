import crypto from 'crypto'
import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { UserProfile, RegisterData } from './types'
import {
  findDBUserByEmail,
  findDBUserById,
  saveDBUser,
  getDBUsers,
  DEFAULT_USERS,
} from '@/lib/db'

const SESSION_SECRET = process.env.SESSION_SECRET || 'stocklens-super-secure-jwt-secret-key-2026'
export const SESSION_COOKIE_NAME = 'stocklens_session'

export function hashPassword(password: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(password).digest('hex')
}

export function createSessionToken(userId: string): string {
  const payload = {
    userId,
    issuedAt: Date.now(),
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 30, // 30 days
  }
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url')
  return `${data}.${signature}`
}

export function verifySessionToken(token: string): { userId: string } | null {
  try {
    const [data, signature] = token.split('.')
    if (!data || !signature) return null

    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url')
    if (signature !== expectedSig) return null

    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'))
    if (Date.now() > payload.expiresAt) return null

    return { userId: payload.userId }
  } catch {
    return null
  }
}

export async function getAuthenticatedUser(req?: NextRequest): Promise<UserProfile | null> {
  let token: string | undefined

  if (req) {
    token = req.cookies.get(SESSION_COOKIE_NAME)?.value
    if (!token) {
      const authHeader = req.headers.get('authorization')
      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.substring(7)
      }
    }
  } else {
    try {
      const cookieStore = cookies()
      token = cookieStore.get(SESSION_COOKIE_NAME)?.value
    } catch {
      // In non-server context
    }
  }

  if (token) {
    const verified = verifySessionToken(token)
    if (verified?.userId) {
      const user = await findDBUserById(verified.userId)
      if (user) return user
    }
  }

  return null
}

export async function getCurrentUser(req?: NextRequest): Promise<UserProfile> {
  const authed = await getAuthenticatedUser(req)
  if (authed) return authed

  // Default fallback user (Mohit Sharma)
  const defaultUser = await findDBUserById('user_mohit')
  return defaultUser || DEFAULT_USERS[0]
}

export async function registerNewUser(data: RegisterData): Promise<{ user: UserProfile; token: string }> {
  const existing = await findDBUserByEmail(data.email)
  if (existing) {
    throw new Error('An account with this email already exists.')
  }

  const id = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
  const newUser: UserProfile = {
    id,
    name: data.name,
    email: data.email.toLowerCase().trim(),
    role: 'trader',
    tradingStyle: data.tradingStyle || 'swing',
    defaultCapital: data.defaultCapital || 500000,
    riskPerTradePct: data.riskPerTradePct || 2.0,
    preferredBroker: data.preferredBroker || 'zerodha',
    createdAt: new Date().toISOString(),
    passwordHash: data.password ? hashPassword(data.password) : undefined,
  }

  await saveDBUser(newUser)
  const token = createSessionToken(newUser.id)
  return { user: newUser, token }
}

export async function authenticateUser(email: string, password?: string): Promise<{ user: UserProfile; token: string }> {
  const user = await findDBUserByEmail(email)
  if (!user) {
    throw new Error('No user found with this email.')
  }

  if (user.passwordHash && password) {
    const hashed = hashPassword(password)
    if (user.passwordHash !== hashed) {
      throw new Error('Invalid password.')
    }
  }

  const token = createSessionToken(user.id)
  return { user, token }
}

export async function getAvailableDemoUsers(): Promise<UserProfile[]> {
  const users = await getDBUsers()
  return users.map(u => {
    const { passwordHash, ...safe } = u
    return safe as UserProfile
  })
}
