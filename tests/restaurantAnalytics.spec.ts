
import { describe, expect, it } from 'vitest'

import type {
  RestaurantOrder,
  RestaurantOrderItem,
} from '../src/types/restaurantOrder'

import {
  isWithinAnalyticsRange,
  getFinalizedOrderTime,
  getAnalyticsPeriodRanges,
  calculateAnalyticsSummary,
  calculateAnalyticsComparison,
  calculateAnalyticsTrend,
  calculateMenuPerformance,
  calculateOperationsSummary,
  calculateHourlyOrderActivity,
  generateBusinessInsights,
} from '../src/utils/restaurantAnalytics'

const now = new Date(2026, 11, 19, 15, 0).getTime()

const minute = 60_000

const range = {
  start: new Date(2026, 11, 19).getTime(),
  end: now + 1,
}

// Reusable menu item fixtures

const biryani: RestaurantOrderItem = {
  id: 1,
  name: 'Chicken Biryani',
  photo: '',
  quantity: 2,
  unitPrice: 200,
}

const burger: RestaurantOrderItem = {
  id: 2,
  name: 'Chicken Burger',
  photo: '',
  quantity: 1,
  unitPrice: 100,
}

// Reusable restaurant order fixture

function createOrder(
  id: number,
  overrides: Partial<RestaurantOrder> = {},
): RestaurantOrder {
  return {
    id,
    customerName: 'Test Customer',
    items: [],
    dish: 'Test Dish',
    photo: '',
    amount: 0,
    quantity: 1,
    received: now - 60 * minute,
    status: 'New',
    ...overrides,
  }
}

function createOrders(): RestaurantOrder[] {
  return [
    createOrder(101, {
      status: 'Completed',
      amount: 500,
      items: [biryani, burger],
      received: now - 60 * minute,
      acceptedAt: now - 59 * minute,
      readyAt: now - 44 * minute,
      pickedUpAt: now - 41 * minute,
      completedAt: now - 30 * minute,
    }),

    createOrder(102, {
      status: 'Completed',
      amount: 400,
      items: [
        { ...biryani, quantity: 1 },
        { ...biryani, quantity: 1 },
      ],
      received: now - 50 * minute,
      acceptedAt: now - 47 * minute,
      readyAt: now - 26 * minute,
      pickedUpAt: now - 21 * minute,
      completedAt: now - 10 * minute,
    }),

    createOrder(103, {
      status: 'Declined',
      amount: 200,
      received: now - 40 * minute,
      closedAt: now - 39 * minute,
      items: [burger],
    }),

    createOrder(104, {
      status: 'Expired',
      amount: 500,
      received: now - 35 * minute,
      closedAt: now - 32 * minute,
    }),

    createOrder(105, {
      status: 'Preparing',
      amount: 350,
      received: now - 5 * minute,
      acceptedAt: now - 4 * minute,
    }),

    createOrder(106, {
      status: 'Completed',
      amount: 1000,
      received: now - 172_800_000,
      completedAt: now - 172_800_000,
    }),
  ]
}

// ==========================================
// Reporting periods
// ==========================================

