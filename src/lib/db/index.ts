import fs from 'fs'
import path from 'path'
import { UserProfile } from '@/lib/auth/types'
import { UserAlertConfig, AlertPayload, DEFAULT_ALERT_CONFIG } from '@/lib/alerts/types'

export interface DBWatchlistItem {
  symbol: string
  name: string
  targetPrice?: number
  stopLoss?: number
  alertActive: boolean
  addedAt: string
}

export interface DBHolding {
  symbol: string
  name: string
  qty: number
  avgCost: number
  sector: string
  addedAt: string
}

export interface UserStorage {
  watchlist: DBWatchlistItem[]
  holdings: DBHolding[]
  alertConfig?: UserAlertConfig
  alertHistory?: AlertPayload[]
}

interface MultiTenantStore {
  users: UserProfile[]
  tenants: Record<string, UserStorage>
}

const DATA_DIR = process.env.VERCEL ? path.join('/tmp', 'data') : path.join(process.cwd(), 'data')
const STORE_FILE = path.join(DATA_DIR, 'store.json')

export const DEFAULT_USERS: UserProfile[] = [
  {
    id: 'user_mohit',
    name: 'Mohit Sharma',
    email: 'mohit@stocklens.ai',
    role: 'pro',
    tradingStyle: 'swing',
    defaultCapital: 1000000,
    riskPerTradePct: 2.0,
    preferredBroker: 'zerodha',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'user_neha',
    name: 'Neha Verma',
    email: 'neha@stocklens.ai',
    role: 'trader',
    tradingStyle: 'intraday',
    defaultCapital: 250000,
    riskPerTradePct: 1.0,
    preferredBroker: 'upstox',
    createdAt: '2026-01-15T00:00:00.000Z',
  },
  {
    id: 'user_guest',
    name: 'Guest Trader',
    email: 'guest@stocklens.ai',
    role: 'trader',
    tradingStyle: 'swing',
    defaultCapital: 500000,
    riskPerTradePct: 2.0,
    preferredBroker: 'zerodha',
    createdAt: '2026-02-01T00:00:00.000Z',
  },
]

