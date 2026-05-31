# FundLens — Product Requirements Document
### Version: 2.0 (Final — Claude Code Ready)

> **India's Deepest Mutual Fund Analytics Platform**

---

## 1. Vision

FundLens is a mutual fund **research and analytics** platform for investors, content creators, and financial advisors in India.

This platform is **NOT** an investment advisory platform.

### What FundLens provides
- Analytics and historical research
- Fund comparisons and overlap detection
- Portfolio intelligence and diagnostics
- Fund manager intelligence and career tracking
- Tax and return calculators
- Screener and watchlist tools
- Content generation for creators

### What FundLens never provides
- Buy / sell / switch recommendations
- "Best fund" or "recommended fund" labels
- Personalized investment advice
- Portfolio allocation suggestions

**Positioning:** Bloomberg for Mutual Funds. A research platform, not a transaction platform.

---

## 2. Target Audience

| Audience | Primary Need |
|---|---|
| Retail investors | Understand fund quality, overlap, tax implications |
| Content creators | Research data, summaries, shareable visuals |
| Financial advisors | Manager analysis, portfolio diagnostics, client reporting |
| Stock investors | See which mutual funds hold a specific stock |

---

## 3. Tech Stack

### Frontend
- **Next.js 15** (App Router)
- **TypeScript** (strict mode)
- **Tailwind CSS**
- **shadcn/ui** (component library)
- **Recharts** (all charts and graphs)

### Backend
- **Next.js API Routes** (inside the same Next.js project under `/app/api/`)

### Database
- **Supabase** (PostgreSQL)
- Use Supabase client (`@supabase/supabase-js`) for all DB access

### Authentication
- **Supabase Auth** (email/password + Google OAuth)

### Background Data Jobs
- **Python 3.11+** scripts in `/data-pipeline/` folder
- Scheduled via **GitHub Actions** (cron)

### Email (alerts + digest)
- **Resend** (free tier — 3,000 emails/month)

### Hosting
- Frontend + API Routes: **Vercel**
- Database: **Supabase**
- Cron jobs: **GitHub Actions**

---

## 4. Project Folder Structure

```
fundlens/
├── app/
│   ├── (public)/
│   │   ├── page.tsx                        # Landing page
│   │   └── layout.tsx
│   ├── funds/
│   │   ├── page.tsx                        # Fund listing
│   │   └── [schemeCode]/
│   │       └── page.tsx                    # Individual fund page
│   ├── screener/
│   │   └── page.tsx                        # Advanced fund screener
│   ├── compare/
│   │   └── page.tsx                        # Side-by-side fund comparison
│   ├── overlap/
│   │   └── page.tsx                        # Overlap analyzer
│   ├── managers/
│   │   ├── page.tsx                        # Manager listing
│   │   ├── compare/
│   │   │   └── page.tsx                    # Manager comparison tool
│   │   └── [managerId]/
│   │       └── page.tsx                    # Manager profile
│   ├── fund-houses/
│   │   ├── page.tsx                        # AMC listing
│   │   └── [amcId]/
│   │       └── page.tsx                    # AMC dashboard
│   ├── stocks/
│   │   └── [stockName]/
│   │       └── page.tsx                    # Smart money: which MFs hold this stock
│   ├── etf/
│   │   └── page.tsx                        # Index fund + ETF tracker
│   ├── nfo/
│   │   └── page.tsx                        # NFO tracker
│   ├── market/
│   │   └── flows/
│   │       └── page.tsx                    # Category AUM flow tracker
│   ├── watchlist/
│   │   └── page.tsx                        # User watchlist (auth required)
│   ├── lists/
│   │   └── [listId]/
│   │       └── page.tsx                    # Public shareable fund list
│   ├── tools/
│   │   ├── sip-calculator/
│   │   │   └── page.tsx                    # SIP XIRR calculator
│   │   ├── expense-impact/
│   │   │   └── page.tsx                    # Expense ratio impact calculator
│   │   ├── sip-timing/
│   │   │   └── page.tsx                    # SIP start date sensitivity heatmap
│   │   └── tax-calculator/
│   │       └── page.tsx                    # LTCG/STCG tax calculator
│   ├── portfolio/
│   │   └── page.tsx                        # Portfolio health checker (Premium)
│   ├── creator/
│   │   └── page.tsx                        # Creator mode (Phase 5)
│   ├── embed/
│   │   └── [schemeCode]/
│   │       └── page.tsx                    # Embeddable NAV chart widget
│   └── api/
│       ├── funds/
│       │   ├── route.ts                    # GET /api/funds (list, search, screener)
│       │   └── [schemeCode]/
│       │       ├── route.ts                # GET /api/funds/:schemeCode
│       │       ├── nav/route.ts
│       │       ├── holdings/route.ts
│       │       ├── returns/route.ts
│       │       ├── rolling-returns/route.ts
│       │       ├── drawdown/route.ts
│       │       ├── consistency/route.ts
│       │       ├── turnover/route.ts
│       │       ├── overlap-trend/route.ts
│       │       └── cash/route.ts
│       ├── compare/route.ts
│       ├── overlap/route.ts
│       ├── managers/
│       │   ├── route.ts
│       │   ├── compare/route.ts
│       │   └── [managerId]/route.ts
│       ├── fund-houses/
│       │   ├── route.ts
│       │   └── [amcId]/route.ts
│       ├── stocks/
│       │   └── [stockName]/route.ts        # GET: which funds hold this stock
│       ├── etf/route.ts
│       ├── nfo/route.ts
│       ├── market/
│       │   └── flows/route.ts
│       ├── watchlist/
│       │   ├── route.ts                    # GET/POST (auth required)
│       │   └── [itemId]/route.ts           # DELETE (auth required)
│       ├── lists/
│       │   ├── route.ts                    # POST: create public list
│       │   └── [listId]/route.ts           # GET: fetch public list
│       ├── tools/
│       │   ├── sip-returns/route.ts        # POST: XIRR calculation
│       │   ├── swap-simulator/route.ts     # POST: what-if simulator
│       │   └── tax/route.ts                # POST: LTCG/STCG calculation
│       └── portfolio/
│           └── parse-cas/route.ts          # POST: CAS file upload
├── components/
│   ├── ui/                                 # shadcn/ui components (auto-generated)
│   ├── charts/
│   │   ├── NavChart.tsx
│   │   ├── SectorDonut.tsx
│   │   ├── OverlapBar.tsx
│   │   ├── CashTrendChart.tsx
│   │   ├── ReturnsTable.tsx
│   │   ├── RollingReturnsChart.tsx
│   │   ├── DrawdownChart.tsx
│   │   ├── SectorRotationChart.tsx
│   │   ├── ConsistencyHeatmap.tsx
│   │   ├── SIPTimingHeatmap.tsx
│   │   ├── AUMPerformanceChart.tsx
│   │   └── OverlapTrendChart.tsx
│   ├── fund/
│   │   ├── FundCard.tsx
│   │   ├── FundHeader.tsx
│   │   ├── HoldingsTable.tsx
│   │   ├── HoldingsChanges.tsx
│   │   └── StyleDriftAlert.tsx
│   ├── screener/
│   │   ├── FilterPanel.tsx
│   │   └── ScreenerResults.tsx
│   ├── manager/
│   │   ├── ManagerCard.tsx
│   │   └── CareerTimeline.tsx
│   ├── overlap/
│   │   ├── FundSelector.tsx
│   │   └── OverlapResult.tsx
│   ├── watchlist/
│   │   └── WatchlistCard.tsx
│   ├── tools/
│   │   ├── SIPCalculator.tsx
│   │   └── ExpenseImpactCalculator.tsx
│   └── shared/
│       └── Disclaimer.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts                       # Browser Supabase client
│   │   └── server.ts                       # Server Supabase client
│   ├── utils/
│   │   ├── returns.ts                      # CAGR, absolute return
│   │   ├── rolling-returns.ts              # Rolling return calculations
│   │   ├── drawdown.ts                     # Max drawdown, crash period drawdown
│   │   ├── overlap.ts                      # Overlap calculation
│   │   ├── consistency.ts                  # Consistency score, benchmark beat rate
│   │   ├── xirr.ts                         # XIRR for SIP calculations
│   │   ├── tax.ts                          # LTCG/STCG tax logic
│   │   └── format.ts                       # Number, date, currency formatters
│   └── types/
│       └── index.ts                        # All TypeScript interfaces
├── data-pipeline/
│   ├── jobs/
│   │   ├── fetch_nav.py                    # Daily: AMFI NAVAll.txt
│   │   ├── fetch_holdings.py               # Monthly: portfolio disclosures
│   │   ├── fetch_managers.py               # Monthly: manager data
│   │   ├── fetch_benchmarks.py             # Daily: benchmark index NAVs
│   │   ├── fetch_aum_history.py            # Monthly: AUM per scheme
│   │   ├── fetch_category_flows.py         # Monthly: AMFI category flow data
│   │   └── compute_overlap_cache.py        # Monthly: pre-compute overlap pairs
│   ├── utils/
│   │   ├── db.py
│   │   └── parsers.py
│   └── requirements.txt
├── .github/
│   └── workflows/
│       ├── daily-nav.yml
│       ├── daily-benchmarks.yml
│       └── monthly-holdings.yml
├── .env.local
└── .env.example
```

