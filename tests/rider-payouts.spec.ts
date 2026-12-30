import { afterEach, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, type App } from 'vue'
import { createPinia } from 'pinia'
import { useRiderStore } from '../src/stores/rider'
import RiderWallet from '../src/views/rider/RiderWallet.vue'
import { blank, type Job } from '../src/views/rider/dispatch'

let app: App
const week = '2026-12-21'
const monday = Date.parse('2026-12-28T00:00:00+05:30')
function job(fee: number, settled: number | null = monday - 10): Job {
  return {
    id: 'fixture-' + fee,
    fee,
    settled,
    week,
    finished: monday - 100,
    stage: 'Delivered',
    restaurant: 'Test',
    items: 'Test',
    bill: 0,
    city: 'Test',
    pickup: 'Test',
  }
}
function mountWallet(history: Job[] = []) {
  const pinia = createPinia()
  const store = useRiderStore(pinia)
  store.board = {
    email: 'rider@example.test',
    serverTime: monday,
    provider: 'RazorpayX test',
    me: {
      ...blank(),
      id: 'r1',
      status: 'Approved',
      since: null,
      reason: '',
      linked: true,
      last4: '0000',
    },
    history,
    payouts: [],
  }
  const host = document.createElement('div')
  document.body.append(host)
  const perform = vi.fn()
  app = createApp(() => h(RiderWallet, { busy: false, payoutsOnly: true, onPerform: perform }))
  app.use(pinia).mount(host)
  const dialog = host.querySelector('dialog')!
  // jsdom does not implement the top-layer dialog UI.
  dialog.showModal = () => {
    dialog.open = true
  }
  dialog.close = () => {
    dialog.open = false
  }
  const action = () => host.querySelector<HTMLButtonElement>('.ledger button')
  return { host, action, perform, board: store.board!, dialog }
}
afterEach(() => {
  app.unmount()
  document.body.replaceChildren()
})

it('keeps the withdrawal action visible on an empty account and hides preview tools outside local preview', () => {
  const { host, action } = mountWallet()
  expect(action()?.textContent).toContain('Withdraw')
  expect(action()?.disabled).toBe(true)
  expect(host.querySelector('.practice')).toBeNull()
  expect(host.querySelector('.balances .green')?.textContent).toBe('₹0')
})

it('opens on Monday IST only after all receipts, payout setup and bank linking are complete', async () => {
  const { board, host, action } = mountWallet([job(300), job(200, null)])
  board.serverTime = monday - 1
  await nextTick()
  expect(action()?.disabled).toBe(true)
  expect(host.querySelector('.balances > div:last-child strong')?.textContent).toBe('₹500')
  board.serverTime = monday
  await nextTick()
  expect(action()?.disabled).toBe(true)
  expect(host.textContent).toContain('Waiting for cash confirmation')
  board.history![1]!.settled = monday
  board.provider = ''
  await nextTick()
  expect(action()?.disabled).toBe(true)
  board.provider = 'RazorpayX test'
  board.me!.linked = false
  await nextTick()
  expect(action()?.disabled).toBe(true)
  board.me!.linked = true
  await nextTick()
  expect(action()?.disabled).toBe(false)
  expect(host.querySelector('.balances .green')?.textContent).toBe('₹500')
})

it('confirms one week, sends only its date and blocks a duplicate after processing starts', async () => {
  const { board, dialog, action, perform } = mountWallet([job(500)])
  action()!.click()
  await nextTick()
  expect(dialog.textContent).toContain('₹500')
  expect(perform).not.toHaveBeenCalled()
  const confirm = dialog.querySelector<HTMLButtonElement>('button:last-child')!
  confirm.click()
  confirm.click()
  expect(perform).toHaveBeenCalledExactlyOnceWith('withdraw', { week })
  board.payouts = [
    { id: 'p1', provider: 'RazorpayX test', week, status: 'Processing', amount: 500, created: monday },
  ]
  await nextTick()
  expect(action()?.disabled).toBe(true)
})

it('requires a new review when the payment details change', async () => {
  const { board, dialog, action, perform } = mountWallet([job(500)])
  action()!.click()
  await nextTick()
  board.me!.last4 = '1111'
  await nextTick()
  const confirm = dialog.querySelector<HTMLButtonElement>('button:last-child')!
  expect(confirm.disabled).toBe(true)
  confirm.click()
  expect(perform).not.toHaveBeenCalled()
})
