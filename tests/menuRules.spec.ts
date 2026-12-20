
import { describe, expect, it } from 'vitest'

import type {
  MenuItem,
  MenuCategory,
  MenuSchedule,
  MenuVariant,
  MenuModifierGroup,
} from '../src/types/restaurantMenu'

import {
  createEmptyProfile,
} from '../src/stores/restaurantSession'

import {
  validateMenuItem,
  validateCategory,
  createAvailability,
  isManuallyAvailable,
  isScheduleActive,
  isCategoryAvailable,
  isMenuItemAvailable,
  isRestaurantWithinHours,
} from '../src/utils/menuRules'

// Saturday, 19 December 2026.

const now = new Date(2026, 11, 19, 12, 0).getTime()

const minute = 60_000

function createItem(
  overrides: Partial<MenuItem> = {},
): MenuItem {
  return {
    id: 'item-1',
    categoryId: 'category-1',
    name: 'Chicken Biryani',
    description: '',
    image: '',
    foodType: 'non-veg',

    pricingMode: 'single',
    price: 250,

    variants: [],
    modifierGroups: [],

    availability: {
      mode: 'available',
    },

    tags: [],
    allergens: [],

    sortOrder: 0,
    createdAt: now,
    updatedAt: now,

    ...overrides,
  }
}

function createCategory(
  overrides: Partial<MenuCategory> = {},
): MenuCategory {
  return {
    id: 'category-1',
    name: 'Main Course',
    parentId: null,
    sortOrder: 0,
    enabled: true,
    schedules: [],
    ...overrides,
  }
}

function createVariants(): MenuVariant[] {
  return [
    {
      id: 'variant-1',
      name: 'Regular',
      price: 250,
      available: true,
      sortOrder: 0,
    },
    {
      id: 'variant-2',
      name: 'Large',
      price: 350,
      available: true,
      sortOrder: 1,
    },
  ]
}

function createModifiers(): MenuModifierGroup[] {
  return [
    {
      id: 'group-1',
      name: 'Extras',
      minSelections: 0,
      maxSelections: 2,
      sortOrder: 0,

      options: [
        {
          id: 'option-1',
          name: 'Extra Chicken',
          price: 80,
          available: true,
          sortOrder: 0,
        },
        {
          id: 'option-2',
          name: 'Salad',
          price: 0,
          available: true,
          sortOrder: 1,
        },
      ],
    },
  ]
}

// ==========================================
// Menu item validation
// ==========================================

describe('Menu item validation', () => {
  it('accepts a valid single-price menu item', () => {
    expect(validateMenuItem(createItem())).toBeNull()
  })

  it('rejects missing item names and categories', () => {
    expect(
      validateMenuItem(createItem({ name: ' ' })),
    ).toBe('Item name is required.')

    expect(
      validateMenuItem(createItem({ categoryId: '' })),
    ).toBe('Select a category.')
  })

  it('rejects zero, negative and invalid prices', () => {
    for (const price of [
      null,
      0,
      -100,
      NaN,
      Infinity,
      99.999,
    ]) {
      expect(
        validateMenuItem(createItem({ price })),
      ).toBe('Enter a valid item price.')
    }
  })

  it('accepts valid variant pricing', () => {
    const item = createItem({
      pricingMode: 'variants',
      price: null,
      variants: createVariants(),
    })

    expect(validateMenuItem(item)).toBeNull()
  })

  it('requires at least one price variant', () => {
    const item = createItem({
      pricingMode: 'variants',
      price: null,
      variants: [],
    })

    expect(validateMenuItem(item)).toBe(
      'Add at least one variant.',
    )
  })

  it('rejects duplicate variant names', () => {
    const variants = createVariants()

    variants[1]!.name = 'regular'

    expect(
      validateMenuItem(
        createItem({
          pricingMode: 'variants',
          variants,
        }),
      ),
    ).toBe('Variant names must be unique.')
  })

  it('rejects invalid variant prices', () => {
    const variants = createVariants()

    variants[0]!.price = -50

    expect(
      validateMenuItem(
        createItem({
          pricingMode: 'variants',
          variants,
        }),
      ),
    ).toBe('Enter a valid variant price.')
  })

  it('accepts valid customizations including free add-ons', () => {
    const item = createItem({
      modifierGroups: createModifiers(),
    })

    expect(validateMenuItem(item)).toBeNull()
  })

  it('rejects invalid customization selection limits', () => {
    const groups = createModifiers()

    groups[0]!.minSelections = 3
    groups[0]!.maxSelections = 2

    expect(
      validateMenuItem(
        createItem({
          modifierGroups: groups,
        }),
      ),
    ).toBe('Invalid selection rules for Extras.')
  })

  it('rejects duplicate customization options and invalid prices', () => {
    const groups = createModifiers()

    groups[0]!.options[1]!.name = 'Extra Chicken'

    expect(
      validateMenuItem(
        createItem({
          modifierGroups: groups,
        }),
      ),
    ).toBe('Duplicate option in Extras.')

    groups[0]!.options[1]!.name = 'Salad'
    groups[0]!.options[1]!.price = -10

    expect(
      validateMenuItem(
        createItem({
          modifierGroups: groups,
        }),
      ),
    ).toBe('Enter a valid add-on price.')
  })
})

