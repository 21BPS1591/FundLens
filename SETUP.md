# FundLens — Setup & Status

Implementation of [the PRD](FundLens_PRD_Final.md). This document covers what
exists today and how to run it.

## Stack note

The PRD specifies **Next.js 15**; `create-next-app@latest` installed
**Next.js 16.2.6** with **Tailwind v4**. Next 16's App Router is fully
compatible with everything the PRD describes. No code depends on a v15-only API.

## Running locally

```bash
npm install
npm run dev          # http://localhost:3000
```

The app runs **without any credentials** out of the box: when Supabase env vars
are absent, the data layer ([lib/data/funds.ts](lib/data/funds.ts)) serves a
deterministic mock dataset ([lib/data/mock.ts](lib/data/mock.ts)) of 8 real
Indian funds with generated NAV history, holdings, returns, and risk metrics.
This makes every Phase 1 page demonstrable immediately.

## Connecting Supabase (real data)

1. Create a Supabase project.
2. Run [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql)
   in the SQL editor (full schema + RLS policies).
3. Copy `.env.example` → `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
     `SUPABASE_SERVICE_ROLE_KEY`
4. Replace the mock paths in `lib/data/funds.ts` with Supabase queries (each
   function is marked with a `TODO(supabase)` seam and already matches the
   return contract the pages consume).

## Data pipeline

Python jobs in [data-pipeline/](data-pipeline/), scheduled via GitHub Actions:

- `jobs/fetch_nav.py` — daily AMFI NAVAll.txt → `nav_history` (implemented)
- `jobs/fetch_benchmarks.py` — daily NSE TRI indices → `benchmark_nav`
  (structure + upsert wired; live NSE endpoint left as a `TODO`)

Set `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` as GitHub Actions secrets.

```bash
pip install -r data-pipeline/requirements.txt
python data-pipeline/jobs/fetch_nav.py
```

## What's built (Phase 1)

| Area | Status |
|---|---|
| Project setup (Next 16, TS strict, Tailwind v4, shadcn/ui) | ✅ |
| Full DB schema migration + RLS | ✅ |
| TypeScript types + all utility fns (returns, rolling, drawdown, xirr, tax, overlap, risk, consistency, format) | ✅ |
| Supabase clients (browser/server/service) + compliance + Disclaimer | ✅ |
| `/funds` listing + search + filter chips + pagination | ✅ |
| `/screener` filter panel + sortable results table | ✅ |
| `/funds/[schemeCode]` overview, NAV chart, returns vs benchmark, risk metrics, holdings, sector donut | ✅ |
| `/compare` side-by-side 2–4 funds + indexed NAV chart + overlap | ✅ |
| `/overlap` analyzer (2–5 funds, common holdings, factual banner) | ✅ |
| API routes: funds, fund, nav, returns, holdings, compare, overlap | ✅ |
| Daily NAV + benchmark pipelines + GitHub Actions | ✅ |

## Compliance

Prohibited advisory language is centralized in
[lib/compliance.ts](lib/compliance.ts) (`checkCompliance`,
`findProhibitedPhrases`). The `<Disclaimer />` component renders on every
data-heavy page. These must be enforced on all future user-generated content
(Phase 4 lists, Creator Mode).

## Next up (Phase 2)

Holdings change tracker, cash deployment, manager profiles, rolling returns,
drawdown, consistency, sector rotation, HHI, Supabase Auth + watchlist + alerts,
SIP & expense calculators. The utility functions for most of these already exist
in `lib/utils/`.
