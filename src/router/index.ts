import { createRouter, createWebHistory } from 'vue-router'
import CustomerMenuView from '../views/customer/CustomerMenuView.vue'
import CartView from '../views/customer/CartView.vue'
import CheckoutView from '../views/customer/CheckoutView.vue'
import OrderConfirmationView from '../views/customer/OrderConfirmationView.vue'
import OrderHistoryView from '../views/customer/OrderHistoryView.vue'
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'customer-menu',
      component: CustomerMenuView,
    },
{
  path: '/checkout',
  name: 'customer-checkout',
  component: CheckoutView,
},
{
  path: '/order-confirmation/:id',
  name: 'order-confirmation',
  component: OrderConfirmationView,
},
{
  path: '/orders',
  name: 'customer-orders',
  component: OrderHistoryView,
},
    {
      path: '/cart',
      name: 'customer-cart',
      component: CartView,
    },
  ],
})

export default router
