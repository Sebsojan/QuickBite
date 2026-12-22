
import type { Delivery } from '../types/rider';

export const mockDeliveries: Delivery[] = [
  {
    id: 'QB-D101',
    restaurantName: 'Burger House',
    restaurantAddress: 'MG Road, Kochi',
    customerName: 'Arun Kumar',
    customerAddress: 'Edappally, Kochi',
    distance: 4.5,
    amount: 80,
    items: ['Chicken Burger', 'French Fries'],
    status: 'accepted'
  },
  {
    id: 'QB-D102',
    restaurantName: 'Pizza Corner',
    restaurantAddress: 'Palarivattom, Kochi',
    customerName: 'Rahul',
    customerAddress: 'Kakkanad, Kochi',
    distance: 6.2,
    amount: 120,
    items: ['Margherita Pizza'],
    status: 'accepted'
  },
  {
    id: 'QB-D103',
    restaurantName: 'Fresh Cafe',
    restaurantAddress: 'Kaloor, Kochi',
    customerName: 'Anjali',
    customerAddress: 'Vyttila, Kochi',
    distance: 3.1,
    amount: 65,
    items: ['Sandwich', 'Cold Coffee'],
    status: 'accepted'
  }
];
