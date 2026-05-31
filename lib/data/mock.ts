// ============================================================
// Deterministic mock dataset.
// Used as a fallback when Supabase is not yet configured so the app is
// runnable and demonstrable out of the box. NAV history is generated from a
// seeded PRNG so charts are stable across renders.
// ============================================================

import type { Scheme, Holding, Manager, AMC, NavPoint } from '@/lib/types'

// --- seeded PRNG (mulberry32) ---------------------------------------------
function mulberry32(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashCode(str: string): number {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0
  }
  return h
}

// --- AMCs -----------------------------------------------------------------
export const MOCK_AMCS: AMC[] = [
  { id: 'amc-hdfc', amcName: 'HDFC Mutual Fund', totalAum: 612000, website: 'https://www.hdfcfund.com', schemeCount: 0, managerCount: 0 },
  { id: 'amc-ppfas', amcName: 'Parag Parikh Mutual Fund', totalAum: 89000, website: 'https://www.ppfas.com', schemeCount: 0, managerCount: 0 },
  { id: 'amc-axis', amcName: 'Axis Mutual Fund', totalAum: 295000, website: 'https://www.axismf.com', schemeCount: 0, managerCount: 0 },
  { id: 'amc-mirae', amcName: 'Mirae Asset Mutual Fund', totalAum: 178000, website: 'https://www.miraeassetmf.co.in', schemeCount: 0, managerCount: 0 },
  { id: 'amc-sbi', amcName: 'SBI Mutual Fund', totalAum: 920000, website: 'https://www.sbimf.com', schemeCount: 0, managerCount: 0 },
]

// --- Managers -------------------------------------------------------------
export const MOCK_MANAGERS: Manager[] = [
  { id: 'mgr-rajeev', name: 'Rajeev Thakkar', experienceYears: 23, education: 'CA, CFA, CFP', bio: 'Chief Investment Officer overseeing equity strategies with a long-term value orientation.', currentSchemes: [] },
  { id: 'mgr-shreyash', name: 'Shreyash Devalkar', experienceYears: 18, education: 'B.E., MMS (Finance)', bio: 'Equity fund manager focused on large and mid cap growth franchises.', currentSchemes: [] },
  { id: 'mgr-neelesh', name: 'Neelesh Surana', experienceYears: 26, education: 'B.E., MBA (Finance)', bio: 'CIO with a bottom-up, business-quality driven investment approach.', currentSchemes: [] },
  { id: 'mgr-roshi', name: 'Roshi Jain', experienceYears: 20, education: 'CA, CFA', bio: 'Manages diversified equity portfolios with a focus on risk-adjusted returns.', currentSchemes: [] },
]

// --- Schemes --------------------------------------------------------------
interface MockSchemeSeed extends Scheme {
  amcId: string
  managerIds: string[]
  baseNav: number
  annualDrift: number // expected annual return as decimal
  vol: number // daily volatility
}

