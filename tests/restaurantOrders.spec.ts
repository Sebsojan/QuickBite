
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import {
  createPinia,
  disposePinia,
  setActivePinia,
} from 'pinia'

import {
  useRestaurantSession,
  restaurantDemoPassword,
} from '../src/stores/restaurantSession'

import {
  useRestaurantOrders,
  getOrderRemaining,
  getPreparationRemaining,
} from '../src/stores/restaurantOrders'

const now = new Date(2026, 11, 19, 12, 0).getTime()

const minute = 60_000

let pinia: ReturnType<typeof createPinia>

let session: ReturnType<typeof useRestaurantSession>

let orders: ReturnType<typeof useRestaurantOrders>

// Create an isolated store for each test.

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(now)

  pinia = createPinia()
  setActivePinia(pinia)

  session = useRestaurantSession()

  expect(
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    ),
  ).toBe('dashboard')

  orders = useRestaurantOrders()
})

afterEach(() => {
  disposePinia(pinia)
  vi.useRealTimers()
})

// ==========================================
// Initial order state
// ==========================================

describe('Restaurant order initialization', () => {
  it('loads simulated restaurant orders', () => {
    expect(orders.orders).toHaveLength(37)

    expect(orders.newOrderCount).toBe(2)

    expect(orders.activeOrders).toHaveLength(5)

    expect(orders.completedOrders).toHaveLength(32)

    expect(orders.historyOrders).toHaveLength(32)
  })

  it('finds orders by their identifiers', () => {
    expect(orders.findOrder(1045)?.status).toBe('New')

    expect(orders.findOrder(999999)).toBeUndefined()
  })
})

// ==========================================
// Order acceptance
// ==========================================

describe('Restaurant order acceptance', () => {
  it('accepts a new order and creates a kitchen ticket', () => {
    expect(orders.acceptOrder(1045, 15)).toBe(true)

    const order = orders.findOrder(1045)

    expect(order?.status).toBe('Preparing')
    expect(order?.prep).toBe(15)
    expect(order?.acceptedAt).toBe(now)

    expect(order?.ticket).toMatchObject({
      id: 'KOT-1045',
      orderId: 1045,
      restaurantName: 'Clover Kitchen',
      preparationMinutes: 15,
      printCount: 1,
    })

    expect(orders.newOrderCount).toBe(1)
  })

  it('rejects invalid preparation times', () => {
    expect(orders.acceptOrder(1045, 7)).toBe(false)

    expect(orders.findOrder(1045)?.status).toBe('New')

    expect(orders.findOrder(1045)?.ticket).toBeUndefined()
  })

  it('prevents accepting the same order twice', () => {
    expect(orders.acceptOrder(1045, 15)).toBe(true)

    expect(orders.acceptOrder(1045, 20)).toBe(false)

    expect(orders.findOrder(1045)?.prep).toBe(15)
  })
})

// ==========================================
// Order rejection
// ==========================================

describe('Restaurant order decline workflow', () => {
  it('declines an order with a valid reason', () => {
    expect(
      orders.declineOrder(1045, 'Item unavailable'),
    ).toBe(true)

    expect(orders.findOrder(1045)).toMatchObject({
      status: 'Declined',
      declineReason: 'Item unavailable',
      closedAt: now,
    })

    expect(orders.newOrderCount).toBe(1)

    expect(
      orders.historyOrders.some(
        order => order.id === 1045,
      ),
    ).toBe(true)
  })

  it('rejects an empty decline reason', () => {
    expect(orders.declineOrder(1045, '   ')).toBe(false)

    expect(orders.findOrder(1045)?.status).toBe('New')
  })
})

// ==========================================
// Countdown and expiration
// ==========================================

describe('Order response countdown', () => {
  it('calculates the remaining response time', () => {
    const order = orders.findOrder(1045)!

    expect(getOrderRemaining(order, now)).toBe(138)

    expect(
      getOrderRemaining(order, now + 138_000),
    ).toBe(0)

    expect(
      getOrderRemaining(order, now + 200_000),
    ).toBe(0)
  })

  it('automatically marks timed-out orders as expired', () => {
    vi.setSystemTime(now + 138_000)

    const expired = orders.expireNewOrders()

    expect(expired).toHaveLength(2)

    expect(expired).toEqual(
      expect.arrayContaining([1044, 1045]),
    )

    expect(orders.findOrder(1045)).toMatchObject({
      status: 'Expired',
      declineReason: 'Response time expired',
      closedAt: now + 138_000,
    })

    expect(orders.newOrderCount).toBe(0)
  })

  it('prevents accepting expired orders', () => {
    vi.setSystemTime(now + 138_000)

    expect(orders.acceptOrder(1045, 15)).toBe(false)

    expect(orders.findOrder(1045)?.status).toBe('Expired')
  })
})

// ==========================================
// Kitchen preparation
// ==========================================

