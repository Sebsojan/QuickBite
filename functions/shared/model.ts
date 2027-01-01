import { randomUUID } from 'node:crypto'

export type OrderStatus = 'Placed' | 'Confirmed' | 'Preparing' | 'Ready for pickup'
  | 'Out for Delivery' | 'Delivered' | 'Rejected'
export type DeliveryStatus = 'accepted' | 'picked-up' | 'on-the-way' | 'delivered'

export interface Order {
  id: string
  restaurantId: string
  customerId: string
  items: { menuItemId: string, name: string, quantity: number, unitPrice: number }[]
  subtotal: number
  deliveryFee: number
  total: number
  status: OrderStatus
  delivery?: { riderId: string, status: DeliveryStatus }
  createdAt: string
  statusUpdatedAt: string
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

export function check(condition: unknown, status: number, message: string): asserts condition {
  if (!condition) throw new ApiError(status, message)
}

export function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

// This repository belongs to one local demo process. Replace it with conditional
// Cosmos writes and Durable events before running with more than one worker.
export class DemoStore {
  readonly orders = new Map<string, Order>()
  readonly online = new Set<string>()
  readonly requests = new Map<string, { orderId: string, fingerprint: string }>()

  get(id: string): Order {
    const order = this.orders.get(id)
    check(order, 404, 'Order not found')
    return order
  }

  add(fields: Pick<Order, 'customerId' | 'restaurantId' | 'items'>) {
    const now = new Date().toISOString()
    const subtotal = fields.items.reduce((n, line) => n + line.quantity * line.unitPrice, 0)
    const deliveryFee = 30
    const order: Order = {
      ...fields, id: 'QB-' + randomUUID(), status: 'Placed',
      subtotal, deliveryFee, total: subtotal + deliveryFee, createdAt: now, statusUpdatedAt: now
    }
    this.orders.set(order.id, order)
    return order
  }

  list() { return Array.from(this.orders.values()) }
}