---

## 5. Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Python pipeline (also used in GitHub Actions secrets)
SUPABASE_URL=
SUPABASE_SERVICE_KEY=

# Email (Resend)
RESEND_API_KEY=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 6. Database Schema

Run as a single migration in Supabase SQL editor.

```sql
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
  benchmark_name  TEXT NOT NULL,   -- "Nifty 50 TRI", "Nifty Midcap 150 TRI"
  date            DATE NOT NULL,
  value           NUMERIC NOT NULL,
  UNIQUE(benchmark_name, date)
);
CREATE INDEX idx_benchmark_nav_name_date ON benchmark_nav(benchmark_name, date DESC);

-- Portfolio holdings (monthly snapshots)
CREATE TABLE holdings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id       UUID REFERENCES schemes(id) ON DELETE CASCADE,
  month           DATE NOT NULL,   -- always first day e.g. 2026-04-01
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

-- Watchlists (linked to Supabase Auth users)
CREATE TABLE watchlists (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL DEFAULT 'My Watchlist',
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Items in a watchlist
CREATE TABLE watchlist_items (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  watchlist_id            UUID REFERENCES watchlists(id) ON DELETE CASCADE,
  scheme_id               UUID REFERENCES schemes(id),
  alert_manager_change    BOOLEAN DEFAULT false,
  alert_cash_threshold    NUMERIC,      -- alert if cash % crosses this
  alert_top_holding_exit  BOOLEAN DEFAULT false,
  added_at                TIMESTAMPTZ DEFAULT now(),
  UNIQUE(watchlist_id, scheme_id)
);

-- Log of sent alerts (prevent duplicate sends)
CREATE TABLE alert_log (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  scheme_id     UUID REFERENCES schemes(id),
  alert_type    TEXT NOT NULL,          -- "manager_change", "cash_threshold", "top_holding_exit"
  alert_detail  TEXT,
  sent_at       TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- PLATFORM / SOCIAL TABLES
-- ============================================================

-- Public shareable fund lists
CREATE TABLE public_lists (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT,
  slug        TEXT UNIQUE NOT NULL,    -- URL-friendly identifier
  is_public   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Items in a public list
CREATE TABLE public_list_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id     UUID REFERENCES public_lists(id) ON DELETE CASCADE,
  scheme_id   UUID REFERENCES schemes(id),
  note        TEXT,                    -- factual note, no advice
  sort_order  INTEGER DEFAULT 0,
  UNIQUE(list_id, scheme_id)
);
```

---

## 7. API Routes

All routes return JSON. All errors return `{ error: string }` with appropriate HTTP status.

### Fund Listing + Screener

```
GET  /api/funds
     Query params:
       search            — fund name / AMC name
       category          — "Equity", "Debt", "Hybrid"
       sub_category      — "Large Cap Fund", "Flexi Cap Fund", etc.
       plan_type         — "Direct" or "Regular"
       risk_level        — "Low", "Moderate", "High", "Very High"
       fund_type         — "Active", "Index", "ETF"
       expense_ratio_max — number (e.g. 1.0)
       aum_min           — number in crores (e.g. 1000)
       aum_max           — number in crores
       manager_id        — UUID (filter by manager)
       limit             — default 20
       offset            — default 0
       sort_by           — "aum", "expense_ratio", "returns_1y", "returns_3y"
       sort_order        — "asc" or "desc"
     → { funds: Scheme[], total: number }
```

### Individual Fund

```
GET  /api/funds/:schemeCode
     → { fund: Scheme, managers: Manager[] }

GET  /api/funds/:schemeCode/nav?period=1y
     → { nav: { date: string, nav: number }[] }

GET  /api/funds/:schemeCode/returns
     → { returns: { period: string, value: number, benchmarkValue: number }[] }
       periods: 1m, 3m, 6m, 1y, 3y, 5y, 10y

GET  /api/funds/:schemeCode/rolling-returns?window=1y
     → { rollingReturns: { date: string, return: number, benchmarkReturn: number }[],
         beatRate: number,              -- % of periods fund beat benchmark
         averageReturn: number,
         averageBenchmarkReturn: number }

GET  /api/funds/:schemeCode/drawdown
     → { maxDrawdown: number,
         maxDrawdownPeriod: { from: string, to: string },
         recoveryDays: number,
         crashPeriods: { name: string, drawdown: number, benchmarkDrawdown: number }[] }

GET  /api/funds/:schemeCode/consistency
     → { consistencyScore: number,      -- % of rolling 1Y periods in top half of peers
         quartileHistory: { year: number, quartile: number }[],
         benchmarkBeatRate: number }

GET  /api/funds/:schemeCode/turnover?months=12
     → { averageMonthlyTurnover: number, annualTurnoverRate: number }

GET  /api/funds/:schemeCode/holdings?month=2026-04
     → { holdings: Holding[], month: string }

GET  /api/funds/:schemeCode/holdings/changes?from=2026-03&to=2026-04
     → { added: Holding[], removed: Holding[], increased: HoldingChange[], reduced: HoldingChange[] }

GET  /api/funds/:schemeCode/cash?months=12
     → { cash: CashDeployment[] }

GET  /api/funds/:schemeCode/overlap-trend?compareTo=SCHEME_CODE&months=24
     → { trend: { month: string, overlapPct: number }[] }
```

