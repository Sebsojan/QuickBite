import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import { useRestaurantSession } from './restaurantSession'
import { playOrderChime } from '../utils/orderChime'

import {
  activeOrderStatuses,
  historyOrderStatuses,
  orderResponseSeconds,
  preparationOptions,
  type RestaurantOrder,
  type RestaurantOrderItem,
  type RestaurantOrderStatus,
  type KitchenTicket,
} from '../types/restaurantOrder'

import noodles from '../assets/restaurant-dashboard/dish-0.webp'
import burger from '../assets/restaurant-dashboard/dish-1.webp'
import pizza from '../assets/restaurant-dashboard/dish-2.webp'
import biryani from '../assets/restaurant-dashboard/dish-3.webp'
import pasta from '../assets/restaurant-dashboard/dish-4.webp'
import salad from '../assets/restaurant-dashboard/dish-5.webp'

const dishCatalog = [
  {
    id: 1,
    name: 'Classic Chicken Burger',
    photo: burger,
    unitPrice: 299,
  },
  {
    id: 2,
    name: 'Penne Arrabbiata',
    photo: pasta,
    unitPrice: 349,
  },
  {
    id: 3,
    name: 'Chicken Biryani',
    photo: biryani,
    unitPrice: 399,
  },
  {
    id: 4,
    name: 'Chilli Garlic Noodles',
    photo: noodles,
    unitPrice: 329,
  },
  {
    id: 5,
    name: 'Caesar Salad',
    photo: salad,
    unitPrice: 279,
  },
  {
    id: 6,
    name: 'Margherita Pizza',
    photo: pizza,
    unitPrice: 319,
  },
]

function makeItem(
  index: number,
  quantity = 1,
  instructions?: string,
): RestaurantOrderItem {
  return {
    ...dishCatalog[index]!,
    quantity,
    instructions,
  }
}

function makeOrder(
  id: number,
  customerName: string,
  items: RestaurantOrderItem[],
  received: number,
  status: RestaurantOrderStatus = 'New',
  note?: string,
): RestaurantOrder {
  const firstItem = items[0]

  return {
    id,
    customerName,
    items,

    dish:
      (firstItem?.name ?? 'Order') +
      (
        items.length > 1
          ? ` + ${items.length - 1} more`
          : ''
      ),

    photo: firstItem?.photo ?? '',

    amount: items.reduce(
      (total, item) =>
        total + item.unitPrice * item.quantity,
      0,
    ),

    quantity: items.reduce(
      (total, item) => total + item.quantity,
      0,
    ),

    received,
    status,
    note,
  }
}

function makeTicket(
  order: RestaurantOrder,
  restaurantName: string,
  acceptedAt: number,
  preparationMinutes: number,
): KitchenTicket {
  return {
    id: `KOT-${order.id}`,
    orderId: order.id,
    restaurantName,

    items: order.items.map(
      (item) => ({ ...item }),
    ),

    instructions: order.note,

    acceptedAt,
    preparationMinutes,

    printCount: 1,
    lastPrintedAt: acceptedAt,
  }
}

export function getOrderRemaining(
  order: RestaurantOrder,
  now = Date.now(),
) {
  return Math.max(
    0,
    orderResponseSeconds -
      Math.floor((now - order.received) / 1000),
  )
}

export function getPreparationRemaining(
  order: RestaurantOrder,
  now = Date.now(),
) {
  if (!order.acceptedAt || !order.prep) {
    return 0
  }

  return Math.max(
    0,
    Math.ceil(
      (
        order.acceptedAt +
        order.prep * 60000 -
        now
      ) / 1000,
    ),
  )
}

function createDemoOrders(
  restaurantName: string,
): RestaurantOrder[] {
  const now = Date.now()

  const active = [
    makeOrder(
      1045,
      'Alex Mathew',
      [
        makeItem(0, 2, 'No onions'),
        makeItem(4),
      ],
      now - 42000,
      'New',
      'Pack the items separately.',
    ),

    makeOrder(
      1044,
      'Sarah Thomas',
      [makeItem(1)],
      now - 85000,
    ),

    makeOrder(
      1043,
      'Arjun Nair',
      [makeItem(2, 2)],
      now - 12 * 60000,
      'Preparing',
    ),

    makeOrder(
      1042,
      'Riya Joseph',
      [makeItem(3)],
      now - 15 * 60000,
      'Preparing',
    ),

    makeOrder(
      1041,
      'Adil Mohammed',
      [makeItem(4)],
      now - 23 * 60000,
      'Ready',
    ),
  ]

  active.forEach((order) => {
    if (order.status === 'New') return

    order.acceptedAt =
      order.received + 60000

    order.prep =
      order.id === 1043 ? 20 : 15

    order.ticket = makeTicket(
      order,
      restaurantName,
      order.acceptedAt,
      order.prep,
    )

    if (order.status === 'Ready') {
      order.readyAt =
        order.acceptedAt + order.prep * 60000
    }
  })

  const completed = Array.from(
    { length: 32 },
    (_, index) => {
      const received =
        now - (35 + index * 12) * 60000

      const order = makeOrder(
        1040 - index,
        'Demo customer',
        [
          {
            ...makeItem(
              index % dishCatalog.length,
            ),
            unitPrice:
              index === 31 ? 298 : 262,
          },
        ],
        received,
        'Completed',
      )

      order.acceptedAt = received + 60000
      order.prep = 15
      order.readyAt = received + 16 * 60000
      order.pickedUpAt = received + 18 * 60000
      order.completedAt = received + 30 * 60000
      order.riderName = 'Demo rider'

      order.ticket = makeTicket(
        order,
        restaurantName,
        order.acceptedAt,
        order.prep,
      )

      return order
    },
  )

  return [...active, ...completed]
}

