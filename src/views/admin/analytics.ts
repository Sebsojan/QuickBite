import { days, type OrderStatus } from './adminDemo'
import { type Order } from './orderDetails'
import { restaurants, status } from './restaurants'
import { directoryRiders, riderStatus, riderOnline } from './riders'

export const statusColors: Record<OrderStatus, string> = {
  Delivered: '#35cb87', Pending: '#f6bf58', Preparing: '#f09350',
  'On the way': '#60aff0', Cancelled: '#e63760',
}
export const riderColors: Record<string, string> = {
  Online: '#35cb87', Offline: '#9297a5', Pending: '#f6bf58',
  Suspended: '#8b78bc', Rejected: '#e63760',
}
export const percent = (n: number, total: number) => total ? n * 100 / total : 0
export const pct = (n: number, total: number) => percent(n, total).toFixed(1) + '%'

export function report(orders: Order[], decisions: Record<string, string>, range: number) {
  const selected = orders.filter(o => o.daysAgo < range)
  const daily = days.slice(-range).map(d => ({ date: d.date, count: 0, revenue: 0 }))
  const groups = new Map<string, { name: string; delivered: number; revenue: number }>()
  const counts: Record<OrderStatus, number> = { Delivered: 0, Pending: 0, Preparing: 0, 'On the way': 0, Cancelled: 0 }
  let revenue = 0
  for (const order of selected) {
    counts[order.status]++
    const day = daily[daily.length - 1 - order.daysAgo]
    if (day) day.count++
    if (order.status !== 'Delivered') continue
    revenue += order.amount
    if (day) day.revenue += order.amount
    const group = groups.get(order.restaurant) ?? { name: order.restaurant, delivered: 0, revenue: 0 }
    group.delivered++
    group.revenue += order.amount
    groups.set(order.restaurant, group)
  }
  const total = selected.length
  const restaurantRanking = [...groups.values()].sort((a,b) => b.delivered - a.delivered || b.revenue - a.revenue || a.name.localeCompare(b.name))
  const riderCounts: Record<string, number> = { Online: 0, Offline: 0, Pending: 0, Suspended: 0, Rejected: 0 }
  for (const r of directoryRiders.value) {
    const state = riderStatus(r, decisions)
    const category = state === 'Active' ? (riderOnline(r, decisions) ? 'Online' : 'Offline') : state
    if (category in riderCounts) riderCounts[category]!++
  }
  const restaurantCounts = { Active: 0, Pending: 0, Suspended: 0, Rejected: 0 }
  for (const r of restaurants) {
    const state = status(r, decisions)
    if (state in restaurantCounts) restaurantCounts[state as keyof typeof restaurantCounts]++
  }
  return {
    total, revenue, counts, daily, restaurantRanking, riderCounts, restaurantCounts,
    average: counts.Delivered ? revenue / counts.Delivered : 0,
    completion: percent(counts.Delivered, total),
    cancellation: percent(counts.Cancelled, total),
    activeRiders: riderCounts.Online! + riderCounts.Offline!,
    totalRiders: directoryRiders.value.length,
    totalRestaurants: restaurants.length,
  }
}
export type AnalyticsReport = ReturnType<typeof report>
export const localDate = (d: Date) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-')
export function reportCsv(data: AnalyticsReport, range: number) {
  const rows: (string | number)[][] = [
    ['Section', 'Metric or name', 'Date or scope', 'Count or value', 'Revenue INR'],
    ['Summary', 'Total orders', range + ' days', data.total, ''],
    ['Summary', 'Delivered revenue', range + ' days', '', data.revenue],
    ['Summary', 'Average delivered order value INR', range + ' days', data.average.toFixed(2), ''],
    ['Summary', 'Completion rate %', range + ' days', data.completion.toFixed(2), ''],
    ['Summary', 'Cancellation rate %', range + ' days', data.cancellation.toFixed(2), ''],
    ...Object.entries(data.counts).map(([name,count]) => ['Order status', name, range + ' days', count, '']),
    ...data.daily.map(d => ['Daily trend', 'Placed orders and delivered revenue', localDate(d.date), d.count, d.revenue]),
    ...data.restaurantRanking.map(r => ['Restaurant ranking', r.name, range + ' days', r.delivered, r.revenue]),
    ...Object.entries(data.restaurantCounts).map(([name,count]) => ['Restaurant status', name, 'Current snapshot', count, '']),
    ...Object.entries(data.riderCounts).map(([name,count]) => ['Rider availability', name, 'Current snapshot', count, '']),
  ]
  return '\uFEFF' + rows.map(row => row.map(value => '"' + String(value).replaceAll('"','""') + '"').join(',')).join('\r\n')
}
