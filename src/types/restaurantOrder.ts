export type RestaurantOrderStatus =
  | 'New'
  | 'Preparing'
  | 'Ready'
  | 'With rider'
  | 'Completed'
  | 'Declined'
  | 'Expired'

export type RestaurantOrderItem = {
  id: number
  name: string
  photo: string
  quantity: number
  unitPrice: number
  instructions?: string
}

export type KitchenTicket = {
  id: string
  orderId: number
  restaurantName: string
  items: RestaurantOrderItem[]
  instructions?: string
  acceptedAt: number
  preparationMinutes: number
  printCount: number
  lastPrintedAt: number
}

export type RestaurantOrder = {
  id: number

  customerName: string
  items: RestaurantOrderItem[]

  // Compatibility with our existing Overview page.
  dish: string
  photo: string
  amount: number
  quantity: number

  received: number
  status: RestaurantOrderStatus

  note?: string
  prep?: number

  acceptedAt?: number
  readyAt?: number
  pickedUpAt?: number
  completedAt?: number
  closedAt?: number

  declineReason?: string

  riderName?: string

  ticket?: KitchenTicket
}

export const activeOrderStatuses: RestaurantOrderStatus[] = [
  'New',
  'Preparing',
  'Ready',
  'With rider',
]

export const historyOrderStatuses: RestaurantOrderStatus[] = [
  'Completed',
  'Declined',
  'Expired',
]

export const preparationOptions = [
  10,
  15,
  20,
  30,
  45,
  60,
] as const

export const orderResponseSeconds = 180

export const declineReasons = [
  'Item unavailable',
  'Kitchen at full capacity',
  'Unable to fulfil special instructions',
  'Temporary operational issue',
  'Other',
] as const