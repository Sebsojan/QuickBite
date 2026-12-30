import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { service, monday } from '../core.mjs'
import { configure } from '../provider.mjs'
import { server } from '../http.mjs'
const photo =
  'data:image/png;base64,' +
  (
    await sharp({ create: { width: 140, height: 180, channels: 3, background: 'red' } })
      .png()
      .toBuffer()
  ).toString('base64')
const address = {
  fullName: 'QA',
  house: '100',
  street: 'South Road',
  city: 'Kochi',
  state: 'Kerala',
  pincode: '682001',
  phone: '9111111100',
}
const form = {
  ...address,
  phone: '9222222222',
  address: 'South Road',
  district: 'Ernakulam',
  pin: '682001',
  vehicle: 'Scooter',
  name: 'QA',
  plate: 'KL 00 AB 1111',
  licence: 'TEST ID',
  dob: '1990-01-01',
  expiry: '2031-04-30',
}
const application = { form, aadhaarLast4: '0123', docs: [photo, photo, photo, photo], consent: true }
const point = [9.98, 76.28]
const creates = []
const env = {
  QB_PAYOUT_MODE: 'test',
  RZP_KEY_ID: 'rzp_test_id',
  RZP_KEY_SECRET: 'stub',
  RZP_ACCOUNT_NUMBER: 'source',
}
function setup(t, override = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'qb-'))
  const out = new Map()
  const clock = { time: Date.parse('2026-12-27T17:30:00Z') }
  let last
  const provider = configure(env, async (url, options) => {
    if (url.endsWith('fund_accounts/fa_123'))
      return Response.json({
        id: 'fa_123',
        active: true,
        account_type: 'bank_account',
        bank_account: { account_number: '00004567' },
      })
    if (options.method === 'POST') {
      const b = JSON.parse(options.body)
      creates.push(b)
      assert.equal(b.reference_id, options.headers['X-Payout-Idempotency'])
      last = { ...b, id: 'pout_999', status: 'processing' }
      return Response.json(last)
    }
    return Response.json({ ...last, status: 'processed' })
  })
  const settings = {
    file: join(folder, 'test.sqlite'),
    key: randomBytes(32),
    now: () => clock.time,
    admins: ['admin@test.invalid'],
    mail: async (email, pin) => out.set(email, pin),
    provider,
    ...override,
  }
  const app = service(settings)
  t.after(() => {
    app.close()
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  })
  async function login(role, name = role) {
    const email = name + '@test.invalid'
    const sent = await app.request(role + '/send', { email })
    assert.deepEqual(sent, { sent: true })
    const { token } = await app.request(role + '/verify', { email, code: out.get(email) })
    return (path, b = {}, api = app) => api.request(role + '/' + path, { email, ...b }, token)
  }
  return { out, clock, login, app, settings }
}
const status = (n) => (e) => e.status === n
async function approve(admin, id) {
  const { reviewId } = await admin('docs', { id })
  return admin('review', { id, status: 'Approved', aadhaarReviewed: true, reviewId })
}
async function prepare(t, override = {}) {
  const cfg = setup(t, override)
  const admin = await cfg.login('admin')
  const customer = await cfg.login('customer')
  const riders = []
  for (const n of [1, 2]) {
    const rider = await cfg.login('rider', 'r' + n)
    await rider('register', { ...application, form: { ...form, phone: '944444444' + n } })
    const id = (await rider('state')).me.id
    await approve(admin, id)
    await rider('online', { online: true, point })
    riders.push(rider)
  }
  const body = { items: [{ id: 'item-001', quantity: 1 }], total: 210, address, nonce: randomUUID() }
  const { id } = await customer('checkout', body)
  assert.equal((await customer('checkout', body)).id, id)
  await admin('ready', { id, pickup: 'South Road, Kochi', point })
  return { ...cfg, admin, customer, riders, id }
}
async function arrive(rider, id) {
  await rider('claim', { id })
  for (const next of ['At restaurant', 'Picked up', 'On the way', 'At customer'])
    await rider('advance', { id, next })
}
test('HTTP requires a same-origin application request and a role-bound HttpOnly session', async (t) => {
  const { app, out } = setup(t)
  const srv = server(app)
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve))
  t.after(() => srv.close())
  const base = 'http://127.0.0.1:' + srv.address().port + '/api/dispatch/'
  const headers = { 'content-type': 'application/json', 'x-quickbite': '1' }
  const post = (path, body, h = headers) =>
    fetch(base + path, { method: 'POST', headers: h, body: JSON.stringify(body) })
  const email = 'rider@test.invalid'
  assert.equal((await post('rider/send', { email }, {})).status, 403)
  assert.equal((await post('rider/send', { email })).status, 200)
  const res = await post('rider/verify', { email, code: out.get(email) })
  const cookie = res.headers.get('set-cookie')
  assert.match(cookie, /HttpOnly; SameSite=Strict/)
  assert.equal((await res.json()).token, undefined)
  assert.equal(
    (await post('admin/list', {}, { ...headers, cookie: cookie.replace('qb_rider', 'qb_admin') }))
      .status,
    401,
  )
})
test('login OTP enforces resend interval, five guesses, expiry and single use', async (t) => {
  const { app, clock, out } = setup(t)
  const email = 'r@test.invalid'
  const send = () => app.request('rider/send', { email })
  const check = (code) => app.request('rider/verify', { email, code })
  await send()
  await assert.rejects(send(), status(429))
  for (let i = 0; i < 5; i++) await assert.rejects(check('000000'), status(422))
  await assert.rejects(check(out.get(email)), status(422))
  clock.time += 61000
  await send()
  clock.time += 300001
  await assert.rejects(check(out.get(email)), status(422))
  await send()
  await check(out.get(email))
  await assert.rejects(check(out.get(email)), status(422))
  await assert.rejects(app.request('admin/send', { email }), status(403))
})
test('missing or fake photo blocked, mandatory review, rejection and resubmission, suspension', async (t) => {
  const { login } = setup(t)
  const admin = await login('admin'),
    rider = await login('rider')
  for (const f of [null, 'data:image/png;base64,AAAA'])
    await assert.rejects(
      rider('register', { ...application, docs: [f, photo, photo, photo] }),
      status(400),
    )
  await rider('register', application)
  const { me } = await rider('state')
  assert.equal(me.status, 'Pending')
  await assert.rejects(rider('online', { point, online: true }), status(403))
  assert.equal((await admin('docs', { id: me.id })).docs.length, 4)
  await admin('review', { id: me.id, status: 'Rejected', reason: 'Photo unclear' })
  await rider('register', application)
  await approve(admin, me.id)
  await rider('online', { point, online: true })
  await admin('review', { id: me.id, status: 'Suspended', reason: 'Expired insurance' })
  await assert.rejects(rider('online', { point, online: true }), status(403))
})
test('one winner across independent database connections, no re-offer after pickup or delivery', async (t) => {
  const { settings, id, riders, customer, clock } = await prepare(t)
  for (const rider of riders) {
    const { offers } = await rider('state')
    assert.equal(offers.length, 1)
    assert.equal(offers[0].address, undefined)
  }
  const second = service(settings)
  let result
  try {
    result = await Promise.allSettled([
      riders[0]('claim', { id }),
      riders[1]('claim', { id }, second),
    ])
  } finally {
    // Windows needs both connections closed before the fixture removes the SQLite files.
    second.close()
  }
  assert.equal(result.filter((r) => r.status === 'fulfilled').length, 1)
  const [a, b] = result[0].status === 'fulfilled' ? riders : [riders[1], riders[0]]
  await assert.rejects(customer('cancel', { id }), status(409))
  await assert.rejects(b('advance', { id, next: 'At restaurant' }), status(409))
  await assert.rejects(customer('code', { id }), status(409))
  for (const next of ['At restaurant', 'Picked up', 'On the way', 'At customer']) {
    await a('advance', { id, next })
    assert.deepEqual((await b('state')).offers, [])
    await assert.rejects(b('claim', { id }), status(409))
  }
  const finish = (code) => a('advance', { id, next: 'Delivered', code })
  const first = await customer('code', { id })
  assert.match(first.code, /^[1-9]\d{5}$/)
  await assert.rejects(finish('000000'), status(422))
  clock.time += 300001
  await assert.rejects(finish(first.code), status(422))
  const { code } = await customer('code', { id })
  await finish(code)
  await assert.rejects(finish(code), status(409))
  await assert.rejects(customer('code', { id }), status(409))
  await b('online', { point, online: true })
  await assert.rejects(b('claim', { id }), status(409))
  assert.equal((await b('state')).offers.length, 0)
  assert.equal((await a('state')).history.length, 1)
  assert.equal((await customer('track', { id })).status, 'Delivered')
})
test('closed IST week, reconciled amount in paise, provider confirmation and duplicate protection', async (t) => {
  const {
    admin,
    customer,
    riders: [a, b],
    clock,
    id,
  } = await prepare(t)
  const riderId = (await a('state')).me.id
  await admin('link', { id: riderId, account: 'fa_123', last4: '4567' })
  await arrive(a, id)
  const { code } = await customer('code', { id })
  await a('advance', { id, next: 'Delivered', code })
  const week = monday(clock.time)
  assert.equal(week, '2026-12-21')
  await assert.rejects(a('withdraw', { week }), status(409))
  clock.time += 3600000
  assert.equal(monday(clock.time), '2026-12-28')
  await assert.rejects(a('withdraw', { week }), status(409))
  await admin('reconcile', { id })
  const results = await Promise.allSettled([
    a('withdraw', { week, amount: 9999 }),
    a('withdraw', { week }),
  ])
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(creates.length, 1)
  assert.equal(creates[0].amount, 3000)
  assert.equal(creates[0].fund_account_id, 'fa_123')
  assert.equal((await a('state')).payouts[0].status, 'Processing')
  assert.equal((await b('state')).payouts.length, 0)
  await a('refresh', { week })
  assert.equal((await a('state')).payouts[0].status, 'Paid')
  await assert.rejects(a('withdraw', { week }), status(409))
})
test('ambiguous provider response does not trigger an automatic second transfer', async (t) => {
  let count = 0
  const provider = {
    label: 'test',
    validate: async () => ({ id: 'fa_123', last4: '4567' }),
    create: async () => {
      count++
      throw Error('timeout')
    },
    read: async (p) => ({ remote: p.remote, status: 'Processing' }),
  }
  const {
    admin,
    customer,
    riders: [a],
    clock,
    id,
  } = await prepare(t, { provider })
  await admin('link', { id: (await a('state')).me.id, account: 'fa_123', last4: '4567' })
  await arrive(a, id)
  await a('advance', { id, next: 'Delivered', code: (await customer('code', { id })).code })
  await admin('reconcile', { id })
  const week = monday(clock.time)
  clock.time += 3600000
  await assert.rejects(a('withdraw', { week }), status(502))
  await assert.rejects(a('withdraw', { week }), status(409))
  assert.equal((await a('state')).payouts[0].status, 'Check provider')
  const record = (await a('state')).payouts[0]
  await admin('recover', { id: record.id, remote: 'pout_recovered' })
  assert.equal((await a('state')).payouts[0].status, 'Processing')
  assert.equal(count, 1)
})
test('no fake mail, live transfers off until explicitly configured', async (t) => {
  const { login } = setup(t, {
    mail: async () => {
      throw Error('SMTP offline')
    },
  })
  await assert.rejects(login('rider'), status(503))
  assert.equal(configure({}), null)
  assert.throws(() => configure({ ...env, QB_PAYOUT_MODE: 'live', RZP_KEY_ID: 'rzp_live_id' }))
})
test('payout responses must match beneficiary, reference, INR amount and status including reversals', async () => {
  const p = { account: { id: 'fa_ok', mode: 'test' }, amount: 30, id: randomUUID(), remote: 'pout_abc' }
  let result = {
    id: p.remote,
    fund_account_id: 'fa_wrong',
    amount: 3000,
    currency: 'INR',
    reference_id: p.id,
    status: 'processed',
  }
  const client = configure(env, async () => Response.json(result))
  await assert.rejects(client.read(p), status(502))
  result.fund_account_id = p.account.id
  result.amount = 1000
  await assert.rejects(client.read(p), status(502))
  result.amount = 3000
  result.status = 'reversed'
  assert.equal((await client.read(p)).status, 'Reversed')
  result.status = 'failed'
  assert.equal((await client.read(p)).status, 'Failed')
})
test('GPS must be nearby and current, one rider can only have one open job', async (t) => {
  const {
    riders: [a],
    admin,
    id,
    customer,
    clock,
  } = await prepare(t)
  await a('online', { online: true, point: [0, 0] })
  await assert.rejects(a('claim', { id }), status(409))
  await a('online', { online: true, point })
  clock.time += 91000
  await assert.rejects(a('claim', { id }), status(409))
  await a('online', { online: true, point })
  await a('claim', { id })
  const next = await customer('checkout', {
    items: [{ id: 'item-002', quantity: 1 }],
    total: 190,
    address,
    nonce: randomUUID(),
  })
  await admin('ready', { ...next, point, pickup: 'South street' })
  await assert.rejects(a('claim', next), status(409))
  await assert.rejects(a('online', { online: false }), status(409))
  await assert.rejects(a('advance', { id, next: 'Delivered', code: '000000' }), status(409))
})

