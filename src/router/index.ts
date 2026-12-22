import { createRouter, createWebHistory } from 'vue-router'

// Customer module
import CustomerMenuView from '../views/customer/CustomerMenuView.vue'
import CartView from '../views/customer/CartView.vue'
import CheckoutView from '../views/customer/CheckoutView.vue'
import OrderConfirmationView from '../views/customer/OrderConfirmationView.vue'
import OrderHistoryView from '../views/customer/OrderHistoryView.vue'

// Restaurant module
import { useRestaurantSession, validateProfile } from '../stores/restaurantSession'
import HomeView from '../views/HomeView.vue'

// Admin module
import { useAdminSession } from '../stores/adminSession'

// Rider module
import RiderAuthView from '../views/rider/RiderAuthView.vue'
import RiderDashboardView from '../views/rider/RiderDashboardView.vue'
import { useRiderStore } from '../stores/rider'

const restaurantAuthView = () =>
  import('../views/restaurant/RestaurantAuthView.vue')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    // Customer routes
    {
      path: '/',
      name: 'customer-menu',
      component: CustomerMenuView,
    },
    {
      path: '/cart',
      name: 'customer-cart',
      component: CartView,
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

    // Restaurant routes
    {
      path: '/restaurant',
      name: 'home',
      component: HomeView,
    },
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
      component: () =>
        import('../views/restaurant/RestaurantProfileView.vue'),
      beforeEnter: () => {
  const { restaurant } = useRestaurantSession()

  if (!restaurant) {
    return { name: 'restaurant-login' }
  }

  if (
    !restaurant.approved &&
    restaurant.applicationStatus !== 'draft'
  ) {
    return { name: 'restaurant-login' }
  }
},
    },
    {
  path: '/restaurant/documents',
  name: 'restaurant-documents',
  component: () =>
    import('../views/restaurant/RestaurantDocumentsView.vue'),
  beforeEnter: () => {
    const { restaurant } = useRestaurantSession()

    if (!restaurant || restaurant.applicationStatus !== 'draft') {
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
{
  path: '/restaurant/approval-status',
  name: 'restaurant-approval-status',
  component: () =>
    import('../views/restaurant/RestaurantApprovalStatusView.vue'),
  beforeEnter: () => {
    const { restaurant } = useRestaurantSession()

    if (!restaurant) {
      return { name: 'restaurant-login' }
    }

    if (restaurant.applicationStatus === 'draft') {
      return { name: 'restaurant-profile' }
    }
  },
},
    {
      path: '/restaurant/dashboard',
      name: 'restaurant-dashboard',
      component: () =>
        import('../views/restaurant/RestaurantDashboardView.vue'),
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

    // Admin routes
    {
      path: '/admin',
      redirect: '/admin/login',
    },
    {
      path: '/admin/login',
      name: 'admin-login',
      component: () => import('../views/admin/AdminLoginView.vue'),
      beforeEnter: () => {
        if (useAdminSession().active) return '/admin/dashboard'
      },
    },
    {
      path: '/admin/dashboard',
      name: 'admin-dashboard',
      component: () => import('../views/admin/AdminDashboardView.vue'),
      beforeEnter: () => {
        if (!useAdminSession().active) return '/admin/login'
      },
    },

    // Rider routes
    {
      path: '/rider/login',
      name: 'RiderLogin',
      component: RiderAuthView,
    },
    {
      path: '/rider/dashboard',
      name: 'RiderDashboard',
      component: RiderDashboardView,
      meta: { requiresRider: true },
    },
  ],
})

// Block rider pages until the rider has logged in
router.beforeEach((to) => {
  if (to.meta.requiresRider && !useRiderStore().isAuthenticated) {
    return { name: 'RiderLogin' }
  }
})

export default router
