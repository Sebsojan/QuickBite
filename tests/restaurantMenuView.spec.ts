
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
  nextTick,
  type App,
} from 'vue'

import {
  createPinia,
  disposePinia,
} from 'pinia'

import RestaurantMenuManagement from
  '../src/components/restaurant/RestaurantMenuManagement.vue'

import {
  useRestaurantSession,
  restaurantDemoPassword,
} from '../src/stores/restaurantSession'

import {
  useRestaurantMenu,
} from '../src/stores/restaurantMenu'

import {
  clearNotifications,
} from '../src/utils/notifications'

const now = new Date(2026, 11, 19, 12, 0).getTime()

let app: App

let container: HTMLDivElement

let pinia: ReturnType<typeof createPinia>

let menu: ReturnType<typeof useRestaurantMenu>

beforeEach(async () => {
  vi.useFakeTimers()

  vi.setSystemTime(now)

  localStorage.clear()

  pinia = createPinia()

  const session = useRestaurantSession(pinia)

  session.signIn(
    'ready@example.com',
    restaurantDemoPassword,
  )

  menu = useRestaurantMenu(pinia)

  container = document.createElement('div')

  document.body.appendChild(container)

  app = createApp(
    RestaurantMenuManagement,
    { now },
  )

  app.use(pinia)

  app.mount(container)

  await nextTick()
})

afterEach(() => {
  app?.unmount()

  container?.remove()

  clearNotifications()

  disposePinia(pinia)

  localStorage.clear()

  vi.clearAllTimers()
  vi.useRealTimers()
})

// Menu dialogs use Vue Teleport, so search the document
// rather than only the component's root container.

async function click(selector: string) {
  const element =
    document.querySelector<HTMLElement>(selector)

  expect(element).not.toBeNull()

  element!.click()

  await nextTick()
}

async function clickByText(
  selector: string,
  label: string,
) {
  const elements = Array.from(
    document.querySelectorAll<HTMLElement>(selector),
  )

  const element = elements.find(
    item => item.textContent?.trim() === label,
  )

  expect(element).toBeDefined()

  element!.click()

  await nextTick()
}

async function setInput(
  selector: string,
  value: string,
) {
  const input =
    document.querySelector<HTMLInputElement>(selector)

  expect(input).not.toBeNull()

  input!.value = value

  input!.dispatchEvent(
    new Event('input', {
      bubbles: true,
    }),
  )

  await nextTick()
}

async function setSelect(
  selector: string,
  value: string,
) {
  const select =
    document.querySelector<HTMLSelectElement>(selector)

  expect(select).not.toBeNull()

  select!.value = value

  select!.dispatchEvent(
    new Event('change', {
      bubbles: true,
    }),
  )

  await nextTick()
}

function menuCards() {
  return Array.from(
    container.querySelectorAll('.menu-item-card'),
  )
}

// ==========================================
// Menu display and filtering
// ==========================================

describe('Restaurant menu interface', () => {
  it('renders all six default menu items', () => {
    expect(menuCards()).toHaveLength(6)

    expect(container.textContent).toContain(
      'Classic Chicken Burger',
    )

    expect(container.textContent).toContain(
      'Chicken Biryani',
    )
  })

  it('filters menu items using the search field', async () => {
    await setInput(
      'input[aria-label="Search menu items"]',
      'Biryani',
    )

    expect(menuCards()).toHaveLength(1)

    expect(menuCards()[0]?.textContent).toContain(
      'Chicken Biryani',
    )
  })

  it('displays an empty search state and restores cleared filters', async () => {
    await setInput(
      'input[aria-label="Search menu items"]',
      'nonexistent dish',
    )

    expect(menuCards()).toHaveLength(0)

    expect(container.textContent).toContain(
      'No menu items found',
    )

    await click('.clear-filters')

    expect(menuCards()).toHaveLength(6)
  })

  it('filters menu items by their category', async () => {
    await clickByText(
      '.category-button .menu-category-name',
      'Main course',
    )

    expect(menuCards()).toHaveLength(3)

    expect(menuCards().every(card =>
      card.textContent?.includes('Main course'),
    )).toBe(true)
  })

  it('sorts items by price and switches to table view', async () => {
    await setSelect(
      'select[aria-label="Sort menu items"]',
      'price-asc',
    )

    expect(
      menuCards()[0]?.querySelector('h3')?.textContent,
    ).toBe('Caesar Salad')

    await clickByText(
      '.view-toggle button',
      'Table',
    )

    expect(
      container.querySelectorAll('.menu-table tbody tr'),
    ).toHaveLength(6)

    expect(menuCards()).toHaveLength(0)
  })
})