export const MOCK_SCHEMES: MockSchemeSeed[] = [
  {
    id: 'sch-ppfas-flexi', schemeCode: '122639', schemeName: 'Parag Parikh Flexi Cap Fund - Direct - Growth',
    amcName: 'Parag Parikh Mutual Fund', amcId: 'amc-ppfas', category: 'Equity', subCategory: 'Flexi Cap Fund',
    planType: 'Direct', fundType: 'Active', expenseRatio: 0.63, aum: 89000, benchmark: 'Nifty 500 TRI',
    riskLevel: 'Very High', launchDate: '2013-05-24', managerIds: ['mgr-rajeev'], baseNav: 75, annualDrift: 0.18, vol: 0.009,
  },
  {
    id: 'sch-hdfc-flexi', schemeCode: '118989', schemeName: 'HDFC Flexi Cap Fund - Direct - Growth',
    amcName: 'HDFC Mutual Fund', amcId: 'amc-hdfc', category: 'Equity', subCategory: 'Flexi Cap Fund',
    planType: 'Direct', fundType: 'Active', expenseRatio: 0.78, aum: 64000, benchmark: 'Nifty 500 TRI',
    riskLevel: 'Very High', launchDate: '2013-01-01', managerIds: ['mgr-roshi'], baseNav: 1100, annualDrift: 0.17, vol: 0.0105,
  },
  {
    id: 'sch-axis-blue', schemeCode: '120465', schemeName: 'Axis Bluechip Fund - Direct - Growth',
    amcName: 'Axis Mutual Fund', amcId: 'amc-axis', category: 'Equity', subCategory: 'Large Cap Fund',
    planType: 'Direct', fundType: 'Active', expenseRatio: 0.69, aum: 33000, benchmark: 'Nifty 100 TRI',
    riskLevel: 'Very High', launchDate: '2013-01-01', managerIds: ['mgr-shreyash'], baseNav: 24, annualDrift: 0.135, vol: 0.0095,
  },
  {
    id: 'sch-mirae-large', schemeCode: '118825', schemeName: 'Mirae Asset Large Cap Fund - Direct - Growth',
    amcName: 'Mirae Asset Mutual Fund', amcId: 'amc-mirae', category: 'Equity', subCategory: 'Large Cap Fund',
    planType: 'Direct', fundType: 'Active', expenseRatio: 0.54, aum: 38000, benchmark: 'Nifty 100 TRI',
    riskLevel: 'Very High', launchDate: '2013-01-04', managerIds: ['mgr-neelesh'], baseNav: 30, annualDrift: 0.15, vol: 0.01,
  },
  {
    id: 'sch-mirae-mid', schemeCode: '135781', schemeName: 'Mirae Asset Midcap Fund - Direct - Growth',
    amcName: 'Mirae Asset Mutual Fund', amcId: 'amc-mirae', category: 'Equity', subCategory: 'Mid Cap Fund',
    planType: 'Direct', fundType: 'Active', expenseRatio: 0.58, aum: 16000, benchmark: 'Nifty Midcap 150 TRI',
    riskLevel: 'Very High', launchDate: '2019-07-29', managerIds: ['mgr-neelesh'], baseNav: 10, annualDrift: 0.21, vol: 0.013,
  },
  {
    id: 'sch-sbi-small', schemeCode: '125497', schemeName: 'SBI Small Cap Fund - Direct - Growth',
    amcName: 'SBI Mutual Fund', amcId: 'amc-sbi', category: 'Equity', subCategory: 'Small Cap Fund',
    planType: 'Direct', fundType: 'Active', expenseRatio: 0.66, aum: 28000, benchmark: 'Nifty Smallcap 250 TRI',
    riskLevel: 'Very High', launchDate: '2013-05-15', managerIds: ['mgr-roshi'], baseNav: 28, annualDrift: 0.22, vol: 0.014,
  },
  {
    id: 'sch-uti-nifty', schemeCode: '120716', schemeName: 'UTI Nifty 50 Index Fund - Direct - Growth',
    amcName: 'SBI Mutual Fund', amcId: 'amc-sbi', category: 'Equity', subCategory: 'Index Fund',
    planType: 'Direct', fundType: 'Index', expenseRatio: 0.18, aum: 19000, benchmark: 'Nifty 50 TRI',
    riskLevel: 'Very High', launchDate: '2013-01-01', managerIds: [], baseNav: 60, annualDrift: 0.13, vol: 0.0092,
  },
  {
    id: 'sch-hdfc-liquid', schemeCode: '119065', schemeName: 'HDFC Liquid Fund - Direct - Growth',
    amcName: 'HDFC Mutual Fund', amcId: 'amc-hdfc', category: 'Debt', subCategory: 'Liquid Fund',
    planType: 'Direct', fundType: 'Active', expenseRatio: 0.2, aum: 58000, benchmark: 'CRISIL Liquid Debt Index',
    riskLevel: 'Low', launchDate: '2013-01-01', managerIds: [], baseNav: 3600, annualDrift: 0.068, vol: 0.0005,
  },
]

export function publicScheme(s: MockSchemeSeed): Scheme {
  const { amcId, managerIds, baseNav, annualDrift, vol, ...rest } = s
  void amcId; void managerIds; void baseNav; void annualDrift; void vol
  return rest
}

// --- NAV generation -------------------------------------------------------
const MS_PER_DAY = 86_400_000

