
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
  useRestaurantMenu,
} from '../src/stores/restaurantMenu'

const now = new Date(2026, 11, 19, 12, 0).getTime()

const minute = 60_000

let pinia: ReturnType<typeof createPinia>

let session: ReturnType<typeof useRestaurantSession>

let menu: ReturnType<typeof useRestaurantMenu>

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(now)

  localStorage.clear()

  pinia = createPinia()
  setActivePinia(pinia)

  session = useRestaurantSession()

  expect(
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    ),
  ).toBe('dashboard')

  menu = useRestaurantMenu()
})

afterEach(() => {
  disposePinia(pinia)
  localStorage.clear()
  vi.useRealTimers()
})

// Reusable valid menu item draft.

function createValidItem() {
  const item = menu.createItemDraft('category-2')

  item.name = 'Test Chicken Curry'
  item.description = 'Freshly prepared chicken curry.'
  item.foodType = 'non-veg'
  item.price = 250

  return item
}

// ==========================================
// Initial menu
// ==========================================

describe('Restaurant menu initialization', () => {
  it('loads the default demo categories and items', () => {
    expect(menu.categories).toHaveLength(6)
    expect(menu.items).toHaveLength(6)
    expect(menu.totalItems).toBe(6)

    expect(
      menu.findCategory('category-2')?.name,
    ).toBe('Main course')
  })
})

// ==========================================
// Menu item management
// ==========================================

describe('Menu item management', () => {
  it('creates a valid menu item', () => {
    const item = createValidItem()

    expect(menu.saveItem(item)).toBe(true)

    expect(menu.totalItems).toBe(7)

    expect(menu.findItem(item.id)).toMatchObject({
      name: 'Test Chicken Curry',
      price: 250,
      categoryId: 'category-2',
    })
  })

  it('edits an existing item using an independent draft', () => {
    const item = menu.items[0]!

    const originalName = item.name

    const draft = menu.editItemDraft(item.id)!

    draft.name = 'Updated Burger'
    draft.price = 350

    // Editing a draft must not modify the saved item.

    expect(
      menu.findItem(item.id)?.name,
    ).toBe(originalName)

    vi.setSystemTime(now + minute)

    expect(menu.saveItem(draft)).toBe(true)

    expect(menu.findItem(item.id)).toMatchObject({
      name: 'Updated Burger',
      price: 350,
      updatedAt: now + minute,
    })

    expect(menu.totalItems).toBe(6)
  })

  it('rejects a menu item without a valid price', () => {
    const item = createValidItem()

    item.price = 0

    expect(menu.saveItem(item)).toBe(false)

    expect(menu.lastError).toBeTruthy()

    expect(menu.totalItems).toBe(6)
  })

  it('deletes an existing menu item', () => {
    const item = menu.items[0]!

    expect(menu.deleteItem(item.id)).toBe(true)

    expect(menu.findItem(item.id)).toBeUndefined()

    expect(menu.totalItems).toBe(5)
  })

  it('duplicates items without immediately saving them', () => {
    const original = menu.items[0]!

    const duplicate = menu.duplicateItem(original.id)!

    expect(duplicate.id).not.toBe(original.id)

    expect(duplicate.name).toBe(
      `${original.name} (Copy)`,
    )

    expect(duplicate.price).toBe(original.price)

    expect(menu.totalItems).toBe(6)

    expect(menu.saveItem(duplicate)).toBe(true)

    expect(menu.totalItems).toBe(7)
  })
})

// ==========================================
// Categories and subcategories
// ==========================================

describe('Menu category management', () => {
  it('creates a category and a subcategory', () => {
    const category = menu.createCategoryDraft()

    category.name = 'Specials'

    expect(menu.saveCategory(category)).toBe(true)

    const child = menu.createCategoryDraft(category.id)

    child.name = 'Weekend Specials'

    expect(menu.saveCategory(child)).toBe(true)

    expect(menu.findCategory(child.id)).toMatchObject({
      name: 'Weekend Specials',
      parentId: category.id,
    })

    expect(menu.categories).toHaveLength(8)
  })

  it('rejects duplicate category names', () => {
    const category = menu.createCategoryDraft()

    category.name = 'main course'

    expect(menu.saveCategory(category)).toBe(false)

    expect(menu.lastError).toContain('already exists')

    expect(menu.categories).toHaveLength(6)
  })

  it('prevents nesting a category below a subcategory', () => {
    const child = menu.createCategoryDraft('category-2')

    child.name = 'Curries'

    expect(menu.saveCategory(child)).toBe(true)

    const grandchild = menu.createCategoryDraft(child.id)

    grandchild.name = 'Chicken Curries'

    expect(menu.saveCategory(grandchild)).toBe(false)

    expect(menu.lastError).toBeTruthy()
  })

  it('protects categories containing items or subcategories', () => {
    expect(menu.deleteCategory('category-2')).toBe(false)

    const parent = menu.createCategoryDraft()

    parent.name = 'Specials'

    expect(menu.saveCategory(parent)).toBe(true)

    const child = menu.createCategoryDraft(parent.id)

    child.name = 'Lunch Specials'

    expect(menu.saveCategory(child)).toBe(true)

    expect(menu.deleteCategory(parent.id)).toBe(false)
  })

  it('deletes an empty category', () => {
    const category = menu.createCategoryDraft()

    category.name = 'Empty Category'

    expect(menu.saveCategory(category)).toBe(true)

    expect(menu.deleteCategory(category.id)).toBe(true)

    expect(
      menu.findCategory(category.id),
    ).toBeUndefined()
  })
})

