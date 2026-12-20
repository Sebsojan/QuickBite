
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

import {
  useRestaurantSession,
  restaurantDemoPassword,
  createEmptyProfile,
  validateProfile,
  validPhone,
  validPinCode,
  validCity,
  validState,
  type RestaurantProfile,
} from '../src/stores/restaurantSession'

let pinia: ReturnType<typeof createPinia>

let session: ReturnType<typeof useRestaurantSession>

beforeEach(() => {
  pinia = createPinia()

  setActivePinia(pinia)

  session = useRestaurantSession()
})

afterEach(() => {
  disposePinia(pinia)
})

const identity = {
  name: 'Test Kitchen',
  owner: 'Test Owner',
  email: 'setup@example.com',
}

function createValidProfile(
  overrides: Partial<RestaurantProfile> = {},
): RestaurantProfile {
  return {
    ...createEmptyProfile(),

    description: 'Freshly prepared meals.',

    restaurantType: 'Restaurant',

    cuisine: 'Kerala',

    cuisines: ['Kerala', 'South Indian'],

    foodClassification: 'Mixed',

    phone: '9876543210',

    alternatePhone: '',

    address: '12 Market Road',

    landmark: '',

    city: 'Kochi',

    state: 'Kerala',

    pinCode: '682001',

    workingDays: [
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
    ],

    opensAt: '10:00',

    closesAt: '22:00',

    ...overrides,
  }
}

// ==========================================
// Authentication and registration
// ==========================================

