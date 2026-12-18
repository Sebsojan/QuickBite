import { createRouter, createWebHistory } from 'vue-router'
// 1. Add your new view imports at the top alongside existing imports
import RiderAuthView from '../views/rider/RiderAuthView.vue'
import RiderDashboardView from '../views/rider/RiderDashboardView.vue'
import { useRiderStore } from '../stores/rider'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // ... Keep all existing routes from your teammates here ...

    // 2. Add your new routes inside the array (make sure the previous item ends with a comma)
    { 
      path: '/rider/login', 
      name: 'RiderLogin', 
      component: RiderAuthView 
    },
    { 
      path: '/rider/dashboard', 
      name: 'RiderDashboard', 
      component: RiderDashboardView,
      meta: { requiresRider: true }
    }
  ],
})

// Block rider pages until the rider has logged in
router.beforeEach((to) => {
  if (to.meta.requiresRider && !useRiderStore().isAuthenticated) {
    return { name: 'RiderLogin' }
  }
})

export default router
