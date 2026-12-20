
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import {
  createApp,
  h,
  nextTick,
  type App,
} from 'vue'

import {
  createPinia,
  disposePinia,
} from 'pinia'

import {
  createRouter,
  createMemoryHistory,
  RouterView,
} from 'vue-router'

import RestaurantDashboardView from
  '../src/views/restaurant/RestaurantDashboardView.vue'

import {
  useRestaurantSession,
  restaurantDemoPassword,
} from '../src/stores/restaurantSession'

import {
  useRestaurantOrders,
} from '../src/stores/restaurantOrders'

const now = new Date(2026, 11, 19, 12, 0).getTime()

let app: App

let container: HTMLDivElement

let pinia: ReturnType<typeof createPinia>

let router: ReturnType<typeof createRouter>

let session: ReturnType<typeof useRestaurantSession>

let orders: ReturnType<typeof useRestaurantOrders>

beforeEach(async () => {
  vi.useFakeTimers()

  vi.setSystemTime(now)

  localStorage.clear()

  pinia = createPinia()

  session = useRestaurantSession(pinia)

  session.signIn(
    'ready@example.com',
    restaurantDemoPassword,
  )

  orders = useRestaurantOrders(pinia)

  router = createRouter({
    history: createMemoryHistory(),

    routes: [
      {
        path: '/restaurant/dashboard',
        name: 'restaurant-dashboard',
        component: RestaurantDashboardView,
      },
      {
        path: '/restaurant/login',
        name: 'restaurant-login',
        component: {
          render: () => h('div', 'Restaurant Login'),
        },
      },
      {
        path: '/restaurant/profile',
        name: 'restaurant-profile',
        component: {
          render: () => h('div', 'Restaurant Profile'),
        },
      },
    ],
  })

  await router.push('/restaurant/dashboard')

  await router.isReady()

  container = document.createElement('div')

  document.body.appendChild(container)

  app = createApp({
    render: () => h(RouterView),
  })

  app.use(pinia)
  app.use(router)

  app.mount(container)

  await nextTick()
})

afterEach(() => {
  app?.unmount()

  container?.remove()

  if (pinia) {
    disposePinia(pinia)
  }

  localStorage.clear()

  vi.clearAllTimers()
  vi.useRealTimers()
})

// Click an element using its selector.

async function click(selector: string) {
  const element =
    container.querySelector<HTMLElement>(selector)

  expect(element).not.toBeNull()

  element!.click()

  await nextTick()
}

// Locate a button using its visible text.

async function clickButton(
  selector: string,
  text: string,
) {
  const buttons = Array.from(
    container.querySelectorAll<HTMLButtonElement>(
      selector,
    ),
  )

  const button = buttons.find(
    item => item.textContent?.trim() === text,
  )

  expect(button).toBeDefined()

  button!.click()

  await nextTick()
}

// Navigate with actual dashboard sidebar buttons.

async function navigate(page: string) {
  const buttons = Array.from(
    container.querySelectorAll<HTMLButtonElement>(
      '.nav-item',
    ),
  )

  const button = buttons.find(
    item => item.getAttribute('aria-label') === page,
  )

  expect(
    button,
    `Expected navigation: "${page}". Available: ${
      buttons
        .map(item => item.getAttribute('aria-label'))
        .join(', ')
    }`,
  ).toBeDefined()

  button!.click()

  await vi.waitFor(() => {
    expect(
      container.querySelector('h1')?.textContent?.trim(),
    ).toBe(page)
  })

  await nextTick()
}

// Change the analytics reporting period.

async function changePeriod(value: string) {
  const select =
    container.querySelector<HTMLSelectElement>(
      'select[aria-label="Reporting period"]',
    )

  expect(select).not.toBeNull()

  select!.value = value

  select!.dispatchEvent(
    new Event('change', {
      bubbles: true,
    }),
  )

  await nextTick()
}

// Read an analytics KPI using its label.

function getKpi(label: string) {
  const cards = Array.from(
    container.querySelectorAll('.ra-kpi'),
  )

  const card = cards.find(
    item =>
      item.querySelector('.ra-kpi-heading span')
        ?.textContent?.trim() === label,
  )

  expect(card).toBeDefined()

  return card
    ?.querySelector('.ra-kpi-value')
    ?.textContent?.trim()
}

// ==========================================
// Dashboard overview
// ==========================================

describe('Restaurant dashboard overview', () => {
  it('renders the restaurant and accurate overview metrics', () => {
    expect(container.querySelector('h1')?.textContent).toBe(
      'Overview',
    )

    expect(container.textContent).toContain(
      'Clover Kitchen',
    )

    expect(
      container.querySelector('.done .metric')
        ?.textContent?.trim(),
    ).toBe('32')

    expect(
      container.querySelector('.sales-total')
        ?.textContent?.trim(),
    ).toBe('₹8,420')
  })

  it('changes restaurant availability using the dashboard switch', async () => {
    const selector =
      'button[aria-label="Accept new orders"]'

    expect(
      container.querySelector(selector)
        ?.getAttribute('aria-checked'),
    ).toBe('false')

    await click(selector)

    expect(session.acceptingOrders).toBe(true)

    expect(
      container.querySelector(selector)
        ?.getAttribute('aria-checked'),
    ).toBe('true')

    await click(selector)

    expect(session.acceptingOrders).toBe(false)
  })

  it('navigates to the Orders page using the sidebar', async () => {
    await navigate('Orders')

    expect(router.currentRoute.value.query.page).toBe(
      'Orders',
    )

    expect(
      container.querySelector(
        '.nav-item[aria-label="Orders"]',
      )?.getAttribute('aria-current'),
    ).toBe('page')
  })
})

