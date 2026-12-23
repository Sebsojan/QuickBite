import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useAuthStore } from './auth'

const STORAGE_KEY = 'quickbite:customer-favourites:v1'

function restoreFavourites(): Record<string, string[]> {
  try {
    return JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '{}',
    ) || {}
  } catch {
    return {}
  }
}

export const useCustomerFavouritesStore = defineStore(
  'customerFavourites',
  () => {
    const auth = useAuthStore()
    const records = ref(restoreFavourites())

    const favourites = computed(() => {
      const id = auth.currentUser?.id

      return id ? records.value[id] ?? [] : []
    })

    function isFavourite(restaurantId: string) {
      return favourites.value.includes(restaurantId)
    }

    function toggleFavourite(restaurantId: string) {
      const customerId = auth.currentUser?.id

      if (!customerId) return

      const current = records.value[customerId] ?? []

      records.value[customerId] = current.includes(restaurantId)
        ? current.filter((id) => id !== restaurantId)
        : [...current, restaurantId]
    }

    watch(
      records,
      (value) => {
        try {
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(value),
          )
        } catch {
          // Storage unavailable
        }
      },
      { deep: true, flush: 'sync' },
    )

    return {
      favourites,
      isFavourite,
      toggleFavourite,
    }
  },
)