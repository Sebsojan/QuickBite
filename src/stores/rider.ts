import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { riderClient } from '../services/riderClient'
import type { Board } from '../views/rider/dispatch'

export const useRiderStore = defineStore('rider', () => {
  const board = ref<Board>(),
    avatar = ref('')
  const rider = computed(() => board.value?.me)
  const isAuthenticated = computed(() => rider.value?.status === 'Approved')
  const isOnline = computed(() => Boolean(rider.value?.since))
  let stamp = 0
  async function restore() {
    const id = ++stamp
    const client = await riderClient()
    const current = await client?.session()
    if (id !== stamp) return
    board.value = current?.board
    avatar.value = current?.photo ?? ''
  }
  async function logout() {
    ++stamp
    const client = await riderClient()
    await client?.logout()
    board.value = undefined
    avatar.value = ''
  }
  return { board, rider, avatar, isAuthenticated, isOnline, restore, logout }
})
