import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export const deliveryAreas = [
  'All areas',
  'Kochi',
  'Kakkanad',
  'Aluva',
]

const STORAGE_KEY = 'quickbite:browse-area'

const restaurantAreas: Record<string, string[]> = {
  'restaurant-001': ['Kochi', 'Kakkanad'],
  'restaurant-002': ['Kochi', 'Aluva'],
  'restaurant-003': ['Kochi', 'Kakkanad'],
  'restaurant-004': ['Kakkanad', 'Kochi'],
  'restaurant-005': ['Aluva', 'Kakkanad'],
  'restaurant-006': ['Kakkanad', 'Aluva'],
}

function restoreArea() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)

    if (saved && deliveryAreas.includes(saved)) {
      return saved
    }
  } catch {
    // Storage unavailable
  }

  return 'All areas'
}

export const useCustomerDiscoveryStore = defineStore(
  'customerDiscovery',
  () => {
    const area = ref(restoreArea())

    watch(area, (value) => {
      try {
        localStorage.setItem(STORAGE_KEY, value)
      } catch {
        // Storage unavailable
      }
    })

    function matchesArea(restaurantId: string) {
      return (
        area.value === 'All areas' ||
        (restaurantAreas[restaurantId]?.includes(area.value) ?? false)
      )
    }

    return {
      area,
      matchesArea,
    }
  },
)