import type { Customer, MenuItem, Restaurant } from '../types'
import noodlesImage from '../assets/restaurant-dashboard/dish-0.webp'
import pizzaImage from '../assets/restaurant-dashboard/dish-2.webp'
import pastaImage from '../assets/restaurant-dashboard/dish-4.webp'
import saladImage from '../assets/restaurant-dashboard/dish-5.webp'
import biryaniImage from '../assets/restaurant-dashboard/dish-3.webp'
import burgerImage from '../assets/restaurant-dashboard/dish-1.webp'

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
    image: biryaniImage,
    rating: 4.5,
    deliveryTime: '25-35 min',
  },
  {
    id: 'restaurant-002',
    name: 'Burger House',
    cuisine: 'Burgers, Fast Food',
    image: burgerImage,
    rating: 4.3,
    deliveryTime: '20-30 min',
  },
    {
    id: 'restaurant-003',
    name: 'The Pizza Oven',
    cuisine: 'Italian, Pizza',
    image: pizzaImage,
    rating: 4.4,
    deliveryTime: '30-40 min',
  },
  {
    id: 'restaurant-004',
    name: 'Pasta Corner',
    cuisine: 'Italian, Pasta',
    image: pastaImage,
    rating: 4.6,
    deliveryTime: '25-35 min',
  },
  {
    id: 'restaurant-005',
    name: 'Wok Express',
    cuisine: 'Chinese, Asian',
    image: noodlesImage,
    rating: 4.2,
    deliveryTime: '20-30 min',
  },
  {
    id: 'restaurant-006',
    name: 'Green Bowl',
    cuisine: 'Salads, Healthy Food',
    image: saladImage,
    rating: 4.5,
    deliveryTime: '15-25 min',
  },
]

export const mockMenuItems: MenuItem[] = [
  {
    id: 'item-001',
    restaurantId: 'restaurant-001',
    name: 'Chicken Biriyani',
    description: 'Kerala-style chicken biriyani with raita.',
    price: 180,
    image: biryaniImage,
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
    description: 'Crispy chicken burger with fresh vegetables.',
    price: 150,
    image: burgerImage,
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
    {
    id: 'item-006',
    restaurantId: 'restaurant-003',
    name: 'Classic Pizza',
    description: 'Oven-baked pizza with cheese and fresh toppings.',
    price: 299,
    image: pizzaImage,
    category: 'Pizza',
    isAvailable: true,
  },
  {
    id: 'item-007',
    restaurantId: 'restaurant-004',
    name: 'Italian Pasta',
    description: 'Freshly prepared pasta with a rich Italian sauce.',
    price: 229,
    image: pastaImage,
    category: 'Pasta',
    isAvailable: true,
  },
  {
    id: 'item-008',
    restaurantId: 'restaurant-005',
    name: 'Stir-fried Noodles',
    description: 'Wok-tossed noodles with vegetables and Asian spices.',
    price: 169,
    image: noodlesImage,
    category: 'Noodles',
    isAvailable: true,
  },
  {
    id: 'item-009',
    restaurantId: 'restaurant-006',
    name: 'Grilled Chicken Salad',
description: 'Fresh vegetables with grilled chicken and a light dressing.',
    price: 149,
    image: saladImage,
    category: 'Salads',
    isAvailable: true,
  },
]
