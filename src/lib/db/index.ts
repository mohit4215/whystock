import fs from 'fs'
import path from 'path'
import { UserProfile } from '@/lib/auth/types'
import { UserAlertConfig, AlertPayload, DEFAULT_ALERT_CONFIG } from '@/lib/alerts/types'
import { getSupabaseAdmin, isCloudDatabaseEnabled } from './supabase'

export interface TrafficEvent {
  id: string
  userId?: string
  userName?: string
  sessionId: string
  path: string
  eventType: 'page_view' | 'user_signup' | 'user_login' | 'stock_view' | 'ai_query' | 'backtest_run' | 'broker_click'
  symbol?: string
  userAgent?: string
  createdAt: string
}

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
  trafficEvents?: TrafficEvent[]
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

function mapSupabaseProfile(row: any): UserProfile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role || 'trader',
    tradingStyle: row.trading_style || 'swing',
    defaultCapital: Number(row.default_capital) || 500000,
    riskPerTradePct: Number(row.risk_per_trade_pct) || 2.0,
    preferredBroker: row.preferred_broker || 'zerodha',
    createdAt: row.created_at || new Date().toISOString(),
    passwordHash: row.password_hash || undefined,
  }
}

export async function getDBUsers(): Promise<UserProfile[]> {
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      const { data, error } = await sb.from('profiles').select('*').order('created_at', { ascending: false })
      if (!error && data && data.length > 0) return data.map(mapSupabaseProfile)
    } catch {}
  }
  const store = ensureStore()
  return store.users
}

export async function findDBUserById(id: string): Promise<UserProfile | null> {
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      const { data, error } = await sb.from('profiles').select('*').eq('id', id).maybeSingle()
      if (!error && data) return mapSupabaseProfile(data)
    } catch {}
  }
  const store = ensureStore()
  return store.users.find(u => u.id === id) || null
}

export async function findDBUserByEmail(email: string): Promise<UserProfile | null> {
  const cleanEmail = email.trim().toLowerCase()
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      const { data, error } = await sb.from('profiles').select('*').ilike('email', cleanEmail).maybeSingle()
      if (!error && data) return mapSupabaseProfile(data)
    } catch {}
  }
  const store = ensureStore()
  return store.users.find(u => u.email.toLowerCase() === cleanEmail) || null
}

export async function saveDBUser(user: UserProfile): Promise<UserProfile> {
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      await sb.from('profiles').upsert({
        id: user.id,
        email: user.email.toLowerCase().trim(),
        name: user.name,
        password_hash: user.passwordHash || null,
        role: user.role,
        trading_style: user.tradingStyle,
        default_capital: user.defaultCapital,
        risk_per_trade_pct: user.riskPerTradePct,
        preferred_broker: user.preferredBroker,
        last_active_at: new Date().toISOString(),
      })
    } catch (err) {
      console.warn('Supabase saveDBUser fallback to local:', err)
    }
  }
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

async function ensureSupabaseProfile(uid: string) {
  const sb = getSupabaseAdmin()
  if (!sb) return
  const existing = await findDBUserById(uid)
  if (!existing) {
    const def = DEFAULT_USERS.find((u) => u.id === uid) || {
      id: uid,
      name: 'Trader',
      email: `${uid}@stocklens.ai`,
      role: 'trader' as const,
      tradingStyle: 'swing' as const,
      defaultCapital: 500000,
      riskPerTradePct: 2.0,
      preferredBroker: 'zerodha' as const,
      createdAt: new Date().toISOString(),
    }
    await saveDBUser(def)
  }
}

