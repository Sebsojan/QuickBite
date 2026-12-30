import type { HttpMethod, HttpRequest, HttpResponseInit } from '@azure/functions'
import { ApiError, check, DemoStore } from './model'
import { placeOrder } from '../orders/checkout'
import { updateKitchen } from '../restaurants/orders'
import { availability, riderBoard, deliver } from '../riders/deliveries'

type Role = 'customer' | 'restaurant' | 'rider'
const actors = new Map<string, Role>([
  ['customer-001', 'customer'], ['customer-002', 'customer'],
  ['restaurant-001', 'restaurant'], ['restaurant-002', 'restaurant'],
  ['RIDER001', 'rider'], ['RIDER002', 'rider']
])

type RequestHandler = (request: HttpRequest) => Promise<HttpResponseInit>
export interface Route {
  name: string
  method: HttpMethod
  route: string
  handler: RequestHandler
}

export function localEnabled(env: NodeJS.ProcessEnv) {
  return env.QB_LOCAL_DEMO === 'true' && env.AZURE_FUNCTIONS_ENVIRONMENT === 'Development'
    && !env.WEBSITE_INSTANCE_ID && !env.WEBSITE_SITE_NAME && !env.CONTAINER_APP_NAME
}

export const health: Route = {
  name: 'quickbiteHealth', method: 'GET', route: 'v1/health',
  handler: async () => ({ status: 200, jsonBody: { service: 'quickbite', status: 'ok' } })
}

// X-Demo-Actor selects a fake persona for local tests. It is never an identity credential.
export function demoRoutes(db = new DemoStore()): Route[] {
  const routes: Route[] = []
  function register(name: string, method: HttpMethod, path: string, role: Role,
    run: (actor: string, body: unknown, req: HttpRequest) => HttpResponseInit) {
    const handler: RequestHandler = async req => {
      try {
        const actor = req.headers.get('x-demo-actor')
        check(actor && actors.has(actor), 401, 'Select a local demo actor')
        check(actors.get(actor) === role, 403, 'Wrong demo role')
        let body: unknown
        if (method !== 'GET') {
          check(req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() === 'application/json',
            415, 'Use application/json')
          try { body = await req.json() }
          catch { throw new ApiError(400, 'Malformed JSON') }
        }
        return run(actor, body, req)
      } catch (error) {
        if (error instanceof ApiError) return { status: error.status, jsonBody: { error: error.message } }
        throw error
      }
    }
    routes.push({ name, method, route: 'v1/' + path, handler })
  }

  function ok(value: unknown): HttpResponseInit { return { status: 200, jsonBody: value } }

  register('placeOrder', 'POST', 'orders', 'customer', (actor, body, req) =>
    placeOrder(db, actor, body, req.headers.get('idempotency-key')))
  register('orderHistory', 'GET', 'orders', 'customer', actor =>
    ok(db.list().filter(o => o.customerId === actor).reverse()))
  register('trackOrder', 'GET', 'orders/{id}', 'customer', (actor, _, req) => {
    const order = db.get(req.params.id!)
    check(order.customerId === actor, 404, 'Order not found')
    return ok(order)
  })
  register('kitchenOrders', 'GET', 'restaurant/orders', 'restaurant', actor =>
    ok(db.list().filter(o => o.restaurantId === actor).reverse()))
  register('updateKitchen', 'PATCH', 'restaurant/orders/{id}', 'restaurant', (actor, body, req) =>
    ok(updateKitchen(db, actor, req.params.id!, body)))
  register('riderAvailability', 'PUT', 'rider/availability', 'rider', (actor, body) =>
    ok(availability(db, actor, body)))
  register('riderDeliveries', 'GET', 'rider/deliveries', 'rider', actor =>
    ok(riderBoard(db, actor)))
  register('updateDelivery', 'PATCH', 'rider/deliveries/{id}', 'rider', (actor, body, req) =>
    ok(deliver(db, actor, req.params.id!, body)))
  return routes
}