### Comparison + Overlap

```
POST /api/compare
     body: { schemeCodes: string[] }   // 2–4 codes
     → { funds: FundComparison[] }

POST /api/overlap
     body: { schemeCodes: string[] }   // 2–5 codes
     → { overallOverlap: number, pairwise: PairOverlap[], commonHoldings: CommonHolding[] }
```

### Managers

```
GET  /api/managers?search=name&limit=20
     → { managers: Manager[] }

GET  /api/managers/:managerId
     → { manager: Manager, schemes: SchemeWithPerformance[], career: CareerEntry[] }

GET  /api/managers/compare?ids=id1,id2,id3
     → { managers: ManagerComparison[] }
```

### Fund Houses (AMCs)

```
GET  /api/fund-houses
     → { amcs: AMC[] }

GET  /api/fund-houses/:amcId
     → { amc: AMC, schemes: Scheme[], managers: Manager[] }
```

### Smart Money — Stock Tracker

```
GET  /api/stocks/:stockName?month=2026-04
     → { stockName: string,
         totalMFOwnership: number,       -- ₹ crores
         funds: { schemeName: string, schemeCode: string, weight: number, aum: number }[],
         trend: { month: string, fundCount: number, totalWeight: number }[] }
```

### Market Intelligence

```
GET  /api/etf?category=index
     → { funds: ETFScheme[] }           -- includes trackingError, expenseRatio

GET  /api/nfo?status=recent&limit=20
     → { nfos: NFO[] }

GET  /api/market/flows?months=12
     → { flows: CategoryFlow[] }
```

### Watchlist (auth required)

```
GET  /api/watchlist
     → { items: WatchlistItem[] }

POST /api/watchlist
     body: { schemeCode: string, alertManagerChange?: boolean,
             alertCashThreshold?: number, alertTopHoldingExit?: boolean }
     → { item: WatchlistItem }

DELETE /api/watchlist/:itemId
     → { success: true }
```

### Public Lists

```
POST /api/lists
     body: { title: string, description?: string, schemeCodes: string[] }
     → { list: PublicList, url: string }

GET  /api/lists/:listId
     → { list: PublicList, items: PublicListItem[] }
```

### Tools

```
POST /api/tools/sip-returns
     body: { schemeCode: string, monthlyAmount: number, years: number }
     → { xirr: number, totalInvested: number, currentValue: number,
         absoluteReturn: number, lumpSumEquivalentCAGR: number }

POST /api/tools/swap-simulator
     body: { fromSchemeCode: string, toSchemeCode: string,
             startDate: string, amount: number }
     → { fromValue: number, toValue: number, fromCAGR: number, toCAGR: number,
         difference: number, chartData: { date: string, from: number, to: number }[] }

POST /api/tools/tax
     body: { holdings: { schemeCode: string, units: number, purchaseDate: string,
                         purchaseNav: number }[] }
     → { ltcg: number, stcg: number, estimatedTax: number, breakdown: TaxBreakdown[] }
```

### Portfolio (CAS)

```
POST /api/portfolio/parse-cas
     body: FormData with file field "cas_file" (PDF)
     → { summary: PortfolioSummary, holdings: ParsedHolding[], overlap: OverlapResult,
         tax: TaxSummary, elssLockIn: ELSSLockIn[] }
```

---

## 8. TypeScript Types

Define all in `lib/types/index.ts`.

```typescript
export interface Scheme {
  id: string
  schemeCode: string
  schemeName: string
  amcName: string
  category: string
  subCategory: string
  planType: 'Direct' | 'Regular'
  fundType: 'Active' | 'Index' | 'ETF' | 'FOF'
  expenseRatio: number
  aum: number
  benchmark: string
  riskLevel: string
  launchDate: string
}

export interface Holding {
  stockName: string
  isin?: string
  sector: string
  marketCapType: 'Large Cap' | 'Mid Cap' | 'Small Cap' | 'Debt' | 'Cash' | 'Other'
  weight: number
  month: string
}

export interface HoldingChange {
  stockName: string
  sector: string
  previousWeight: number
  currentWeight: number
  change: number
}

export interface Manager {
  id: string
  name: string
  experienceYears: number
  education: string
  bio: string
  photoUrl?: string
  currentSchemes: Scheme[]
}

export interface ManagerComparison {
  manager: Manager
  totalFundsManaged: number
  averageAlpha: number
  benchmarkBeatRate: number
  averageDrawdownDuringTenure: number
  career: CareerEntry[]
}

export interface CareerEntry {
  amcName: string
  schemeName: string
  startDate: string
  endDate?: string
  isCurrentRole: boolean
  returnsVsBenchmark?: number
}

export interface CashDeployment {
  month: string
  equityPct: number
  debtPct: number
  cashPct: number
  otherPct: number
}

export interface PairOverlap {
  schemeCodeA: string
  schemeNameA: string
  schemeCodeB: string
  schemeNameB: string
  overlapPct: number
}

export interface CommonHolding {
  stockName: string
  sector: string
  presentInFunds: string[]
  weights: Record<string, number>
}

export interface AMC {
  id: string
  amcName: string
  totalAum: number
  website: string
  schemeCount: number
  managerCount: number
}

export interface RollingReturnPoint {
  date: string
  return: number
  benchmarkReturn: number
}

export interface DrawdownResult {
  maxDrawdown: number
  maxDrawdownPeriod: { from: string; to: string }
  recoveryDays: number
  crashPeriods: CrashPeriodDrawdown[]
}

export interface CrashPeriodDrawdown {
  name: string
  from: string
  to: string
  drawdown: number
  benchmarkDrawdown: number
}

export interface ConsistencyResult {
  consistencyScore: number
  benchmarkBeatRate: number
  quartileHistory: { year: number; quartile: number }[]
}

export interface ETFScheme extends Scheme {
  trackingError: number
  indexTracked: string
}

export interface CategoryFlow {
  month: string
  category: string
  grossInflow: number
  grossOutflow: number
  netFlow: number
  aum: number
}

export interface WatchlistItem {
  id: string
  scheme: Scheme
  alertManagerChange: boolean
  alertCashThreshold?: number
  alertTopHoldingExit: boolean
  addedAt: string
}

export interface PublicList {
  id: string
  title: string
  description?: string
  slug: string
  itemCount: number
  createdAt: string
}

export interface PublicListItem {
  scheme: Scheme
  note?: string
  sortOrder: number
}

export interface SIPResult {
  xirr: number
  totalInvested: number
  currentValue: number
  absoluteReturn: number
  lumpSumEquivalentCAGR: number
}

export interface TaxBreakdown {
  schemeName: string
  units: number
  purchaseDate: string
  gainType: 'LTCG' | 'STCG'
  gainAmount: number
  taxAmount: number
}

export interface ELSSLockIn {
  schemeName: string
  schemeCode: string
  units: number
  purchaseDate: string
  unlockDate: string
  isLocked: boolean
  currentValue: number
}

export interface PortfolioSummary {
  totalInvestment: number
  numberOfFunds: number
  numberOfAmcs: number
  numberOfManagers: number
  topSectors: { sector: string; weight: number }[]
  topHoldings: { stockName: string; weight: number }[]
  marketCapBreakdown: { type: string; weight: number }[]
}
```