/** Generate daily NAV history from launch (capped at 5y) to `asOf`. */
export function generateNavHistory(
  s: MockSchemeSeed,
  asOf: Date = new Date('2026-05-29'),
): NavPoint[] {
  const rand = mulberry32(hashCode(s.schemeCode))
  const fiveYearsAgo = new Date(asOf.getTime() - 5 * 365 * MS_PER_DAY)
  const launch = new Date(s.launchDate)
  const start = launch > fiveYearsAgo ? launch : fiveYearsAgo

  const dailyDrift = s.annualDrift / 252
  const points: NavPoint[] = []
  let nav = s.baseNav
  const cursor = new Date(start)

  while (cursor <= asOf) {
    const dow = cursor.getUTCDay()
    if (dow !== 0 && dow !== 6) {
      // gaussian-ish shock via two uniforms
      const shock = (rand() + rand() - 1) * s.vol
      nav = nav * (1 + dailyDrift + shock)
      points.push({
        date: cursor.toISOString().slice(0, 10),
        nav: Math.round(nav * 10000) / 10000,
      })
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return points
}

/** Benchmark series: same length/dates as a reference fund, smoother drift. */
export function generateBenchmarkHistory(
  benchmarkName: string,
  reference: NavPoint[],
): NavPoint[] {
  const rand = mulberry32(hashCode(benchmarkName))
  const drift = 0.13 / 252
  const vol = 0.0088
  let val = 1000
  return reference.map((p) => {
    const shock = (rand() + rand() - 1) * vol
    val = val * (1 + drift + shock)
    return { date: p.date, nav: Math.round(val * 10000) / 10000 }
  })
}

// --- Holdings -------------------------------------------------------------
const STOCK_UNIVERSE: { name: string; sector: string; cap: Holding['marketCapType'] }[] = [
  { name: 'HDFC Bank', sector: 'Financial Services', cap: 'Large Cap' },
  { name: 'ICICI Bank', sector: 'Financial Services', cap: 'Large Cap' },
  { name: 'Reliance Industries', sector: 'Energy', cap: 'Large Cap' },
  { name: 'Infosys', sector: 'Information Technology', cap: 'Large Cap' },
  { name: 'Bajaj Finance', sector: 'Financial Services', cap: 'Large Cap' },
  { name: 'Larsen & Toubro', sector: 'Capital Goods', cap: 'Large Cap' },
  { name: 'Bharti Airtel', sector: 'Telecommunication', cap: 'Large Cap' },
  { name: 'ITC', sector: 'FMCG', cap: 'Large Cap' },
  { name: 'Tata Consultancy Services', sector: 'Information Technology', cap: 'Large Cap' },
  { name: 'Kotak Mahindra Bank', sector: 'Financial Services', cap: 'Large Cap' },
  { name: 'Persistent Systems', sector: 'Information Technology', cap: 'Mid Cap' },
  { name: 'Coforge', sector: 'Information Technology', cap: 'Mid Cap' },
  { name: 'Cummins India', sector: 'Capital Goods', cap: 'Mid Cap' },
  { name: 'Trent', sector: 'Consumer Services', cap: 'Mid Cap' },
  { name: 'Power Finance Corporation', sector: 'Financial Services', cap: 'Mid Cap' },
  { name: 'Suzlon Energy', sector: 'Capital Goods', cap: 'Small Cap' },
  { name: 'KPIT Technologies', sector: 'Information Technology', cap: 'Small Cap' },
  { name: 'Alphabet Inc', sector: 'Information Technology', cap: 'Other' },
  { name: 'Microsoft Corp', sector: 'Information Technology', cap: 'Other' },
  { name: 'Cash & Equivalents', sector: 'Cash', cap: 'Cash' },
]

/** Holdings snapshot for a scheme/month (top ~15 stocks summing ~80%). */
export function generateHoldings(schemeCode: string, month: string): Holding[] {
  const rand = mulberry32(hashCode(schemeCode + month))
  const count = 15
  const picks = [...STOCK_UNIVERSE]
    .map((s) => ({ s, k: rand() }))
    .sort((a, b) => a.k - b.k)
    .slice(0, count)
    .map((x) => x.s)

  const rawWeights = picks.map(() => 1 + rand() * 8)
  const sum = rawWeights.reduce((a, b) => a + b, 0)
  // Scale so total ~ 80% (mimics top-25 disclosure not covering 100%).
  const scale = 80 / sum

  return picks
    .map((stock, i) => ({
      stockName: stock.name,
      sector: stock.sector,
      marketCapType: stock.cap,
      weight: Math.round(rawWeights[i] * scale * 100) / 100,
      month,
    }))
    .sort((a, b) => b.weight - a.weight)
}

export const LATEST_HOLDINGS_MONTH = '2026-04-01'
