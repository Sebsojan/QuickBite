const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { buildClient } = require('./client.cjs')

async function run(useHost) {
  const call = buildClient(useHost)
  const customer = 'customer-001', kitchen = 'restaurant-001', rider = 'RIDER001'
  const key = randomUUID()
  console.log(useHost ? 'Running against local Azure Functions on port 7071' : 'Running local handlers in memory')
  const probe = await call('GET', 'health')
  assert.equal(probe.data.status, 'ok')
  const body = { restaurantId: kitchen, items: [{ menuItemId: 'item-001', quantity: 2 }] }
  const placed = await call('POST', 'orders', customer, body, key)
  assert.equal(placed.status, 201)
  const order = placed.data
  assert.equal(order.total, 390)
  assert.equal(order.status, 'Placed')
  console.log('Customer   ', order.id, 'Placed | 2 x Chicken Biriyani + delivery = INR', order.total)
  const retry = await call('POST', 'orders', customer, body, key)
  assert.equal(retry.status, 200)
  assert.equal(retry.data.id, order.id)
  const inbox = await call('GET', 'restaurant/orders', kitchen)
  assert.equal(inbox.data.filter(o => o.id === order.id).length, 1)
  console.log('Restaurant  Received the same order once, including after a checkout retry')
  for (const [action, expected] of [['accept','Confirmed'], ['prepare','Preparing'], ['ready','Ready for pickup']]) {
    const result = await call('PATCH', 'restaurant/orders/' + order.id, kitchen, { action })
    assert.equal(result.data.status, expected)
    console.log('Restaurant ', expected)
  }
  const online = await call('PUT', 'rider/availability', rider, { isOnline: true })
  assert.equal(online.data.isOnline, true)
  const board = await call('GET', 'rider/deliveries', rider)
  assert.ok(board.data.available.some(o => o.id === order.id), 'No open offer. Finish any active delivery or restart the local host.')
  for (const status of ['accepted', 'picked-up', 'on-the-way', 'delivered']) {
    const result = await call('PATCH', 'rider/deliveries/' + order.id, rider, { status })
    assert.equal(result.data.delivery?.status, status)
    console.log('Rider      ', status)
  }
  const tracked = await call('GET', 'orders/' + order.id, customer)
  assert.equal(tracked.data.status, 'Delivered')
  const history = await call('GET', 'orders', customer)
  assert.ok(history.data.some(o => o.id === order.id && o.status === 'Delivered'))
  const offline = await call('PUT', 'rider/availability', rider, { isOnline: false })
  assert.equal(offline.data.isOnline, false)
  console.log('PASS | Customer history shows Delivered')
}

if (require.main === module) run(process.argv.includes('--host')).catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