---

## 9. Modules by Phase

---

### PHASE 1 — Core Foundation

---

#### Module 1.1 — Fund Listing + Advanced Screener (`/funds` + `/screener`)

**Fund listing page (`/funds`)**
- Search bar (by fund name or AMC name)
- Filter chips: category, plan type (Direct/Regular)
- Results as card grid: fund name, AMC, category, expense ratio, AUM, 1Y return
- Pagination (20 per page)

**Advanced screener page (`/screener`)**

Filter panel (left sidebar or top bar):

| Filter | Type | Notes |
|---|---|---|
| Category | Multi-select | Equity, Debt, Hybrid, Solution-Oriented |
| Sub-category | Multi-select | Large Cap, Flexi Cap, Mid Cap, ELSS, etc. |
| Plan type | Toggle | Direct / Regular |
| Fund type | Multi-select | Active, Index, ETF |
| Risk level | Multi-select | Low to Very High |
| Expense ratio | Range slider | 0% to 3% |
| AUM | Range slider | ₹0 Cr to ₹1,00,000 Cr |
| 1Y return | Range slider | |
| Sort by | Dropdown | AUM, Expense ratio, 1Y return, 3Y return |

Results table:
- Columns: Fund name, AMC, Category, Plan, Expense Ratio, AUM, 1Y / 3Y / 5Y returns, Risk
- Sortable columns
- Row click → goes to fund page

---

#### Module 1.2 — Individual Fund Page (`/funds/[schemeCode]`)

**Overview section**
- Scheme name, AMC, category, sub-category, plan type, fund type
- AUM (₹ Cr), expense ratio, launch date, benchmark, risk level
- Current fund manager(s) with link to manager profile

**Returns section**
- Table: 1M / 3M / 6M / 1Y / 3Y / 5Y / 10Y — fund return vs benchmark return, side by side
- NAV chart (line chart) with period selector: 1Y / 3Y / 5Y / Max
- Benchmark overlay on NAV chart (second line)

**Risk metrics section**
- Standard deviation, Sharpe ratio, Sortino ratio, alpha, beta
- Display as a metric card grid

---

#### Module 1.3 — Fund Comparison (`/compare`)

- Select 2–4 funds via search
- Side-by-side table: all Scheme fields + returns for all periods
- NAV chart with all funds overlaid as separate lines
- Holdings overlap % shown between each pair

---

#### Module 1.4 — Portfolio Overlap Analyzer (`/overlap`)

- Search and select 2–5 funds
- Overall overlap % as a large number — green (<30%), amber (30–50%), red (>50%)
- Pairwise overlap N×N matrix
- Common holdings table: stock, sector, which funds, weight in each
- Sector overlap stacked bar chart
- Market cap overlap grouped bar chart
- Warning banner (factual only): *"[Fund A] and [Fund B] share [X]% of holdings."*

---

### PHASE 2 — Analytics Layer

---

#### Module 2.1 — Portfolio Holdings (`/funds/[schemeCode]`)

- Top 10 holdings table: stock name, sector, market cap type, weight %
- Sector allocation donut chart
- Market cap breakdown bar chart
- Month selector for historical snapshots

---

#### Module 2.2 — Holdings Change Tracker (`/funds/[schemeCode]`)

- Compare any two months via month picker
- Four columns: Added / Increased / Reduced / Removed
- Weight delta with colour coding: green = added/increased, red = reduced/removed
- 0.5% minimum threshold for Increased/Reduced (below this = noise)

---

#### Module 2.3 — Cash Deployment Analytics (`/funds/[schemeCode]`)

- Current cash % as a large number
- 12-month trend line chart (one line per allocation type: equity, debt, cash, other)
- Month-over-month delta shown below current values

---

#### Module 2.4 — Fund Manager Profiles (`/managers/[managerId]`)

- Name, photo, experience years, education, bio
- Currently managing: list of active schemes with AUM
- Performance table: for each scheme managed, return vs benchmark during tenure
- Visual career timeline (vertical, using `CareerTimeline.tsx`)

---

#### Module 2.5 — Watchlist + Email Alerts (`/watchlist`)

Requires Supabase Auth login.

**Watchlist page**
- Add any fund to watchlist with one click from fund page
- Each watchlist item shows: fund name, last NAV, 1M return, cash %, current manager
- Alert settings per item:
  - Toggle: notify me if fund manager changes
  - Toggle: notify me if a top-5 holding exits the portfolio
  - Input: notify me if cash % crosses X%

**Alert engine (background)**
- Supabase pg_cron job runs monthly after holdings update
- For each watchlist item, check the three alert conditions
- If triggered: send email via Resend with a factual summary of what changed
- Log sent alerts in `alert_log` to prevent duplicate sends

---

#### Module 2.6 — Rolling Returns Analysis (`/funds/[schemeCode]`)

- Chart: rolling 1Y returns over time as a line (fund vs benchmark)
- Chart: rolling 3Y returns over time
- Beat rate stat: *"This fund beat its benchmark in X% of all 1-year rolling periods."*
- Average rolling return vs average benchmark rolling return

---

#### Module 2.7 — Drawdown Analysis (`/funds/[schemeCode]`)

- Max drawdown (largest peak-to-trough fall in NAV history)
- Max drawdown period (from date → to date) + recovery time in days
- Predefined crash period table:

| Crash | Period |
|---|---|
| COVID Crash | Jan 2020 → Mar 2020 |
| NBFC Crisis | Sep 2018 → Feb 2019 |
| 2015–16 Correction | Jan 2015 → Feb 2016 |
| 2022 Rate Hike Bear | Jan 2022 → Jun 2022 |

- For each period: fund drawdown vs benchmark drawdown, side by side

---

#### Module 2.8 — Consistency Score + Benchmark Beat Rate (`/funds/[schemeCode]`)

- Consistency score: % of rolling 1Y periods where fund ranked in top 50% of peers in same sub-category
- Quartile rank history: table showing which quartile fund was in each calendar year
- Benchmark beat rate: % of calendar years where fund beat benchmark

---

#### Module 2.9 — Sector Rotation Tracker (`/funds/[schemeCode]`)

- Stacked area chart showing sector allocation % over 24 months
- Each sector = one band in the chart
- Detect and surface notable shifts: *"Financial services allocation increased from 18% to 31% over 12 months."*

---

#### Module 2.10 — Concentration Risk Score (`/funds/[schemeCode]`)

