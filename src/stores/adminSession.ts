import { defineStore } from 'pinia'
import { ref } from 'vue'

// Sprint 1 simulation only. Replace with server-side authentication and authorization.
const key = 'quickbite.demo.admin'
export const useAdminSession = defineStore('adminSession', () => {
  const active = ref(sessionStorage.getItem(key) === 'yes' || localStorage.getItem(key) === 'yes')
  function logout() {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
    active.value = false
  }
  function login(email: string, password: string, remember: boolean) {
    if (email.trim().toLowerCase() !== 'admin@quickbite.test' || password !== 'Demo@105') return false
    logout()
    const storage = remember ? localStorage : sessionStorage
    storage.setItem(key, 'yes')
    active.value = true
    return true
  }
  return { active, login, logout }
})
