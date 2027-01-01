import { afterEach, expect, it, vi } from 'vitest'
import { createApp, h, type App } from 'vue'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { useRiderStore } from '../src/stores/rider'
import { blank, type Status } from '../src/views/rider/dispatch'
import RiderAuthView from '../src/views/rider/RiderAuthView.vue'

let app: App
const email = 'rider@example.test'
async function open(status: Status | null, path = '/rider/login') {
  const pinia = createPinia()
  const store = useRiderStore(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/rider/login', name: 'RiderLogin', component: RiderAuthView },
      { path: '/rider/register', name: 'RiderRegister', component: RiderAuthView },
      {
        path: '/rider/dashboard',
        name: 'RiderDashboard',
        component: { render: () => h('h1', 'Dashboard') },
      },
    ],
  })
  vi.spyOn(store, 'restore').mockImplementation(async () => {
    store.board = {
      email,
      me: status
        ? { ...blank(), email, id: 'r1', status, reason: '', since: null, linked: false }
        : null,
    }
  })
  const host = document.createElement('div')
  document.body.append(host)
  await router.push(path)
  app = createApp(RouterView)
  app.use(pinia).use(router).mount(host)
  await vi.waitFor(() => expect(host.querySelector('h1')).toBeTruthy())
  return { host, router, store }
}
afterEach(() => {
  app.unmount()
  document.body.replaceChildren()
})

it('only starts a new application when the verified visitor chooses Register', async () => {
  const { host, router, store } = await open(null)
  expect(router.currentRoute.value.fullPath).toBe('/rider/login')
  expect(host.textContent).toContain('No rider account found')
  expect(host.querySelector('form')).toBeNull()
  Array.from(host.querySelectorAll('button'))
    .find((b) => b.textContent === 'Register')!
    .click()
  await vi.waitFor(() => expect(host.querySelector('#rider-aadhaar')).toBeTruthy())
  expect(router.currentRoute.value.path).toBe('/rider/register')
  expect(host.textContent).toContain(email)
  expect(store.restore).toHaveBeenCalledTimes(1)
})
it('opens a fresh application directly on the registration route after verification', async () => {
  const { host } = await open(null, '/rider/register')
  expect(host.querySelector('#rider-aadhaar')).toBeTruthy()
  expect(host.textContent).toContain(email)
})
it('keeps old login links from opening the application form automatically', async () => {
  const { host } = await open(null, '/rider/login?mode=register')
  expect(host.textContent).toContain('No rider account found')
  expect(host.querySelector('form')).toBeNull()
})
it('sends an approved rider directly to the dashboard', async () => {
  const { host, router } = await open('Approved')
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/rider/dashboard'))
  expect(host.querySelector('form')).toBeNull()
})
it.each(['Pending', 'Rejected', 'Suspended'] as const)(
  'displays %s status without starting registration',
  async (status) => {
    const { host, router } = await open(status)
    expect(host.textContent).toContain(status === 'Pending' ? 'Under review' : status)
    expect(router.currentRoute.value.path).toBe('/rider/login')
    expect(host.querySelector('form')).toBeNull()
    if (status === 'Rejected') {
      Array.from(host.querySelectorAll('button'))
        .find((b) => b.textContent?.includes('Edit and resubmit'))!
        .click()
      await vi.waitFor(() => expect(host.querySelector('#rider-aadhaar')).toBeTruthy())
    }
  },
)
