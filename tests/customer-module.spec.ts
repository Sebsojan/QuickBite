import {
  describe,
  expect,
  it,
  beforeEach,
  afterEach,
  vi,
} from 'vitest'

import { createPinia, setActivePinia } from 'pinia'

import { useAuthStore } from '../src/stores/auth'
import { useCartStore } from '../src/stores/cart'
import { useOrdersStore } from '../src/stores/orders'
import { useCustomerAddressesStore } from '../src/stores/customerAddresses'
import { useCustomerFavouritesStore } from '../src/stores/customerFavourites'
import { useCustomerDiscoveryStore } from '../src/stores/customerDiscovery'

import { mockMenuItems } from '../src/data/mockData'
import type { DeliveryAddress } from '../src/types'

import router from '../src/router'

const address: DeliveryAddress = {
  fullName: 'Demo Customer',
  phone: '9999999999',
  house: '101',
  street: 'Demo Street',
  city: 'Kochi',
  state: 'Kerala',
  pincode: '682030',
  landmark: '',
}

const biriyani = mockMenuItems.find(
  (item) => item.id === 'item-001',
)!

const burger = mockMenuItems.find(
  (item) => item.id === 'item-004',
)!

async function signIn() {
  const auth = useAuthStore()

  expect(
    await auth.login('athul@example.com', 'QuickBite123'),
  ).toBe(true)

  return auth
}

describe('QuickBite customer module', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('rejects incorrect credentials', async () => {
    const auth = useAuthStore()

    expect(
      await auth.login('athul@example.com', 'wrong-password'),
    ).toBe(false)

    expect(auth.isAuthenticated).toBe(false)
  })

  it('persists the customer session', async () => {
    await signIn()

    setActivePinia(createPinia())

    const auth = useAuthStore()

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.currentUser?.email).toBe('athul@example.com')
  })

  it('prevents guests from placing orders', () => {
    const cart = useCartStore()
    const orders = useOrdersStore()

    cart.addItem(biriyani)

    expect(orders.createOrder(address)).toBeNull()
  })

  it('calculates cart quantities and totals correctly', () => {
    const cart = useCartStore()

    cart.addItem(biriyani)
    cart.addItem(biriyani)

    expect(cart.itemCount).toBe(2)
    expect(cart.subtotal).toBe(biriyani.price * 2)
    expect(cart.total).toBe(cart.subtotal + cart.deliveryFee)
  })

  it('prevents mixing items from different restaurants', () => {
    const cart = useCartStore()

    cart.addItem(biriyani)
    cart.addItem(burger)

    expect(cart.items.length).toBe(1)
    expect(cart.pendingReplacement?.id).toBe(burger.id)

    cart.confirmCartReplacement()

    expect(cart.items.length).toBe(1)
    expect(cart.items[0]?.menuItem.id).toBe(burger.id)
  })

  it('saves and restores customer delivery addresses', async () => {
    await signIn()

    const addresses = useCustomerAddressesStore()

    addresses.saveAddress(address, 'Home')

    expect(addresses.addresses.length).toBe(1)
    expect(addresses.selectedAddress?.city).toBe('Kochi')

    setActivePinia(createPinia())

    const restored = useCustomerAddressesStore()

    expect(restored.selectedAddress?.label).toBe('Home')
  })

  it('creates an order using the selected payment method', async () => {
    await signIn()

    const cart = useCartStore()
    const orders = useOrdersStore()

    cart.addItem(biriyani)

    const order = orders.createOrder(address, 'UPI (Demo)')

    expect(order).not.toBeNull()
    expect(order?.status).toBe('Placed')
    expect(order?.paymentMethod).toBe('UPI (Demo)')
    expect(cart.itemCount).toBe(0)
  })

  it('progresses an order through the delivery lifecycle', async () => {
    await signIn()

    const cart = useCartStore()
    const orders = useOrdersStore()

    cart.addItem(biriyani)

    const order = orders.createOrder(address)

    if (!order) throw new Error('Order creation failed')

    const statuses = [
      'Confirmed',
      'Preparing',
      'Ready for pickup',
      'Out for Delivery',
      'Delivered',
    ]

    for (const status of statuses) {
      orders.advanceOrder(order.id)

      expect(
        orders.getOrderById(order.id)?.status,
      ).toBe(status)
    }

    orders.advanceOrder(order.id)

    expect(
      orders.getOrderById(order.id)?.status,
    ).toBe('Delivered')
  })

  it('advances the delivery simulation automatically', async () => {
    await signIn()

    vi.useFakeTimers()

    const cart = useCartStore()
    const orders = useOrdersStore()

    cart.addItem(biriyani)

    const order = orders.createOrder(address)

    if (!order) throw new Error('Order creation failed')

    orders.startSimulation(order.id)

    vi.advanceTimersByTime(5000)
    orders.tickDemoOrders()

    expect(
      orders.getOrderById(order.id)?.status,
    ).toBe('Confirmed')
  })

  it('cancels an order before preparation', async () => {
    await signIn()

    const cart = useCartStore()
    const orders = useOrdersStore()

    cart.addItem(biriyani)

    const order = orders.createOrder(address)

    if (!order) throw new Error('Order creation failed')

    expect(orders.cancelOrder(order.id)).toBe(true)

    expect(
      orders.getOrderById(order.id)?.status,
    ).toBe('Cancelled')
  })

  it('does not allow cancellation after preparation begins', async () => {
    await signIn()

    const cart = useCartStore()
    const orders = useOrdersStore()

    cart.addItem(biriyani)

    const order = orders.createOrder(address)

    if (!order) throw new Error('Order creation failed')

    orders.advanceOrder(order.id)
    orders.advanceOrder(order.id)

    expect(orders.cancelOrder(order.id)).toBe(false)
  })

  it('persists favourite restaurants', async () => {
    await signIn()

    const favourites = useCustomerFavouritesStore()

    favourites.toggleFavourite('restaurant-001')

    expect(
      favourites.isFavourite('restaurant-001'),
    ).toBe(true)

    setActivePinia(createPinia())

    expect(
      useCustomerFavouritesStore().isFavourite('restaurant-001'),
    ).toBe(true)
  })

  it('restores order items and quantities when reordering', () => {
    const cart = useCartStore()

    expect(
      cart.reorderItems([
        {
          menuItem: biriyani,
          quantity: 3,
        },
      ]),
    ).toBe(true)

    expect(cart.itemCount).toBe(3)
    expect(cart.subtotal).toBe(biriyani.price * 3)
  })

  it('filters restaurants by browsing area', () => {
    const discovery = useCustomerDiscoveryStore()

    discovery.area = 'Aluva'

    expect(
      discovery.matchesArea('restaurant-002'),
    ).toBe(true)

    expect(
      discovery.matchesArea('restaurant-001'),
    ).toBe(false)
  })

  it('registers protected customer routes inside the layout', () => {
    const favourites = router.resolve({
      name: 'customer-favourites',
    })

    expect(favourites.path).toBe('/favourites')
    expect(favourites.meta.requiresCustomerAuth).toBe(true)
    expect(favourites.matched.length).toBeGreaterThan(1)

    const tracking = router.resolve({
      name: 'customer-order-tracking',
      params: { id: 'QB-TEST' },
    })

    expect(tracking.path).toBe('/orders/QB-TEST/track')
    expect(tracking.meta.requiresCustomerAuth).toBe(true)
  })
})