- Top 5 holdings combined weight %
- Herfindahl-Hirschman Index (HHI) for the portfolio: sum of squares of all holding weights
- Classification: Low (<500 HHI), Moderate (500–1500), High (>1500)
- Show as a single metric card alongside existing risk metrics

---

#### Module 2.11 — SIP XIRR Calculator (`/tools/sip-calculator`)

- Input: fund name (search), monthly SIP amount, start date (or number of years)
- Output:
  - Total invested (₹)
  - Current value (₹)
  - XIRR (annualised return on SIP cash flows)
  - Lump sum equivalent CAGR for comparison
  - Chart: invested vs current value over time
- Note at bottom: *"XIRR is the correct metric for SIP investments. Simple CAGR assumes a lump sum and overstates SIP returns."*

---

#### Module 2.12 — Expense Ratio Impact Calculator (`/tools/expense-impact`)

- Input: Fund A expense ratio, Fund B expense ratio, investment amount (₹), investment horizon (years)
- Output:
  - Final value of Fund A (assuming same gross return)
  - Final value of Fund B
  - Rupee difference: *"The lower expense ratio saves you ₹X over Y years."*
  - Chart: two compound growth lines diverging over time
- Shareable output: clean card image (use `html-to-image` on the result card)
- Most useful comparison: Regular plan (1.8%) vs Direct plan (0.4%)

---

### PHASE 3 — Research Tools

---

#### Module 3.1 — Fund House Analytics (`/fund-houses/[amcId]`)

- AMC overview: total AUM, scheme count by category (equity/debt/hybrid)
- List of active fund managers at this AMC
- Average returns by category: 1Y / 3Y / 5Y as grouped bar chart
- Manager table: name, experience, number of schemes, average alpha
- AUM trend chart (monthly AUM history if available)

---

#### Module 3.2 — Manager Comparison Tool (`/managers/compare`)

- Select 2–3 managers via search
- Side-by-side table:
  - Total experience
  - Number of funds currently managed
  - Average alpha across all tenures
  - Benchmark beat rate
  - Average drawdown during tenures
  - Performance during predefined crash periods
- Career overlap note: if two managers co-manage the same fund, flag it

---

#### Module 3.3 — Style Drift Detector (`/funds/[schemeCode]`)

- Show market cap type breakdown (Large/Mid/Small Cap %) over 12 months as a grouped bar chart
- Auto-flag if drift is significant:
  - For a fund categorised as "Large Cap Fund": flag if large cap weight drops below 80%
  - For "Mid Cap Fund": flag if mid cap weight drops below 65%
- Display as a yellow warning card: *"This fund's portfolio now has X% large cap exposure, vs Y% 12 months ago. SEBI mandates ≥Z% for this category."*

---

#### Module 3.4 — Smart Money Aggregator — Stock Tracker (`/stocks/[stockName]`)

- Search any stock by name or ISIN
- Results:
  - Total MF ownership in ₹ Cr (across all schemes)
  - Number of schemes holding this stock
  - Table: scheme name, weight in portfolio, scheme AUM, ₹ value held
  - Trend chart: total MF ownership ₹ Cr over 12 months
  - Accumulation/distribution signal: which funds added vs reduced last month

---

#### Module 3.5 — Overlap Trend Over Time (`/overlap`)

- On the overlap results page, after selecting a fund pair
- Line chart: pairwise overlap % over the last 24 months
- Auto-flag if overlap has grown significantly: *"These two funds were 22% overlapping 2 years ago and are now 64% overlapping."*

---

#### Module 3.6 — "What If I Swap?" Simulator (`/tools/swap-simulator`)

- Input: Fund A (schemeCode), Fund B (schemeCode), start date, investment amount (₹)
- Output:
  - Current value if invested in Fund A from that date
  - Current value if invested in Fund B from that date
  - CAGR for each
  - Chart: two NAV-indexed lines from the same starting point
- No recommendation language. Factual comparison only.

---

#### Module 3.7 — AUM vs Performance Correlation (`/funds/[schemeCode]`)

- Scatter chart: x = AUM (crores), y = rolling 1Y return
- One point per month — shows whether performance changed as AUM grew
- Particularly relevant for mid and small cap funds
- Note: *"Performance decline as AUM grows is a commonly observed pattern in mid and small cap funds due to liquidity constraints."*

---

#### Module 3.8 — Portfolio Turnover Rate (`/funds/[schemeCode]`)

- Monthly turnover: % of portfolio replaced vs prior month
- Annualised turnover rate
- 12-month trend bar chart
- Classification: Low (<25% annual), Moderate (25–75%), High (>75%)
- Note: high turnover = higher transaction costs and potential tax drag

---

#### Module 3.9 — Fund vs Benchmark: Bull/Bear Alpha Split (`/funds/[schemeCode]`)

- Define bull years: Nifty 50 returns >15% in calendar year
- Define bear/flat years: Nifty 50 returns <5%
- Show alpha (fund return − benchmark return) separately for bull years vs bear years
- A fund with alpha only in bull years is a high-beta fund, not a skilled active fund
- Note this distinction factually in the UI

---

#### Module 3.10 — Index Fund / ETF Tracker (`/etf`)

- List all index funds and ETFs with:
  - Index tracked
  - Expense ratio
  - AUM
  - Tracking error (annualised standard deviation of daily return difference vs index)
  - Liquidity score (ETFs only — average daily volume)
- Sort by tracking error (ascending) by default
- Filter by index (Nifty 50, Sensex, Nifty Midcap 150, Nifty Next 50, etc.)

---

#### Module 3.11 — NFO Tracker (`/nfo`)

- All NFOs launched in the last 24 months
- Columns: fund name, AMC, launch date, category, current AUM, performance since launch vs benchmark
- Filter by category, AMC
- Historical: how have previous NFOs from same AMC performed vs existing peers?

---

#### Module 3.12 — Thematic / Category AUM Flow Tracker (`/market/flows`)

- Source: AMFI monthly SIP and AUM data (free, public)
- Bar chart: net inflow by category for each month
- 12-month trend lines per category
- Highlights: which categories are seeing sustained inflows vs outflows

---

#### Module 3.13 — ELSS Lock-In Tracker (`/tools/tax-calculator`)

Accessible both standalone and as part of portfolio analysis.

- Input: fund name, SIP installments with dates (or import from CAS)
- Output per SIP installment:
  - Purchase date
  - Unlock date (purchase date + 3 years)
  - Lock status: Locked / Unlocked
  - Current value
- Summary: total locked units, total unlocked units, tax benefit claimed (user-entered)

---

### PHASE 4 — Premium and Platform

---

#### Module 4.1 — Portfolio Health Checker (`/portfolio`) — Premium

Requires login. CAS file upload.

**Upload flow**
- Upload CAS PDF via drag-and-drop
- Parse using Python `casparser` library
- Show parsing progress, then results

**Results dashboard**

Portfolio summary:
- Total invested value, current value, absolute gain %
- Number of funds, AMCs, fund managers