// ==========================================
// Availability
// ==========================================

describe('Menu item availability', () => {
  it('updates availability for multiple items', () => {
    const ids = menu.items
      .slice(0, 2)
      .map(item => item.id)

    expect(
      menu.setItemsAvailability(ids, 'indefinite'),
    ).toBe(true)

    for (const id of ids) {
      const item = menu.findItem(id)!

      expect(menu.itemIsAvailable(item, now)).toBe(false)
    }

    expect(menu.getAvailableCount(now)).toBe(4)

    expect(
      menu.setItemsAvailability(ids, 'available'),
    ).toBe(true)

    expect(menu.getAvailableCount(now)).toBe(6)
  })

  it('restores temporary availability after the deadline', () => {
    const id = menu.items[0]!.id

    expect(
      menu.setItemsAvailability([id], 'temporary', 30),
    ).toBe(true)

    const item = menu.findItem(id)!

    expect(menu.itemIsAvailable(item, now)).toBe(false)

    expect(
      menu.itemIsAvailable(
        item,
        now + 29 * minute,
      ),
    ).toBe(false)

    expect(
      menu.itemIsAvailable(
        item,
        now + 30 * minute,
      ),
    ).toBe(true)
  })

  it('prevents customer ordering when the restaurant is closed', () => {
    const item = menu.items[0]!

    expect(menu.itemIsOrderable(item, now)).toBe(false)

    expect(session.setAcceptingOrders(true)).toBe(true)

    expect(menu.itemIsOrderable(item, now)).toBe(true)

    const closingTime =
      new Date(2026, 11, 19, 22, 0).getTime()

    expect(
      menu.itemIsOrderable(item, closingTime),
    ).toBe(false)
  })

  it('makes items unavailable when their category is disabled', () => {
    const item = menu.items[0]!

    const category = menu.findCategory(item.categoryId)!

    expect(
      menu.saveCategory({
        ...category,
        enabled: false,
      }),
    ).toBe(true)

    expect(menu.itemIsAvailable(item, now)).toBe(false)
  })
})

// ==========================================
// Reordering and bulk operations
// ==========================================

describe('Menu ordering and bulk operations', () => {
  it('reorders items within a category', () => {
    const categoryId = 'category-2'

    const reordered = menu.items
      .filter(item => item.categoryId === categoryId)
      .map(item => item.id)
      .reverse()

    expect(
      menu.reorderItems(categoryId, reordered),
    ).toBe(true)

    expect(
      menu.items
        .filter(item => item.categoryId === categoryId)
        .map(item => item.id),
    ).toEqual(reordered)
  })

  it('reorders the main menu categories', () => {
    const reordered = menu.categories
      .filter(category => category.parentId === null)
      .map(category => category.id)
      .reverse()

    expect(
      menu.reorderCategories(null, reordered),
    ).toBe(true)

    expect(
      menu.categories.map(category => category.id),
    ).toEqual(reordered)
  })

  it('moves multiple menu items to another category', () => {
    const ids = menu.items
      .slice(0, 2)
      .map(item => item.id)

    expect(
      menu.moveItemsToCategory(ids, 'category-6'),
    ).toBe(true)

    for (const id of ids) {
      expect(
        menu.findItem(id)?.categoryId,
      ).toBe('category-6')
    }
  })

  it('rejects invalid menu reorder requests', () => {
    expect(
      menu.reorderItems('category-2', ['invalid-id']),
    ).toBe(false)

    expect(menu.lastError).toBeTruthy()
  })
})

// ==========================================
// Persistence and account isolation
// ==========================================

describe('Menu storage and restaurant isolation', () => {
  it('persists menu items across restaurant sign-in sessions', () => {
    const item = createValidItem()

    expect(menu.saveItem(item)).toBe(true)

    session.signOut()

    expect(menu.items).toHaveLength(0)

    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    expect(menu.totalItems).toBe(7)

    expect(menu.findItem(item.id)).toMatchObject({
      name: 'Test Chicken Curry',
      price: 250,
    })
  })

  it('keeps menu data separate between restaurant accounts', () => {
    const item = createValidItem()

    expect(menu.saveItem(item)).toBe(true)

    session.signOut()

    session.signIn(
      'setup@example.com',
      restaurantDemoPassword,
    )

    expect(menu.items).toHaveLength(0)

    expect(menu.findItem(item.id)).toBeUndefined()

    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    expect(menu.findItem(item.id)).toBeDefined()
  })

  it('blocks menu changes for incomplete restaurant profiles', () => {
    session.signOut()

    session.signIn(
      'setup@example.com',
      restaurantDemoPassword,
    )

    const item = createValidItem()

    expect(menu.saveItem(item)).toBe(false)

    expect(menu.lastError).toBe(
      'Restaurant account is unavailable.',
    )

    expect(menu.totalItems).toBe(0)
  })
})
