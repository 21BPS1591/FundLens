// ============================================================
// FundLens — shared TypeScript types
// All app-facing (camelCase) interfaces live here.
// ============================================================

export type PlanType = 'Direct' | 'Regular'
export type FundType = 'Active' | 'Index' | 'ETF' | 'FOF'
export type MarketCapType =
  | 'Large Cap'
  | 'Mid Cap'
  | 'Small Cap'
  | 'Debt'
  | 'Cash'
  | 'Other'

export interface Scheme {
  id: string
  schemeCode: string
  schemeName: string
  amcName: string
  category: string
  subCategory: string
  planType: PlanType
  fundType: FundType
  expenseRatio: number
  aum: number
  benchmark: string
  riskLevel: string
  launchDate: string
}

export interface SchemeListItem extends Scheme {
  returns1y?: number | null
  returns3y?: number | null
  returns5y?: number | null
}

export interface Holding {
  stockName: string
  isin?: string
  sector: string
  marketCapType: MarketCapType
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

export interface HoldingsChangeResult {
  added: Holding[]
  removed: Holding[]
  increased: HoldingChange[]
  reduced: HoldingChange[]
}

export interface NavPoint {
  date: string
  nav: number
}

export interface ReturnPoint {
  period: string
  value: number
  benchmarkValue: number | null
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

export interface OverlapResult {
  overallOverlap: number
  pairwise: PairOverlap[]
  commonHoldings: CommonHolding[]
}

export interface FundComparison extends Scheme {
  returns: ReturnPoint[]
  nav: NavPoint[]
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

export interface RiskMetrics {
  standardDeviation: number
  sharpeRatio: number
  sortinoRatio: number
  alpha: number
  beta: number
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

export interface StockFundHolding {
  schemeName: string
  schemeCode: string
  weight: number
  aum: number
  valueHeld: number // ₹ crores
  change: number | null // weight delta vs previous month
}

export interface StockHolders {
  stockName: string
  sector: string | null
  month: string
  totalMFOwnership: number // ₹ crores
  fundCount: number
  funds: StockFundHolding[]
  trend: { month: string; fundCount: number; totalWeight: number; totalValue: number }[]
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

// API envelope helpers
export interface ApiError {
  error: string
}

export interface FundListResponse {
  funds: SchemeListItem[]
  total: number
}