export async function getDBWatchlist(userId?: string): Promise<DBWatchlistItem[]> {
  const uid = userId || 'user_mohit'
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      const { data, error } = await sb
        .from('watchlists')
        .select('*')
        .eq('user_id', uid)
        .order('added_at', { ascending: false })
      if (!error && data) {
        return data.map((r: any) => ({
          symbol: r.symbol,
          name: r.name,
          targetPrice: r.target_price ? Number(r.target_price) : undefined,
          stopLoss: r.stop_loss ? Number(r.stop_loss) : undefined,
          alertActive: Boolean(r.alert_active),
          addedAt: r.added_at,
        }))
      }
    } catch {}
  }
  const store = ensureStore()
  const { tenant } = resolveTenant(store, uid)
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
  const uid = userId || 'user_mohit'
  const cleanSymbol = item.symbol.trim().toUpperCase()
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      await ensureSupabaseProfile(uid)
      await sb.from('watchlists').upsert(
        {
          user_id: uid,
          symbol: cleanSymbol,
          name: item.name,
          target_price: item.targetPrice ?? null,
          stop_loss: item.stopLoss ?? null,
          alert_active: true,
        },
        { onConflict: 'user_id,symbol' }
      )
      return getDBWatchlist(uid)
    } catch (err) {
      console.warn('Supabase addToDBWatchlist fallback:', err)
    }
  }
  const store = ensureStore()
  const { tenant } = resolveTenant(store, uid)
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
  const uid = userId || 'user_mohit'
  const clean = symbol.trim().toUpperCase()
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      await sb.from('watchlists').delete().eq('user_id', uid).eq('symbol', clean)
      return getDBWatchlist(uid)
    } catch {}
  }
  const store = ensureStore()
  const { tenant } = resolveTenant(store, uid)
  tenant.watchlist = tenant.watchlist.filter((w) => w.symbol !== clean)
  saveStore(store)
  return tenant.watchlist
}

export async function toggleDBWatchlistAlert(symbol: string, userId?: string): Promise<DBWatchlistItem[]> {
  const uid = userId || 'user_mohit'
  const clean = symbol.trim().toUpperCase()
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      const { data } = await sb
        .from('watchlists')
        .select('alert_active')
        .eq('user_id', uid)
        .eq('symbol', clean)
        .maybeSingle()
      if (data) {
        await sb
          .from('watchlists')
          .update({ alert_active: !data.alert_active })
          .eq('user_id', uid)
          .eq('symbol', clean)
        return getDBWatchlist(uid)
      }
    } catch {}
  }
  const store = ensureStore()
  const { tenant } = resolveTenant(store, uid)
  tenant.watchlist = tenant.watchlist.map((w) =>
    w.symbol === clean ? { ...w, alertActive: !w.alertActive } : w
  )
  saveStore(store)
  return tenant.watchlist
}

// ─── Portfolio Operations ───────────────────────────────────────────────────

export async function getDBHoldings(userId?: string): Promise<DBHolding[]> {
  const uid = userId || 'user_mohit'
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      const { data, error } = await sb
        .from('holdings')
        .select('*')
        .eq('user_id', uid)
        .order('added_at', { ascending: false })
      if (!error && data) {
        return data.map((r: any) => ({
          symbol: r.symbol,
          name: r.name,
          qty: Number(r.qty),
          avgCost: Number(r.avg_cost),
          sector: r.sector || 'General',
          addedAt: r.added_at,
        }))
      }
    } catch {}
  }
  const store = ensureStore()
  const { tenant } = resolveTenant(store, uid)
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
  const uid = userId || 'user_mohit'
  const cleanSymbol = holding.symbol.trim().toUpperCase()
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      await ensureSupabaseProfile(uid)
      const { data: existing } = await sb
        .from('holdings')
        .select('*')
        .eq('user_id', uid)
        .eq('symbol', cleanSymbol)
        .maybeSingle()

      if (existing) {
        const totalQty = Number(existing.qty) + holding.qty
        const totalCost = Number(existing.qty) * Number(existing.avg_cost) + holding.qty * holding.avgCost
        const newAvg = totalQty > 0 ? +(totalCost / totalQty).toFixed(2) : holding.avgCost
        await sb
          .from('holdings')
          .update({ qty: totalQty, avg_cost: newAvg, updated_at: new Date().toISOString() })
          .eq('user_id', uid)
          .eq('symbol', cleanSymbol)
      } else {
        await sb.from('holdings').insert({
          user_id: uid,
          symbol: cleanSymbol,
          name: holding.name,
          qty: holding.qty,
          avg_cost: holding.avgCost,
          sector: holding.sector || 'General',
        })
      }
      return getDBHoldings(uid)
    } catch (err) {
      console.warn('Supabase addDBHolding fallback:', err)
    }
  }
  const store = ensureStore()
  const { tenant } = resolveTenant(store, uid)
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
  const uid = userId || 'user_mohit'
  const clean = symbol.trim().toUpperCase()
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      await sb.from('holdings').delete().eq('user_id', uid).eq('symbol', clean)
      return getDBHoldings(uid)
    } catch {}
  }
  const store = ensureStore()
  const { tenant } = resolveTenant(store, uid)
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

