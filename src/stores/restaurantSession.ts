import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const workingDaysOptions = [
  'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun',
]

export const cuisineOptions = [
  'Kerala',
  'South Indian',
  'North Indian',
  'Chinese',
  'Arabian',
  'Italian',
  'Continental',
  'Thai',
  'Japanese',
  'Korean',
  'Mexican',
  'Mediterranean',
  'Seafood',
  'Fast Food',
  'Bakery',
  'Beverages',
  'Desserts',
  'Fusion',
]

export type RestaurantProfile = {
  description: string
  restaurantType: 'Restaurant' | 'Cloud kitchen' | ''
  cuisine: string
  cuisines: string[]
  foodClassification: 'Vegetarian' | 'Mixed' | ''
  phone: string
  alternatePhone: string
  address: string
  landmark: string
  city: string
  state: string
  pinCode: string
  workingDays: string[]
  opensAt: string
  closesAt: string

}

type RestaurantAccount = {
  phone?: string
applicationStatus?: 'draft' | 'pending' | 'approved' | 'rejected'
rejectionReason?: string
documents?: Record<string, string>
submittedAt?: string
applicationReference?: string
  name: string
  owner: string
  email: string
  approved: boolean
  profile: RestaurantProfile | null
}

type RestaurantIdentity = {
  name: string
  owner: string
  email: string
}

export function createEmptyProfile(): RestaurantProfile {
  return {
    description: '',
    restaurantType: '',
    cuisine: '',
    cuisines: [],
    foodClassification: '',
    phone: '',
    alternatePhone: '',
    address: '',
    landmark: '',
    city: '',
    state: '',
    pinCode: '',
    workingDays: [],
    opensAt: '',
    closesAt: '',

  }
}

export function validPhone(value: string) {
  const normalized = value
    .replace(/[\s-]/g, '')
    .replace(/^\+91/, '')

  return (
    /^[1-9]\d{9}$/.test(normalized) &&
    !/^(\d)\1{9}$/.test(normalized)
  )
}

export function validPinCode(value: string) {
  return /^[1-9]\d{5}$/.test(value.trim())
}

export function validCity(value: string) {
  return /\p{L}/u.test(value.trim())
}

export const stateOptions = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
]

export function validState(value: string) {
  return stateOptions.includes(value.trim())
}

function validTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export function validateProfile(
  identity: RestaurantIdentity,
  profile: RestaurantProfile,
) {
  const cuisines = profile.cuisines.map(
    (item) => item.trim().toLowerCase(),
  )

  return {
    business: Boolean(
      identity.name.trim() &&
      identity.owner.trim() &&
      profile.restaurantType &&
      profile.foodClassification &&
      cuisines.length >= 1 &&
      cuisines.length <= 5 &&
      cuisines.every(Boolean) &&
      new Set(cuisines).size === cuisines.length
    ),

    contact: Boolean(
  identity.email.trim() &&
  validPhone(profile.phone) &&
  (!profile.alternatePhone.trim() ||
    validPhone(profile.alternatePhone)) &&
  profile.address.trim() &&
  validCity(profile.city) &&
  validState(profile.state) &&
  validPinCode(profile.pinCode)
),

    operations: Boolean(
      profile.workingDays.length > 0 &&
      profile.workingDays.every(
        (day) => workingDaysOptions.includes(day),
      ) &&
      validTime(profile.opensAt) &&
      validTime(profile.closesAt) &&
      profile.opensAt !== profile.closesAt
    ),
  }
}

export const restaurantDemoPassword = 'quickbite123'

export const restaurantDemoAccounts = [
  {
    email: 'pending@example.com',
    label: 'Approval pending',
  },
  {
    email: 'setup@example.com',
    label: 'Profile incomplete',
  },
  {
    email: 'ready@example.com',
    label: 'Profile complete',
  },
]

