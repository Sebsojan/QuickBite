import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { mockMenuItems } from '../data/mockData'
import type { CartItem, MenuItem } from '../types'
const CART_KEY = 'quickbite:customer-cart:v1'

function restoreCart(): CartItem[] {
  try {
    const saved = JSON.parse(
      localStorage.getItem(CART_KEY) ?? '[]',
    )

    if (!Array.isArray(saved)) return []

    const restored: CartItem[] = []

    for (const entry of saved) {
      const menuItem = mockMenuItems.find(
        (item) =>
          item.id === entry?.menuItemId &&
          item.isAvailable,
      )

      const quantity = entry?.quantity

      if (
        !menuItem ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0
      ) continue

      if (
        restored.length > 0 &&
        restored[0]?.menuItem.restaurantId !==
          menuItem.restaurantId
      ) continue

      if (
        restored.some(
          (item) => item.menuItem.id === menuItem.id,
        )
      ) continue

      restored.push({ menuItem, quantity })
    }

    return restored
  } catch {
    return []
  }
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>(restoreCart())
  watch(
  items,
  (value) => {
    try {
      localStorage.setItem(
        CART_KEY,
        JSON.stringify(
          value.map((item) => ({
            menuItemId: item.menuItem.id,
            quantity: item.quantity,
          })),
        ),
      )
    } catch {
      // Continue with the in-memory cart.
    }
  },
  { deep: true, flush: 'sync' },
)
  const pendingReplacement = ref<MenuItem | null>(null)

  const itemCount = computed(() =>
    items.value.reduce((total, item) => total + item.quantity, 0),
  )

  const subtotal = computed(() =>
    items.value.reduce(
      (total, item) => total + item.menuItem.price * item.quantity,
      0,
    ),
  )

  const deliveryFee = computed(() => (items.value.length > 0 ? 30 : 0))

  const total = computed(() => subtotal.value + deliveryFee.value)

  function addItem(menuItem: MenuItem) {
  if (!menuItem.isAvailable) return

  const differentRestaurant = items.value.some(
    (item) =>
      item.menuItem.restaurantId !== menuItem.restaurantId,
  )

  if (differentRestaurant) {
    pendingReplacement.value = menuItem
    return
  }

  pendingReplacement.value = null

  const existingItem = items.value.find(
    (item) => item.menuItem.id === menuItem.id,
  )

  if (existingItem) {
    existingItem.quantity++
  } else {
    items.value.push({ menuItem, quantity: 1 })
  }
}

  function updateQuantity(menuItemId: string, quantity: number) {
    if (quantity <= 0) {
      removeItem(menuItemId)
      return
    }

    const item = items.value.find(
      (cartItem) => cartItem.menuItem.id === menuItemId,
    )

    if (item) item.quantity = quantity
  }

  function removeItem(menuItemId: string) {
    items.value = items.value.filter(
      (item) => item.menuItem.id !== menuItemId,
    )
  }

  function clearCart() {
  items.value = []
  pendingReplacement.value = null
}

function reorderItems(previousItems: CartItem[]): boolean {
  if (!previousItems.length) return false

  const nextItems: CartItem[] = []

  for (const previous of previousItems) {
    const currentItem = mockMenuItems.find(
      (item) => item.id === previous.menuItem.id,
    )

    if (
      !currentItem ||
      !currentItem.isAvailable ||
      !Number.isInteger(previous.quantity) ||
      previous.quantity < 1
    ) {
      return false
    }

    if (
      nextItems.some(
        (item) =>
          item.menuItem.restaurantId !== currentItem.restaurantId,
      )
    ) {
      return false
    }

    nextItems.push({
      menuItem: { ...currentItem },
      quantity: previous.quantity,
    })
  }

  items.value = nextItems
  pendingReplacement.value = null

  return true
}
function confirmCartReplacement() {
  const newItem = pendingReplacement.value

  if (!newItem || !newItem.isAvailable) return

  clearCart()
  addItem(newItem)
}

function cancelCartReplacement() {
  pendingReplacement.value = null
}

  return {
  items,
  itemCount,
  subtotal,
  deliveryFee,
  total,
  pendingReplacement,
  addItem,
  updateQuantity,
  removeItem,
  clearCart,
  confirmCartReplacement,
  cancelCartReplacement,
  reorderItems,
}
})
