import { check, DemoStore, record } from '../shared/model'

// Only the first restaurant is seeded. Never use a price supplied by the browser.
const menu = new Map([
  ['item-001', { name: 'Chicken Biriyani', unitPrice: 180 }],
  ['item-002', { name: 'Paneer Butter Masala', unitPrice: 160 }],
  ['item-003', { name: 'Porotta', unitPrice: 15 }]
])

export function placeOrder(db: DemoStore, customerId: string, input: unknown, key: string | null) {
  check(key && /^[a-zA-Z0-9_-]{1,80}$/.test(key), 400, 'Supply an Idempotency-Key')
  check(record(input) && input.restaurantId === 'restaurant-001', 400, 'Use restaurant-001')
  check(Array.isArray(input.items) && input.items.length >= 1 && input.items.length <= menu.size,
    400, 'Choose one to three distinct menu items')
  const seen = new Set<string>()
  const items = input.items.map((line: unknown) => {
    check(record(line) && typeof line.menuItemId === 'string', 400, 'Invalid menu item')
    const { menuItemId, quantity } = line
    const item = menu.get(menuItemId)
    check(item && !seen.has(menuItemId), 400, 'Unknown or repeated menu item')
    check(typeof quantity === 'number' && Number.isInteger(quantity) && quantity >= 1 && quantity <= 20,
      400, 'Quantity must be an integer from 1 to 20')
    seen.add(menuItemId)
    return { menuItemId, quantity, ...item }
  })
  const fingerprint = JSON.stringify([input.restaurantId, items])
  const requestKey = customerId + ':' + key
  const prior = db.requests.get(requestKey)
  if (prior) {
    check(prior.fingerprint === fingerprint, 409, 'Key already used for a different order')
    return { status: 200, jsonBody: db.get(prior.orderId) }
  }
  const order = db.add({ customerId, restaurantId: input.restaurantId, items })
  db.requests.set(requestKey, { fingerprint, orderId: order.id })
  return { status: 201, jsonBody: order }
}
