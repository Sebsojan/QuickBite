import { createRouter, createWebHistory } from 'vue-router'

// Customer module
import CustomerLayout from '../layouts/CustomerLayout.vue'
import CustomerMenuView from '../views/customer/CustomerMenuView.vue'
import CartView from '../views/customer/CartView.vue'
import CheckoutView from '../views/customer/CheckoutView.vue'
import OrderConfirmationView from '../views/customer/OrderConfirmationView.vue'
import OrderHistoryView from '../views/customer/OrderHistoryView.vue'
import RestaurantDetailsView from '../views/customer/RestaurantDetailsView.vue'
import CustomerAuthView from '../views/customer/CustomerAuthView.vue'
import { useAuthStore } from '../stores/auth'


// Restaurant module
import { useRestaurantSession, validateProfile } from '../stores/restaurantSession'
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

    scrollBehavior(to, _from, savedPosition) {
    const isCustomerPage = to.matched.some(
      (record) => record.components?.default === CustomerLayout,
    )

    if (!isCustomerPage) return false

    if (savedPosition) return savedPosition

    if (to.hash === '#restaurants') {
      return {
        el: '#restaurants',
        top: 100,
        behavior: 'smooth',
      }
    }

    return { top: 0 }
  },

  routes: [
    // Customer routes
    // Unified demonstration portal
{
  path: '/demo',
  name: 'demo-portal',
  component: () => import('../views/DemoPortalView.vue'),
},
{
  path: '/',
  component: CustomerLayout,
  children: [
    {
  path: 'profile',
  name: 'customer-profile',
  component: () =>
    import('../views/customer/CustomerProfileView.vue'),
  meta: { requiresCustomerAuth: true },
},
{
      path: 'favourites',
      name: 'customer-favourites',
      component: () =>
        import('../views/customer/CustomerFavouritesView.vue'),
      meta: { requiresCustomerAuth: true },
    },
    {
  path: 'login',
  name: 'customer-login',
  component: CustomerAuthView,
  props: { mode: 'login' },
},
{
  path: 'register',
  name: 'customer-register',
  component: CustomerAuthView,
  props: { mode: 'register' },
},
    {
      path: '',
      name: 'customer-menu',
      component: CustomerMenuView,


    },
    {
  path: 'restaurants/:id',
  name: 'customer-restaurant-details',
  component: RestaurantDetailsView,
},
    {
      path: 'cart',
      name: 'customer-cart',
      component: CartView,
    },
    {
  path: 'checkout',
  name: 'customer-checkout',
  component: CheckoutView,
  meta: { requiresCustomerAuth: true },
},
{
  path: 'order-confirmation/:id',
  name: 'order-confirmation',
  component: OrderConfirmationView,
  meta: { requiresCustomerAuth: true },
},
{
  path: 'orders',
  name: 'customer-orders',
  component: OrderHistoryView,
  meta: { requiresCustomerAuth: true },
},
{
  path: 'orders/:id/track',
  name: 'customer-order-tracking',
  component: () =>
    import('../views/customer/CustomerOrderTrackingView.vue'),
  meta: { requiresCustomerAuth: true },
},
  ],
},

    // Restaurant routes
    {
  path: '/restaurant',
  name: 'home',
  redirect: '/restaurant/login',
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
      path: '/rider/register',
      name: 'RiderRegister',
      component: RiderAuthView,
    },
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
router.beforeEach(async (to) => {
  if (to.meta.requiresRider) {
    try {
      await useRiderStore().restore()
    } catch {
      return { name: 'RiderLogin' }
    }
  }

  // Customer authentication guard
  if (
    to.meta.requiresCustomerAuth &&
    !useAuthStore().isAuthenticated
  ) {
    return {
      name: 'customer-login',
      query: { redirect: to.fullPath },
    }
  }

  // Rider authentication guard
  if (
    to.meta.requiresRider &&
    !useRiderStore().isAuthenticated
  ) {
    return { name: 'RiderLogin' }
  }
})

export default router