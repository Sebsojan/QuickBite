import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

type RestaurantProfile = {
  phone: string
  address: string
  cuisine: string
  opensAt: string
  closesAt: string
}

type RestaurantAccount = {
  name: string
  owner: string
  email: string
  approved: boolean
  profile: RestaurantProfile | null
}

export const restaurantDemoPassword = 'quickbite123'
export const restaurantDemoAccounts = [
  { email: 'pending@example.com', label: 'Approval pending' },
  { email: 'setup@example.com', label: 'Profile incomplete' },
  { email: 'ready@example.com', label: 'Profile complete' },
]

export const useRestaurantSession = defineStore('restaurantSession', () => {
  const accounts = ref<RestaurantAccount[]>([
    {
      name: 'Basil Kitchen', owner: 'Demo owner', email: 'pending@example.com',
      approved: false, profile: null,
    },
    {
      name: 'Market Kitchen', owner: 'Demo owner', email: 'setup@example.com',
      approved: true, profile: null,
    },
    {
      name: 'Clover Kitchen', owner: 'Demo owner', email: 'ready@example.com',
      approved: true,
      profile: {
        phone: '5550100', address: '12 Market Street', cuisine: 'Italian',
        opensAt: '10:00', closesAt: '22:00',
      },
    },
  ])
  const currentEmail = ref('')
  const restaurant = computed(() => accounts.value.find(({ email }) => email === currentEmail.value))

  function register(name: string, owner: string, email: string) {
    const normalizedEmail = email.toLowerCase()
    if (accounts.value.some((account) => account.email === normalizedEmail)) return false

    accounts.value.push({
      name, owner, email: normalizedEmail, approved: false, profile: null,
    })
    return true
  }

  function signIn(email: string, password: string) {
    const account = accounts.value.find((item) => item.email === email.toLowerCase())
    if (!account || password !== restaurantDemoPassword) return 'invalid'
    if (!account.approved) return 'pending'

    currentEmail.value = account.email
    return account.profile ? 'dashboard' : 'profile'
  }

  function saveProfile(profile: RestaurantProfile) {
    if (restaurant.value) restaurant.value.profile = { ...profile }
  }

  function signOut() {
    currentEmail.value = ''
  }

  return { restaurant, register, signIn, saveProfile, signOut }
})
