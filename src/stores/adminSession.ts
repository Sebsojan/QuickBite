import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, data } from '../views/rider/localData'
import type { Office } from '../views/rider/dispatch'
export const useAdminSession = defineStore('adminSession', () => {
  const active = ref(false)
  let serial = 0
  async function restore() {
    try {
      await api('admin/session')
      active.value = true
    } catch {
      clear()
    }
    return active.value
  }
  async function refresh() {
    const stamp = ++serial
    const result = await api<Office>('admin/list')
    if (active.value && stamp === serial) data.value = result
  }
  function clear() {
    serial++
    active.value = false
    data.value = { users: [], orders: [], payouts: [], issues: [], provider: '' }
  }
  async function logout() {
    await api('admin/logout')
    clear()
  }
  return { active, restore, refresh, logout, clear }
})
