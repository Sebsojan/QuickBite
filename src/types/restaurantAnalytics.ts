export type AnalyticsPeriod =
  | 'today'
  | 'yesterday'
  | 'last7days'
  | 'last30days'
  | 'thisMonth'
  | 'custom'

export type AnalyticsTab =
  | 'overview'
  | 'menu'
  | 'operations'

export type AnalyticsMetric =
  | 'sales'
  | 'orders'
  | 'averageOrderValue'

export interface AnalyticsDateRange {
  start: number
  end: number
}

export interface AnalyticsPeriodRanges {
  current: AnalyticsDateRange
  previous: AnalyticsDateRange
}

export interface AnalyticsCustomRange {
  startDate: string
  endDate: string
}

export interface AnalyticsSummary {
  totalSales: number
  totalOrders: number
  completedOrders: number
  declinedOrders: number
  expiredOrders: number
  averageOrderValue: number
  completionRate: number
}

export interface AnalyticsComparison {
  current: number
  previous: number
  change: number | null
  direction: 'up' | 'down' | 'unchanged'
}

export interface AnalyticsTrendPoint {
  label: string
  start: number
  end: number
  sales: number
  orders: number
  averageOrderValue: number
}

export interface MenuPerformanceItem {
  id: number
  name: string
  photo: string
  quantitySold: number
  totalRevenue: number
  orderCount: number
  revenueShare: number
}

export interface OperationsSummary {
  completedOrders: number
  declinedOrders: number
  expiredOrders: number
  completionRate: number

  averageAcceptanceMinutes: number | null
  averagePreparationMinutes: number | null
  averageHandoffMinutes: number | null

  acceptanceSampleCount: number
  preparationSampleCount: number
  handoffSampleCount: number
}

export interface HourlyOrderActivity {
  hour: number
  label: string
  orders: number
}

export interface BusinessInsight {
  id: string
  title: string
  description: string
  type: 'positive' | 'warning' | 'neutral'
}

export interface AnalyticsReport {
  summary: AnalyticsSummary
  previousSummary: AnalyticsSummary
  trend: AnalyticsTrendPoint[]
  menuPerformance: MenuPerformanceItem[]
  operations: OperationsSummary
  hourlyActivity: HourlyOrderActivity[]
  insights: BusinessInsight[]
}