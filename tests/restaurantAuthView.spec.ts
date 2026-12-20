
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import {
  createApp,
  h,
  nextTick,
  type App,
} from 'vue'

import {
  createPinia,
  disposePinia,
} from 'pinia'

import {
  createMemoryHistory,
  createRouter,
  RouterView,
} from 'vue-router'

import RestaurantAuthView from
  '../src/views/restaurant/RestaurantAuthView.vue'

import {
  useRestaurantSession,
  restaurantDemoPassword,
} from '../src/stores/restaurantSession'

let app: App | undefined

let container: HTMLDivElement

let pinia: ReturnType<typeof createPinia>

let router: ReturnType<typeof createRouter>

let session: ReturnType<typeof useRestaurantSession>

// Mount the real authentication component.

async function mountAuth(
  mode: 'login' | 'register' | 'reset' = 'login',
) {
  pinia = createPinia()

  router = createRouter({
    history: createMemoryHistory(),

    routes: [
      {
        path: '/',
        name: 'home',
        component: {
          render: () => h('div', 'Home'),
        },
      },
      {
        path: '/restaurant/login',
        name: 'restaurant-login',
        component: RestaurantAuthView,
        props: { mode: 'login' },
      },
      {
        path: '/restaurant/register',
        name: 'restaurant-register',
        component: RestaurantAuthView,
        props: { mode: 'register' },
      },
      {
        path: '/restaurant/forgot-password',
        name: 'restaurant-forgot-password',
        component: RestaurantAuthView,
        props: { mode: 'reset' },
      },
      {
        path: '/restaurant/profile',
        name: 'restaurant-profile',
        component: {
          render: () => h('div', 'Restaurant Profile'),
        },
      },
      {
        path: '/restaurant/dashboard',
        name: 'restaurant-dashboard',
        component: {
          render: () => h('div', 'Restaurant Dashboard'),
        },
      },
    ],
  })

  const routeName = mode === 'reset'
    ? 'restaurant-forgot-password'
    : `restaurant-${mode}`

  await router.push({ name: routeName })

  await router.isReady()

  container = document.createElement('div')

  document.body.appendChild(container)

  app = createApp({
    render: () => h(RouterView),
  })

  app.use(pinia)
  app.use(router)

  session = useRestaurantSession(pinia)

  app.mount(container)

  await nextTick()
}

// Find and update a real input element.

function getInput(name: string) {
  const input = container.querySelector<HTMLInputElement>(
    `input[name="${name}"]`,
  )

  expect(input).not.toBeNull()

  return input!
}

async function fillInput(name: string, value: string) {
  const input = getInput(name)

  input.value = value

  input.dispatchEvent(
    new Event('input', {
      bubbles: true,
    }),
  )

  await nextTick()
}

// Click a rendered button.

async function click(selector: string) {
  const element =
    container.querySelector<HTMLElement>(selector)

  expect(element).not.toBeNull()

  element!.click()

  await nextTick()
}

// Submit the authentication form.

async function submitForm() {
  await click('button[type="submit"]')
}

// Supply login credentials.

async function fillLogin(
  email: string,
  password: string,
) {
  await fillInput('email', email)
  await fillInput('password', password)
}

// Supply registration details.

async function fillRegistration(
  email = 'new@example.com',
  confirmation = restaurantDemoPassword,
) {
  await fillInput(
    'restaurant-name',
    'Test Restaurant',
  )

  await fillInput('owner', 'Test Owner')

  await fillInput('email', email)

  await fillInput(
    'password',
    restaurantDemoPassword,
  )

  await fillInput(
    'confirm-password',
    confirmation,
  )
}

afterEach(() => {
  app?.unmount()

  container?.remove()

  if (pinia) {
    disposePinia(pinia)
  }

  app = undefined
})

// ==========================================
// Login form interactions
// ==========================================

