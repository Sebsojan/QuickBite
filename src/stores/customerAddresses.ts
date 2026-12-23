import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useAuthStore } from './auth'
import type { DeliveryAddress } from '../types'

export interface SavedAddress extends DeliveryAddress {
  id: string
  label: string
}

const STORAGE_KEY = 'quickbite:customer-addresses:v1'

interface AddressData {
  addresses: SavedAddress[]
  selectedId: string | null
}

function restoreData(): Record<string, AddressData> {
  try {
    return JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '{}',
    ) || {}
  } catch {
    return {}
  }
}

export const useCustomerAddressesStore = defineStore(
  'customerAddresses',
  () => {
    const auth = useAuthStore()
    const records = ref(restoreData())

    const addresses = computed(() => {
      const id = auth.currentUser?.id
      return id ? records.value[id]?.addresses ?? [] : []
    })

    const selectedAddress = computed(() => {
      const id = auth.currentUser?.id

      if (!id) return null

      const record = records.value[id]

      return (
        record?.addresses.find(
          (address) => address.id === record.selectedId,
        ) ?? null
      )
    })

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

    function saveAddress(
      address: DeliveryAddress,
      label: string,
      addressId?: string,
    ) {
      const customerId = auth.currentUser?.id

      if (!customerId) return

      const record = records.value[customerId] ?? {
        addresses: [],
        selectedId: null,
      }

      const saved: SavedAddress = {
        ...address,
        label,
        id: addressId || crypto.randomUUID(),
      }

      const index = record.addresses.findIndex(
        (item) => item.id === saved.id,
      )

      if (index >= 0) {
        record.addresses[index] = saved
      } else {
        record.addresses.push(saved)
      }

      record.selectedId ||= saved.id
      records.value[customerId] = record
    }

    function selectAddress(addressId: string) {
      const customerId = auth.currentUser?.id
      if (!customerId) return

      const record = records.value[customerId]

      if (
        record?.addresses.some(
          (address) => address.id === addressId,
        )
      ) {
        record.selectedId = addressId
      }
    }

    function removeAddress(addressId: string) {
      const customerId = auth.currentUser?.id
      if (!customerId) return

      const record = records.value[customerId]
      if (!record) return

      record.addresses = record.addresses.filter(
        (address) => address.id !== addressId,
      )

      if (record.selectedId === addressId) {
        record.selectedId =
          record.addresses[0]?.id ?? null
      }
    }

    return {
      addresses,
      selectedAddress,
      saveAddress,
      selectAddress,
      removeAddress,
    }
  },
)