const DEFAULT_MOHIT_DATA: UserStorage = {
  watchlist: [
    { symbol: 'RELIANCE', name: 'Reliance Industries Ltd', targetPrice: 3100, stopLoss: 2880, alertActive: true, addedAt: new Date().toISOString() },
    { symbol: 'TATAMOTORS', name: 'Tata Motors Ltd', targetPrice: 1050, stopLoss: 940, alertActive: true, addedAt: new Date().toISOString() },
    { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', targetPrice: 1750, stopLoss: 1620, alertActive: true, addedAt: new Date().toISOString() },
    { symbol: 'BHARTIARTL', name: 'Bharti Airtel Ltd', targetPrice: 1550, stopLoss: 1420, alertActive: false, addedAt: new Date().toISOString() },
  ],
  holdings: [
    { symbol: 'RELIANCE', name: 'Reliance Industries Ltd', qty: 100, avgCost: 2850, sector: 'Energy', addedAt: new Date().toISOString() },
    { symbol: 'TATAMOTORS', name: 'Tata Motors Ltd', qty: 250, avgCost: 920, sector: 'Automobile', addedAt: new Date().toISOString() },
    { symbol: 'INFY', name: 'Infosys Ltd', qty: 80, avgCost: 1580, sector: 'IT', addedAt: new Date().toISOString() },
  ],
}

const DEFAULT_NEHA_DATA: UserStorage = {
  watchlist: [
    { symbol: 'SBIN', name: 'State Bank of India', targetPrice: 890, stopLoss: 820, alertActive: true, addedAt: new Date().toISOString() },
    { symbol: 'TATASTEEL', name: 'Tata Steel Ltd', targetPrice: 165, stopLoss: 148, alertActive: true, addedAt: new Date().toISOString() },
    { symbol: 'WIPRO', name: 'Wipro Ltd', targetPrice: 540, stopLoss: 495, alertActive: false, addedAt: new Date().toISOString() },
  ],
  holdings: [
    { symbol: 'SBIN', name: 'State Bank of India', qty: 200, avgCost: 830, sector: 'Banking', addedAt: new Date().toISOString() },
    { symbol: 'TATASTEEL', name: 'Tata Steel Ltd', qty: 500, avgCost: 152, sector: 'Metals', addedAt: new Date().toISOString() },
  ],
}

const DEFAULT_STORE: MultiTenantStore = {
  users: DEFAULT_USERS,
  tenants: {
    user_mohit: DEFAULT_MOHIT_DATA,
    user_neha: DEFAULT_NEHA_DATA,
    user_guest: {
      watchlist: [
        { symbol: 'INFY', name: 'Infosys Ltd', targetPrice: 1750, stopLoss: 1600, alertActive: true, addedAt: new Date().toISOString() },
        { symbol: 'RELIANCE', name: 'Reliance Industries Ltd', targetPrice: 3100, stopLoss: 2880, alertActive: true, addedAt: new Date().toISOString() },
      ],
      holdings: [
        { symbol: 'INFY', name: 'Infosys Ltd', qty: 50, avgCost: 1550, sector: 'IT', addedAt: new Date().toISOString() },
      ],
    },
  },
}

function ensureStore(): MultiTenantStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
    if (!fs.existsSync(STORE_FILE)) {
      fs.writeFileSync(STORE_FILE, JSON.stringify(DEFAULT_STORE, null, 2), 'utf8')
      return DEFAULT_STORE
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8')
    const parsed = JSON.parse(raw)

    // Backward compatibility if old store format exists
    if (!parsed.tenants || !parsed.users) {
      const migrated: MultiTenantStore = {
        users: DEFAULT_USERS,
        tenants: {
          user_mohit: {
            watchlist: parsed.watchlist || DEFAULT_MOHIT_DATA.watchlist,
            holdings: parsed.holdings || DEFAULT_MOHIT_DATA.holdings,
          },
          user_neha: DEFAULT_NEHA_DATA,
          user_guest: { watchlist: [], holdings: [] },
        },
      }
      fs.writeFileSync(STORE_FILE, JSON.stringify(migrated, null, 2), 'utf8')
      return migrated
    }

    return parsed as MultiTenantStore
  } catch (err) {
    console.warn('Error reading store file, using in-memory store:', err)
    return DEFAULT_STORE
  }
}

function saveStore(data: MultiTenantStore) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8')
  } catch (err) {
    console.error('Failed to save store file:', err)
  }
}

function resolveTenant(store: MultiTenantStore, userId?: string): { userId: string; tenant: UserStorage } {
  const uid = userId || 'user_mohit'
  if (!store.tenants[uid]) {
    store.tenants[uid] = { watchlist: [], holdings: [] }
    saveStore(store)
  }
  return { userId: uid, tenant: store.tenants[uid] }
}

// ─── User Management ────────────────────────────────────────────────────────

export async function getDBUsers(): Promise<UserProfile[]> {
  const store = ensureStore()
  return store.users
}

export async function findDBUserById(id: string): Promise<UserProfile | null> {
  const store = ensureStore()
  return store.users.find(u => u.id === id) || null
}

export async function findDBUserByEmail(email: string): Promise<UserProfile | null> {
  const store = ensureStore()
  return store.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase()) || null
}

export async function saveDBUser(user: UserProfile): Promise<UserProfile> {
  const store = ensureStore()
  const idx = store.users.findIndex(u => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase())
  if (idx >= 0) {
    store.users[idx] = { ...store.users[idx], ...user }
  } else {
    store.users.push(user)
    if (!store.tenants[user.id]) {
      store.tenants[user.id] = { watchlist: [], holdings: [] }
    }
  }
  saveStore(store)
  return user
}

// ─── Watchlist Operations ───────────────────────────────────────────────────

export async function getDBWatchlist(userId?: string): Promise<DBWatchlistItem[]> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  return tenant.watchlist
}

