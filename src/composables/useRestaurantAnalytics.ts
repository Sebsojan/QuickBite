import {
  computed,
  onMounted,
  onUnmounted,
  ref,
} from 'vue'

import { useRestaurantOrders } from '../stores/restaurantOrders'

import type {
  AnalyticsPeriod,
  AnalyticsTab,
  AnalyticsMetric,
  AnalyticsCustomRange,
} from '../types/restaurantAnalytics'

import {
  getAnalyticsPeriodRanges,
  calculateAnalyticsSummary,
  calculateAnalyticsComparison,
  calculateAnalyticsTrend,
  calculateMenuPerformance,
  calculateOperationsSummary,
  calculateHourlyOrderActivity,
  generateBusinessInsights,
} from '../utils/restaurantAnalytics'

function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function useRestaurantAnalytics() {
  const orderStore = useRestaurantOrders()

  const orders = computed(() => orderStore.orders)

  const now = ref(Date.now())

  const period = ref<AnalyticsPeriod>('today')
  const activeTab = ref<AnalyticsTab>('overview')
  const activeMetric = ref<AnalyticsMetric>('sales')

  const today = toDateInputValue(new Date())

  const customRange = ref<AnalyticsCustomRange>({
    startDate: today,
    endDate: today,
  })

  let timer: ReturnType<typeof setInterval> | undefined

  onMounted(() => {
    now.value = Date.now()

    timer = setInterval(() => {
      now.value = Date.now()
    }, 1000)
  })

  onUnmounted(() => {
    if (timer !== undefined) {
      clearInterval(timer)
    }
  })

  const ranges = computed(() =>
    getAnalyticsPeriodRanges(
      period.value,
      now.value,
      customRange.value,
    ),
  )

  const isValidRange = computed(() =>
    ranges.value !== null,
  )

  const summary = computed(() => {
    if (!ranges.value) return null

    return calculateAnalyticsSummary(
      orders.value,
      ranges.value.current,
    )
  })

  const previousSummary = computed(() => {
    if (!ranges.value) return null

    return calculateAnalyticsSummary(
      orders.value,
      ranges.value.previous,
    )
  })

  const comparisons = computed(() => {
    const current = summary.value
    const previous = previousSummary.value

    if (!current || !previous) return null

    return {
      sales: calculateAnalyticsComparison(
        current.totalSales,
        previous.totalSales,
      ),

      orders: calculateAnalyticsComparison(
        current.totalOrders,
        previous.totalOrders,
      ),

      completedOrders: calculateAnalyticsComparison(
        current.completedOrders,
        previous.completedOrders,
      ),

      averageOrderValue: calculateAnalyticsComparison(
        current.averageOrderValue,
        previous.averageOrderValue,
      ),

      completionRateChange:
        Math.round(
          (current.completionRate -
            previous.completionRate) * 10,
        ) / 10,
    }
  })

  const trend = computed(() => {
    if (!ranges.value) return []

    return calculateAnalyticsTrend(
      orders.value,
      ranges.value.current,
    )
  })

  const chartData = computed(() =>
    trend.value.map(point => ({
      label: point.label,
      value: point[activeMetric.value],
      start: point.start,
      end: point.end,
    })),
  )

  const menuPerformance = computed(() => {
    if (!ranges.value) return []

    return calculateMenuPerformance(
      orders.value,
      ranges.value.current,
    )
  })

  const operations = computed(() => {
    if (!ranges.value) return null

    return calculateOperationsSummary(
      orders.value,
      ranges.value.current,
    )
  })

  const hourlyActivity = computed(() => {
    if (!ranges.value) return []

    return calculateHourlyOrderActivity(
      orders.value,
      ranges.value.current,
    )
  })

  const insights = computed(() => {
    const current = summary.value
    const previous = previousSummary.value
    const performance = operations.value

    if (!current || !previous || !performance) {
      return []
    }

    return generateBusinessInsights(
      current,
      previous,
      menuPerformance.value,
      performance,
      hourlyActivity.value,
    )
  })

  const hasData = computed(() =>
    (summary.value?.totalOrders ?? 0) > 0,
  )

  function setPeriod(value: AnalyticsPeriod) {
    period.value = value
    now.value = Date.now()
  }

  function setCustomRange(
    startDate: string,
    endDate: string,
  ) {
    customRange.value = {
      startDate,
      endDate,
    }

    period.value = 'custom'
    now.value = Date.now()
  }

  return {
    orders,
    now,
    period,
    activeTab,
    activeMetric,
    customRange,
    ranges,
    isValidRange,
    summary,
    previousSummary,
    comparisons,
    trend,
    chartData,
    menuPerformance,
    operations,
    hourlyActivity,
    insights,
    hasData,
    setPeriod,
    setCustomRange,
  }
}