test('registration accepts only four digits in the API and keeps them out of lists and rider state', async (t) => {
  const { login } = setup(t)
  const rider = await login('rider')
  const admin = await login('admin')
  for (const aadhaarLast4 of [undefined, '123', '123A', '000000001234']) {
    await assert.rejects(rider('register', { ...application, aadhaarLast4 }), status(400))
  }
  await assert.rejects(
    rider('register', { ...application, form: { ...form, aadhaarNumber: '000000001234' } }),
    status(400),
  )
  await rider('register', application)
  const { me } = await rider('state')
  const list = await admin('list')
  assert.equal(me.aadhaarLast4, undefined)
  assert.equal(list.users[0].aadhaarLast4, undefined)
  assert.equal(list.users[0].reviewId, undefined)
  const detail = await admin('docs', { id: me.id })
  assert.equal(detail.aadhaarLast4, '0123')
  assert.ok(detail.reviewId)
})
test('manual approval requires the current masked ID check, even after resubmission', async (t) => {
  const { login } = setup(t)
  const rider = await login('rider')
  const admin = await login('admin')
  await rider('register', application)
  const id = (await rider('state')).me.id
  const { reviewId } = await admin('docs', { id })
  const body = { id, reviewId, status: 'Approved' }
  await assert.rejects(admin('review', body), status(400))
  await assert.rejects(admin('review', { ...body, aadhaarReviewed: 'true' }), status(400))
  await admin('review', { id, status: 'Rejected', reason: 'Identity details differ' })
  await rider('register', { ...application, aadhaarLast4: '1234' })
  await assert.rejects(admin('review', { ...body, aadhaarReviewed: true }), status(409))
  assert.equal((await rider('state')).me.status, 'Pending')
  await approve(admin, id)
  assert.equal((await rider('state')).me.status, 'Approved')
})
