import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Customer } from '../types'
import { mockCustomer } from '../data/mockData'

export const useAuthStore = defineStore('auth', () => {
  const currentUser = ref<Customer | null>(mockCustomer)
  const isAuthenticated = ref(true)

  function login() {
    currentUser.value = mockCustomer
    isAuthenticated.value = true
  }

  function logout() {
    currentUser.value = null
    isAuthenticated.value = false
  }

  return {
    currentUser,
    isAuthenticated,
    login,
    logout,
  }
})
