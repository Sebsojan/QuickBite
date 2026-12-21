import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import { useRestaurantSession } from './restaurantSession'

import {
  validateMenuItem,
  validateCategory,
  createAvailability,
  isManuallyAvailable,
  isMenuItemAvailable,
  isRestaurantWithinHours,
} from '../utils/menuRules'

import type {
  AvailabilityMode,
} from '../types/restaurantMenu'

import type {
  RestaurantMenu,
  MenuCategory,
  MenuItem,
  FoodType,
} from '../types/restaurantMenu'

import noodles from '../assets/restaurant-dashboard/dish-0.webp'
import burger from '../assets/restaurant-dashboard/dish-1.webp'
import pizza from '../assets/restaurant-dashboard/dish-2.webp'
import biryani from '../assets/restaurant-dashboard/dish-3.webp'
import pasta from '../assets/restaurant-dashboard/dish-4.webp'
import salad from '../assets/restaurant-dashboard/dish-5.webp'

// Storage configuration

const storagePrefix = 'quickbite:restaurant-menu:v1:'

function createId() {
  return crypto.randomUUID()
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

// Default categories

function createDefaultCategories(): MenuCategory[] {
  return [
    'Starters',
    'Main course',
    'Fast food',
    'Pizza',
    'Desserts',
    'Beverages',
  ].map((name, index) => ({
    id: `category-${index + 1}`,
    name,
    description: '',
    parentId: null,
    sortOrder: index,
    enabled: true,
    schedules: [],
  }))
}

// Sample menu item generator

function createSampleItem(
  name: string,
  categoryId: string,
  price: number,
  image: string,
  foodType: FoodType,
  description: string,
  sortOrder: number,
): MenuItem {
  const now = Date.now()

  return {
    id: createId(),
    categoryId,
    name,
    description,
    image,
    foodType,

    pricingMode: 'single',
    price,

    variants: [],
    modifierGroups: [],

    availability: {
      mode: 'available',
    },

    tags: [],
    allergens: [],

    sortOrder,
    createdAt: now,
    updatedAt: now,
  }
}

// Initial menu data

function createInitialMenu(
  demo = false,
): RestaurantMenu {
  const categories = createDefaultCategories()

  return {
    categories,

    items: demo
      ? [
          createSampleItem(
            'Classic Chicken Burger',
            'category-3',
            299,
            burger,
            'non-veg',
            'Chicken burger with fresh vegetables and sauce.',
            0,
          ),

          createSampleItem(
            'Penne Arrabbiata',
            'category-2',
            349,
            pasta,
            'veg',
            'Penne pasta in a spicy tomato sauce.',
            1,
          ),

          createSampleItem(
            'Chicken Biryani',
            'category-2',
            399,
            biryani,
            'non-veg',
            'Basmati rice cooked with chicken and spices.',
            2,
          ),

          createSampleItem(
            'Chilli Garlic Noodles',
            'category-2',
            329,
            noodles,
            'veg',
            'Noodles tossed with chilli, garlic and vegetables.',
            3,
          ),

          createSampleItem(
            'Caesar Salad',
            'category-1',
            279,
            salad,
            'veg',
            'Fresh lettuce with dressing and croutons.',
            4,
          ),

          createSampleItem(
            'Margherita Pizza',
            'category-4',
            319,
            pizza,
            'veg',
            'Classic pizza with tomato, mozzarella and basil.',
            5,
          ),
        ]
      : [],
  }
}

// Store

export const useRestaurantMenu = defineStore(
  'restaurantMenu',
  () => {
    const session = useRestaurantSession()

    const menu = ref<RestaurantMenu>({
      categories: [],
      items: [],
    })

    const lastError = ref('')

    const activeEmail = computed(() =>
      session.restaurant?.email
        .trim()
        .toLowerCase() ?? '',
    )

    const categories = computed(() =>
      [...menu.value.categories].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      ),
    )

    const items = computed(() =>
      [...menu.value.items].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      ),
    )

    const totalItems = computed(
      () => items.value.length,
    )

    function fail(message: string) {
      lastError.value = message
      return false
    }

    // Load restaurant-specific menu

    function loadMenu(email: string) {
      lastError.value = ''

      if (!email) {
        menu.value = {
          categories: [],
          items: [],
        }

        return
      }

      try {
        const stored = localStorage.getItem(
          storagePrefix + email,
        )

        if (stored) {
          const parsed = JSON.parse(stored)

          if (
            Array.isArray(parsed.categories) &&
            Array.isArray(parsed.items)
          ) {
            menu.value = parsed
            return
          }
        }
      } catch {
        lastError.value =
          'Unable to load the saved restaurant menu.'
      }

      menu.value = createInitialMenu(
        email === 'ready@example.com',
      )
    }

    watch(
      activeEmail,
      loadMenu,
      {
        immediate: true,
        flush: 'sync',
      },
    )

    // Save changes

    function persist(nextMenu: RestaurantMenu) {
      const restaurant = session.restaurant

      if (
        !activeEmail.value ||
        !restaurant?.approved ||
        !restaurant.profile
      ) {
        return fail(
          'Restaurant account is unavailable.',
        )
      }

      try {
        localStorage.setItem(
          storagePrefix + activeEmail.value,
          JSON.stringify(nextMenu),
        )

        menu.value = nextMenu
        lastError.value = ''

        return true
      } catch {
        return fail(
          'Unable to save menu changes. Browser storage may be full.',
        )
      }
    }

    // Find item or category

    function findItem(id: string) {
      return items.value.find(
        item => item.id === id,
      )
    }

    function findCategory(id: string) {
      return categories.value.find(
        category => category.id === id,
      )
    }

    // Create an empty item draft

    function createItemDraft(
      categoryId = '',
    ): MenuItem {
      const now = Date.now()

      return {
        id: createId(),
        categoryId,

        name: '',
        description: '',
        image: '',

        foodType: 'veg',

        pricingMode: 'single',
        price: null,

        variants: [],
        modifierGroups: [],

        availability: {
          mode: 'available',
        },

        tags: [],
        allergens: [],

        sortOrder: items.value.length,

        createdAt: now,
        updatedAt: now,
      }
    }

    function editItemDraft(id: string) {
      const item = findItem(id)

      return item ? clone(item) : undefined
    }

    // Save or update item

    function saveItem(item: MenuItem) {
        const validationError = validateMenuItem(item)

if (validationError) {
  return fail(validationError)
}

      if (!item.name.trim()) {
        return fail('Item name is required.')
      }

      if (!findCategory(item.categoryId)) {
        return fail('Select a valid category.')
      }

      if (
        item.pricingMode === 'single' &&
        (
          item.price === null ||
          !Number.isFinite(item.price) ||
          item.price <= 0
        )
      ) {
        return fail('Enter a valid item price.')
      }

      const next = clone(menu.value)

      const index = next.items.findIndex(
        existing => existing.id === item.id,
      )

      const updatedItem = {
        ...clone(item),
        name: item.name.trim(),
        updatedAt: Date.now(),
      }

      if (index >= 0) {
        next.items[index] = updatedItem
      } else {
        next.items.push(updatedItem)
      }

      return persist(next)
    }

    // Delete item

    function deleteItem(id: string) {
      if (!findItem(id)) {
        return fail('Menu item not found.')
      }

      const next = clone(menu.value)

      next.items = next.items.filter(
        item => item.id !== id,
      )

      return persist(next)
    }

    // Duplicate item as an unsaved draft

    function duplicateItem(id: string) {
      const original = findItem(id)

      if (!original) return undefined

      const copy = clone(original)

      copy.id = createId()
      copy.name = `${original.name} (Copy)`

      copy.variants = copy.variants.map(
        variant => ({
          ...variant,
          id: createId(),
        }),
      )

      copy.modifierGroups =
        copy.modifierGroups.map(group => ({
          ...group,
          id: createId(),
          options: group.options.map(option => ({
            ...option,
            id: createId(),
          })),
        }))

      copy.sortOrder = items.value.length
      copy.createdAt = Date.now()
      copy.updatedAt = Date.now()

      return copy
    }

    // Create category draft

    function createCategoryDraft(
      parentId: string | null = null,
    ): MenuCategory {
      return {
        id: createId(),
        name: '',
        description: '',
        parentId,
        sortOrder: categories.value.length,
        enabled: true,
        schedules: [],
      }
    }

    // Save or update category

    function saveCategory(category: MenuCategory) {
        const validationError = validateCategory(category)

if (validationError) {
  return fail(validationError)
}

      const name = category.name.trim()

      if (!name) {
        return fail('Category name is required.')
      }

      if (
        category.parentId === category.id
      ) {
        return fail(
          'A category cannot be its own parent.',
        )
      }

      if (category.parentId) {
        const parent = findCategory(
          category.parentId,
        )

        if (!parent || parent.parentId) {
          return fail(
            'Select a valid main category.',
          )
        }

        if (
          categories.value.some(
            c => c.parentId === category.id,
          )
        ) {
          return fail(
            'Move subcategories before changing the parent.',
          )
        }
      }

      const duplicate = categories.value.some(
        existing =>
          existing.id !== category.id &&
          existing.parentId === category.parentId &&
          existing.name.toLowerCase() ===
            name.toLowerCase(),
      )

      if (duplicate) {
        return fail(
          'A category with this name already exists.',
        )
      }

      const next = clone(menu.value)

      const index = next.categories.findIndex(
        existing =>
          existing.id === category.id,
      )

      const updatedCategory = {
        ...clone(category),
        name,
      }

      if (index >= 0) {
        next.categories[index] =
          updatedCategory
      } else {
        next.categories.push(
          updatedCategory,
        )
      }

      return persist(next)
    }

    // Delete empty category

    function deleteCategory(id: string) {
      if (!findCategory(id)) {
        return fail('Category not found.')
      }

      if (
        items.value.some(
          item => item.categoryId === id,
        )
      ) {
        return fail(
          'Move the menu items before deleting this category.',
        )
      }

      if (
        categories.value.some(
          category =>
            category.parentId === id,
        )
      ) {
        return fail(
          'Move or remove the subcategories first.',
        )
      }

      const next = clone(menu.value)

      next.categories =
        next.categories.filter(
          category => category.id !== id,
        )

      return persist(next)
    }

    // Update single or multiple item statuses

function setItemsAvailability(
  ids: string[],
  mode: AvailabilityMode,
  durationMinutes = 60,
) {
  if (
    !ids.length ||
    ids.some(id => !findItem(id))
  ) {
    return fail('Select valid menu items.')
  }

  const next = clone(menu.value)

  try {
    const now = Date.now()

    const availability = createAvailability(
      mode,
      durationMinutes,
      now,
    )

    next.items = next.items.map(item =>
      ids.includes(item.id)
        ? {
            ...item,
            availability: {
              ...availability,
            },
            updatedAt: now,
          }
        : item,
    )

    return persist(next)
  } catch (error) {
    return fail(
      error instanceof Error
        ? error.message
        : 'Unable to update availability.',
    )
  }
}

// Check manually configured availability

function itemIsEnabled(
  item: MenuItem,
  now = Date.now(),
) {
  return isManuallyAvailable(
    item.availability,
    now,
  )
}

// Check item and category availability

function itemIsAvailable(
  item: MenuItem,
  now = Date.now(),
) {
  return isMenuItemAvailable(
    item,
    categories.value,
    now,
  )
}

// Check whether customers can order

function itemIsOrderable(
  item: MenuItem,
  now = Date.now(),
) {
  const profile =
    session.restaurant?.profile

  return Boolean(
    profile &&
    session.acceptingOrders &&
    isRestaurantWithinHours(profile, now) &&
    itemIsAvailable(item, now),
  )
}

// Available and unavailable item counts

function getAvailableCount(
  now = Date.now(),
) {
  return items.value.filter(
    item => itemIsAvailable(item, now),
  ).length
}
function reorderItems(
  categoryId: string,
  orderedIds: string[],
) {
  if (!findCategory(categoryId)) {
    return fail('Category not found.')
  }

  const categoryItems = items.value.filter(
    item => item.categoryId === categoryId,
  )

  const validIds = new Set(
    categoryItems.map(item => item.id),
  )

  if (
    orderedIds.length !== categoryItems.length ||
    new Set(orderedIds).size !== orderedIds.length ||
    orderedIds.some(id => !validIds.has(id))
  ) {
    return fail('Invalid menu item order.')
  }

  let index = 0

  const allOrderedIds = items.value.map(item => {
    if (item.categoryId !== categoryId) {
      return item.id
    }

    return orderedIds[index++] ?? item.id
  })

  const positions = new Map(
    allOrderedIds.map((id, position) => [
      id,
      position,
    ]),
  )

  const next = clone(menu.value)

  next.items = next.items.map(item => {
    const position = positions.get(item.id)

    return position === undefined
      ? item
      : {
          ...item,
          sortOrder: position,
        }
  })

  return persist(next)
}
function reorderCategories(
  parentId: string | null,
  orderedIds: string[],
) {
  const siblings = categories.value.filter(
    category => category.parentId === parentId,
  )

  const validIds = new Set(
    siblings.map(category => category.id),
  )

  if (
    orderedIds.length !== siblings.length ||
    new Set(orderedIds).size !== orderedIds.length ||
    orderedIds.some(id => !validIds.has(id))
  ) {
    return fail('Invalid category order.')
  }

  const positions = new Map(
    orderedIds.map((id, index) => [id, index]),
  )

  const next = clone(menu.value)

  next.categories = next.categories.map(category => {
    const position = positions.get(category.id)

    return position === undefined
      ? category
      : {
          ...category,
          sortOrder: position,
        }
  })

  return persist(next)
}

// Move selected items to another category

function moveItemsToCategory(
  ids: string[],
  categoryId: string,
) {
  if (!findCategory(categoryId)) {
    return fail('Select a valid category.')
  }

  if (
    !ids.length ||
    ids.some(id => !findItem(id))
  ) {
    return fail('Select valid menu items.')
  }

  const next = clone(menu.value)

  next.items = next.items.map(item =>
    ids.includes(item.id)
      ? {
          ...item,
          categoryId,
          updatedAt: Date.now(),
        }
      : item,
  )

  return persist(next)
}

    return {
      categories,
      items,
      totalItems,
      lastError,

      findItem,
      findCategory,

      createItemDraft,
      editItemDraft,
      saveItem,
      deleteItem,
      duplicateItem,

      createCategoryDraft,
      saveCategory,
      deleteCategory,
      reorderCategories,
      reorderItems,

      setItemsAvailability,
itemIsEnabled,
itemIsAvailable,
itemIsOrderable,
getAvailableCount,
moveItemsToCategory,      
    }
  },
)