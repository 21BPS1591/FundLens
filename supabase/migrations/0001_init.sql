-- ============================================================
-- FundLens — initial schema migration
-- Run in the Supabase SQL editor (single migration).
-- ============================================================

-- Extensions (pg_trgm powers fuzzy scheme-name search).
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================
-- CORE TABLES
-- ============================================================

-- AMCs (fund houses)
CREATE TABLE amcs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  amc_code      TEXT UNIQUE NOT NULL,
  amc_name      TEXT NOT NULL,
  total_aum     NUMERIC,
  website       TEXT,
  logo_url      TEXT,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);

-- Schemes (mutual funds)
CREATE TABLE schemes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_code     TEXT UNIQUE NOT NULL,
  scheme_name     TEXT NOT NULL,
  amc_id          UUID REFERENCES amcs(id),
  category        TEXT,
  sub_category    TEXT,
  plan_type       TEXT,            -- "Direct" or "Regular"
  option_type     TEXT,            -- "Growth" or "IDCW"
  launch_date     DATE,
  expense_ratio   NUMERIC,
  aum             NUMERIC,         -- crores
  benchmark       TEXT,
  risk_level      TEXT,
  isin            TEXT,
  fund_type       TEXT,            -- "Active", "Index", "ETF", "FOF"
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_schemes_amc       ON schemes(amc_id);
CREATE INDEX idx_schemes_category  ON schemes(category, sub_category);
CREATE INDEX idx_schemes_name_trgm ON schemes USING gin (scheme_name gin_trgm_ops);

-- NAV history
CREATE TABLE nav_history (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id   UUID REFERENCES schemes(id) ON DELETE CASCADE,
  date        DATE NOT NULL,
  nav         NUMERIC NOT NULL,
  UNIQUE(scheme_id, date)
);
CREATE INDEX idx_nav_history_scheme_date ON nav_history(scheme_id, date DESC);

-- Benchmark index NAV history (Nifty 50, Sensex, Nifty Midcap 150, etc.)
CREATE TABLE benchmark_nav (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  benchmark_name  TEXT NOT NULL,
  date            DATE NOT NULL,
  value           NUMERIC NOT NULL,
  UNIQUE(benchmark_name, date)
);
CREATE INDEX idx_benchmark_nav_name_date ON benchmark_nav(benchmark_name, date DESC);

-- Portfolio holdings (monthly snapshots)
CREATE TABLE holdings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id       UUID REFERENCES schemes(id) ON DELETE CASCADE,
  month           DATE NOT NULL,   -- always first day, e.g. 2026-04-01
  stock_name      TEXT NOT NULL,
  isin            TEXT,
  sector          TEXT,
  market_cap_type TEXT,            -- "Large Cap", "Mid Cap", "Small Cap", "Debt", "Cash"
  weight          NUMERIC NOT NULL,
  UNIQUE(scheme_id, month, stock_name)
);
CREATE INDEX idx_holdings_scheme_month ON holdings(scheme_id, month DESC);
CREATE INDEX idx_holdings_stock_month  ON holdings(stock_name, month DESC);

-- Cash and deployment summary
CREATE TABLE cash_deployment (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id     UUID REFERENCES schemes(id) ON DELETE CASCADE,
  month         DATE NOT NULL,
  equity_pct    NUMERIC,
  debt_pct      NUMERIC,
  cash_pct      NUMERIC,
  other_pct     NUMERIC,
  UNIQUE(scheme_id, month)
);

-- Historical AUM per scheme (monthly)
CREATE TABLE aum_history (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id   UUID REFERENCES schemes(id) ON DELETE CASCADE,
  month       DATE NOT NULL,
  aum         NUMERIC NOT NULL,   -- crores
  UNIQUE(scheme_id, month)
);

-- Category AUM flows (AMFI monthly data)
CREATE TABLE category_flows (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  month         DATE NOT NULL,
  category      TEXT NOT NULL,
  gross_inflow  NUMERIC,           -- crores
  gross_outflow NUMERIC,           -- crores
  net_flow      NUMERIC,           -- crores
  aum           NUMERIC,           -- crores
  UNIQUE(month, category)
);