describe('Restaurant authentication', () => {
  it('signs in an approved restaurant with a complete profile', () => {
    expect(
      session.signIn(
        'ready@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('dashboard')

    expect(session.restaurant).toMatchObject({
      name: 'Clover Kitchen',
      email: 'ready@example.com',
      approved: true,
    })
  })

  it('rejects invalid login credentials', () => {
    expect(
      session.signIn(
        'ready@example.com',
        'incorrect-password',
      ),
    ).toBe('invalid')

    expect(
      session.signIn(
        'unknown@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('invalid')

    expect(session.restaurant).toBeUndefined()
  })

  it('prevents pending restaurants from accessing the dashboard', () => {
    expect(
      session.signIn(
        'pending@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('pending')

    expect(session.restaurant).toBeUndefined()
  })

  it('redirects incomplete restaurant accounts to profile setup', () => {
    expect(
      session.signIn(
        'setup@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('profile')

    expect(session.restaurant?.profile).toBeNull()
  })

  it('registers a new restaurant as pending approval', () => {
    expect(
      session.register(
        'New Restaurant',
        'New Owner',
        'new@example.com',
      ),
    ).toBe(true)

    expect(
      session.signIn(
        'new@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('pending')
  })

  it('rejects duplicate email addresses regardless of case', () => {
    expect(
      session.register(
        'Duplicate Restaurant',
        'Test Owner',
        ' READY@EXAMPLE.COM ',
      ),
    ).toBe(false)
  })

  it('clears the active restaurant session on sign-out', () => {
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    expect(session.restaurant).toBeDefined()

    session.signOut()

    expect(session.restaurant).toBeUndefined()
  })
})

// ==========================================
// Restaurant account settings
// ==========================================

describe('Restaurant account settings', () => {
  it('blocks availability changes for incomplete profiles', () => {
    session.signIn(
      'setup@example.com',
      restaurantDemoPassword,
    )

    expect(session.setAcceptingOrders(true)).toBe(false)

    expect(session.acceptingOrders).toBe(false)
  })

  it('maintains restaurant-specific availability and sound settings', () => {
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    expect(session.setAcceptingOrders(true)).toBe(true)

    expect(session.setOrderSoundEnabled(true)).toBe(true)

    expect(session.acceptingOrders).toBe(true)
    expect(session.orderSoundEnabled).toBe(true)

    session.signOut()

    session.signIn(
      'setup@example.com',
      restaurantDemoPassword,
    )

    expect(session.acceptingOrders).toBe(false)
    expect(session.orderSoundEnabled).toBe(false)

    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    expect(session.acceptingOrders).toBe(true)
    expect(session.orderSoundEnabled).toBe(true)
  })

  it('changes the restaurant password successfully', () => {
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    expect(
      session.changePassword(
        restaurantDemoPassword,
        'NewPassword123',
      ),
    ).toBe('success')

    session.signOut()

    expect(
      session.signIn(
        'ready@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('invalid')

    expect(
      session.signIn(
        'ready@example.com',
        'NewPassword123',
      ),
    ).toBe('dashboard')
  })

  it('rejects invalid password change requests', () => {
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    expect(
      session.changePassword(
        'wrong-password',
        'NewPassword123',
      ),
    ).toBe('incorrect-current')

    expect(
      session.changePassword(
        restaurantDemoPassword,
        'short',
      ),
    ).toBe('invalid-new')

    expect(
      session.changePassword(
        restaurantDemoPassword,
        restaurantDemoPassword,
      ),
    ).toBe('same-password')
  })
})

// ==========================================
// Restaurant profile validation
// ==========================================

describe('Restaurant profile validation', () => {
  it('accepts a complete valid restaurant profile', () => {
    expect(
      validateProfile(identity, createValidProfile()),
    ).toEqual({
      business: true,
      contact: true,
      operations: true,
    })
  })

  it('rejects missing mandatory business information', () => {
    const profile = createValidProfile({
      restaurantType: '',
    })

    expect(
      validateProfile(identity, profile).business,
    ).toBe(false)

    expect(
      validateProfile(
        { ...identity, name: ' ' },
        createValidProfile(),
      ).business,
    ).toBe(false)
  })

  it('rejects duplicate and excessive cuisine selections', () => {
    expect(
      validateProfile(
        identity,
        createValidProfile({
          cuisines: ['Kerala', 'kerala'],
        }),
      ).business,
    ).toBe(false)

    expect(
      validateProfile(
        identity,
        createValidProfile({
          cuisines: [
            'Kerala',
            'Italian',
            'Chinese',
            'Indian',
            'Thai',
            'Japanese',
          ],
        }),
      ).business,
    ).toBe(false)
  })

  it('validates primary and alternate phone numbers', () => {
    expect(validPhone('9876543210')).toBe(true)

    expect(
      validPhone('+91 98765-43210'),
    ).toBe(true)

    expect(validPhone('12345')).toBe(false)

    expect(validPhone('9999999999')).toBe(false)

    expect(
      validateProfile(
        identity,
        createValidProfile({
          alternatePhone: '12345',
        }),
      ).contact,
    ).toBe(false)
  })

  it('validates city, state and postal code', () => {
    expect(validCity('Kochi')).toBe(true)
    expect(validCity('12345')).toBe(false)

    expect(validState('Kerala')).toBe(true)
    expect(validState('Invalid State')).toBe(false)

    expect(validPinCode('682001')).toBe(true)
    expect(validPinCode('012345')).toBe(false)
    expect(validPinCode('12345')).toBe(false)

    expect(
      validateProfile(
        identity,
        createValidProfile({
          state: 'Invalid State',
        }),
      ).contact,
    ).toBe(false)
  })

  it('rejects missing working days and invalid hours', () => {
    expect(
      validateProfile(
        identity,
        createValidProfile({
          workingDays: [],
        }),
      ).operations,
    ).toBe(false)

    expect(
      validateProfile(
        identity,
        createValidProfile({
          opensAt: '25:00',
        }),
      ).operations,
    ).toBe(false)

    expect(
      validateProfile(
        identity,
        createValidProfile({
          opensAt: '10:00',
          closesAt: '10:00',
        }),
      ).operations,
    ).toBe(false)
  })

  it('accepts overnight operating hours', () => {
    expect(
      validateProfile(
        identity,
        createValidProfile({
          opensAt: '18:00',
          closesAt: '02:00',
        }),
      ).operations,
    ).toBe(true)
  })
})

// ==========================================
// Profile saving and onboarding
// ==========================================

describe('Restaurant profile persistence and onboarding', () => {
  it('prevents unauthenticated profile updates', () => {
    expect(
      session.saveProfile(createValidProfile()),
    ).toBe(false)
  })

  it('rejects saving an incomplete restaurant profile', () => {
    session.signIn(
      'setup@example.com',
      restaurantDemoPassword,
    )

    expect(
      session.saveProfile(createEmptyProfile()),
    ).toBe(false)

    expect(session.restaurant?.profile).toBeNull()
  })

  it('completes profile onboarding successfully', () => {
    expect(
      session.signIn(
        'setup@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('profile')

    expect(
      session.saveProfile(createValidProfile()),
    ).toBe(true)

    session.signOut()

    expect(
      session.signIn(
        'setup@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('dashboard')
  })

  it('normalizes saved cuisines and copies profile arrays', () => {
    session.signIn(
      'setup@example.com',
      restaurantDemoPassword,
    )

    const profile = createValidProfile({
      cuisines: [' Kerala ', ' South Indian '],
    })

    expect(session.saveProfile(profile)).toBe(true)

    expect(session.restaurant?.profile?.cuisines).toEqual([
      'Kerala',
      'South Indian',
    ])

    expect(session.restaurant?.profile?.cuisine).toBe(
      'Kerala, South Indian',
    )

    profile.cuisines.push('Italian')
    profile.workingDays.push('Sun')

    expect(
      session.restaurant?.profile?.cuisines,
    ).not.toContain('Italian')

    expect(
      session.restaurant?.profile?.workingDays,
    ).not.toContain('Sun')
  })

  it('updates restaurant identity and profile information', () => {
    session.signIn(
      'ready@example.com',
      restaurantDemoPassword,
    )

    expect(
      session.saveProfile(
        createValidProfile({
          address: 'Updated Restaurant Address',
        }),
        {
          name: ' Updated Kitchen ',
          owner: ' Updated Owner ',
        },
      ),
    ).toBe(true)

    expect(session.restaurant).toMatchObject({
      name: 'Updated Kitchen',
      owner: 'Updated Owner',
      profile: {
        address: 'Updated Restaurant Address',
      },
    })
  })
})