export const useRestaurantSession = defineStore(
  'restaurantSession',
  () => {
    const accounts = ref<RestaurantAccount[]>([
      {
        name: 'Basil Kitchen',
        owner: 'Demo owner',
        email: 'pending@example.com',
        approved: false,
        profile: null,
      },
      {
        name: 'Market Kitchen',
        owner: 'Demo owner',
        email: 'setup@example.com',
        approved: true,
        profile: null,
      },
      {
        name: 'Clover Kitchen',
        owner: 'Demo owner',
        email: 'ready@example.com',
        approved: true,
        profile: {
          description: 'Freshly prepared Indian and Italian dishes.',
          restaurantType: 'Restaurant',
          cuisine: 'Italian, Indian',
          cuisines: ['Italian', 'Indian'],
          foodClassification: 'Mixed',

          // Placeholder contact number for Sprint 1 demo only.
          phone: '2000000001',
          alternatePhone: '',
          address: '12 Market Street',
          landmark: '',
          city: 'Kochi',
          state: 'Kerala',
          pinCode: '682001',
          workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          opensAt: '10:00',
          closesAt: '22:00',

        },
      },
    ])

    const currentEmail = ref('')

    const restaurant = computed(() =>
      accounts.value.find(
        ({ email }) => email === currentEmail.value,
      ),
    )

    function register(
  owner: string,
  email: string,
  phone: string,
  password: string,
) {
  const normalizedEmail = email.trim().toLowerCase()

  if (
    accounts.value.some(
      (account) => account.email === normalizedEmail,
    )
  ) {
    return false
  }

  accounts.value.push({
    name: '',
    owner: owner.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    approved: false,
    applicationStatus: 'draft',
    profile: null,
  })

  passwordsByEmail.value[normalizedEmail] = password
  currentEmail.value = normalizedEmail

  return true
}

    function signIn(email: string, password: string) {
      const account = accounts.value.find(
        (item) => item.email === email.trim().toLowerCase(),
      )

      if (
  !account ||
  password !== (
    passwordsByEmail.value[account.email] ??
    restaurantDemoPassword
  )
) {
  return 'invalid'
}
if (account.applicationStatus === 'draft') {
  currentEmail.value = account.email
  return 'profile'
}

      if (!account.approved) {
  currentEmail.value = account.email
  return 'pending'
}

      currentEmail.value = account.email

      if (
        account.profile &&
        Object.values(
          validateProfile(account, account.profile),
        ).every(Boolean)
      ) {
        return 'dashboard'
      }

      return 'profile'
    }

    function saveProfile(
      profile: RestaurantProfile,
      identity?: Pick<RestaurantIdentity, 'name' | 'owner'>,
    ) {
      const account = restaurant.value

      if (
  !account ||
  (!account.approved && account.applicationStatus !== 'draft')
) {
  return false
}

      const nextIdentity = {
        name: identity?.name ?? account.name,
        owner: identity?.owner ?? account.owner,
        email: account.email,
      }

      const validation = validateProfile(
        nextIdentity,
        profile,
      )

      if (!Object.values(validation).every(Boolean)) {
        return false
      }

      account.name = nextIdentity.name.trim()
      account.owner = nextIdentity.owner.trim()

      account.profile = {
        ...profile,
        cuisines: profile.cuisines.map((item) => item.trim()),
        cuisine: profile.cuisines
          .map((item) => item.trim())
          .join(', '),
        workingDays: [...profile.workingDays],
      }

      return true
    }
const availabilityByEmail = ref<Record<string, boolean>>({})

const acceptingOrders = computed(() => {
  const email = restaurant.value?.email

  if (!email) return false

  return availabilityByEmail.value[email] ?? false
})

function setAcceptingOrders(value: boolean) {
  const account = restaurant.value

  if (!account?.approved || !account.profile) {
    return false
  }

  availabilityByEmail.value[account.email] = value

  return true
}

const passwordsByEmail = ref<Record<string, string>>({})
const soundByEmail = ref<Record<string, boolean>>({})

const orderSoundEnabled = computed(() => {
  const email = restaurant.value?.email

  return email
    ? soundByEmail.value[email] ?? false
    : false
})

function setOrderSoundEnabled(enabled: boolean) {
  const account = restaurant.value

  if (!account?.approved) return false

  soundByEmail.value[account.email] = enabled

  return true
}

function changePassword(
  currentPassword: string,
  newPassword: string,
) {
  const account = restaurant.value

  if (!account?.approved) return 'unavailable'

  const savedPassword =
    passwordsByEmail.value[account.email] ??
    restaurantDemoPassword

  if (currentPassword !== savedPassword) {
    return 'incorrect-current'
  }

  if (newPassword.length < 8) {
    return 'invalid-new'
  }

  if (newPassword === currentPassword) {
    return 'same-password'
  }

  passwordsByEmail.value[account.email] = newPassword

  return 'success'
}
const submittedApplications = computed(() =>
  accounts.value.filter(
    (account) =>
      account.applicationReference &&
      account.submittedAt &&
      account.applicationStatus !== 'draft'
  )
)
function submitApplication(documents: Record<string, string>) {
  const account = restaurant.value

  if (!account || account.applicationStatus !== 'draft') {
    return false
  }

  if (
    !account.profile ||
    !Object.values(
      validateProfile(account, account.profile),
    ).every(Boolean)
  ) {
    return false
  }

  if (
  !documents.foodLicence?.trim() ||
  !documents.businessRegistration?.trim()
) {
  return false
}

  account.documents = { ...documents }
  account.applicationStatus = 'pending'
  account.approved = false
  account.submittedAt = new Date().toISOString()
  account.applicationReference ??=
  `QB-R-${crypto.randomUUID().slice(0, 8).toUpperCase()}`

account.rejectionReason = ''

  return true
}
function reviewApplication(
  reference: string,
  decision: 'approved' | 'rejected',
  reason = '',
) {
  const account = accounts.value.find(
    (item) => item.applicationReference === reference
  )

  if (!account || account.applicationStatus !== 'pending') {
    return false
  }

  if (decision === 'rejected' && !reason.trim()) {
    return false
  }

  account.applicationStatus = decision
  account.approved = decision === 'approved'

  account.rejectionReason =
    decision === 'rejected' ? reason.trim() : ''

  return true
}
function startCorrection() {
  const account = restaurant.value

  if (!account || account.applicationStatus !== 'rejected') {
    return false
  }

  account.applicationStatus = 'draft'
  account.approved = false

  return true
}
    function signOut() {
      currentEmail.value = ''
    }

    return {
  restaurant,
  register,
  signIn,
  saveProfile,
  submitApplication,
  signOut,
  acceptingOrders,
  setAcceptingOrders,
  orderSoundEnabled,
setOrderSoundEnabled,
changePassword,
submittedApplications,
reviewApplication,
startCorrection,
}
  },
)