Exposure analysis:
- Sector exposure: horizontal bar chart
- Market cap exposure: donut chart
- AMC concentration: which % is in which AMC
- Manager concentration: which % is managed by each manager

Concentration analysis:
- Top 10 underlying stocks aggregated across entire portfolio
- Show combined weight %

Overlap analysis:
- Run overlap across all funds in portfolio
- Portfolio overlap score (weighted average)
- Worst overlapping pairs

**Important:** Display only facts. No suggestions, no recommendations anywhere on this page.

---

#### Module 4.2 — LTCG / STCG Tax Calculator (`/tools/tax-calculator`)

- Input: holdings from CAS upload OR manual entry (fund, units, purchase date, purchase NAV)
- Tax rules:
  - Equity funds held > 1 year: LTCG at 12.5% on gains above ₹1.25 lakh exemption
  - Equity funds held < 1 year: STCG at 20%
  - Debt funds (post Apr 2023): taxed at income slab rate regardless of holding period
- Output:
  - Total LTCG (₹), total STCG (₹)
  - Estimated tax (₹) — based on LTCG rate + STCG rate (user enters their slab for debt)
  - Per-fund breakdown table
- Disclaimer: *"This is an estimate only. Consult a tax advisor for your actual tax liability."*

---

#### Module 4.3 — SIP Start Date Sensitivity Heatmap (`/tools/sip-timing`)

- Input: fund name, SIP amount, SIP duration (years)
- For each possible start month in the last 10 years: calculate what XIRR would be if SIP started that month
- Output: calendar heatmap — green = high XIRR, red = low XIRR
- This shows visually that "when you started" matters less than "how long you stayed"
- Shareable image output

---

#### Module 4.4 — AMC Smart Money Signal (`/fund-houses/[amcId]`)

- For each AMC: show which stocks are being accumulated (weight increased) by multiple fund managers at that AMC simultaneously
- Example: *"3 of 5 HDFC fund managers increased their position in Bajaj Finance in the latest month."*
- Derived from `holdings` table: group by `amc_id`, `stock_name`, `month` — count managers with increased weight
- Threshold: 2+ managers adding the same stock = signal worth surfacing
- No opinion, just the observation

---

#### Module 4.5 — Category Performance Heatmap (`/market/flows`)

- Year-by-year returns matrix: rows = fund categories, columns = calendar years (2016–2025)
- Cell colour: dark green = top performer that year, dark red = worst performer
- Categories: Large Cap, Mid Cap, Small Cap, Flexi Cap, ELSS, Liquid, Short Duration, Gilt
- Shows cyclicality at a glance
- Shareable image

---

#### Module 4.6 — Creator Mode (`/creator`) — Phase 4

User selects a fund. System generates ready-to-post content.

**LinkedIn summary**
- 2–3 sentence factual summary of latest portfolio change
- Example: *"[Fund Name] increased allocation to financial services from 23% to 29% in the latest month. Cash holdings rose from 4% to 7%."*
- Copy button

**Instagram carousel content**
- Slide 1: Fund overview (name, AUM, expense ratio, category)
- Slide 2: Top 5 holdings with weights
- Slide 3: Sector allocation
- Slide 4: Key changes this month
- Copy as structured text

**YouTube script notes**
- Bulleted talking points
- Key statistics
- Month's notable changes

All generated content must be factual. No opinion words: "strong", "weak", "good", "bad", "recommended", "avoid".

---

#### Module 4.7 — Public Shareable Fund Lists (`/lists/[listId]`)

- Any logged-in user can create a named list of funds
- Each fund can have a short factual note (no advisory language)
- Public URL generated: `fundlens.in/lists/my-flexi-cap-shortlist`
- Anyone can view the list (no login required)
- Each fund in the list links to its full FundLens page
- Use case: advisors share curated research lists with clients; creators share lists with audience

---

#### Module 4.8 — Embeddable NAV Chart Widget (`/embed/[schemeCode]`)

- Clean, minimal NAV chart page optimised for embedding
- URL: `fundlens.in/embed/[schemeCode]?period=1y&theme=light`
- No header, no footer, no disclaimer clutter — just the chart
- Params: `period` (1y/3y/5y), `theme` (light/dark), `showBenchmark` (true/false)
- Finance bloggers and YouTube creators embed this in articles and video descriptions
- `<Disclaimer />` text appended below the chart (required)

---

#### Module 4.9 — Fund of the Week Digest (Automated Email)

- Every Monday, automatically select one fund with a notable recent event:
  - Manager change in last 30 days, OR
  - Cash holding at a multi-year high/low, OR
  - Top holding (>8% weight) exited the portfolio
- Generate a factual 3-paragraph summary from fund data
- Send to all opted-in users via Resend
- Users opt in from their profile settings
- Subject line formula: *"FundLens Weekly: [Fund Name] made a notable change"*

---

### PHASE 5 — Monetization and Scale

---

#### Module 5.1 — Developer API (Paid)

- REST API access to FundLens cleaned data
- Endpoints exposed: funds, NAV history, holdings, managers, returns, overlap
- Rate limiting: 100 req/min on free tier, 1,000 req/min on paid
- API key management in user dashboard
- Pricing: ₹500/month (individual), ₹2,000/month (business)
- Billing via Razorpay
- Documentation page at `/developer`

---

#### Module 5.2 — PDF / Image Export for All Analyses

- Any chart, overlap result, comparison table, or fund analysis page exportable
- PNG export: use `html-to-image` library (browser-side canvas-to-image)
- PDF export: use `@react-pdf/renderer` for structured reports (fund comparison, portfolio health)
- "Export" button on every analysis card
- Advisors use this for client reports; creators use for social content

---

#### Module 5.3 — Advanced Portfolio Simulator

- Build a hypothetical portfolio: pick funds, allocate % to each
- Set a start date and total investment amount
- Show historical performance of this portfolio from that date to today
- Compare against: 100% Nifty 50, 100% Nifty 500, a custom benchmark
- Pure analytics — no suggestions on what to change

---

## 10. Background Data Pipeline

All Python scripts in `data-pipeline/jobs/`. All jobs include retry logic (3 attempts, exponential backoff). GitHub Actions sends failure notification emails automatically on job failure.

### `fetch_nav.py`
- **Schedule:** Every weekday at 7:00 PM IST (13:30 UTC)
- **Source:** `https://www.amfiindia.com/spages/NAVAll.txt`
- **Action:** Parse text file, upsert into `nav_history`
- **Logic:** Check if date already exists before inserting; skip weekends

### `fetch_benchmarks.py`
- **Schedule:** Every weekday at 7:30 PM IST (14:00 UTC), after NAV fetch
- **Source:** NSE India historical index data (free download)
- **Benchmarks:** Nifty 50 TRI, Nifty 500 TRI, Nifty Midcap 150 TRI, Nifty Smallcap 250 TRI, Nifty Next 50 TRI, Sensex TRI
- **Action:** Upsert into `benchmark_nav`
- **Note:** Use Total Return Index (TRI) variants, not price index — TRI includes dividends reinvested

