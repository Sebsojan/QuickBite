import type {
  RestaurantOrder,
} from '../types/restaurantOrder'

import type {
  AnalyticsSummary,
  AnalyticsDateRange,
  AnalyticsComparison,
  AnalyticsPeriod,
  AnalyticsPeriodRanges,
  AnalyticsCustomRange,
  AnalyticsTrendPoint,
} from '../types/restaurantAnalytics'


// Round decimal values

function round(value: number, decimals = 2): number {
  const multiplier = 10 ** decimals

  return Math.round(value * multiplier) / multiplier
}


// Check whether a timestamp belongs to a selected period

export function isWithinAnalyticsRange(
  timestamp: number | undefined,
  range: AnalyticsDateRange,
): boolean {
  return (
    typeof timestamp === 'number' &&
    Number.isFinite(timestamp) &&
    timestamp >= range.start &&
    timestamp < range.end
  )
}


// Check whether an order has reached its final status

export function isFinalizedOrder(
  order: RestaurantOrder,
): boolean {
  return (
    order.status === 'Completed' ||
    order.status === 'Declined' ||
    order.status === 'Expired'
  )
}


// Get the time at which an order was finalized

export function getFinalizedOrderTime(
  order: RestaurantOrder,
): number | undefined {
  if (order.status === 'Completed') {
    return order.completedAt ?? order.closedAt
  }

  if (
    order.status === 'Declined' ||
    order.status === 'Expired'
  ) {
    return order.closedAt
  }

  return undefined
}


// Get orders finalized within the selected period

export function getFinalizedOrdersInRange(
  orders: readonly RestaurantOrder[],
  range: AnalyticsDateRange,
): RestaurantOrder[] {
  return orders.filter(order =>
    isFinalizedOrder(order) &&
    isWithinAnalyticsRange(
      getFinalizedOrderTime(order),
      range,
    ),
  )
}


// Calculate the main dashboard statistics

export function calculateAnalyticsSummary(
  orders: readonly RestaurantOrder[],
  range: AnalyticsDateRange,
): AnalyticsSummary {
  const finalizedOrders =
    getFinalizedOrdersInRange(orders, range)

  const completedOrders = finalizedOrders.filter(
    order => order.status === 'Completed',
  )

  const declinedOrders = finalizedOrders.filter(
    order => order.status === 'Declined',
  ).length

  const expiredOrders = finalizedOrders.filter(
    order => order.status === 'Expired',
  ).length

  const totalSales = round(
    completedOrders.reduce(
      (total, order) => total + order.amount,
      0,
    ),
  )

  const totalOrders = finalizedOrders.length

  const averageOrderValue = completedOrders.length
    ? round(totalSales / completedOrders.length)
    : 0

  const completionRate = totalOrders
    ? round(
        (completedOrders.length / totalOrders) * 100,
        1,
      )
    : 0

  return {
    totalSales,
    totalOrders,
    completedOrders: completedOrders.length,
    declinedOrders,
    expiredOrders,
    averageOrderValue,
    completionRate,
  }
}


// Compare performance with the previous period

export function calculateAnalyticsComparison(
  current: number,
  previous: number,
): AnalyticsComparison {
  const direction =
    current > previous
      ? 'up'
      : current < previous
        ? 'down'
        : 'unchanged'

  const change =
    previous === 0
      ? current === 0
        ? 0
        : null
      : round(
          ((current - previous) / previous) * 100,
          1,
        )

  return {
    current,
    previous,
    change,
    direction,
  }
}
// ============================================
// Analytics date range calculations
// ============================================


// Get the beginning of a local calendar day

function startOfDay(timestamp: number): Date {
  const date = new Date(timestamp)

  date.setHours(0, 0, 0, 0)

  return date
}


// Add or subtract calendar days

function addCalendarDays(
  date: Date,
  days: number,
): Date {
  const result = new Date(date)

  result.setDate(result.getDate() + days)

  return result
}


// Count calendar days without daylight-saving errors

function calendarDayNumber(date: Date): number {
  return Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ) / 86400000
}


// Safely convert a date input into a local date

function parseLocalDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null
  }

  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8, 10))

  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}


// Calculate current and previous report periods