// ==========================================
// Availability and bulk operations
// ==========================================

describe('Menu availability interface', () => {
  it('changes item availability using the switch', async () => {
    const item = menu.items[0]!

    await click('.menu-switch')

    expect(
      menu.findItem(item.id)?.availability.mode,
    ).toBe('indefinite')

    await setSelect(
      'select[aria-label="Filter availability"]',
      'unavailable',
    )

    expect(menuCards()).toHaveLength(1)

    expect(menuCards()[0]?.textContent).toContain(
      item.name,
    )
  })

  it('applies availability changes to selected items', async () => {
    await click(
      '.bulk-toolbar input[type="checkbox"]',
    )

    expect(
      container.querySelector('.bulk-selected-count')
        ?.textContent?.trim(),
    ).toBe('6 selected')

    await click('.bulk-make-unavailable')

    await click(
      '.bulk-availability-options input[value="indefinite"]',
    )

    await click('.menu-bulk-primary')

    expect(menu.getAvailableCount(now)).toBe(0)

    expect(
      menu.items.every(
        item => item.availability.mode === 'indefinite',
      ),
    ).toBe(true)
  })
})

// ==========================================
// Item editor interactions
// ==========================================

describe('Menu item editor interface', () => {
  it('creates a new menu item using the editor', async () => {
    await click('.menu-header-actions .menu-primary')

    expect(
      document.querySelector(
        '[role="dialog"][aria-label="Add menu item"]',
      ),
    ).not.toBeNull()

    await setInput(
      '.menu-editor input[placeholder="Enter item name"]',
      'Test Chicken Curry',
    )

    await setSelect(
      '.menu-editor .editor-body select',
      'category-2',
    )

    await clickByText(
      '.editor-tabs button',
      'Pricing & variants',
    )

    await setInput(
      '.menu-editor input[placeholder="0.00"]',
      '250',
    )

    await click('.editor-primary')

    expect(menu.totalItems).toBe(7)

    expect(
      menu.items.find(
        item => item.name === 'Test Chicken Curry',
      ),
    ).toMatchObject({
      name: 'Test Chicken Curry',
      price: 250,
      categoryId: 'category-2',
    })

    expect(menuCards()).toHaveLength(7)
  })

  it('updates an existing item using the edit interface', async () => {
    const item = menu.items[0]!

    await click('.menu-edit-button')

    await setInput(
      '.menu-editor input[placeholder="Enter item name"]',
      'Updated Chicken Burger',
    )

    await clickByText(
      '.editor-tabs button',
      'Pricing & variants',
    )

    await setInput(
      '.menu-editor input[placeholder="0.00"]',
      '350',
    )

    await click('.editor-primary')

    expect(menu.findItem(item.id)).toMatchObject({
      name: 'Updated Chicken Burger',
      price: 350,
    })

    expect(menu.totalItems).toBe(6)
  })

  it('displays validation errors for incomplete menu items', async () => {
    await click('.menu-header-actions .menu-primary')

    await click('.editor-primary')

    expect(
      document.querySelector('.editor-error')
        ?.textContent,
    ).toContain('Item name is required.')

    expect(menu.totalItems).toBe(6)
  })
})

// ==========================================
// Category editor
// ==========================================

describe('Menu category editor interface', () => {
  it('creates a new category using the category form', async () => {
    await click('.menu-add-category')

    await setInput(
      'input[placeholder="e.g. Combos"]',
      'Weekend Specials',
    )

    await click('.category-editor-save')

    expect(menu.categories).toHaveLength(7)

    expect(
      menu.categories.some(
        category => category.name === 'Weekend Specials',
      ),
    ).toBe(true)
  })
})

// ==========================================
// Customer menu preview
// ==========================================

describe('Customer-facing menu preview', () => {
  it('opens the customer menu and an individual dish preview', async () => {
    await click('.menu-preview-button')

    expect(
      document.querySelector('#customer-menu-title')
        ?.textContent,
    ).toContain('Customer menu preview')

    const details = Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        '.customer-food-details',
      ),
    )

    const biryani = details.find(
      button =>
        button.getAttribute('aria-label') ===
        'View details for Chicken Biryani',
    )

    expect(biryani).toBeDefined()

    biryani!.click()

    await nextTick()

    const dialog = document.querySelector(
      '[aria-labelledby="customer-preview-title"]',
    )

    expect(dialog?.textContent).toContain(
      'Chicken Biryani',
    )
  })
})
