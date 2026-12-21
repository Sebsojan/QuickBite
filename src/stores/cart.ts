import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { CartItem, MenuItem } from '../types'

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([])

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
  }

  return {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    total,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  }
})
