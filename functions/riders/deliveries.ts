import { check, DemoStore, DeliveryStatus, record } from '../shared/model'

function activeDelivery(db: DemoStore, riderId: string) {
  return db.list().find(o => o.delivery?.riderId === riderId && o.delivery.status !== 'delivered')
}

export function availability(db: DemoStore, riderId: string, input: unknown) {
  check(record(input) && typeof input.isOnline === 'boolean', 400, 'isOnline must be a boolean')
  check(input.isOnline || !activeDelivery(db, riderId), 409, 'Finish the active delivery first')
  if (input.isOnline) db.online.add(riderId)
  else db.online.delete(riderId)
  return { riderId, isOnline: input.isOnline }
}

export function riderBoard(db: DemoStore, riderId: string) {
  const active = activeDelivery(db, riderId)
  const isOnline = db.online.has(riderId)
  const available = !isOnline || active ? [] : db.list()
    .filter(o => o.status === 'Ready for pickup' && !o.delivery)
    .map(({ id, restaurantId, status }) => ({ id, restaurantId, status }))
  return { isOnline, available, active: active ?? null }
}

const next = new Map<DeliveryStatus, DeliveryStatus>([
  ['accepted', 'picked-up'], ['picked-up', 'on-the-way'], ['on-the-way', 'delivered']
])

export function deliver(db: DemoStore, riderId: string, id: string, input: unknown) {
  check(record(input) && typeof input.status === 'string', 400, 'Delivery status required')
  const order = db.get(id)
  check(db.online.has(riderId), 409, 'Go online first')
  if (input.status === 'accepted') {
    check(!activeDelivery(db, riderId), 409, 'Rider already has an active delivery')
    check(order.status === 'Ready for pickup' && !order.delivery, 409, 'Delivery unavailable')
    order.delivery = { riderId, status: 'accepted' }
  } else {
    check(order.delivery, 409, 'Accept this delivery first')
    check(order.delivery.riderId === riderId, 403, 'Assigned to another rider')
    const expected = next.get(order.delivery.status)
    check(expected && input.status === expected, 409, 'Invalid delivery transition')
    order.delivery.status = expected
    order.status = expected === 'delivered' ? 'Delivered' : 'Out for Delivery'
  }
  order.statusUpdatedAt = new Date().toISOString()
  return order
}
