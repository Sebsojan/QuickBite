import { createRouter, createWebHistory } from 'vue-router'
import {
  useRestaurantSession,
  validateProfile,
} from '../stores/restaurantSession'
import HomeView from '../views/HomeView.vue'

const restaurantAuthView = () => import('../views/restaurant/RestaurantAuthView.vue')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/restaurant/login',
      name: 'restaurant-login',
      component: restaurantAuthView,
      props: { mode: 'login' },
    },
    {
      path: '/restaurant/register',
      name: 'restaurant-register',
      component: restaurantAuthView,
      props: { mode: 'register' },
    },
    {
      path: '/restaurant/forgot-password',
      name: 'restaurant-forgot-password',
      component: restaurantAuthView,
      props: { mode: 'reset' },
    },
    {
      path: '/restaurant/profile',
      name: 'restaurant-profile',
      component: () => import('../views/restaurant/RestaurantProfileView.vue'),
      beforeEnter: () => {
  const { restaurant } = useRestaurantSession()

  if (!restaurant?.approved) {
    return { name: 'restaurant-login' }
  }
},
    },
    {
      path: '/restaurant/dashboard',
      name: 'restaurant-dashboard',
      component: () => import('../views/restaurant/RestaurantDashboardView.vue'),
      beforeEnter: () => {
  const { restaurant } = useRestaurantSession()

  if (!restaurant?.approved) {
    return { name: 'restaurant-login' }
  }

  if (
    !restaurant.profile ||
    !Object.values(
      validateProfile(restaurant, restaurant.profile),
    ).every(Boolean)
  ) {
    return { name: 'restaurant-profile' }
  }
},
    },
  ],
})

export default router