### `fetch_holdings.py`
- **Schedule:** 10th of every month at 8:00 AM IST
- **Source:** AMFI portfolio disclosures + `mfdata.in` API as supplement
- **Action:** Upsert into `holdings` and `cash_deployment`
- **Logic:** Derive equity/debt/cash % from `market_cap_type` field in holdings

### `fetch_aum_history.py`
- **Schedule:** 10th of every month at 9:00 AM IST
- **Source:** AMFI scheme-level AUM data (monthly factsheet)
- **Action:** Upsert into `aum_history`; also update `schemes.aum` with latest value

### `fetch_managers.py`
- **Schedule:** 1st of every month at 9:00 AM IST
- **Source:** AMFI scheme information file (primary) + AMC pages (for photo/bio only)
- **Priority AMCs:** HDFC, Axis, Mirae Asset, SBI, ICICI Prudential, Kotak, Parag Parikh, Nippon
- **Action:** Update `fund_managers` and `scheme_managers`
- **Fallback:** If AMC page scrape fails, retain existing manager data — never delete unless confirmed via AMFI file

### `fetch_category_flows.py`
- **Schedule:** 15th of every month at 8:00 AM IST
- **Source:** AMFI monthly SIP + AUM data (public PDF/press release)
- **Action:** Upsert into `category_flows`

### `compute_overlap_cache.py`
- **Schedule:** 12th of every month (after holdings are populated)
- **Action:** For all active scheme pairs in the same or adjacent categories, compute overlap % and upsert into `overlap_cache`
- **Normalisation note:** Holdings disclosures show only top 25 stocks, which may sum to 70–85% of portfolio. Normalise both fund weight arrays to 100% before computing overlap to avoid systematic understatement.

### GitHub Actions workflow example (`daily-nav.yml`)
```yaml
name: Daily NAV Fetch
on:
  schedule:
    - cron: '30 13 * * 1-5'
  workflow_dispatch:
jobs:
  fetch-nav:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - run: pip install -r data-pipeline/requirements.txt
      - run: python data-pipeline/jobs/fetch_nav.py
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SERVICE_KEY: ${{ secrets.SUPABASE_SERVICE_KEY }}
```

### `requirements.txt`
```
supabase==2.4.0
requests==2.31.0
pandas==2.2.0
pdfplumber==0.11.0
casparser==1.6.0
beautifulsoup4==4.12.0
lxml==5.1.0
python-dotenv==1.0.0
tenacity==8.2.3
```

---

## 11. Utility Function Specifications

### `lib/utils/returns.ts`

```typescript
// Point-to-point CAGR
export function calculateCAGR(startNAV: number, endNAV: number, years: number): number {
  return (Math.pow(endNAV / startNAV, 1 / years) - 1) * 100
}

// Absolute return for periods < 1 year
export function calculateAbsoluteReturn(startNAV: number, endNAV: number): number {
  return ((endNAV - startNAV) / startNAV) * 100
}

const RETURN_PERIODS: Record<string, number> = {
  '1m': 30, '3m': 90, '6m': 180,
  '1y': 365, '3y': 1095, '5y': 1825, '10y': 3650,
}
```

### `lib/utils/rolling-returns.ts`

```typescript
// Calculate rolling returns for a given window (in days)
// Returns one data point per available date
export function calculateRollingReturns(
  navHistory: { date: string; nav: number }[],
  windowDays: number
): { date: string; return: number }[] {
  // Sort ascending, slide a window of windowDays
  // For each end date, find the NAV windowDays ago and compute CAGR
}

// What % of rolling periods did fund beat benchmark?
export function calculateBeatRate(
  fundRolling: { date: string; return: number }[],
  benchmarkRolling: { date: string; return: number }[]
): number {
  // Match by date, count periods where fund return > benchmark return
  // Return as percentage
}
```

### `lib/utils/drawdown.ts`

```typescript
export function calculateMaxDrawdown(
  navHistory: { date: string; nav: number }[]
): { maxDrawdown: number; from: string; to: string; recoveryDate: string | null } {
  // Find peak, then find the trough after it
  // maxDrawdown = (peak - trough) / peak * 100
  // Recovery = first date after trough where NAV exceeds the previous peak
}

export function calculateDrawdownDuringPeriod(
  navHistory: { date: string; nav: number }[],
  from: string,
  to: string
): number {
  // Find NAV on `from` date and minimum NAV between `from` and `to`
  // Return (startNAV - minNAV) / startNAV * 100
}

export const CRASH_PERIODS = [
  { name: 'COVID Crash',         from: '2020-01-14', to: '2020-03-23' },
  { name: 'NBFC Crisis',         from: '2018-09-01', to: '2019-02-28' },
  { name: '2015–16 Correction',  from: '2015-01-01', to: '2016-02-29' },
  { name: '2022 Rate Hike Bear', from: '2022-01-01', to: '2022-06-30' },
]
```

### `lib/utils/xirr.ts`

```typescript
// Newton-Raphson XIRR implementation
// cashFlows: negative = outflow (SIP), positive = final value
export function calculateXIRR(
  cashFlows: { date: string; amount: number }[]
): number {
  // Standard XIRR algorithm
  // Returns annualised rate as a decimal (0.12 = 12%)
}

// Generate monthly SIP cash flow array from nav history
export function generateSIPCashFlows(
  navHistory: { date: string; nav: number }[],
  monthlyAmount: number,
  startDate: string
): { date: string; amount: number }[] {
  // One outflow of -monthlyAmount per month from startDate
  // Final inflow = units accumulated * latest NAV
}
```

### `lib/utils/tax.ts`

```typescript
export const LTCG_RATE = 0.125          // 12.5% post-budget 2024
export const LTCG_EXEMPTION = 125000    // ₹1.25 lakh annual exemption
export const STCG_RATE = 0.20           // 20% for equity < 1 year

export function classifyGain(
  purchaseDate: string,
  currentDate: string,
  fundType: 'equity' | 'debt'
): 'LTCG' | 'STCG' | 'slab' {
  // Equity: > 1 year = LTCG, < 1 year = STCG
  // Debt (post Apr 2023): always 'slab'
}

export function calculateTax(holdings: {
  units: number
  purchaseDate: string
  purchaseNav: number
  currentNav: number
  fundType: 'equity' | 'debt'
}[]): { ltcg: number; stcg: number; estimatedTax: number } {
  // Sum LTCG gains, apply ₹1.25L exemption, then apply rate
  // Sum STCG gains, apply STCG rate
}
```

---

## 12. Overlap Calculation Logic

```typescript
// IMPORTANT: Holdings disclosures show only top 25 stocks.
// Normalise both arrays to sum = 100 before computing overlap
// to avoid systematic understatement of overlap %.

export function normaliseHoldings(
  holdings: { stockName: string; weight: number }[]
): { stockName: string; weight: number }[] {
  const total = holdings.reduce((sum, h) => sum + h.weight, 0)
  return holdings.map(h => ({ ...h, weight: (h.weight / total) * 100 }))
}

export function calculateOverlap(
  holdingsA: { stockName: string; weight: number }[],
  holdingsB: { stockName: string; weight: number }[]
): number {
  const normA = normaliseHoldings(holdingsA)
  const normB = normaliseHoldings(holdingsB)
  const mapA = new Map(normA.map(h => [h.stockName, h.weight]))
  let overlap = 0
  for (const h of normB) {
    const wA = mapA.get(h.stockName) ?? 0
    if (wA > 0) overlap += Math.min(wA, h.weight)
  }
  return Math.round(overlap * 100) / 100
}
```