// ==========================================
// Category schedule validation
// ==========================================

describe('Category schedule validation', () => {
  it('accepts a valid category and schedule', () => {
    const category = createCategory({
      schedules: [
        {
          days: [6],
          startTime: '10:00',
          endTime: '22:00',
        },
      ],
    })

    expect(validateCategory(category)).toBeNull()
  })

  it('rejects schedules with no working days', () => {
    const category = createCategory({
      schedules: [
        {
          days: [],
          startTime: '10:00',
          endTime: '22:00',
        },
      ],
    })

    expect(validateCategory(category)).toBe(
      'Select at least one working day.',
    )
  })

  it('rejects invalid or identical schedule times', () => {
    const category = createCategory({
      schedules: [
        {
          days: [6],
          startTime: '25:00',
          endTime: '22:00',
        },
      ],
    })

    expect(validateCategory(category)).toBe(
      'Enter valid opening and closing times.',
    )

    category.schedules[0]!.startTime = '22:00'

    expect(validateCategory(category)).toBe(
      'Start and end times must be different.',
    )
  })
})

// ==========================================
// Manual availability
// ==========================================

describe('Manual menu availability', () => {
  it('handles available and indefinite states', () => {
    expect(
      isManuallyAvailable({ mode: 'available' }, now),
    ).toBe(true)

    expect(
      isManuallyAvailable({ mode: 'indefinite' }, now),
    ).toBe(false)
  })

  it('rejects invalid temporary durations', () => {
    expect(() =>
      createAvailability('temporary', 0, now),
    ).toThrow('Select a valid unavailable duration.')

    expect(() =>
      createAvailability('temporary', -30, now),
    ).toThrow()

    expect(() =>
      createAvailability('temporary', NaN, now),
    ).toThrow()
  })

  it('restores availability at the temporary deadline', () => {
    const availability = createAvailability(
      'temporary',
      30,
      now,
    )

    expect(availability.unavailableUntil).toBe(
      now + 30 * minute,
    )

    expect(
      isManuallyAvailable(
        availability,
        now + 30 * minute - 1,
      ),
    ).toBe(false)

    expect(
      isManuallyAvailable(
        availability,
        now + 30 * minute,
      ),
    ).toBe(true)
  })

  it('restores unavailable-for-today items at midnight', () => {
    const availability = createAvailability('today', 60, now)

    const midnight =
      new Date(2026, 11, 20, 0, 0).getTime()

    expect(availability.unavailableUntil).toBe(midnight)

    expect(
      isManuallyAvailable(availability, midnight - 1),
    ).toBe(false)

    expect(
      isManuallyAvailable(availability, midnight),
    ).toBe(true)
  })
})

// ==========================================
// Weekly schedules
// ==========================================