describe('Analytics reporting periods', () => {
  it('calculates today and the equivalent previous period', () => {
    const result = getAnalyticsPeriodRanges('today', now)

    expect(result).toEqual({
      current: {
        start: new Date(2026, 11, 19).getTime(),
        end: now + 1,
      },
      previous: {
        start: new Date(2026, 11, 18).getTime(),
        end: new Date(2026, 11, 18, 15, 0).getTime() + 1,
      },
    })
  })

  it('calculates the last seven calendar days', () => {
    const result = getAnalyticsPeriodRanges('last7days', now)

    expect(result?.current.start).toBe(
      new Date(2026, 11, 13).getTime(),
    )

    expect(result?.previous.start).toBe(
      new Date(2026, 11, 6).getTime(),
    )
  })

  it('accepts a valid custom date range', () => {
    const result = getAnalyticsPeriodRanges('custom', now, {
      startDate: '2026-12-10',
      endDate: '2026-12-12',
    })

    expect(result?.current.start).toBe(
      new Date(2026, 11, 10).getTime(),
    )

    expect(result?.current.end).toBe(
      new Date(2026, 11, 13).getTime(),
    )
  })

  it('rejects reversed custom dates', () => {
    expect(
      getAnalyticsPeriodRanges('custom', now, {
        startDate: '2026-12-19',
        endDate: '2026-12-10',
      }),
    ).toBeNull()
  })

  it('rejects invalid calendar dates', () => {
    expect(
      getAnalyticsPeriodRanges('custom', now, {
        startDate: '2026-02-30',
        endDate: '2026-03-05',
      }),
    ).toBeNull()
  })

  it('rejects future reporting dates', () => {
    expect(
      getAnalyticsPeriodRanges('custom', now, {
        startDate: '2026-12-19',
        endDate: '2026-12-25',
      }),
    ).toBeNull()
  })

  it('handles date range boundaries correctly', () => {
    expect(
      isWithinAnalyticsRange(range.start, range),
    ).toBe(true)

    expect(
      isWithinAnalyticsRange(range.end, range),
    ).toBe(false)

    expect(
      isWithinAnalyticsRange(undefined, range),
    ).toBe(false)

    expect(
      isWithinAnalyticsRange(NaN, range),
    ).toBe(false)
  })
})

// ==========================================
// Sales summary
// ==========================================

describe('Sales analytics summary', () => {
  it('calculates sales using finalized orders in range', () => {
    expect(
      calculateAnalyticsSummary(createOrders(), range),
    ).toEqual({
      totalSales: 900,
      totalOrders: 4,
      completedOrders: 2,
      declinedOrders: 1,
      expiredOrders: 1,
      averageOrderValue: 450,
      completionRate: 50,
    })
  })

  it('returns zero metrics when no orders exist', () => {
    expect(
      calculateAnalyticsSummary([], range),
    ).toEqual({
      totalSales: 0,
      totalOrders: 0,
      completedOrders: 0,
      declinedOrders: 0,
      expiredOrders: 0,
      averageOrderValue: 0,
      completionRate: 0,
    })
  })

  it('uses closedAt when completedAt is unavailable', () => {
    const order = createOrder(107, {
      status: 'Completed',
      closedAt: now,
    })

    expect(getFinalizedOrderTime(order)).toBe(now)
  })

  it('excludes completed orders without final timestamps', () => {
    const order = createOrder(108, {
      status: 'Completed',
      amount: 500,
    })

    const result = calculateAnalyticsSummary([order], range)

    expect(result.totalSales).toBe(0)
    expect(result.completedOrders).toBe(0)
  })
})

// ==========================================
// Performance comparisons
// ==========================================

describe('Analytics comparisons', () => {
  it('calculates positive sales growth', () => {
    expect(
      calculateAnalyticsComparison(12000, 10000),
    ).toMatchObject({
      change: 20,
      direction: 'up',
    })
  })

  it('calculates declining sales', () => {
    expect(
      calculateAnalyticsComparison(8000, 10000),
    ).toMatchObject({
      change: -20,
      direction: 'down',
    })
  })

  it('recognizes unchanged performance', () => {
    expect(
      calculateAnalyticsComparison(500, 500),
    ).toMatchObject({
      change: 0,
      direction: 'unchanged',
    })
  })

  it('does not divide by zero', () => {
    expect(
      calculateAnalyticsComparison(500, 0).change,
    ).toBeNull()

    expect(
      calculateAnalyticsComparison(0, 0).change,
    ).toBe(0)
  })
})

// ==========================================
// Chart data
// ==========================================

