// One-time, local-only copy from the older in-memory preview. Never starts a server.
import { createInterface } from 'node:readline/promises'
import { DatabaseSync } from 'node:sqlite'
import sharp from 'sharp'
import { ensure, sealRecord, service } from './core.mjs'
import { previewAdmin, previewEmail, previewStorage } from './preview-store.mjs'

const email = (process.argv[2] || 'rider@example.test').trim().toLowerCase()
const base = 'http://127.0.0.1:5174/api/dispatch/admin/'
let cookie
async function admin(action, data = {}) {
  const res = await fetch(base + action, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    headers: {
      'Content-Type': 'application/json',
      'X-QuickBite': '1',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    if (res.status === 429)
      throw Error('Wait at least one minute before requesting another preview code.')
    if (action === 'verify') throw Error('Could not verify the local admin code. Run the command again.')
    throw Error('Open the original local preview on port 5174 and try again.')
  }
  if (action === 'verify') {
    const session = res.headers.get('set-cookie')?.split(';', 1)[0]
    ensure(
      /^qb_preview_admin=[a-f0-9]{64}$/.test(session || ''),
      'Expected a local preview admin session.',
    )
    cookie = session
  }
  return res.json()
}

async function readApproved() {
  await admin('send', { email: previewAdmin })
  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  try {
    const code = (
      await prompt.question('Enter the admin@example.test code from the running preview window here: ')
    ).trim()
    ensure(/^\d{6}$/.test(code), 'Expected a six-digit local preview code.')
    await admin('verify', { email: previewAdmin, code })
    const lookup = async () => (await admin('list')).users.find((user) => user.email === email)
    const rider = await lookup()
    ensure(
      rider?.status === 'Approved',
      'No approved rider for this address in the running preview. No profile was imported.',
    )
    ensure(/^RD-[0-9a-f]{12}$/.test(rider.id) && !rider.linked, 'Expected a fictional preview rider.')
    const proof = await admin('docs', { id: rider.id })
    const latest = await lookup()
    ensure(latest?.id === rider.id && latest.status === 'Approved', 'The approval changed. Try again.')
    return { rider, proof }
  } finally {
    prompt.close()
    if (cookie) await admin('logout').catch(() => {})
  }
}

async function save() {
  ensure(
    previewEmail.test(email) && email !== previewAdmin,
    'Use a fictional @example.test rider email.',
  )
  const { rider, proof } = await readApproved()
  const { docs, aadhaarLast4, reviewId } = proof
  ensure(
    typeof aadhaarLast4 === 'string' &&
      /^\d{4}$/.test(aadhaarLast4) &&
      typeof reviewId === 'string' &&
      reviewId.length === 36,
    'This rider needs a current masked ID review.',
  )
  ensure(
    Array.isArray(docs) &&
      [4, 5].includes(docs.length) &&
      docs.every(
        (d) => typeof d === 'string' && d.startsWith('data:image/webp;base64,') && d.length < 4000000,
      ),
    'The preview documents are incomplete.',
  )
  const details = { aadhaarLast4, reviewId }
  for (const k of [
    'name',
    'phone',
    'dob',
    'address',
    'state',
    'district',
    'city',
    'pin',
    'vehicle',
    'plate',
    'licence',
    'expiry',
  ]) {
    ensure(
      typeof rider[k] === 'string' && rider[k].length > 0 && rider[k].length <= 180,
      'The preview profile is incomplete.',
    )
    details[k] = rider[k]
  }
  const photo = await sharp(Buffer.from(docs[0].split(',')[1], 'base64'), { limitInputPixels: 20000000 })
    .resize(128, 128)
    .webp()
    .toBuffer()
  const storage = previewStorage()
  // Initialize the local preview schema without signing in or changing any approval.
  service({ ...storage, admins: [], provider: null, temporaryAuth: true }).close()
  const db = new DatabaseSync(storage.file)
  try {
    const seal = (value) => sealRecord(storage.key, value)
    const result = db
      .prepare(
        'INSERT INTO riders(id,email,phone,details,docs,thumb,status,reviewer) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',
      )
      .run(
        rider.id,
        email,
        details.phone,
        seal(details),
        seal(docs),
        seal('data:image/webp;base64,' + photo.toString('base64')),
        rider.status,
        previewAdmin,
      )
    if (!result.changes) {
      const existing = db.prepare('SELECT id, status FROM riders WHERE email=?').get(email)
      ensure(
        existing?.id === rider.id && existing.status === 'Approved',
        'Existing saved profile or phone conflict. No records were overwritten.',
      )
      console.log('Already saved. No records changed.')
      return
    }
    console.log('Saved approved preview rider', email)
    console.log('Now stop the old preview with Ctrl+C and run npm.cmd --prefix rider-api run preview.')
  } finally {
    db.close()
  }
}
save().catch((error) => {
  console.error(
    error.cause?.code === 'ECONNREFUSED'
      ? 'The old preview is not running. If it was stopped, register and approve once in the updated preview.'
      : error.message,
  )
  process.exitCode = 1
})
