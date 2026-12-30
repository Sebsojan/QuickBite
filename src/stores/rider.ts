import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, ApiError } from '../views/rider/localData'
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
    try {
      const next = await api<Board>('rider/state')
      if (id !== stamp) return
      if (next.me?.id !== rider.value?.id) avatar.value = ''
      board.value = next
      if (next.me && !avatar.value) {
        const image = await api<{ photo: string }>('rider/photo')
        if (id === stamp) avatar.value = image.photo
      }
    } catch (e) {
      if (id !== stamp) return
      if (e instanceof ApiError && e.status === 401) {
        board.value = undefined
        avatar.value = ''
        return
      }
      throw e
    }
  }
  async function logout() {
    await api('rider/logout')
    stamp++
    board.value = undefined
    avatar.value = ''
  }
  return { board, rider, avatar, isAuthenticated, isOnline, restore, logout }
})