// ─── Traffic & User Analytics Operations ────────────────────────────────────

export async function recordTrafficEvent(
  event: Omit<TrafficEvent, 'id' | 'createdAt'>
): Promise<void> {
  const entry: TrafficEvent = {
    ...event,
    id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    createdAt: new Date().toISOString(),
  }

  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      await sb.from('traffic_events').insert({
        id: entry.id,
        user_id: entry.userId || null,
        user_name: entry.userName || null,
        session_id: entry.sessionId,
        path: entry.path,
        event_type: entry.eventType,
        symbol: entry.symbol || null,
        user_agent: entry.userAgent || null,
        created_at: entry.createdAt,
      })
    } catch {}
  }

  const store = ensureStore()
  if (!store.trafficEvents) store.trafficEvents = []
  store.trafficEvents.unshift(entry)
  if (store.trafficEvents.length > 500) {
    store.trafficEvents = store.trafficEvents.slice(0, 500)
  }
  saveStore(store)
}

export async function getAnalyticsSummary() {
  const users = await getDBUsers()
  const store = ensureStore()

  let events: TrafficEvent[] = store.trafficEvents || []
  const sb = getSupabaseAdmin()
  if (sb) {
    try {
      const { data, error } = await sb
        .from('traffic_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300)
      if (!error && data) {
        events = data.map((r: any) => ({
          id: r.id,
          userId: r.user_id,
          userName: r.user_name,
          sessionId: r.session_id,
          path: r.path,
          eventType: r.event_type,
          symbol: r.symbol,
          userAgent: r.user_agent,
          createdAt: r.created_at,
        }))
      }
    } catch {}
  }

  const now = Date.now()
  const last24h = events.filter((e) => now - new Date(e.createdAt).getTime() <= 86400000)
  const uniqueSessions = new Set(events.map((e) => e.sessionId)).size
  const uniqueSessions24h = new Set(last24h.map((e) => e.sessionId)).size

  // Top Pages
  const pageCounts: Record<string, number> = {}
  const symbolCounts: Record<string, number> = {}
  for (const e of events) {
    pageCounts[e.path] = (pageCounts[e.path] || 0) + 1
    if (e.symbol) {
      symbolCounts[e.symbol] = (symbolCounts[e.symbol] || 0) + 1
    }
  }

  const topPages = Object.entries(pageCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([path, views]) => ({ path, views }))

  const topStocks = Object.entries(symbolCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([symbol, views]) => ({ symbol, views }))

  // Safe user list (strip passwordHash)
  const safeUsers = users.map((u) => {
    const { passwordHash, ...rest } = u
    const tenant = store.tenants[u.id]
    return {
      ...rest,
      watchlistCount: tenant?.watchlist?.length || 0,
      holdingsCount: tenant?.holdings?.length || 0,
    }
  })

  return {
    databaseMode: isCloudDatabaseEnabled() ? 'Supabase PostgreSQL (Cloud)' : 'Local Persistent Store',
    totalUsers: safeUsers.length,
    totalEvents: events.length,
    events24h: last24h.length,
    uniqueVisitors: uniqueSessions,
    uniqueVisitors24h: uniqueSessions24h,
    topPages,
    topStocks,
    users: safeUsers,
    recentEvents: events.slice(0, 25),
  }
}