-- Fund managers
CREATE TABLE fund_managers (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT NOT NULL,
  experience_years  INTEGER,
  education         TEXT,
  bio               TEXT,
  photo_url         TEXT,
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);

-- Manager-to-scheme assignments
CREATE TABLE scheme_managers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id   UUID REFERENCES schemes(id) ON DELETE CASCADE,
  manager_id  UUID REFERENCES fund_managers(id) ON DELETE CASCADE,
  start_date  DATE,
  end_date    DATE,                -- NULL = currently managing
  UNIQUE(scheme_id, manager_id, start_date)
);
CREATE INDEX idx_scheme_managers_scheme  ON scheme_managers(scheme_id);
CREATE INDEX idx_scheme_managers_manager ON scheme_managers(manager_id);

-- Overlap cache (pre-computed monthly)
CREATE TABLE overlap_cache (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id_a     UUID REFERENCES schemes(id),
  scheme_id_b     UUID REFERENCES schemes(id),
  month           DATE NOT NULL,
  overlap_pct     NUMERIC NOT NULL,
  common_stocks   JSONB,           -- [{name, weight_a, weight_b}]
  updated_at      TIMESTAMPTZ DEFAULT now(),
  UNIQUE(scheme_id_a, scheme_id_b, month)
);

-- ============================================================
-- USER / WATCHLIST TABLES
-- ============================================================

CREATE TABLE watchlists (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL DEFAULT 'My Watchlist',
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE watchlist_items (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  watchlist_id            UUID REFERENCES watchlists(id) ON DELETE CASCADE,
  scheme_id               UUID REFERENCES schemes(id),
  alert_manager_change    BOOLEAN DEFAULT false,
  alert_cash_threshold    NUMERIC,
  alert_top_holding_exit  BOOLEAN DEFAULT false,
  added_at                TIMESTAMPTZ DEFAULT now(),
  UNIQUE(watchlist_id, scheme_id)
);

CREATE TABLE alert_log (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  scheme_id     UUID REFERENCES schemes(id),
  alert_type    TEXT NOT NULL,
  alert_detail  TEXT,
  sent_at       TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- PLATFORM / SOCIAL TABLES
-- ============================================================

CREATE TABLE public_lists (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT,
  slug        TEXT UNIQUE NOT NULL,
  is_public   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public_list_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id     UUID REFERENCES public_lists(id) ON DELETE CASCADE,
  scheme_id   UUID REFERENCES schemes(id),
  note        TEXT,
  sort_order  INTEGER DEFAULT 0,
  UNIQUE(list_id, scheme_id)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- Public fund data is served via the service-role client (RLS bypassed) or
-- read-only anon policies. User-owned tables are locked to their owner.
-- ============================================================

ALTER TABLE watchlists        ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_log         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public_lists      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public_list_items ENABLE ROW LEVEL SECURITY;

-- Watchlists: owner-only.
CREATE POLICY watchlists_owner ON watchlists
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Watchlist items: accessible if the parent watchlist belongs to the user.
CREATE POLICY watchlist_items_owner ON watchlist_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM watchlists w
      WHERE w.id = watchlist_items.watchlist_id AND w.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM watchlists w
      WHERE w.id = watchlist_items.watchlist_id AND w.user_id = auth.uid()
    )
  );

-- Alert log: owner read-only (writes happen via service role).
CREATE POLICY alert_log_owner ON alert_log
  FOR SELECT USING (auth.uid() = user_id);

-- Public lists: owner can manage; anyone (incl. anon) can read public ones.
CREATE POLICY public_lists_owner ON public_lists
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY public_lists_read ON public_lists
  FOR SELECT USING (is_public = true);

-- Public list items: readable if the parent list is public; owner can manage.
CREATE POLICY public_list_items_read ON public_list_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public_lists l
      WHERE l.id = public_list_items.list_id AND l.is_public = true
    )
  );
CREATE POLICY public_list_items_owner ON public_list_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public_lists l
      WHERE l.id = public_list_items.list_id AND l.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public_lists l
      WHERE l.id = public_list_items.list_id AND l.user_id = auth.uid()
    )
  );