describe('Analytics trend calculations', () => {
  it('keeps chart totals consistent with sales summary', () => {
    const orders = createOrders()

    const summary = calculateAnalyticsSummary(orders, range)

    const trend = calculateAnalyticsTrend(orders, range)

    expect(
      trend.reduce((sum, point) => sum + point.sales, 0),
    ).toBe(summary.totalSales)

    expect(
      trend.reduce((sum, point) => sum + point.orders, 0),
    ).toBe(summary.completedOrders)
  })

  it('returns no chart points for invalid ranges', () => {
    expect(
      calculateAnalyticsTrend([], {
        start: now,
        end: now - 1,
      }),
    ).toEqual([])
  })
})

// ==========================================
// Menu performance
// ==========================================

describe('Menu performance analytics', () => {
  it('aggregates completed menu item sales correctly', () => {
    const result = calculateMenuPerformance(
      createOrders(),
      range,
    )

    expect(result).toHaveLength(2)

    expect(result[0]).toMatchObject({
      name: 'Chicken Biryani',
      quantitySold: 4,
      totalRevenue: 800,
      orderCount: 2,
      revenueShare: 88.9,
    })

    expect(result[1]).toMatchObject({
      name: 'Chicken Burger',
      quantitySold: 1,
      totalRevenue: 100,
      orderCount: 1,
      revenueShare: 11.1,
    })
  })

  it('returns no menu results when no orders exist', () => {
    expect(
      calculateMenuPerformance([], range),
    ).toEqual([])
  })
})

// ==========================================
// Restaurant operations
// ==========================================

describe('Operations analytics', () => {
  it('calculates operational durations and outcomes', () => {
    expect(
      calculateOperationsSummary(createOrders(), range),
    ).toEqual({
      completedOrders: 2,
      declinedOrders: 1,
      expiredOrders: 1,
      completionRate: 50,

      averageAcceptanceMinutes: 2,
      averagePreparationMinutes: 18,
      averageHandoffMinutes: 4,

      acceptanceSampleCount: 2,
      preparationSampleCount: 2,
      handoffSampleCount: 2,
    })
  })

  it('returns null for unavailable duration samples', () => {
    const result = calculateOperationsSummary([], range)

    expect(result.averageAcceptanceMinutes).toBeNull()
    expect(result.averagePreparationMinutes).toBeNull()
    expect(result.averageHandoffMinutes).toBeNull()
  })

  it('ignores invalid negative duration samples', () => {
    const order = createOrder(109, {
      status: 'Completed',
      received: now - 5 * minute,
      acceptedAt: now - 6 * minute,
      completedAt: now,
    })

    const result = calculateOperationsSummary([order], range)

    expect(result.averageAcceptanceMinutes).toBeNull()
    expect(result.acceptanceSampleCount).toBe(0)
  })

  it('groups incoming orders into hourly activity', () => {
    const result = calculateHourlyOrderActivity(
      createOrders(),
      range,
    )

    expect(result).toHaveLength(24)

    expect(result[14]?.orders).toBe(5)

    expect(
      result.reduce((sum, point) => sum + point.orders, 0),
    ).toBe(5)
  })
})

// ==========================================
// Business insights
// ==========================================

describe('Business insights', () => {
  it('generates insights from actual analytics results', () => {
    const orders = createOrders()

    const summary = calculateAnalyticsSummary(orders, range)

    const previous = {
      ...summary,
      totalSales: 750,
    }

    const result = generateBusinessInsights(
      summary,
      previous,
      calculateMenuPerformance(orders, range),
      calculateOperationsSummary(orders, range),
      calculateHourlyOrderActivity(orders, range),
    )

    expect(result.map(item => item.id)).toEqual(
      expect.arrayContaining([
        'sales-growth',
        'top-menu-item',
        'peak-order-hour',
        'expired-orders',
        'declined-orders',
      ]),
    )

    expect(
      result.find(item => item.id === 'sales-growth')
        ?.description,
    ).toContain('20%')
  })

  it('returns a neutral insight for empty data', () => {
    const summary = calculateAnalyticsSummary([], range)

    const result = generateBusinessInsights(
      summary,
      summary,
      [],
      calculateOperationsSummary([], range),
      [],
    )

    expect(result).toHaveLength(1)
    expect(result[0]?.type).toBe('neutral')
  })
})

