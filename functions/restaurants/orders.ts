import { check, DemoStore, OrderStatus, record } from '../shared/model'

const transitions = new Map<string, [OrderStatus, OrderStatus]>([
  ['accept', ['Placed', 'Confirmed']],
  ['reject', ['Placed', 'Rejected']],
  ['prepare', ['Confirmed', 'Preparing']],
  ['ready', ['Preparing', 'Ready for pickup']]
])

export function updateKitchen(db: DemoStore, restaurantId: string, id: string, input: unknown) {
  const order = db.get(id)
  check(order.restaurantId === restaurantId, 404, 'Order not found')
  check(record(input) && typeof input.action === 'string', 400, 'Action required')
  const step = transitions.get(input.action)
  check(step, 400, 'Choose accept, reject, prepare or ready')
  check(order.status === step[0], 409, 'Invalid kitchen action for this order')
  order.status = step[1]
  order.statusUpdatedAt = new Date().toISOString()
  return order
}