describe('Restaurant login interface', () => {
  it('renders the login form with required fields', async () => {
    await mountAuth('login')

    expect(
      container.querySelector('h1')?.textContent,
    ).toBe('Restaurant sign in')

    expect(getInput('email').required).toBe(true)

    expect(getInput('password').required).toBe(true)

    expect(
      container.querySelector('form')?.checkValidity(),
    ).toBe(false)

    await fillInput('email', 'invalid-email')

    expect(getInput('email').checkValidity()).toBe(false)
  })

  it('toggles password visibility using the eye button', async () => {
    await mountAuth('login')

    expect(getInput('password').type).toBe('password')

    await click('button[aria-label="Show password"]')

    expect(getInput('password').type).toBe('text')

    await click('button[aria-label="Hide password"]')

    expect(getInput('password').type).toBe('password')
  })

  it('fills login credentials from the demo account button', async () => {
    await mountAuth('login')

    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>(
        '.demo-options button',
      ),
    )

    const button = buttons.find(
      item => item.textContent?.trim() === 'Profile complete',
    )

    expect(button).toBeDefined()

    button!.click()

    await nextTick()

    expect(getInput('email').value).toBe(
      'ready@example.com',
    )

    expect(getInput('password').value).toBe(
      restaurantDemoPassword,
    )
  })

  it('displays an error for incorrect login credentials', async () => {
    await mountAuth('login')

    await fillLogin(
      'ready@example.com',
      'wrong-password',
    )

    await submitForm()

    expect(
      container.querySelector('[role="alert"]')?.textContent,
    ).toContain('Email or password is incorrect.')

    expect(router.currentRoute.value.name).toBe(
      'restaurant-login',
    )
  })

  it('displays the pending approval message', async () => {
    await mountAuth('login')

    await fillLogin(
      'pending@example.com',
      restaurantDemoPassword,
    )

    await submitForm()

    expect(
      container.querySelector('[role="alert"]')?.textContent,
    ).toContain('awaiting admin approval')

    expect(session.restaurant).toBeUndefined()
  })

  it('navigates incomplete accounts to profile setup', async () => {
    await mountAuth('login')

    await fillLogin(
      'setup@example.com',
      restaurantDemoPassword,
    )

    await submitForm()

    await vi.waitFor(() => {
      expect(router.currentRoute.value.name).toBe(
        'restaurant-profile',
      )
    })

    expect(container.textContent).toContain(
      'Restaurant Profile',
    )
  })

  it('navigates approved accounts to the dashboard', async () => {
    await mountAuth('login')

    await fillLogin(
      'ready@example.com',
      restaurantDemoPassword,
    )

    await submitForm()

    await vi.waitFor(() => {
      expect(router.currentRoute.value.name).toBe(
        'restaurant-dashboard',
      )
    })

    expect(session.restaurant?.email).toBe(
      'ready@example.com',
    )
  })

  it('provides working registration and reset navigation links', async () => {
    await mountAuth('login')

    await click('a[href="/restaurant/register"]')

    await vi.waitFor(() => {
      expect(router.currentRoute.value.name).toBe(
        'restaurant-register',
      )
    })

    await click('a[href="/restaurant/login"]')

    await vi.waitFor(() => {
      expect(router.currentRoute.value.name).toBe(
        'restaurant-login',
      )
    })

    await click('a[href="/restaurant/forgot-password"]')

    await vi.waitFor(() => {
      expect(router.currentRoute.value.name).toBe(
        'restaurant-forgot-password',
      )
    })
  })
})

// ==========================================
// Registration form interactions
// ==========================================

describe('Restaurant registration interface', () => {
  it('displays an error when passwords do not match', async () => {
    await mountAuth('register')

    await fillRegistration(
      'new@example.com',
      'DifferentPassword123',
    )

    await submitForm()

    expect(
      container.querySelector('#confirmation-error')
        ?.textContent,
    ).toContain('Passwords must match.')

    expect(
      getInput('confirm-password')
        .getAttribute('aria-invalid'),
    ).toBe('true')

    expect(document.activeElement).toBe(
      getInput('confirm-password'),
    )
  })

  it('displays an error for an existing restaurant email', async () => {
    await mountAuth('register')

    await fillRegistration('ready@example.com')

    await submitForm()

    expect(
      container.querySelector('[role="alert"]')?.textContent,
    ).toContain('already has a restaurant account')
  })

  it('submits a successful registration for approval', async () => {
    await mountAuth('register')

    await fillRegistration()

    await submitForm()

    await vi.waitFor(() => {
      expect(
        container.querySelector('h1')?.textContent,
      ).toBe('Registration submitted')
    })

    expect(container.textContent).toContain(
      'submitted for admin approval',
    )

    expect(
      session.signIn(
        'new@example.com',
        restaurantDemoPassword,
      ),
    ).toBe('pending')
  })
})

// ==========================================
// Password reset interactions
// ==========================================

describe('Restaurant password reset interface', () => {
  it('displays the simulated password reset confirmation', async () => {
    await mountAuth('reset')

    await fillInput(
      'email',
      'ready@example.com',
    )

    await submitForm()

    await vi.waitFor(() => {
      expect(
        container.querySelector('h1')?.textContent,
      ).toBe('Check your email')
    })

    expect(container.textContent).toContain(
      'No email was sent.',
    )
  })
})
