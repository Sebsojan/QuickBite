export interface Restaurant {
  id: string
  name: string
  cuisine: string
  image: string
  rating: number
  deliveryTime: string
}

export interface MenuItem {
  id: string
  restaurantId: string
  name: string
  description: string
  price: number
  image: string
  category: string
  isAvailable: boolean
}

export interface CartItem {
  menuItem: MenuItem
  quantity: number
}

export interface DeliveryAddress {
  fullName: string
  phone: string
  house: string
  street: string
  city: string
  state: string
  pincode: string
  landmark?: string
}

export type OrderStatus =
  | 'Placed'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready for pickup'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Rejected'
export type PaymentMethod =
  | 'Cash on delivery'
  | 'UPI (Demo)'
  | 'Card (Demo)'
export interface Order {
  id: string
  items: CartItem[]
  subtotal: number
  deliveryFee: number
  total: number
  address: DeliveryAddress
  status: OrderStatus
  paymentMethod?: PaymentMethod
  statusUpdatedAt?: string
demoNextUpdateAt?: number
  createdAt: string

}

export interface Customer {
  id: string
  name: string
  email: string
}
