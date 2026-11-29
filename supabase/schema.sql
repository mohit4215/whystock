-- ====================================================================
-- StockLens AI & HiTrade Cloud Database Schema (Supabase / PostgreSQL)
-- ====================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. User Profiles Table (extends Supabase auth.users or standalone NextAuth)
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT,
    role TEXT DEFAULT 'trader' CHECK (role IN ('trader', 'pro', 'admin')),
    avatar_url TEXT,
    trading_style TEXT DEFAULT 'swing' CHECK (trading_style IN ('swing', 'intraday', 'positional')),
    default_capital NUMERIC(12, 2) DEFAULT 500000.00,
    risk_per_trade_pct NUMERIC(4, 2) DEFAULT 2.00,
    preferred_broker TEXT DEFAULT 'zerodha' CHECK (preferred_broker IN ('zerodha', 'upstox', 'groww', 'dhan')),
    last_active_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Traffic & User Activity Analytics Table
CREATE TABLE IF NOT EXISTS public.traffic_events (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    user_name TEXT,
    session_id TEXT NOT NULL,
    path TEXT NOT NULL,
    event_type TEXT NOT NULL DEFAULT 'page_view',
    symbol TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Watchlists Table
CREATE TABLE IF NOT EXISTS public.watchlists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    symbol TEXT NOT NULL,
    name TEXT NOT NULL,
    target_price NUMERIC(10, 2),
    stop_loss NUMERIC(10, 2),
    alert_active BOOLEAN DEFAULT TRUE,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_symbol UNIQUE(user_id, symbol)
);

-- 4. Holdings / Portfolio Table
CREATE TABLE IF NOT EXISTS public.holdings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    symbol TEXT NOT NULL,
    name TEXT NOT NULL,
    qty INTEGER NOT NULL CHECK (qty > 0),
    avg_cost NUMERIC(10, 2) NOT NULL CHECK (avg_cost > 0),
    sector TEXT DEFAULT 'General',
    added_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_holding UNIQUE(user_id, symbol)
);

-- 5. Trade Execution Journal / Audit Log
CREATE TABLE IF NOT EXISTS public.trade_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    symbol TEXT NOT NULL,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('BUY', 'SELL')),
    product_type TEXT NOT NULL CHECK (product_type IN ('CNC', 'MIS')),
    order_type TEXT NOT NULL CHECK (order_type IN ('LIMIT', 'MARKET')),
    quantity INTEGER NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    broker TEXT NOT NULL CHECK (broker IN ('zerodha', 'upstox', 'groww', 'dhan')),
    status TEXT DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT_TO_BROKER', 'EXECUTED', 'CANCELLED')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_watchlists_user_id ON public.watchlists(user_id);
CREATE INDEX IF NOT EXISTS idx_watchlists_symbol ON public.watchlists(symbol);
CREATE INDEX IF NOT EXISTS idx_holdings_user_id ON public.holdings(user_id);
CREATE INDEX IF NOT EXISTS idx_trade_orders_user_id ON public.trade_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_traffic_created_at ON public.traffic_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_traffic_user_id ON public.traffic_events(user_id);

-- 7. Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_orders ENABLE ROW LEVEL SECURITY;

-- 8. RLS Policies (Users can only read and mutate their own data)
CREATE POLICY "Users can view own profile" 
    ON public.profiles FOR SELECT 
    USING (auth.uid()::text = id);

CREATE POLICY "Users can update own profile" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid()::text = id);

CREATE POLICY "Users can access own watchlists" 
    ON public.watchlists FOR ALL 
    USING (auth.uid()::text = user_id);

CREATE POLICY "Users can access own holdings" 
    ON public.holdings FOR ALL 
    USING (auth.uid()::text = user_id);

CREATE POLICY "Users can access own orders" 
    ON public.trade_orders FOR ALL 
    USING (auth.uid()::text = user_id);

-- 9. Grant API Role Permissions (Required for PostgREST / service_role access)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT, INSERT ON public.traffic_events TO anon;
