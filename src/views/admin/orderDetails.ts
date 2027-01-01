import { orders, type OrderStatus } from './adminDemo'
import { riders } from './riders'

export type Order = (typeof orders)[number]
export type Cancellation = { reason: string; at: string }
export type Cancellations = Record<string, Cancellation>
export const cancellationKey = 'quickbite.demo.orderCancellations'
export const canCancel = (status: OrderStatus) => status === 'Pending' || status === 'Preparing'
export function effectiveStatus(order: Order, cancellations: Cancellations): OrderStatus {
  return cancellations[order.id] && canCancel(order.status) ? 'Cancelled' : order.status
}
export function readCancellations(): Cancellations {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(cancellationKey) ?? '{}')
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
    return Object.fromEntries(Object.entries(saved).filter(([id, value]) =>
      id.startsWith('QB') && value && typeof value.reason === 'string' &&
      typeof value.at === 'string' && !Number.isNaN(Date.parse(value.at)),
    ))
  } catch { return {} }
}
export const summarize = (list: { status: OrderStatus }[]) => ({
  total: list.length,
  inProgress: list.filter(o => o.status === 'Pending' || o.status === 'Preparing' || o.status === 'On the way').length,
  delivered: list.filter(o => o.status === 'Delivered').length,
  cancelled: list.filter(o => o.status === 'Cancelled').length,
})
const meals: Record<string, string> = {
  'Malabar Kitchen': 'Chicken biryani', 'Biryani House': 'Hyderabadi biryani',
  'Pizza Corner': 'Margherita pizza', 'South Bites': 'Masala dosa',
  'Wok & Roll': 'Veg noodles', 'The Pantry': 'Grilled sandwich',
  'Café Mint': 'Pasta', 'Bombay Street': 'Chicken roll',
}
const assigned = riders.filter(r => r.initial === 'Active')
export function orderDetails(order: Order, state: OrderStatus, cancellation?: Cancellation) {
  const original = orders.find(o => o.id === order.id) ?? order
  const index = Math.abs(Number(order.id.slice(2)))
  const delivery = 40
  const drink = 45
  const items = [
    { name: meals[order.restaurant] ?? 'Meal', quantity: 1, amount: order.amount - delivery - drink },
    { name: 'Lime soda', quantity: 1, amount: drink },
  ]
  const method = index % 3 === 0 ? 'Cash on delivery' : index % 3 === 1 ? 'UPI' : 'Card'
  const payment = state === 'Cancelled'
    ? method === 'Cash on delivery' ? 'No payment collected' : 'Refund to review (demo)'
    : method === 'Cash on delivery' && state !== 'Delivered' ? 'Due on delivery' : 'Paid (demo)'
  const rider = original.status === 'Delivered' || original.status === 'On the way'
    ? assigned[index % assigned.length]?.name ?? 'Assigned rider' : 'Not assigned'
  const steps = ['Placed', 'Preparing', 'Picked up', 'On the way', 'Delivered']
  const reached = original.status === 'Delivered' ? 4 : original.status === 'On the way' ? 3 : original.status === 'Preparing' ? 1 : 0
  const timeline = steps.map((label, i) => ({
    label,
    state: i < reached || (i === reached && (state === 'Delivered' || state === 'Cancelled')) ? 'complete' : i === reached ? 'current' : 'upcoming',
    text: i === 0 ? order.time : i < reached || (i === reached && (state === 'Delivered' || state === 'Cancelled')) ? 'Completed' : i === reached ? 'Current stage' : state === 'Cancelled' ? 'Not reached' : 'Upcoming',
  }))
  if (state === 'Cancelled') {
    timeline.splice(reached + 1)
    timeline.push({ label: 'Cancelled', state: 'cancelled', text: cancellation ? new Date(cancellation.at).toLocaleString('en-IN') : 'Demo cancellation' })
  }
  return { items, delivery, method, payment, rider, timeline }
}
