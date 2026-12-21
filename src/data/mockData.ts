import type { Customer, MenuItem, Restaurant } from '../types'

export const mockCustomer: Customer = {
  id: 'customer-001',
  name: 'Athul',
  email: 'athul@example.com',
}

export const mockRestaurants: Restaurant[] = [
  {
    id: 'restaurant-001',
    name: 'Spice Garden',
    cuisine: 'Indian, Kerala',
    image: 'https://placehold.co/600x400?text=Spice+Garden',
    rating: 4.5,
    deliveryTime: '25-35 min',
  },
  {
    id: 'restaurant-002',
    name: 'Burger House',
    cuisine: 'Burgers, Fast Food',
    image: 'https://placehold.co/600x400?text=Burger+House',
    rating: 4.3,
    deliveryTime: '20-30 min',
  },
]

export const mockMenuItems: MenuItem[] = [
  {
    id: 'item-001',
    restaurantId: 'restaurant-001',
    name: 'Chicken Biriyani',
    description: 'Kerala-style chicken biriyani with raita.',
    price: 180,
    image: 'https://placehold.co/400x300?text=Chicken+Biriyani',
    category: 'Main Course',
    isAvailable: true,
  },
  {
    id: 'item-002',
    restaurantId: 'restaurant-001',
    name: 'Paneer Butter Masala',
    description: 'Paneer cooked in a creamy tomato gravy.',
    price: 160,
    image: 'https://placehold.co/400x300?text=Paneer+Butter+Masala',
    category: 'Main Course',
    isAvailable: true,
  },
  {
    id: 'item-003',
    restaurantId: 'restaurant-001',
    name: 'Porotta',
    description: 'Flaky Kerala-style layered flatbread.',
    price: 15,
    image: 'https://placehold.co/400x300?text=Porotta',
    category: 'Sides',
    isAvailable: true,
  },
  {
    id: 'item-004',
    restaurantId: 'restaurant-002',
    name: 'Classic Chicken Burger',
    description: 'Grilled chicken burger with fresh vegetables.',
    price: 150,
    image: 'https://placehold.co/400x300?text=Chicken+Burger',
    category: 'Burgers',
    isAvailable: true,
  },
  {
    id: 'item-005',
    restaurantId: 'restaurant-002',
    name: 'French Fries',
    description: 'Crispy golden potato fries.',
    price: 90,
    image: 'https://placehold.co/400x300?text=French+Fries',
    category: 'Sides',
    isAvailable: true,
  },
]