describe('Kitchen preparation workflow', () => {
  it('calculates the remaining preparation time', () => {
    orders.acceptOrder(1045, 15)

    const order = orders.findOrder(1045)!

    expect(getPreparationRemaining(order, now)).toBe(900)

    expect(
      getPreparationRemaining(order, now + 5 * minute),
    ).toBe(600)

    expect(
      getPreparationRemaining(order, now + 15 * minute),
    ).toBe(0)
  })

  it('marks a preparing order as ready', () => {
    orders.acceptOrder(1045, 15)

    vi.setSystemTime(now + 15 * minute)

    expect(orders.markReady(1045)).toBe(true)

    expect(orders.findOrder(1045)).toMatchObject({
      status: 'Ready',
      readyAt: now + 15 * minute,
    })
  })

  it('prevents skipping the preparation stage', () => {
    expect(orders.markReady(1045)).toBe(false)

    expect(orders.findOrder(1045)?.status).toBe('New')
  })
})

// ==========================================
// Rider handoff and delivery
// ==========================================

describe('Rider handoff and order completion', () => {
  it('completes the entire order lifecycle', () => {
    const initialRevenue = orders.revenue

    const orderAmount = orders.findOrder(1045)!.amount

    expect(orders.acceptOrder(1045, 15)).toBe(true)

    vi.setSystemTime(now + 15 * minute)

    expect(orders.markReady(1045)).toBe(true)

    vi.setSystemTime(now + 18 * minute)

    expect(orders.simulatePickup(1045)).toBe(true)

    expect(orders.findOrder(1045)).toMatchObject({
      status: 'With rider',
      riderName: 'Demo rider',
      pickedUpAt: now + 18 * minute,
    })

    vi.setSystemTime(now + 30 * minute)

    expect(orders.simulateCompletion(1045)).toBe(true)

    expect(orders.findOrder(1045)).toMatchObject({
      status: 'Completed',
      completedAt: now + 30 * minute,
    })

    expect(orders.completedOrders).toHaveLength(33)

    expect(orders.revenue).toBe(
      initialRevenue + orderAmount,
    )

    expect(
      orders.activeOrders.some(
        order => order.id === 1045,
      ),
    ).toBe(false)
  })

  it('prevents invalid delivery status transitions', () => {
    expect(orders.simulatePickup(1045)).toBe(false)

    expect(orders.simulateCompletion(1045)).toBe(false)

    expect(orders.findOrder(1045)?.status).toBe('New')
  })
})

// ==========================================
// Kitchen order tickets
// ==========================================

describe('Kitchen order ticket management', () => {
  it('reprints a valid kitchen ticket', () => {
    orders.acceptOrder(1045, 15)

    vi.setSystemTime(now + minute)

    expect(orders.reprintTicket(1045)).toBe(true)

    expect(orders.findOrder(1045)?.ticket).toMatchObject({
      printCount: 2,
      lastPrintedAt: now + minute,
    })
  })

  it('prevents reprinting unavailable or completed tickets', () => {
    expect(orders.reprintTicket(1045)).toBe(false)

    expect(orders.reprintTicket(1040)).toBe(false)
  })
})

// ==========================================
// Incoming orders and availability
// ==========================================

describe('Restaurant availability and incoming orders', () => {
  it('does not receive simulated orders when closed', () => {
    expect(session.acceptingOrders).toBe(false)

    expect(orders.simulateIncomingOrder()).toBe(false)

    expect(orders.orders).toHaveLength(37)
  })

  it('receives a new order when the restaurant is open', () => {
    expect(session.setAcceptingOrders(true)).toBe(true)

    expect(orders.simulateIncomingOrder()).toBe(true)

    expect(orders.orders).toHaveLength(38)

    expect(orders.newOrderCount).toBe(3)

    expect(orders.findOrder(1046)).toMatchObject({
      status: 'New',
      received: now,
    })
  })

  it('generates unique incoming order identifiers', () => {
    session.setAcceptingOrders(true)

    orders.simulateIncomingOrder()
    orders.simulateIncomingOrder()

    expect(orders.findOrder(1046)).toBeDefined()

    expect(orders.findOrder(1047)).toBeDefined()

    const ids = orders.orders.map(order => order.id)

    expect(new Set(ids).size).toBe(ids.length)
  })
})

// ==========================================
// Account isolation
// ==========================================

describe('Restaurant order account isolation', () => {
  it('keeps order data separate between restaurant accounts', () => {
    expect(orders.acceptOrder(1045, 15)).toBe(true)

    session.signOut()

    expect(orders.orders).toHaveLength(0)

    expect(
      session.signIn(
        'setup@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('profile')

    expect(orders.orders).toHaveLength(0)

    expect(
      session.signIn(
        'ready@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('dashboard')

    expect(orders.findOrder(1045)?.status).toBe('Preparing')
  })
})
