import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync, existsSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import sharp from 'sharp'
import { openPreview, previewStorage } from '../preview-store.mjs'

function temporaryHome(t) {
  const dir = mkdtempSync(join(tmpdir(), 'qb-preview-'))
  assert.notEqual(dir, homedir())
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }))
  return dir
}
test('preview keeps the same pending and approved profile, but resets access, codes and GPS', async (t) => {
  const home = temporaryHome(t)
  let code
  const make = () =>
    openPreview(async (email, value) => {
      code = value
    }, home)
  let app = make()
  const login = async (role) => {
    const email = role + '@example.test'
    await app.request(role + '/send', { email })
    const { token } = await app.request(role + '/verify', { email, code })
    return (action, body = {}) => app.request(role + '/' + action, body, token)
  }
  try {
    await assert.rejects(
      app.request('rider/send', { email: 'person@example.com' }),
      /only @example.test/,
    )
    const first = await login('rider')
    const img = await sharp({ create: { width: 140, height: 140, channels: 3, background: 'red' } })
      .png()
      .toBuffer()
    const docs = Array(4).fill('data:image/png;base64,' + img.toString('base64'))
    const form = {
      name: 'Fixture',
      phone: '9000000000',
      dob: '1998-03-18',
      address: 'Test Street 1',
      state: 'Kerala',
      district: 'Ernakulam',
      city: 'Kochi',
      pin: '682001',
      vehicle: 'Scooter',
      plate: 'KL TEST 01',
      licence: 'TEST LICENCE',
      expiry: '2099-01-30',
    }
    await first('register', { form, docs, aadhaarLast4: '1234', consent: true })
    const { id } = (await first('state')).me
    app.close()
    app = make()
    const pending = await login('rider')
    assert.equal((await pending('state')).me.status, 'Pending')
    const admin = await login('admin')
    const { reviewId } = await admin('docs', { id })
    await admin('review', { id, status: 'Approved', aadhaarReviewed: true, reviewId })
    await pending('online', { online: true, point: [9.98, 76.28] })
    assert.ok((await pending('state')).me.since)
    const photo = await pending('photo')
    const email = 'rider@example.test'
    await app.request('rider/send', { email })
    const unused = code
    app.close()
    app = make()
    await assert.rejects(pending('state'), { status: 401 })
    await assert.rejects(admin('list'), { status: 401 })
    await assert.rejects(app.request('rider/verify', { email, code: unused }), { status: 422 })
    const rider = await login('rider')
    const { me, provider } = await rider('state')
    assert.equal(me.id, id)
    assert.equal(me.status, 'Approved')
    assert.equal(me.name, form.name)
    assert.equal(me.since, null)
    assert.equal(provider, '')
    assert.deepEqual(await rider('photo'), photo)
    await assert.rejects(rider('register', { form, docs, aadhaarLast4: '1234', consent: true }), {
      status: 409,
    })
    const review = await login('admin')
    const latest = await review('docs', { id })
    assert.equal(latest.docs.length, 4)
    assert.equal(latest.aadhaarLast4, '1234')
    assert.equal(latest.reviewId, reviewId)
    const db = new DatabaseSync(previewStorage(home).file, { readOnly: true })
    try {
      assert.equal(
        db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name IN ('sessions','pins')").get().n,
        0,
      )
      assert.equal(db.prepare('SELECT location FROM riders WHERE id=?').get(id).location, null)
    } finally {
      db.close()
    }
  } finally {
    app.close()
  }
})
test('a missing or mismatched key never replaces saved preview data', (t) => {
  const home = temporaryHome(t)
  const files = previewStorage(home)
  const keyPath = join(home, '.quickbite', 'local-preview', 'riders.key')
  const before = readFileSync(files.file)
  rmSync(keyPath)
  assert.throws(() => previewStorage(home), /Restore the original preview/)
  assert.equal(existsSync(keyPath), false)
  writeFileSync(keyPath, randomBytes(32))
  assert.throws(() => previewStorage(home), /key mismatch/)
  assert.deepEqual(readFileSync(files.file), before)
  writeFileSync(keyPath, files.key)
  assert.deepEqual(previewStorage(home).key, files.key)
  assert.equal(existsSync(join(home, '.quickbite', 'rider.sqlite')), false)
  assert.equal(existsSync(join(home, '.quickbite', 'rider-live.sqlite')), false)
})