export async function addToDBWatchlist(
  item: {
    symbol: string
    name: string
    targetPrice?: number
    stopLoss?: number
  },
  userId?: string
): Promise<DBWatchlistItem[]> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  const cleanSymbol = item.symbol.trim().toUpperCase()

  const existingIdx = tenant.watchlist.findIndex((w) => w.symbol === cleanSymbol)
  const entry: DBWatchlistItem = {
    symbol: cleanSymbol,
    name: item.name,
    targetPrice: item.targetPrice,
    stopLoss: item.stopLoss,
    alertActive: true,
    addedAt: new Date().toISOString(),
  }

  if (existingIdx >= 0) {
    tenant.watchlist[existingIdx] = { ...tenant.watchlist[existingIdx], ...entry }
  } else {
    tenant.watchlist.unshift(entry)
  }

  saveStore(store)
  return tenant.watchlist
}

export async function removeFromDBWatchlist(symbol: string, userId?: string): Promise<DBWatchlistItem[]> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  const clean = symbol.trim().toUpperCase()
  tenant.watchlist = tenant.watchlist.filter((w) => w.symbol !== clean)
  saveStore(store)
  return tenant.watchlist
}

export async function toggleDBWatchlistAlert(symbol: string, userId?: string): Promise<DBWatchlistItem[]> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  const clean = symbol.trim().toUpperCase()
  tenant.watchlist = tenant.watchlist.map((w) =>
    w.symbol === clean ? { ...w, alertActive: !w.alertActive } : w
  )
  saveStore(store)
  return tenant.watchlist
}

// ─── Portfolio Operations ───────────────────────────────────────────────────

export async function getDBHoldings(userId?: string): Promise<DBHolding[]> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  return tenant.holdings
}

export async function addDBHolding(
  holding: {
    symbol: string
    name: string
    qty: number
    avgCost: number
    sector?: string
  },
  userId?: string
): Promise<DBHolding[]> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  const cleanSymbol = holding.symbol.trim().toUpperCase()

  const existingIdx = tenant.holdings.findIndex((h) => h.symbol === cleanSymbol)
  if (existingIdx >= 0) {
    const existing = tenant.holdings[existingIdx]
    const totalQty = existing.qty + holding.qty
    const totalCost = existing.qty * existing.avgCost + holding.qty * holding.avgCost
    const newAvg = totalQty > 0 ? +(totalCost / totalQty).toFixed(2) : holding.avgCost
    tenant.holdings[existingIdx] = {
      ...existing,
      qty: totalQty,
      avgCost: newAvg,
    }
  } else {
    tenant.holdings.unshift({
      symbol: cleanSymbol,
      name: holding.name,
      qty: holding.qty,
      avgCost: holding.avgCost,
      sector: holding.sector || 'General',
      addedAt: new Date().toISOString(),
    })
  }

  saveStore(store)
  return tenant.holdings
}

export async function removeDBHolding(symbol: string, userId?: string): Promise<DBHolding[]> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  const clean = symbol.trim().toUpperCase()
  tenant.holdings = tenant.holdings.filter((h) => h.symbol !== clean)
  saveStore(store)
  return tenant.holdings
}

// ─── Alert Operations ───────────────────────────────────────────────────────

export async function getUserAlertConfig(userId?: string): Promise<UserAlertConfig> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  return tenant.alertConfig || DEFAULT_ALERT_CONFIG
}

export async function saveUserAlertConfig(config: UserAlertConfig, userId?: string): Promise<UserAlertConfig> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  tenant.alertConfig = { ...DEFAULT_ALERT_CONFIG, ...config }
  saveStore(store)
  return tenant.alertConfig
}

export async function getDBAlertHistory(userId?: string): Promise<AlertPayload[]> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  return tenant.alertHistory || []
}

export async function addDBAlertToHistory(alert: AlertPayload, userId?: string): Promise<AlertPayload[]> {
  const store = ensureStore()
  const { tenant } = resolveTenant(store, userId)
  if (!tenant.alertHistory) tenant.alertHistory = []
  tenant.alertHistory.unshift({
    ...alert,
    id: alert.id || `alt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
  })
  if (tenant.alertHistory.length > 50) {
    tenant.alertHistory = tenant.alertHistory.slice(0, 50)
  }
  saveStore(store)
  return tenant.alertHistory
}