// ==========================================
// Incoming order interactions
// ==========================================

describe('Dashboard order interactions', () => {
  it('reviews and accepts the oldest pending order', async () => {
    await click('.review')

    expect(
      container.querySelector(
        '[role="dialog"] h2',
      )?.textContent,
    ).toContain('QB1044')

    await clickButton(
      '.prep-option strong',
      '20',
    )

    await clickButton(
      '.order-actions button',
      'Accept order',
    )

    expect(orders.findOrder(1044)).toMatchObject({
      status: 'Preparing',
      prep: 20,
    })

    expect(orders.findOrder(1044)?.ticket).toBeDefined()

    expect(orders.newOrderCount).toBe(1)
  })

  it('declines an order using the confirmation interface', async () => {
    await click('.review')

    await clickButton(
      '.order-actions button',
      'Decline order',
    )

    const select =
      container.querySelector<HTMLSelectElement>(
        '.order-control select',
      )

    expect(select).not.toBeNull()

    select!.value = 'Kitchen at full capacity'

    select!.dispatchEvent(
      new Event('change', {
        bubbles: true,
      }),
    )

    await nextTick()

    await click('.decline-confirm')

    expect(orders.findOrder(1044)).toMatchObject({
      status: 'Declined',
      declineReason: 'Kitchen at full capacity',
    })
  })

  it('opens the incoming order notification panel', async () => {
    await click(
      'button[aria-label="Order notifications"]',
    )

    const dialog = container.querySelector(
      '[role="dialog"]',
    )

    expect(dialog?.textContent).toContain(
      'New order #QB1045',
    )

    expect(dialog?.textContent).toContain(
      'New order #QB1044',
    )

    expect(
      dialog?.querySelectorAll('.notification'),
    ).toHaveLength(2)
  })

  it('automatically opens a newly received order', async () => {
    await click(
      'button[aria-label="Accept new orders"]',
    )

    expect(orders.simulateIncomingOrder()).toBe(true)

    await nextTick()

    await vi.waitFor(() => {
      expect(
        container.querySelector('[role="dialog"] h2')
          ?.textContent,
      ).toContain('QB1046')
    })

    expect(orders.findOrder(1046)?.status).toBe('New')
  })
})

// ==========================================
// Sales and analytics interface
// ==========================================

describe('Dashboard analytics interactions', () => {
  it('keeps overview and detailed analytics sales consistent', async () => {
    const overviewSales =
      container.querySelector('.sales-total')
        ?.textContent?.trim()

    await navigate('Sales & Analytics')

    expect(getKpi('Total sales')).toBe(overviewSales)

    expect(getKpi('Completed orders')).toBe('32')

    expect(getKpi('Average order value')).toBe('₹263.13')

    expect(getKpi('Completion rate')).toBe('100%')
  })

  it('switches chart metrics and displays a selected value', async () => {
    await navigate('Sales & Analytics')

    await clickButton(
      '.ra-metric-buttons button',
      'Completed orders',
    )

    const active = container.querySelector(
      '.ra-metric-buttons button[aria-pressed="true"]',
    )

    expect(active?.textContent?.trim()).toBe(
      'Completed orders',
    )

    const bar =
      container.querySelector<HTMLButtonElement>(
        '.ra-trend .ra-bar-button',
      )

    expect(bar).not.toBeNull()

    const label = bar!.getAttribute('aria-label')!

    const expectedValue = label.split(': ').at(-1)

    bar!.click()

    await nextTick()

    expect(
      container.querySelector('.ra-chart-reading strong')
        ?.textContent?.trim(),
    ).toBe(expectedValue)
  })

  it('switches between menu performance and operations', async () => {
    await navigate('Sales & Analytics')

    await clickButton(
      '.ra-tabs button',
      'Menu Performance',
    )

    expect(container.textContent).toContain(
      'Menu item performance',
    )

    expect(
      container.querySelectorAll('.ra-menu-row'),
    ).toHaveLength(6)

    expect(getKpi('Items sold')).toBe('32')

    await clickButton(
      '.ra-tabs button',
      'Operations',
    )

    expect(container.textContent).toContain(
      'Order outcomes',
    )

    expect(container.textContent).toContain(
      'Hourly order activity',
    )
  })

  it('validates custom reporting date ranges', async () => {
    await navigate('Sales & Analytics')

    await changePeriod('custom')

    const dates = Array.from(
      container.querySelectorAll<HTMLInputElement>(
        '.ra-custom-dates input[type="date"]',
      ),
    )

    expect(dates).toHaveLength(2)

    dates[0]!.value = '2026-12-20'

    dates[0]!.dispatchEvent(
      new Event('input', {
        bubbles: true,
      }),
    )

    await nextTick()

    expect(
      container.querySelector('.ra-empty[role="alert"]')
        ?.textContent,
    ).toContain('Select a valid start and end date')
  })

  it('displays an empty state when no completed orders exist', async () => {
    await navigate('Sales & Analytics')

    await changePeriod('yesterday')

    expect(getKpi('Total sales')).toBe('₹0')

    expect(getKpi('Completed orders')).toBe('0')

    expect(getKpi('Average order value')).toBe('N/A')

    expect(container.textContent).toContain(
      'No completed orders yet',
    )
  })
})
