
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import {
  createEmptyProfile,
  useRestaurantSession,
} from '../src/stores/restaurantSession'

const email = 'restaurant@example.test'
const password = 'Quickbite123'

const documents = {
  foodLicence: 'food-licence.pdf',
  businessRegistration: 'registration.pdf',
}

function createApplication() {
  const session = useRestaurantSession()

  session.register('Test Owner', email, '9876543210', password)

  session.saveProfile({
    ...createEmptyProfile(),
    restaurantType: 'Restaurant',
    cuisines: ['Kerala'],
    foodClassification: 'Mixed',
    phone: '9876543210',
    address: 'Market Road',
    city: 'Kochi',
    state: 'Kerala',
    pinCode: '682001',
    workingDays: ['Mon', 'Tue'],
    opensAt: '09:00',
    closesAt: '22:00',
  }, {
    name: 'Test Kitchen',
    owner: 'Test Owner',
  })

  return session
}

describe('Restaurant onboarding', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('creates an unapproved draft account', () => {
    const session = useRestaurantSession()

    expect(
      session.register('Test Owner', email, '9876543210', password)
    ).toBe(true)

    expect(session.restaurant?.applicationStatus).toBe('draft')
    expect(session.restaurant?.approved).toBe(false)
  })

  it('rejects duplicate email addresses and incorrect passwords', () => {
    const session = createApplication()

    expect(
      session.register('Another Owner', email, '9876543211', password)
    ).toBe(false)

    expect(session.signIn(email, 'wrong-password')).toBe('invalid')
  })

  it('requires a completed profile and both documents', () => {
    const session = useRestaurantSession()

    session.register('Test Owner', email, '9876543210', password)

    expect(session.submitApplication(documents)).toBe(false)

    createApplication()

    // Complete the existing draft profile.
    expect(session.restaurant?.profile).not.toBeNull()

    expect(session.submitApplication({
      foodLicence: 'food-licence.pdf',
    })).toBe(false)

    expect(session.submitApplication(documents)).toBe(true)
    expect(session.restaurant?.applicationStatus).toBe('pending')
  })

  it('allows dashboard access after approval', () => {
    const session = createApplication()

    expect(session.submitApplication(documents)).toBe(true)

    const reference = session.restaurant!.applicationReference!

    expect(session.signIn(email, password)).toBe('pending')
    expect(session.reviewApplication(reference, 'approved')).toBe(true)
    expect(session.signIn(email, password)).toBe('dashboard')
  })

  it('supports rejection, correction and resubmission', () => {
    const session = createApplication()

    session.submitApplication(documents)

    const reference = session.restaurant!.applicationReference!

    expect(session.reviewApplication(reference, 'rejected')).toBe(false)

    expect(session.reviewApplication(
      reference,
      'rejected',
      'Update food licence'
    )).toBe(true)

    expect(session.restaurant?.rejectionReason).toBe('Update food licence')
    expect(session.startCorrection()).toBe(true)

    expect(session.submittedApplications).toHaveLength(0)

    expect(session.submitApplication(documents)).toBe(true)
    expect(session.restaurant?.applicationStatus).toBe('pending')
    expect(session.restaurant?.applicationReference).toBe(reference)
    expect(session.restaurant?.rejectionReason).toBe('')
  })
})
