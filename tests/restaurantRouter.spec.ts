
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest'

import {
  createPinia,
  disposePinia,
  setActivePinia,
} from 'pinia'

import router from '../src/router'

import {
  useRestaurantSession,
  restaurantDemoPassword,
  createEmptyProfile,
} from '../src/stores/restaurantSession'

let pinia: ReturnType<typeof createPinia>

let session: ReturnType<typeof useRestaurantSession>

beforeEach(async () => {
  pinia = createPinia()

  setActivePinia(pinia)

  session = useRestaurantSession()

  await router.replace({ name: 'home' })
})

afterEach(async () => {
  await router.replace({ name: 'home' })

  disposePinia(pinia)
})

// ==========================================
// Public routes
// ==========================================

describe('Public restaurant routes', () => {
  it('allows unauthenticated access to the home page', () => {
    expect(router.currentRoute.value.name).toBe('home')

    expect(router.currentRoute.value.path).toBe('/')
  })

  it('allows access to login, registration and password reset', async () => {
    const publicRoutes = [
      {
        name: 'restaurant-login',
        path: '/restaurant/login',
      },
      {
        name: 'restaurant-register',
        path: '/restaurant/register',
      },
      {
        name: 'restaurant-forgot-password',
        path: '/restaurant/forgot-password',
      },
    ]

    for (const route of publicRoutes) {
      await router.push({ name: route.name })

      expect(router.currentRoute.value.name).toBe(route.name)

      expect(router.currentRoute.value.path).toBe(route.path)
    }
  })
})

// ==========================================
// Authentication route guards
// ==========================================

describe('Restaurant authentication route guards', () => {
  it('blocks unauthenticated dashboard access', async () => {
    await router.push('/restaurant/dashboard')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-login',
    )
  })

  it('blocks unauthenticated profile access', async () => {
    await router.push('/restaurant/profile')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-login',
    )
  })

  it('blocks pending restaurant accounts from protected routes', async () => {
    expect(
      session.signIn(
        'pending@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('pending')

    await router.push('/restaurant/dashboard')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-login',
    )

    await router.push('/restaurant/profile')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-login',
    )
  })
})

// ==========================================
// Restaurant profile onboarding
// ==========================================

describe('Restaurant profile route guards', () => {
  it('allows approved accounts to access profile setup', async () => {
    expect(
      session.signIn(
        'setup@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('profile')

    await router.push('/restaurant/profile')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-profile',
    )
  })

  it('redirects incomplete profiles away from the dashboard', async () => {
    session.signIn(
      'setup@example.com',
      restaurantDemoPassword,
    )

    await router.push('/restaurant/dashboard')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-profile',
    )
  })

  it('allows dashboard access after completing the profile', async () => {
    session.signIn(
      'setup@example.com',
      restaurantDemoPassword,
    )

    await router.push('/restaurant/dashboard')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-profile',
    )

    const profile = {
      ...createEmptyProfile(),

      restaurantType: 'Restaurant' as const,

      foodClassification: 'Mixed' as const,

      cuisines: ['Kerala'],

      phone: '9876543210',

      address: '12 Market Road',

      city: 'Kochi',

      state: 'Kerala',

      pinCode: '682001',

      workingDays: ['Mon', 'Tue', 'Wed'],

      opensAt: '10:00',

      closesAt: '22:00',
    }

    expect(session.saveProfile(profile)).toBe(true)

    await router.push('/restaurant/dashboard')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-dashboard',
    )
  })
})

// ==========================================
// Authorized restaurant navigation
// ==========================================

describe('Authorized restaurant navigation', () => {
  it('allows a completed restaurant profile to access the dashboard', async () => {
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    await router.push('/restaurant/dashboard')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-dashboard',
    )
  })

  it('allows an existing restaurant to reopen its profile', async () => {
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    await router.push('/restaurant/profile')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-profile',
    )
  })

  it('preserves dashboard navigation query parameters', async () => {
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    await router.push({
      name: 'restaurant-dashboard',
      query: {
        page: 'Sales & Analytics',
      },
    })

    expect(router.currentRoute.value.name).toBe(
      'restaurant-dashboard',
    )

    expect(router.currentRoute.value.query.page).toBe(
      'Sales & Analytics',
    )
  })

  it('blocks dashboard navigation after signing out', async () => {
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    await router.push('/restaurant/dashboard')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-dashboard',
    )

    session.signOut()

    await router.push('/restaurant/login')

    await router.push('/restaurant/dashboard')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-login',
    )
  })
})
