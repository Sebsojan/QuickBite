const { buildClient } = require('../local/client.cjs')
const { localEnabled, demoRoutes } = require('../dist/shared/routes.js')
const { HttpRequest } = require('@azure/functions')

let call
const customer = 'customer-001', kitchen = 'restaurant-001', rider = 'RIDER001'
const cart = { restaurantId: kitchen, items: [{ menuItemId: 'item-001', quantity: 2 }] }
const place = (input = cart, key = 'order-1') => call('POST', 'orders', customer, input, key)
const update = (id, action, actor = kitchen) => call('PATCH', 'restaurant/orders/' + id, actor, { action })
const online = (actor = rider, isOnline = true) => call('PUT', 'rider/availability', actor, { isOnline })
const board = () => call('GET', 'rider/deliveries', rider)
const advance = (id, status, actor = rider) => call('PATCH', 'rider/deliveries/' + id, actor, { status })
async function ready(key) {
  const { data: { id } } = await place(cart, key)
  for (const action of ['accept','prepare','ready']) expect((await update(id, action)).status).toBe(200)
  return id
}

beforeEach(() => { call = buildClient() })

test('demo routes require local opt-in and stay off in Azure', () => {
  const env = { QB_LOCAL_DEMO: 'true', AZURE_FUNCTIONS_ENVIRONMENT: 'Development' }
  expect(localEnabled({})).toBe(false)
  expect(localEnabled({ QB_LOCAL_DEMO: 'true' })).toBe(false)
  expect(localEnabled({ ...env, WEBSITE_SITE_NAME: 'demo' })).toBe(false)
  expect(localEnabled({ ...env, AZURE_FUNCTIONS_ENVIRONMENT: 'Production' })).toBe(false)
  expect(localEnabled(env)).toBe(true)
})

test('restaurant sees the same order and price comes from the menu', async () => {
  const result = await place({ ...cart, total: 1 })
  expect(result.status).toBe(201)
  expect(result.data).toMatchObject({ status: 'Placed', subtotal: 360, deliveryFee: 30, total: 390 })
  expect((await call('GET', 'restaurant/orders', kitchen)).data).toEqual([result.data])
})

test('checkout retries return one order and key reuse with a new cart fails', async () => {
  const first = await place()
  const second = await place()
  expect(second.status).toBe(200)
  expect(second.data.id).toBe(first.data.id)
  expect((await place({ ...cart, items: [{ menuItemId: 'item-003', quantity: 1 }] })).status).toBe(409)
  expect((await call('GET', 'orders', customer)).data).toHaveLength(1)
})

test.each([[], [null], [{ menuItemId: 'item-004', quantity: 1 }],
  [{ menuItemId: 'item-001', quantity: 0 }], [{ menuItemId: 'item-001', quantity: 1.5 }],
  [cart.items[0], cart.items[0]]].map(items => [items]))('reject invalid cart %j', async items => {
  expect((await place({ ...cart, items })).status).toBe(400)
})

test('malformed JSON and unsupported content type produce client errors', async () => {
  const route = demoRoutes().find(r => r.name === 'placeOrder')
  for (const [type, expected] of [['application/json', 400], ['text/plain', 415]]) {
    const request = new HttpRequest({ url: 'http://localhost/api/v1/orders', method: 'POST',
      headers: { 'content-type': type, 'x-demo-actor': customer }, body: { string: '{' } })
    expect((await route.handler(request)).status).toBe(expected)
  }
})

test('missing actor, wrong role and absent checkout key are rejected', async () => {
  expect((await call('GET','orders')).status).toBe(401)
  expect((await call('GET','orders', kitchen)).status).toBe(403)
  expect((await call('POST','orders', customer, cart)).status).toBe(400)
})

test('other customers and restaurants cannot read or update this order', async () => {
  const { data: { id } } = await place()
  expect((await call('GET','orders/' + id, 'customer-002')).status).toBe(404)
  expect((await call('GET', 'restaurant/orders', 'restaurant-002')).data).toEqual([])
  expect((await update(id, 'accept', 'restaurant-002')).status).toBe(404)
})

test('restaurant rejection is final and unavailable to riders', async () => {
  const { data: { id } } = await place()
  expect((await update(id, 'ready')).status).toBe(409)
  expect((await update(id, 'reject')).data.status).toBe('Rejected')
  expect((await update(id, 'accept')).status).toBe(409)
  await online()
  expect((await board()).data.available).toEqual([])
  expect((await advance(id, 'accepted')).status).toBe(409)
})

test('offline riders cannot see or accept requests', async () => {
  const id = await ready()
  expect((await board()).data.available).toEqual([])
  expect((await advance(id, 'accepted')).status).toBe(409)
  expect((await online(rider,'true')).status).toBe(400)
})

test('only one rider claims a job, and the winner can only hold one', async () => {
  const id = await ready()
  const other = await ready('order-2')
  await online()
  await online('RIDER002')
  const results = await Promise.all([advance(id,'accepted'), advance(id,'accepted','RIDER002')])
  expect(results.map(r => r.status).sort()).toEqual([200,409])
  const [winner, loser] = results[0].status === 200 ? [rider,'RIDER002'] : ['RIDER002',rider]
  expect((await advance(id,'picked-up',loser)).status).toBe(403)
  expect((await advance(other,'accepted',winner)).status).toBe(409)
  expect((await online(winner,false)).status).toBe(409)
})

test('delivery proceeds in order and updates customer history', async () => {
  const id = await ready()
  await online()
  expect((await board()).data.available[0].id).toBe(id)
  await advance(id, 'accepted')
  expect((await advance(id, 'delivered')).status).toBe(409)
  expect((await advance(id, 'picked-up')).data.status).toBe('Out for Delivery')
  await advance(id, 'on-the-way')
  await advance(id, 'delivered')
  expect((await advance(id, 'delivered')).status).toBe(409)
  expect((await board()).data.active).toBeNull()
  expect((await call('GET', 'orders/' + id, customer)).data.status).toBe('Delivered')
  expect((await call('GET', 'orders', customer)).data[0].status).toBe('Delivered')
})
