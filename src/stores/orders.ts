import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { DeliveryAddress, Order } from '../types'
import { useCartStore } from './cart'

export const useOrdersStore = defineStore('orders', () => {
  const orders = ref<Order[]>([])

  function createOrder(address: DeliveryAddress): Order | null {
    const cart = useCartStore()

    if (cart.items.length === 0) return null

    const order: Order = {
      id: `QB-${Date.now()}`,
      items: cart.items.map((item) => ({
        menuItem: { ...item.menuItem },
        quantity: item.quantity,
      })),
      subtotal: cart.subtotal,
      deliveryFee: cart.deliveryFee,
      total: cart.total,
      address: { ...address },
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    }

    orders.value.unshift(order)
    cart.clearCart()

    return order
  }

  function getOrderById(orderId: string) {
    return orders.value.find((order) => order.id === orderId)
  }

  return {
    orders,
    createOrder,
    getOrderById,
  }
})
