import { createRouter, createWebHistory } from 'vue-router'
import { useAdminSession } from '../stores/adminSession'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: () => import('../views/StarterView.vue') },
    { path: '/admin', redirect: '/admin/login' },
    { path: '/admin/login', component: () => import('../views/admin/AdminLoginView.vue') },
    { path: '/admin/dashboard', component: () => import('../views/admin/AdminDashboardView.vue') },
  ],
})

router.beforeEach((to) => {
  if (to.path === '/admin/dashboard' && !useAdminSession().active) return '/admin/login'
  if (to.path === '/admin/login' && useAdminSession().active) return '/admin/dashboard'
})

export default router
