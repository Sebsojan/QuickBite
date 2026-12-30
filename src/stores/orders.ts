import { api } from '../views/rider/localData'
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { DeliveryAddress, Order, OrderStatus, PaymentMethod } from '../types'
import { useCartStore } from './cart'
import { useAuthStore } from './auth'

type CustomerOrder = Order & {
  live?: boolean
  customerId: string
}
export const trackingSteps: OrderStatus[] = [
  'Placed',
  'Confirmed',
  'Preparing',
  'Ready for pickup',
  'Out for Delivery',
  'Delivered',
]

export function isActiveOrder(status: OrderStatus) {
  return !['Delivered', 'Cancelled', 'Rejected'].includes(status)
}
const ORDERS_KEY = 'quickbite:customer-orders:v1'

function restoreOrders(): CustomerOrder[] {
  try {
    const saved = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? '[]')

    if (!Array.isArray(saved)) return []

    return saved.filter(
      (order) =>
        typeof order?.id === 'string' &&
        typeof order?.customerId === 'string' &&
        Array.isArray(order?.items) &&
        Number.isFinite(order?.total),
    )
  } catch {
    return []
  }
}

export const useOrdersStore = defineStore('orders', () => {
  const auth = useAuthStore()
  const allOrders = ref<CustomerOrder[]>(restoreOrders())

  watch(
    allOrders,
    (value) => {
      try {
        localStorage.setItem(ORDERS_KEY, JSON.stringify(value))
      } catch {
        // Continue with in-memory orders.
      }
    },
    { deep: true, flush: 'sync' },
  )

  const orders = computed(() => {
    const customerId = auth.currentUser?.id

    if (!customerId) return []

    return allOrders.value.filter((order) => order.customerId === customerId)
  })

  function createOrder(
    address: DeliveryAddress,
    paymentMethod: PaymentMethod = 'Cash on delivery',
    liveId?: string,
  ): Order | null {
    const cart = useCartStore()
    const customer = auth.currentUser

    if (!customer || cart.items.length === 0) return null

    const order: CustomerOrder = {
      id: liveId || `QB-${Date.now()}`,
      live: Boolean(liveId),
      customerId: customer.id,

      items: cart.items.map((item) => ({
        menuItem: { ...item.menuItem },
        quantity: item.quantity,
      })),

      subtotal: cart.subtotal,
      deliveryFee: cart.deliveryFee,
      total: cart.total,
      address: { ...address },
      status: 'Placed',
      statusUpdatedAt: new Date().toISOString(),
      paymentMethod,
      createdAt: new Date().toISOString(),
    }

    allOrders.value.unshift(order)
    cart.clearCart()

    return order
  }

  function getOrderById(orderId: string) {
    return orders.value.find((order) => order.id === orderId)
  }
  function advanceOrder(orderId: string) {
    const order = getOrderById(orderId)

    if (!order || order.live || !isActiveOrder(order.status)) return

    const index = trackingSteps.indexOf(order.status)
    const nextStatus = trackingSteps[index + 1]

    if (!nextStatus) return

    order.status = nextStatus
    order.statusUpdatedAt = new Date().toISOString()

    if (nextStatus === 'Delivered') {
      delete order.demoNextUpdateAt
    } else if (order.demoNextUpdateAt) {
      order.demoNextUpdateAt = Date.now() + 5000
    }
  }

  function startSimulation(orderId: string) {
    const order = getOrderById(orderId)

    if (!order || order.live || !isActiveOrder(order.status)) return

    order.demoNextUpdateAt = Date.now() + 5000
  }

  function pauseSimulation(orderId: string) {
    const order = getOrderById(orderId)

    if (order) {
      delete order.demoNextUpdateAt
    }
  }

  function tickDemoOrders() {
    const now = Date.now()

    for (const order of orders.value) {
      if (isActiveOrder(order.status) && order.demoNextUpdateAt && now >= order.demoNextUpdateAt) {
        advanceOrder(order.id)
      }
    }
  }

  function cancelOrder(orderId: string) {
    const order = getOrderById(orderId)

    if (!order || order.live || !['Placed', 'Confirmed'].includes(order.status)) {
      return false
    }

    order.status = 'Cancelled'
    order.statusUpdatedAt = new Date().toISOString()

    delete order.demoNextUpdateAt

    return true
  }

  function rejectDemoOrder(orderId: string) {
    const order = getOrderById(orderId)

    if (!order || order.live || order.status !== 'Placed') return

    order.status = 'Rejected'
    order.statusUpdatedAt = new Date().toISOString()

    delete order.demoNextUpdateAt
  }

  let syncing = false
  async function syncOrders() {
    const email = auth.currentUser?.email
    if (syncing || !email || !orders.value.some((o) => o.live && isActiveOrder(o.status))) return
    syncing = true
    try {
      const { jobs } = await api<{ jobs: { id: string; status: OrderStatus }[] }>('customer/statuses', {
        email,
      })
      if (email !== auth.currentUser?.email) return
      for (const j of jobs) {
        const o = getOrderById(j.id)
        if (o?.live && o.status !== j.status && isActiveOrder(o.status)) {
          o.status = j.status
          o.statusUpdatedAt = new Date().toISOString()
        }
      }
    } finally {
      syncing = false
    }
  }
  return {
    syncOrders,
    orders,
    createOrder,
    getOrderById,
    advanceOrder,
    startSimulation,
    pauseSimulation,
    tickDemoOrders,
    cancelOrder,
    rejectDemoOrder,
  }
})