---

## 13. Compliance Rules (enforce in code)

**Never render any of these strings:**
- "Buy", "Sell", "Switch", "Invest now"
- "Best fund", "Top fund", "Recommended"
- "You should", "Consider investing", "This fund is good/bad"
- "Strong", "Weak" (in fund context), "Avoid", "Hold"

**Always show this disclaimer on every data-heavy page:**

```
Disclaimer: FundLens provides analytics and research only.
This is not investment advice.
Mutual fund investments are subject to market risks.
```

Place in a `<Disclaimer />` component. Include on every page under `/funds`, `/screener`, `/overlap`, `/compare`, `/managers`, `/portfolio`, `/tools`, `/stocks`, `/etf`, `/market`.

**Creator mode:** All generated content must pass a string check against the prohibited words list before rendering.

**Public lists:** Notes on list items must not contain prohibited advisory language. Add a validation check on the POST `/api/lists` route.

---

## 14. Complete Build Phases

---

### Phase 1 — Core Foundation
**Goal:** Working platform. Fund lookup, screener, comparison, overlap. Enough to launch.

| # | Task |
|---|---|
| 1 | Project setup: Next.js 15 + TypeScript + Tailwind + shadcn/ui + Supabase |
| 2 | Full database schema migration (Section 6) |
| 3 | Daily NAV fetch pipeline (`fetch_nav.py`) + seed 5 years of historical NAV |
| 4 | Daily benchmark fetch pipeline (`fetch_benchmarks.py`) |
| 5 | Fund listing page with search + basic screener filters (`/funds`, `/screener`) |
| 6 | Individual fund page — overview + returns vs benchmark + NAV chart (`/funds/[schemeCode]`) |
| 7 | Risk metrics section on fund page (Sharpe, Sortino, alpha, beta) |
| 8 | Fund comparison page — side-by-side 2–4 funds (`/compare`) |
| 9 | Portfolio overlap analyzer (`/overlap`) |

**Deliverable:** Publicly usable research tool. Can launch.

---

### Phase 2 — Analytics Layer
**Goal:** Deep per-fund analysis + retention (watchlist + alerts).

| # | Task |
|---|---|
| 10 | Monthly holdings pipeline (`fetch_holdings.py`, `fetch_aum_history.py`) |
| 11 | Holdings section on fund page (top 10, sector donut, market cap bar) |
| 12 | Holdings change tracker (month-over-month, month picker) |
| 13 | Cash deployment analytics (12-month trend chart) |
| 14 | Fund manager profiles (`/managers/[managerId]`) |
| 15 | Rolling returns analysis + beat rate chart |
| 16 | Drawdown analysis (max drawdown + crash periods table) |
| 17 | Consistency score + quartile history |
| 18 | Sector rotation tracker (24-month stacked area chart) |
| 19 | Concentration risk score (HHI) |
| 20 | Supabase Auth — login/signup flow |
| 21 | Watchlist page + per-item alert settings (`/watchlist`) |
| 22 | Alert engine — Supabase pg_cron + Resend email |
| 23 | SIP XIRR calculator (`/tools/sip-calculator`) |
| 24 | Expense ratio impact calculator (`/tools/expense-impact`) |

**Deliverable:** Platform users return to weekly. Retention engine live.

---

### Phase 3 — Research Tools
**Goal:** Professional-grade tools that advisors and serious investors need.

| # | Task |
|---|---|
| 25 | Fund house analytics (`/fund-houses/[amcId]`) |
| 26 | Manager comparison tool (`/managers/compare`) |
| 27 | Style drift detector (market cap drift alert on fund page) |
| 28 | Smart money aggregator — stock tracker (`/stocks/[stockName]`) |
| 29 | Overlap trend over time (pair overlap line chart) |
| 30 | "What if I swap?" simulator (`/tools/swap-simulator`) |
| 31 | AUM vs performance correlation chart on fund page |
| 32 | Portfolio turnover rate on fund page |
| 33 | Fund vs benchmark bull/bear alpha split |
| 34 | Index fund / ETF tracker with tracking error (`/etf`) |
| 35 | NFO tracker (`/nfo`) |
| 36 | Category AUM flow tracker (`/market/flows`) + category performance heatmap |
| 37 | ELSS lock-in tracker (`/tools/tax-calculator`) |

**Deliverable:** Platform advisors recommend to clients.

---

### Phase 4 — Premium and Platform
**Goal:** Premium user acquisition, viral tools, and platform distribution.

| # | Task |
|---|---|
| 38 | Portfolio health checker — CAS upload + full analysis (`/portfolio`) |
| 39 | LTCG/STCG tax calculator (integrated with CAS + standalone) |
| 40 | SIP start date sensitivity heatmap (`/tools/sip-timing`) |
| 41 | AMC smart money signal on fund house page |
| 42 | Creator mode (`/creator`) |
| 43 | Public shareable fund lists (`/lists/[listId]`) |
| 44 | Embeddable NAV chart widget (`/embed/[schemeCode]`) |
| 45 | Fund of the week automated email digest |
| 46 | PDF/image export for key analysis pages |

**Deliverable:** Viral distribution tools live. Creator and advisor audience acquired.

---

### Phase 5 — Monetization and Scale
**Goal:** Revenue generation + institutional-quality features.

| # | Task |
|---|---|
| 47 | Developer API — paid tier with rate limiting + API key management |
| 48 | Razorpay billing integration for API subscriptions |
| 49 | Advanced portfolio simulator (hypothetical portfolio builder) |
| 50 | Manager star comparison across full career (detailed attribution) |

**Deliverable:** First revenue. B2B API customers on board.

---

## 15. Key Constraints for Claude Code

- Use **App Router** only. No Pages Router.
- **Server components** by default. Add `'use client'` only for interactivity or hooks.
- All database queries via **Supabase server client** in server components and API routes.
- **Never expose `SUPABASE_SERVICE_ROLE_KEY`** in any client-side code.
- All **Recharts components** must be client components with `'use client'`.
- All **auth-protected routes** (`/watchlist`, `/portfolio`) must check session server-side and redirect to `/login` if unauthenticated.
- Round displayed numbers: NAV → 4 decimals, percentages → 2 decimals, AUM → 2 decimals in crores.
- Format: AUM as `₹12,450 Cr`, dates as `15 Apr 2026`.
- Use `Intl.NumberFormat` for all number formatting.
- No `any` types in TypeScript.
- Every data-heavy page must include `<Disclaimer />`.
- All user-generated text (list notes, public list descriptions) must be validated against the prohibited advisory language list before saving.
- The `normaliseHoldings()` function must be called before every overlap calculation.