export function getAnalyticsPeriodRanges(
  period: AnalyticsPeriod,
  now = Date.now(),
  customRange?: AnalyticsCustomRange,
): AnalyticsPeriodRanges | null {
  if (!Number.isFinite(now)) {
    return null
  }

  const today = startOfDay(now)
  const tomorrow = addCalendarDays(today, 1)

  let start: Date
  let calendarEnd: Date

  switch (period) {
    case 'today':
      start = today
      calendarEnd = tomorrow
      break

    case 'yesterday':
      start = addCalendarDays(today, -1)
      calendarEnd = today
      break

    case 'last7days':
      start = addCalendarDays(today, -6)
      calendarEnd = tomorrow
      break

    case 'last30days':
      start = addCalendarDays(today, -29)
      calendarEnd = tomorrow
      break

    case 'thisMonth':
      start = new Date(
        today.getFullYear(),
        today.getMonth(),
        1,
      )

      calendarEnd = tomorrow
      break

    case 'custom': {
      if (!customRange) return null

      const customStart = parseLocalDate(
        customRange.startDate,
      )

      const customEnd = parseLocalDate(
        customRange.endDate,
      )

      if (!customStart || !customEnd) {
        return null
      }

      if (
        customStart.getTime() > customEnd.getTime() ||
        customEnd.getTime() > today.getTime()
      ) {
        return null
      }

      start = customStart
      calendarEnd = addCalendarDays(customEnd, 1)

      break
    }

    default:
      return null
  }

  const dayCount =
    calendarDayNumber(calendarEnd) -
    calendarDayNumber(start)

  // Do not include future timestamps

  const currentEnd = Math.min(
    calendarEnd.getTime(),
    now + 1,
  )

  const previousStart = addCalendarDays(
    start,
    -dayCount,
  )

  // Compare partially completed periods fairly

  const previousEnd = addCalendarDays(
    new Date(currentEnd),
    -dayCount,
  )

  return {
    current: {
      start: start.getTime(),
      end: currentEnd,
    },

    previous: {
      start: previousStart.getTime(),
      end: previousEnd.getTime(),
    },
  }
}
// ============================================
// Analytics trend calculations
// ============================================


export function calculateAnalyticsTrend(
  orders: readonly RestaurantOrder[],
  range: AnalyticsDateRange,
): AnalyticsTrendPoint[] {
  if (
    !Number.isFinite(range.start) ||
    !Number.isFinite(range.end) ||
    range.end <= range.start
  ) {
    return []
  }

  const firstDay = new Date(range.start)
  const lastDay = new Date(range.end - 1)

  const numberOfDays =
    calendarDayNumber(lastDay) -
    calendarDayNumber(firstDay) +
    1

  // Single-day reports use two-hour intervals.
  // Longer reports use calendar-day intervals.

  const hourlyMode = numberOfDays === 1

  const daysPerBucket = Math.max(
    1,
    Math.ceil(numberOfDays / 31),
  )

  const timeFormatter = new Intl.DateTimeFormat(
    'en-IN',
    {
      hour: 'numeric',
      minute: '2-digit',
    },
  )

  const dateFormatter = new Intl.DateTimeFormat(
    'en-IN',
    {
      day: 'numeric',
      month: 'short',
    },
  )

  const points: AnalyticsTrendPoint[] = []

  let cursor = range.start

  while (cursor < range.end) {
    const bucketStart = cursor

    const nextBoundary = hourlyMode
      ? bucketStart + 2 * 60 * 60 * 1000
      : addCalendarDays(
          new Date(bucketStart),
          daysPerBucket,
        ).getTime()

    const bucketEnd = Math.min(
      nextBoundary,
      range.end,
    )

    const summary = calculateAnalyticsSummary(
      orders,
      {
        start: bucketStart,
        end: bucketEnd,
      },
    )

    let label: string

    if (hourlyMode) {
      label = timeFormatter.format(bucketStart)
    } else if (daysPerBucket === 1) {
      label = dateFormatter.format(bucketStart)
    } else {
      label =
        `${dateFormatter.format(bucketStart)} – ` +
        `${dateFormatter.format(bucketEnd - 1)}`
    }

    points.push({
      label,
      start: bucketStart,
      end: bucketEnd,
      sales: summary.totalSales,
      orders: summary.completedOrders,
      averageOrderValue: summary.averageOrderValue,
    })

    cursor = bucketEnd
  }

  return points
}
// Calculate menu item performance from completed orders.

