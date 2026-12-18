
export interface Rider {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export type DeliveryStatus =
  | 'accepted'
  | 'picked-up'
  | 'on-the-way'
  | 'delivered';

export interface Delivery {
  id: string;
  restaurantName: string;
  restaurantAddress: string;
  customerName: string;
  customerAddress: string;
  distance: number;
  amount: number;
  items: string[];
  status: DeliveryStatus;
}