export const useRestaurantOrders = defineStore(
  'restaurantOrders',
  () => {
    const session = useRestaurantSession()

    const ordersByEmail = ref<
      Record<string, RestaurantOrder[]>
    >({})

    const activeEmail = computed(
      () => session.restaurant?.email ?? '',
    )

    const orders = computed(() =>
      ordersByEmail.value[activeEmail.value] ?? [],
    )
    watch(
      activeEmail,
      (email) => {
        if (!email) return

        if (!(email in ordersByEmail.value)) {
          ordersByEmail.value[email] =
            email === 'ready@example.com'
              ? createDemoOrders(
                  session.restaurant?.name ??
                    'Clover Kitchen',
                )
              : []
        }

        expireNewOrders()
      },
      {
        immediate: true,
        flush: 'sync',
      },
    )

    

    const activeOrders = computed(() =>
      orders.value.filter((order) =>
        activeOrderStatuses.includes(
          order.status,
        ),
      ),
    )

    const historyOrders = computed(() =>
      orders.value.filter((order) =>
        historyOrderStatuses.includes(
          order.status,
        ),
      ),
    )

    const newOrderCount = computed(() =>
      orders.value.filter(
        (order) => order.status === 'New',
      ).length,
    )

    const completedOrders = computed(() =>
      orders.value.filter(
        (order) => order.status === 'Completed',
      ),
    )

    const revenue = computed(() =>
      completedOrders.value.reduce(
        (total, order) => total + order.amount,
        0,
      ),
    )

    function findOrder(id: number) {
      return orders.value.find(
        (order) => order.id === id,
      )
    }

    function count(
      status: RestaurantOrderStatus,
    ) {
      return orders.value.filter(
        (order) => order.status === status,
      ).length
    }

    function acceptOrder(
      id: number,
      preparationMinutes: number,
    ) {
      const order = findOrder(id)

      if (!order || order.status !== 'New') {
        return false
      }

      if (getOrderRemaining(order) <= 0) {
        expireNewOrders()
        return false
      }

      if (
        !preparationOptions.some(
          (time) => time === preparationMinutes,
        )
      ) {
        return false
      }

      const now = Date.now()

      order.status = 'Preparing'
      order.prep = preparationMinutes
      order.acceptedAt = now

      // Automatically generate a simulated KOT.
      order.ticket = makeTicket(
        order,
        session.restaurant?.name ?? 'Restaurant',
        now,
        preparationMinutes,
      )

      return true
    }

    function declineOrder(
      id: number,
      reason: string,
    ) {
      const order = findOrder(id)

      if (
        !order ||
        order.status !== 'New' ||
        !reason.trim()
      ) {
        return false
      }

      if (getOrderRemaining(order) <= 0) {
        expireNewOrders()
        return false
      }

      order.status = 'Declined'
      order.closedAt = Date.now()
      order.declineReason = reason.trim()

      return true
    }

    function expireNewOrders() {
      const now = Date.now()

      const expiredIds: number[] = []

      orders.value.forEach((order) => {
        if (
          order.status === 'New' &&
          getOrderRemaining(order, now) === 0
        ) {
          order.status = 'Expired'
          order.closedAt = now

          order.declineReason =
            'Response time expired'

          expiredIds.push(order.id)
        }
      })

      return expiredIds
    }

    function markReady(id: number) {
      const order = findOrder(id)

      if (
        !order ||
        order.status !== 'Preparing'
      ) {
        return false
      }

      order.status = 'Ready'
      order.readyAt = Date.now()

      return true
    }

    function simulatePickup(id: number) {
      const order = findOrder(id)

      if (!order || order.status !== 'Ready') {
        return false
      }

      order.status = 'With rider'
      order.pickedUpAt = Date.now()
      order.riderName = 'Demo rider'

      return true
    }

    function simulateCompletion(id: number) {
      const order = findOrder(id)

      if (
        !order ||
        order.status !== 'With rider'
      ) {
        return false
      }

      order.status = 'Completed'
      order.completedAt = Date.now()

      return true
    }

    function reprintTicket(id: number) {
      const order = findOrder(id)

      if (!order?.ticket) return false

      if (
        order.status !== 'Preparing' &&
        order.status !== 'Ready'
      ) {
        return false
      }

      order.ticket.printCount += 1
      order.ticket.lastPrintedAt = Date.now()

      return true
    }

    function simulateIncomingOrder() {
      if (
        !session.restaurant?.approved ||
        !session.restaurant.profile ||
        !session.acceptingOrders ||
        !activeEmail.value
      ) {
        return false
      }

      const nextId =
        Math.max(
          1045,
          ...orders.value.map(
            (order) => order.id,
          ),
        ) + 1

      const index =
        (nextId - 1046) % dishCatalog.length

      const order = makeOrder(
        nextId,
        'Demo customer',
        [
          makeItem(index),
          makeItem(
            (index + 2) % dishCatalog.length,
          ),
        ],
        Date.now(),
      )

      const accountOrders =
        ordersByEmail.value[activeEmail.value]

      if (!accountOrders) return false

      accountOrders.unshift(order)

      if (session.orderSoundEnabled) {
        void playOrderChime()
      }

      return true
    }

    return {
      ordersByEmail,
      orders,
      activeOrders,
      historyOrders,
      newOrderCount,
      completedOrders,
      revenue,

      findOrder,
      count,
      acceptOrder,
      declineOrder,
      expireNewOrders,
      markReady,
      simulatePickup,
      simulateCompletion,
      reprintTicket,
      simulateIncomingOrder,
    }
  },
)