export function calculateMenuPerformance(
  orders: readonly RestaurantOrder[],
  range: AnalyticsDateRange,
): import('../types/restaurantAnalytics').MenuPerformanceItem[] {
  type PerformanceItem =
    import('../types/restaurantAnalytics').MenuPerformanceItem

  const completedOrders =
    getFinalizedOrdersInRange(orders, range).filter(
      order => order.status === 'Completed',
    )

  const items = new Map<number, PerformanceItem>()

  for (const order of completedOrders) {
    const countedItems = new Set<number>()

    for (const item of order.items) {
      let performance = items.get(item.id)

      if (!performance) {
        performance = {
          id: item.id,
          name: item.name,
          photo: item.photo,
          quantitySold: 0,
          totalRevenue: 0,
          orderCount: 0,
          revenueShare: 0,
        }

        items.set(item.id, performance)
      }

      performance.quantitySold += item.quantity

      performance.totalRevenue +=
        item.quantity * item.unitPrice

      if (!countedItems.has(item.id)) {
        performance.orderCount += 1
        countedItems.add(item.id)
      }
    }
  }

  const totalRevenue = Array.from(items.values()).reduce(
    (total, item) => total + item.totalRevenue,
    0,
  )

  return Array.from(items.values())
    .map(item => ({
      ...item,

      totalRevenue:
        Math.round(item.totalRevenue * 100) / 100,

      revenueShare:
        totalRevenue > 0
          ? Math.round(
              (item.totalRevenue / totalRevenue) * 1000,
            ) / 10
          : 0,
    }))
    .sort(
      (a, b) =>
        b.totalRevenue - a.totalRevenue ||
        b.quantitySold - a.quantitySold ||
        a.id - b.id,
    )
}

export function calculateOperationsSummary(
  orders: readonly RestaurantOrder[],
  range: AnalyticsDateRange,
): import('../types/restaurantAnalytics').OperationsSummary {
  const finalizedOrders =
    getFinalizedOrdersInRange(orders, range)

  const summary = calculateAnalyticsSummary(
    orders,
    range,
  )

  const acceptanceTimes: number[] = []
  const preparationTimes: number[] = []
  const handoffTimes: number[] = []

  function addDuration(
    samples: number[],
    start: number | undefined,
    end: number | undefined,
  ) {
    if (
      typeof start !== 'number' ||
      typeof end !== 'number' ||
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end < start
    ) {
      return
    }

    samples.push((end - start) / 60000)
  }

  function average(samples: number[]): number | null {
    if (samples.length === 0) return null

    const total = samples.reduce(
      (sum, value) => sum + value,
      0,
    )

    return Math.round(
      (total / samples.length) * 10,
    ) / 10
  }

  for (const order of finalizedOrders) {
    addDuration(
      acceptanceTimes,
      order.received,
      order.acceptedAt,
    )

    addDuration(
      preparationTimes,
      order.acceptedAt,
      order.readyAt,
    )

    addDuration(
      handoffTimes,
      order.readyAt,
      order.pickedUpAt,
    )
  }

  return {
    completedOrders: summary.completedOrders,
    declinedOrders: summary.declinedOrders,
    expiredOrders: summary.expiredOrders,
    completionRate: summary.completionRate,

    averageAcceptanceMinutes:
      average(acceptanceTimes),

    averagePreparationMinutes:
      average(preparationTimes),

    averageHandoffMinutes:
      average(handoffTimes),

    acceptanceSampleCount:
      acceptanceTimes.length,

    preparationSampleCount:
      preparationTimes.length,

    handoffSampleCount:
      handoffTimes.length,
  }
}


export function calculateHourlyOrderActivity(
  orders: readonly RestaurantOrder[],
  range: AnalyticsDateRange,
): import('../types/restaurantAnalytics').HourlyOrderActivity[] {
  const formatter = new Intl.DateTimeFormat(
    'en-IN',
    { hour: 'numeric', hour12: true },
  )

  const activity = Array.from(
    { length: 24 },
    (_, hour) => ({
      hour,
      label: formatter.format(
        new Date(2026, 0, 1, hour),
      ),
      orders: 0,
    }),
  )

  for (const order of orders) {
    if (
      !isWithinAnalyticsRange(
        order.received,
        range,
      )
    ) {
      continue
    }

    const hour = new Date(order.received).getHours()

    const bucket = activity[hour]

    if (bucket) {
      bucket.orders += 1
    }
  }

  return activity
}