describe('Weekly menu schedules', () => {
  it('respects opening and closing time boundaries', () => {
    const schedule: MenuSchedule = {
      days: [6],
      startTime: '10:00',
      endTime: '22:00',
    }

    expect(
      isScheduleActive(
        schedule,
        new Date(2026, 11, 19, 10, 0).getTime(),
      ),
    ).toBe(true)

    expect(isScheduleActive(schedule, now)).toBe(true)

    expect(
      isScheduleActive(
        schedule,
        new Date(2026, 11, 19, 22, 0).getTime(),
      ),
    ).toBe(false)
  })

  it('supports overnight schedules across midnight', () => {
    const schedule: MenuSchedule = {
      days: [6],
      startTime: '18:00',
      endTime: '02:00',
    }

    expect(
      isScheduleActive(
        schedule,
        new Date(2026, 11, 19, 23, 0).getTime(),
      ),
    ).toBe(true)

    expect(
      isScheduleActive(
        schedule,
        new Date(2026, 11, 20, 1, 0).getTime(),
      ),
    ).toBe(true)

    expect(
      isScheduleActive(
        schedule,
        new Date(2026, 11, 20, 2, 0).getTime(),
      ),
    ).toBe(false)
  })

  it('rejects inactive days and invalid schedules', () => {
    const schedule: MenuSchedule = {
      days: [1],
      startTime: '10:00',
      endTime: '22:00',
    }

    // The reporting date is Saturday.

    expect(isScheduleActive(schedule, now)).toBe(false)

    schedule.startTime = 'invalid'

    expect(isScheduleActive(schedule, now)).toBe(false)
  })
})

// ==========================================
// Category inheritance and item availability
// ==========================================

describe('Category and item availability rules', () => {
  it('inherits an unavailable parent category state', () => {
    const parent = createCategory({
      enabled: false,
    })

    const child = createCategory({
      id: 'category-2',
      name: 'Curries',
      parentId: 'category-1',
    })

    expect(
      isCategoryAvailable(
        child.id,
        [parent, child],
        now,
      ),
    ).toBe(false)
  })

  it('rejects missing categories and circular category relationships', () => {
    expect(
      isCategoryAvailable('missing', [], now),
    ).toBe(false)

    const first = createCategory({
      id: 'a',
      parentId: 'b',
    })

    const second = createCategory({
      id: 'b',
      parentId: 'a',
    })

    expect(
      isCategoryAvailable('a', [first, second], now),
    ).toBe(false)
  })

  it('requires at least one available price variant', () => {
    const variants = createVariants().map(variant => ({
      ...variant,
      available: false,
    }))

    const item = createItem({
      pricingMode: 'variants',
      variants,
    })

    const categories = [createCategory()]

    expect(
      isMenuItemAvailable(item, categories, now),
    ).toBe(false)

    item.variants[0]!.available = true

    expect(
      isMenuItemAvailable(item, categories, now),
    ).toBe(true)
  })

  it('requires enough available customization options', () => {
    const groups = createModifiers()

    groups[0]!.minSelections = 2

    groups[0]!.options[0]!.available = false

    const item = createItem({
      modifierGroups: groups,
    })

    const categories = [createCategory()]

    expect(
      isMenuItemAvailable(item, categories, now),
    ).toBe(false)

    groups[0]!.options[0]!.available = true

    expect(
      isMenuItemAvailable(item, categories, now),
    ).toBe(true)
  })
})

// ==========================================
// Restaurant operating hours
// ==========================================

describe('Restaurant operating hours', () => {
  it('respects restaurant working days and hours', () => {
    const profile = {
      ...createEmptyProfile(),
      workingDays: ['Sat'],
      opensAt: '10:00',
      closesAt: '22:00',
    }

    expect(
      isRestaurantWithinHours(profile, now),
    ).toBe(true)

    expect(
      isRestaurantWithinHours(
        profile,
        new Date(2026, 11, 19, 23, 0).getTime(),
      ),
    ).toBe(false)

    expect(
      isRestaurantWithinHours(
        profile,
        new Date(2026, 11, 20, 12, 0).getTime(),
      ),
    ).toBe(false)
  })

  it('supports restaurant hours extending into the next day', () => {
    const profile = {
      ...createEmptyProfile(),
      workingDays: ['Sat'],
      opensAt: '18:00',
      closesAt: '02:00',
    }

    expect(
      isRestaurantWithinHours(
        profile,
        new Date(2026, 11, 20, 1, 0).getTime(),
      ),
    ).toBe(true)

    expect(
      isRestaurantWithinHours(
        profile,
        new Date(2026, 11, 20, 3, 0).getTime(),
      ),
    ).toBe(false)
  })
})
