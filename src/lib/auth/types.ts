export type TradingStyle = 'swing' | 'intraday' | 'positional'

export interface UserProfile {
  id: string
  name: string
  email: string
  role: 'trader' | 'pro' | 'admin'
  avatar?: string
  tradingStyle: TradingStyle
  defaultCapital: number
  riskPerTradePct: number
  preferredBroker: 'zerodha' | 'upstox' | 'groww' | 'dhan'
  createdAt: string
  passwordHash?: string
}

export interface AuthSession {
  user: Omit<UserProfile, 'passwordHash'>
  token: string
  expiresAt: number
}

export interface LoginCredentials {
  email: string
  password?: string
}

export interface RegisterData {
  name: string
  email: string
  password?: string
  tradingStyle?: TradingStyle
  defaultCapital?: number
  riskPerTradePct?: number
  preferredBroker?: 'zerodha' | 'upstox' | 'groww' | 'dhan'
}
