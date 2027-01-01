export type Status = 'Pending' | 'Approved' | 'Rejected' | 'Suspended'
export type Stage =
  'Accepted' | 'At restaurant' | 'Picked up' | 'On the way' | 'At customer' | 'Delivered'
export interface Details {
  name: string
  email: string
  phone: string
  dob: string
  address: string
  state: string
  district: string
  city: string
  pin: string
  vehicle: string
  plate: string
  licence: string
  expiry: string
}
export const today = (ms = Date.now()) => new Date(ms + 19800000).toISOString().slice(0, 10)
export const stages: Stage[] = [
  'Accepted',
  'At restaurant',
  'Picked up',
  'On the way',
  'At customer',
  'Delivered',
]
export const docs = [
  'Profile photo',
  'Identity proof',
  'Driving licence',
  'Vehicle RC',
  'Insurance (optional)',
]
export const money = (v: number) => '₹' + v.toLocaleString('en-IN')
export const blank = (): Details => ({
  name: '',
  email: '',
  phone: '',
  dob: '',
  address: '',
  state: 'Kerala',
  district: '',
  city: '',
  pin: '',
  vehicle: '',
  plate: '',
  licence: '',
  expiry: '',
})
export interface Rider extends Details {
  id: string
  status: Status
  reason: string
  since: number | null
  linked: boolean
  last4?: string
}
export interface Job {
  id: string
  restaurant: string
  items: string
  fee: number
  bill: number
  city: string
  stage: Stage | 'Ready' | 'Placed'
  pickup: string
  km?: number
  finished: number
  week: string
  settled: number | null
  rider?: string
  address?: import('../../types').DeliveryAddress
}
export interface Payout {
  id: string
  provider: string
  rider?: string
  status: string
  week: string
  amount: number
  created: number
  remote?: string
}
interface Issue {
  id: string
  rider: string
  body: string
  created: number
}
export interface Board {
  email: string
  me: Rider | null
  offers?: Job[]
  task?: Job | null
  history?: Job[]
  payouts?: Payout[]
  issues?: Issue[]
  provider?: string
  serverTime?: number
}
export interface Office {
  users: Rider[]
  orders: Job[]
  payouts: Payout[]
  issues: Issue[]
  provider: string
}
export type Period = 'Daily' | 'Weekly' | 'Monthly'
export function interval(period: Period, iso: string, offset = 0) {
  const date = new Date(iso + 'T00:00Z')
  const format = () => date.toISOString().slice(0, 10)
  if (period === 'Monthly') date.setUTCMonth(date.getUTCMonth() + offset, 1)
  else
    date.setUTCDate(
      date.getUTCDate() + (period === 'Weekly' ? 7 * offset - ((date.getUTCDay() + 6) % 7) : offset),
    )
  const start = format()
  if (period === 'Monthly') date.setUTCMonth(date.getUTCMonth() + 1, 0)
  if (period === 'Weekly') date.setUTCDate(date.getUTCDate() + 6)
  return { start, end: format() }
}
export const display = (iso: string) =>
  new Date(iso + 'T00:00Z').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
export const sum = (jobs: Job[]) => jobs.reduce((s, j) => s + j.fee, 0)
