import { DatabaseSync } from 'node:sqlite'
import {
  createHmac,
  randomInt,
  randomBytes,
  randomUUID,
  createCipheriv,
  createDecipheriv,
} from 'node:crypto'
import sharp from 'sharp'

export const day = (ms) => new Date(ms + 19800000).toISOString().slice(0, 10)
export function monday(ms) {
  const d = new Date(day(ms) + 'T00:00Z')
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}
const stages = [
  'Ready',
  'Accepted',
  'At restaurant',
  'Picked up',
  'On the way',
  'At customer',
  'Delivered',
]
const menu = [
  ['Spice Garden', 'Chicken Biriyani', 180],
  ['Spice Garden', 'Paneer Butter Masala', 160],
  ['Spice Garden', 'Porotta', 15],
  ['Burger House', 'Classic Chicken Burger', 150],
  ['Burger House', 'French Fries', 90],
  ['The Pizza Oven', 'Classic Pizza', 299],
  ['Pasta Corner', 'Italian Pasta', 229],
  ['Wok Express', 'Stir-fried Noodles', 169],
  ['Green Bowl', 'Grilled Chicken Salad', 149],
]
const code = () => String(randomInt(100000, 1000000))
export function ensure(ok, message = 'Invalid request.', status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
function field(s, n = 120, min = 1) {
  ensure(
    typeof s === 'string' && s.trim().length >= min && s.length <= n && !/[\x00-\x1f]/.test(s),
    'Check the required fields.',
  )
  return s.trim()
}
function date(s) {
  return /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && day(Date.parse(s)) === s
}
async function photo(src) {
  ensure(
    typeof src === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(src),
    'Upload the required photo and documents as JPG, PNG or WebP.',
  )
  const bytes = Buffer.from(src.split(',')[1], 'base64')
  ensure(bytes.length <= 2097152, 'Maximum size is 2 MB per image.')
  try {
    const image = sharp(bytes, { limitInputPixels: 20000000, failOn: 'warning' })
    const { format, width, height, pages } = await image.metadata()
    if (!['jpeg', 'png', 'webp'].includes(format) || width < 128 || height < 128 || pages > 1)
      throw Error()
    const data = await image
      .rotate()
      .resize(1700, 1700, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer()
    return 'data:image/webp;base64,' + data.toString('base64')
  } catch {
    throw Object.assign(
      Error('Use a valid still photo or document between 128 × 128 and 20 megapixels.'),
      { status: 400 },
    )
  }
}
function distance(a, b) {
  const r = Math.PI / 180
  const h =
    Math.sin(((a[0] - b[0]) * r) / 2) ** 2 +
    Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((a[1] - b[1]) * r) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)))
}
function point(p) {
  ensure(
    Array.isArray(p) &&
      p.length === 2 &&
      p.every(Number.isFinite) &&
      Math.abs(p[0]) <= 90 &&
      Math.abs(p[1]) <= 180,
    'Provide valid map coordinates.',
  )
  return p
}
export function sealRecord(key, v) {
  const iv = randomBytes(12),
    c = createCipheriv('aes-256-gcm', key, iv)
  const bytes = Buffer.concat([c.update(JSON.stringify(v)), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), bytes]).toString('base64')
}

export function service({ file, key, admins, mail, provider, now = Date.now, temporaryAuth = false }) {
  // Only the local preview uses connection-local sign-in codes and sessions.
  const authTable = temporaryAuth ? 'TEMP TABLE' : 'TABLE'

  const db = new DatabaseSync(file)
  db.exec(`PRAGMA journal_mode=WAL;PRAGMA busy_timeout=5000;PRAGMA foreign_keys=ON;
 CREATE ${authTable} IF NOT EXISTS sessions(token TEXT PRIMARY KEY,role TEXT,email TEXT,expires INTEGER);
 CREATE ${authTable} IF NOT EXISTS pins(kind TEXT,owner TEXT,hash TEXT,created INTEGER,tries INTEGER, PRIMARY KEY(kind,owner));
 CREATE TABLE IF NOT EXISTS rates(bucket TEXT PRIMARY KEY,t INTEGER,n INTEGER);
 CREATE TABLE IF NOT EXISTS riders(id TEXT PRIMARY KEY,email TEXT UNIQUE,phone TEXT UNIQUE,details TEXT,docs TEXT,thumb TEXT,status TEXT,reason TEXT DEFAULT '',reviewer TEXT,since INTEGER,seen INTEGER,location TEXT,beneficiary TEXT);
 CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,customer TEXT,nonce TEXT,signature TEXT,restaurant TEXT,items TEXT,bill INTEGER,fee INTEGER,address TEXT,city TEXT,created INTEGER,stage TEXT,pickup TEXT,location TEXT,ready INTEGER,rider TEXT REFERENCES riders(id),finished INTEGER,week TEXT,settled INTEGER,UNIQUE(customer,nonce));
 CREATE UNIQUE INDEX IF NOT EXISTS current_job ON jobs(rider) WHERE rider IS NOT NULL AND stage!='Delivered';
 CREATE TABLE IF NOT EXISTS declined(job TEXT,rider TEXT,PRIMARY KEY(job,rider));
 CREATE TABLE IF NOT EXISTS payouts(id TEXT PRIMARY KEY,rider TEXT,week TEXT,amount INTEGER,created INTEGER,status TEXT,account TEXT,provider TEXT,remote TEXT UNIQUE,UNIQUE(rider,week));
 CREATE TABLE IF NOT EXISTS issues(id TEXT PRIMARY KEY,rider TEXT,body TEXT,created INTEGER);
 `)
  const run = (q, ...a) => db.prepare(q).run(...a)
  const get = (q, ...a) => db.prepare(q).get(...a)
  const all = (q, ...a) => db.prepare(q).all(...a)
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  const hash = (s) => createHmac('sha256', key).update(s).digest('hex')
  const seal = (value) => sealRecord(key, value)
  function open(s) {
    const b = Buffer.from(s, 'base64'),
      d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12))
    d.setAuthTag(b.subarray(12, 28))
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString())
  }
  function limit(bucket, max, period = 3600000) {
    const t = now()
    run('DELETE FROM rates WHERE t<=?', t)
    const row = get(
      'INSERT INTO rates VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET n=n+1 RETURNING n',
      hash(bucket),
      t + period,
    )
    ensure(row.n <= max, 'Too many requests. Please try again later.', 429)
  }
  function issue(kind, owner) {
    const prev = get('SELECT created FROM pins WHERE kind=? AND owner=?', kind, owner)
    ensure(!prev || prev.created <= now() - 60000, 'Wait one minute before requesting a new code.', 429)
    limit(kind + ':' + owner, 8)
    const pin = code()
    run(
      'INSERT OR REPLACE INTO pins VALUES(?,?,?,?,0)',
      kind,
      owner,
      hash([kind, owner, pin].join('|')),
      now(),
    )
    return pin
  }
  // A failed guess must commit its attempt counter even though the request fails.
  function verify(kind, owner, pin) {
    const valid = transaction(() => {
      const row = get('SELECT * FROM pins WHERE kind=? AND owner=?', kind, owner)
      if (!row || row.tries >= 5 || row.created <= now() - 300000) return false
      if (!/^\d{6}$/.test(pin) || row.hash !== hash([kind, owner, pin].join('|'))) {
        run('UPDATE pins SET tries=tries+1 WHERE kind=? AND owner=?', kind, owner)
        return false
      }
      run('DELETE FROM pins WHERE kind=? AND owner=?', kind, owner)
      return true
    })
    ensure(valid, 'Incorrect, expired or used code. Request another after one minute.', 422)
  }
  const riderByEmail = (email) =>
    get(
      'SELECT id,email,status,reason,since,seen,location,details,beneficiary FROM riders WHERE email=?',
      email,
    )
  const active = (id) => get("SELECT * FROM jobs WHERE rider=? AND stage!='Delivered'", id)
  const online = (r) => Boolean(r.since && r.seen > now() - 90000)
  function summary(r) {
    const details = open(r.details)
    // Masked identity data is available only in the selected admin review.
    delete details.aadhaarLast4
    delete details.reviewId
    return {
      ...details,
      id: r.id,
      email: r.email,
      status: r.status,
      reason: r.reason,
      since: online(r) ? r.since : null,
      linked: Boolean(r.beneficiary),
      last4: r.beneficiary ? open(r.beneficiary).last4 : null,
    }
  }
  const payoutList = (id) =>
    all(
      'SELECT id,week,amount,created,status,provider,remote FROM payouts WHERE rider=? ORDER BY week DESC',
      id,
    )
  function offer(j, r) {
    if (
      j.customer === r.email ||
      !online(r) ||
      !j.location ||
      !r.location ||
      j.stage !== 'Ready' ||
      j.rider ||
      get('SELECT 1 FROM declined WHERE rider=? AND job=?', r.id, j.id)
    )
      return
    const km = distance(JSON.parse(j.location), JSON.parse(r.location))
    const age = now() - j.ready
    if (km > (age < 30000 ? 3 : age < 60000 ? 5 : 8)) return
    return { ...job(j), km: Math.round(km * 10) / 10 }
  }
  function customerStatus(j) {
    return ['Placed', 'Delivered', 'Cancelled'].includes(j.stage)
      ? j.stage
      : stages.indexOf(j.stage) < 3
        ? 'Ready for pickup'
        : 'Out for Delivery'
  }
  function job(j) {
    const { id, restaurant, items, bill, fee, city, stage, pickup, finished, week, settled } = j
    return {
      id,
      restaurant,
      items,
      bill,
      fee,
      city,
      stage,
      pickup,
      finished,
      week,
      settled,
      ...(stage !== 'Delivered' && j.rider ? { address: open(j.address) } : {}),
    }
  }
  function dashboard(r) {
    const me = summary(r)
    if (r.status !== 'Approved') return { me }
    const task = active(r.id)
    return {
      me,
      serverTime: now(),
      provider: provider?.label || '',
      task: task ? job(task) : null,
      offers:
        !task && online(r)
          ? all("SELECT * FROM jobs WHERE stage='Ready' AND rider IS NULL")
              .map((j) => offer(j, r))
              .filter(Boolean)
              .sort((a, b) => a.km - b.km)
          : [],
      history: all(
        "SELECT * FROM jobs WHERE rider=? AND stage='Delivered' ORDER BY finished DESC",
        r.id,
      ).map(job),
      payouts: payoutList(r.id),
      issues: all(
        'SELECT id,body,created FROM issues WHERE rider=? ORDER BY created DESC LIMIT 20',
        r.id,
      ).map((i) => ({ ...i, body: open(i.body) })),
    }
  }
  async function request(route, b, token = '', ip = 'local') {
    const [role, action] = route.split('/')
    ensure(['admin', 'rider', 'customer'].includes(role) && action && b && typeof b === 'object')
    if (action === 'send' || action === 'verify') {
      const email = field(b.email, 200).toLowerCase()
      ensure(/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email), 'Enter a valid email.')
      if (role === 'admin')
        ensure(admins.includes(email), 'This address is not an authorized administrator.', 403)
      if (action === 'send') {
        limit('send:' + ip, 60)
        const pin = issue(role, email)
        try {
          await mail(email, pin, role)
        } catch {
          throw Object.assign(
            Error('Email delivery is unavailable. Check the server SMTP configuration.'),
            { status: 503 },
          )
        }
        return { sent: true }
      }
      verify(role, email, b.code)
      const raw = randomBytes(32).toString('hex')
      run('DELETE FROM sessions WHERE expires<=? OR token=?', now(), hash(token))
      run('INSERT INTO sessions VALUES(?,?,?,?)', hash(raw), role, email, now() + 43200000)
      return { token: raw }
    }
    const session = get(
      'SELECT email FROM sessions WHERE token=? AND role=? AND expires>?',
      hash(token),
      role,
      now(),
    )
    ensure(session, 'Please verify your email to continue.', 401)
    const { email } = session
    if (role === 'admin') ensure(admins.includes(email), 'Admin access revoked.', 403)
    let r = role === 'rider' ? riderByEmail(email) : null
    if (action === 'logout') {
      run('DELETE FROM sessions WHERE token=?', hash(token))
      if (r) run('UPDATE riders SET since=NULL,location=NULL WHERE id=?', r.id)
      return { done: true }
    }
    if (action === 'session') return { email }
    if (role === 'customer') {
      ensure(b.email?.toLowerCase() === email, 'Verify the email for this account.', 401)
      if (action === 'statuses')
        return {
          jobs: all(
            'SELECT id,stage FROM jobs WHERE customer=? ORDER BY created DESC LIMIT 500',
            email,
          ).map((j) => ({ id: j.id, status: customerStatus(j) })),
        }
      if (action === 'checkout') {
        const a = b.address || {},
          address = {}
        for (const k of ['fullName', 'phone', 'house', 'street', 'city', 'state', 'pincode'])
          address[k] = field(a[k])
        address.landmark = field(a.landmark || '', 120, 0)
        ensure(
          /^[6-9]\d{9}$/.test(address.phone) && /^\d{6}$/.test(address.pincode),
          'Check your mobile number and PIN.',
        )
        const nonce = field(b.nonce, 80, 20)
        ensure(Array.isArray(b.items) && b.items.length && b.items.length <= 9)
        let restaurant = '',
          bill = 30
        const items = b.items
          .map((o) => {
            ensure(
              /^item-00[1-9]$/.test(o.id) &&
                Number.isInteger(o.quantity) &&
                o.quantity > 0 &&
                o.quantity <= 99,
            )
            const [place, name, price] = menu[Number(o.id.slice(-1)) - 1]
            ensure(!restaurant || restaurant === place, 'Choose items from one restaurant.')
            restaurant = place
            bill += o.quantity * price
            return o.quantity + ' × ' + name
          })
          .join(', ')
        ensure(bill === b.total, 'Cart prices changed. Refresh your cart.')
        const signature = hash(JSON.stringify([address, items, bill]))
        return transaction(() => {
          const prev = get('SELECT id,signature FROM jobs WHERE customer=? AND nonce=?', email, nonce)
          if (prev) {
            ensure(signature === prev.signature, 'This checkout already exists. Check your orders.', 409)
            return { id: prev.id }
          }
          limit('orders:' + email, 15)
          const id = 'QB-' + randomBytes(6).toString('hex').toUpperCase()
          run(
            "INSERT INTO jobs(id,customer,nonce,signature,restaurant,items,bill,fee,address,city,created,stage) VALUES(?,?,?,?,?,?,?,30,?,?,?,'Placed')",
            id,
            email,
            nonce,
            signature,
            restaurant,
            items,
            bill,
            seal(address),
            address.city,
            now(),
          )
          return { id }
        })
      }
      const j = get('SELECT * FROM jobs WHERE id=? AND customer=?', field(b.id), email)
      ensure(j, 'Order not found for this customer.', 404)
      if (action === 'cancel') {
        ensure(
          run("UPDATE jobs SET stage='Cancelled' WHERE id=? AND stage='Placed' AND rider IS NULL", j.id)
            .changes,
          'Order can no longer be cancelled.',
          409,
        )
        return { status: 'Cancelled' }
      }
      if (action === 'code') {
        ensure(j.stage === 'At customer' && j.rider, 'Wait until the rider arrives.', 409)
        return { code: issue('delivery', j.id), expires: now() + 300000 }
      }
      ensure(action === 'track')
      return { stage: j.stage, status: customerStatus(j) }
    }
    if (role === 'admin') {
      if (action === 'list')
        return {
          users: all(
            'SELECT id,email,details,since,seen,status,reason,beneficiary FROM riders ORDER BY rowid DESC',
          ).map(summary),
          orders: all(
            "SELECT * FROM jobs WHERE stage!='Cancelled' AND settled IS NULL ORDER BY created DESC",
          ).map((j) => ({ ...job(j), address: undefined, rider: j.rider })),
          issues: all('SELECT id,rider,body,created FROM issues ORDER BY created DESC LIMIT 100').map(
            (i) => ({ ...i, body: open(i.body) }),
          ),
          payouts: all(
            'SELECT id,rider,week,amount,created,status,provider,remote FROM payouts ORDER BY created DESC LIMIT 100',
          ),
          provider: provider?.label || '',
        }
      const id = field(b.id)
      if (action === 'recover') {
        const p = get(
          "SELECT * FROM payouts WHERE id=? AND remote IS NULL AND status IN ('Submitting','Check provider')",
          id,
        )
        ensure(
          p && provider && p.provider === provider.label,
          'Check provider mode or refresh the record.',
          409,
        )
        const remote = field(b.remote, 80)
        const result = await provider.read({
          id: p.id,
          account: open(p.account),
          amount: p.amount,
          remote,
        })
        ensure(result.remote === remote, 'Provider ID mismatch.', 409)
        ensure(
          run(
            'UPDATE payouts SET status=?,remote=? WHERE id=? AND remote IS NULL',
            result.status,
            remote,
            id,
          ).changes,
          'Payout has already been recorded.',
          409,
        )
        return { done: true }
      }
      if (action === 'ready') {
        const pickup = field(b.pickup, 220, 5)
        ensure(
          run(
            "UPDATE jobs SET stage='Ready',pickup=?,location=?,ready=? WHERE id=? AND stage='Placed'",
            pickup,
            JSON.stringify(point(b.point)),
            now(),
            id,
          ).changes,
          'Order is no longer waiting.',
          409,
        )
        return { done: true }
      }
      if (action === 'reconcile') {
        ensure(
          run(
            "UPDATE jobs SET settled=? WHERE id=? AND stage='Delivered' AND settled IS NULL",
            now(),
            id,
          ).changes,
          'Check order or cash receipt.',
          409,
        )
        return { done: true }
      }
      const target = get('SELECT id,email,status,beneficiary,details FROM riders WHERE id=?', id)
      ensure(target, 'Rider not found.', 404)
      ensure(target.email !== email, 'Another admin must review your account.', 403)
      if (action === 'docs') {
        const { aadhaarLast4, reviewId } = open(target.details)
        return { docs: open(get('SELECT docs FROM riders WHERE id=?', id).docs), aadhaarLast4, reviewId }
      }
      if (action === 'link') {
        ensure(
          provider && target.status === 'Approved' && !target.beneficiary,
          'Check payout setup or existing link.',
          409,
        )
        const account = field(b.account, 100, 3)
        const bank = await provider.validate(account, field(b.last4, 4, 4))
        ensure(
          get('SELECT 1 FROM sessions WHERE token=? AND expires>?', hash(token), now()),
          'Sign in again.',
          401,
        )
        ensure(
          run(
            "UPDATE riders SET beneficiary=? WHERE id=? AND status='Approved' AND beneficiary IS NULL",
            seal(bank),
            id,
          ).changes,
          'Account already linked.',
          409,
        )
        return { done: true }
      }
      ensure(action === 'review')
      const choices = {
        Pending: ['Approved', 'Rejected'],
        Approved: ['Suspended'],
        Suspended: ['Approved'],
      }
      ensure(
        choices[target.status]?.includes(b.status) && !active(id),
        'Review has changed or a delivery is active.',
        409,
      )
      if (target.status === 'Pending' && b.status === 'Approved') {
        const proof = open(target.details)
        ensure(
          proof.aadhaarLast4 && proof.reviewId && proof.reviewId === b.reviewId,
          'Open the latest application and check the masked ID before approval.',
          409,
        )
        ensure(b.aadhaarReviewed === true, 'Confirm you compared the masked ID before approving.', 400)
      }
      const reason = b.status === 'Approved' ? '' : field(b.reason, 300, 3)
      ensure(
        run(
          'UPDATE riders SET reviewer=?,status=?,reason=?,since=NULL,location=NULL WHERE id=? AND status=? AND details=?',
          email,
          b.status,
          reason,
          id,
          target.status,
          target.details,
        ).changes,
        'Review changed.',
        409,
      )
      return { done: true }
    }
    if (action === 'state') return { ...(r ? dashboard(r) : { me: null }), email }
    if (action === 'register') {
      ensure(!r || r.status === 'Rejected', 'This email already has an application.', 409)
      limit('apply:' + email, 6)
      // Only accept the suffix. No full Aadhaar number is needed in the API.
      ensure(
        typeof b.aadhaarLast4 === 'string' &&
          /^[0-9]{4}$/.test(b.aadhaarLast4) &&
          !['aadhaar', 'aadhaarId', 'aadhaarNumber', 'aadhaarNo'].some(
            (k) => Object.hasOwn(b, k) || Object.hasOwn(b.form || {}, k),
          ),
        'Send only the final four Aadhaar digits for manual review.',
      )
      const details = { aadhaarLast4: b.aadhaarLast4, reviewId: randomUUID() }
      for (const name of [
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
      ])
        details[name] = field(b.form?.[name], 180)
      const { phone, pin, expiry, dob } = details
      const cutoff = new Date(day(now()))
      cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 18)
      ensure(
        date(dob) && dob <= day(+cutoff) && date(expiry) && expiry >= day(now()),
        'You must be 18 or older with a valid licence.',
      )
      ensure(/^[6-9]\d{9}$/.test(phone) && /^\d{6}$/.test(pin), 'Check mobile number and PIN.')
      ensure(
        Array.isArray(b.docs) && b.docs.length >= 4 && b.docs.length <= 5 && b.consent === true,
        'Photo, identity, licence, vehicle RC and consent are required.',
      )
      const docs = []
      for (let i = 0; i < 5; i++) if (i < 4 || b.docs[i]) docs.push(await photo(b.docs[i]))
      const thumb =
        'data:image/webp;base64,' +
        (
          await sharp(Buffer.from(docs[0].split(',')[1], 'base64'))
            .resize(128, 128)
            .webp()
            .toBuffer()
        ).toString('base64')
      ensure(
        get('SELECT 1 FROM sessions WHERE token=? AND expires>?', hash(token), now()),
        'Sign in again.',
        401,
      )
      return transaction(() => {
        const before = riderByEmail(email)
        ensure(
          (!before || before.status === 'Rejected') &&
            !get('SELECT 1 FROM riders WHERE phone=? AND email!=?', phone, email),
          'An application already exists for this email or phone.',
          409,
        )
        const id = before?.id || 'RD-' + randomBytes(6).toString('hex')
        run(
          `INSERT INTO riders(id,email,phone,details,docs,thumb,status) VALUES(?,?,?,?,?,?,'Pending')
 ON CONFLICT(email) DO UPDATE SET phone=excluded.phone,details=excluded.details,docs=excluded.docs,thumb=excluded.thumb,status='Pending',reason='',reviewer=NULL`,
          id,
          email,
          phone,
          seal(details),
          seal(docs),
          seal(thumb),
        )
        return { done: true }
      })
    }
    ensure(r, 'Complete registration first.', 403)
    if (action === 'photo')
      return { photo: open(get('SELECT thumb FROM riders WHERE id=?', r.id).thumb) }
    ensure(r.status === 'Approved', 'Admin approval is required.', 403)
    if (action === 'support') {
      run('INSERT INTO issues VALUES(?,?,?,?)', randomUUID(), r.id, seal(field(b.text, 500)), now())
      return { done: true }
    }
    if (action === 'online') {
      if (b.online) {
        if (b.heartbeat) ensure(online(r), 'Availability expired. Go online again.', 409)
        ensure(open(r.details).expiry >= day(now()), 'Renew your driving licence before going online.')
        run(
          'UPDATE riders SET since=?,seen=?,location=? WHERE id=?',
          online(r) ? r.since : now(),
          now(),
          JSON.stringify(point(b.point)),
          r.id,
        )
      } else {
        ensure(!active(r.id), 'Complete the current delivery first.', 409)
        run('UPDATE riders SET since=NULL,location=NULL WHERE id=?', r.id)
      }
      return { done: true }
    }
    if (action === 'claim' || action === 'decline') {
      return transaction(() => {
        r = riderByEmail(email)
        const j = get('SELECT * FROM jobs WHERE id=?', field(b.id))
        ensure(
          r.status === 'Approved' &&
            j &&
            !active(r.id) &&
            offer(j, r) &&
            open(r.details).expiry >= day(now()),
          'This order is no longer available. Refresh your offers.',
          409,
        )
        if (action === 'decline') run('INSERT OR IGNORE INTO declined VALUES(?,?)', j.id, r.id)
        else
          ensure(
            run(
              "UPDATE jobs SET stage='Accepted',rider=? WHERE id=? AND rider IS NULL AND stage='Ready'",
              r.id,
              j.id,
            ).changes,
            'Already taken.',
            409,
          )
        return { done: true }
      })
    }
    if (action === 'advance') {
      const j = active(r.id)
      ensure(
        j && j.id === b.id && stages[stages.indexOf(j.stage) + 1] === b.next,
        'This delivery is unavailable or has changed.',
        409,
      )
      if (b.next === 'Delivered') {
        verify('delivery', j.id, b.code)
        const t = now()
        ensure(
          run(
            "UPDATE jobs SET stage='Delivered',finished=?,week=? WHERE id=? AND rider=? AND stage='At customer'",
            t,
            monday(t),
            j.id,
            r.id,
          ).changes,
          'Delivery already completed.',
          409,
        )
      } else
        ensure(
          run('UPDATE jobs SET stage=? WHERE rider=? AND id=? AND stage=?', b.next, r.id, j.id, j.stage)
            .changes,
          'Refresh your current delivery.',
          409,
        )
      return { done: true }
    }
    if (action === 'withdraw' || action === 'refresh') {
      ensure(provider && r.beneficiary, 'Ask an admin to link your verified payout account.', 409)
      const week = field(b.week)
      ensure(
        date(week) && monday(Date.parse(week)) === week && week < monday(now()),
        'Choose a completed week.',
        409,
      )
      const p = transaction(() => {
        const prior = get('SELECT * FROM payouts WHERE rider=? AND week=?', r.id, week)
        if (action === 'refresh') {
          ensure(prior, 'Withdrawal not found.', 404)
          return prior
        }
        ensure(!prior, 'Withdrawal already recorded. Refresh its status.', 409)
        const total = get(
          "SELECT sum(fee) amount,count(*)-count(settled) pending FROM jobs WHERE rider=? AND stage='Delivered' AND week=?",
          r.id,
          week,
        )
        ensure(
          total.amount > 0 && total.pending === 0,
          'Wait for the week’s cash receipts to be confirmed.',
          409,
        )
        const id = randomUUID()
        run(
          "INSERT INTO payouts VALUES(?,?,?,?,?,'Submitting',?,?,NULL)",
          id,
          r.id,
          week,
          total.amount,
          now(),
          r.beneficiary,
          provider.label,
        )
        return get('SELECT * FROM payouts WHERE id=?', id)
      })
      ensure(p.provider === provider.label, 'Provider mismatch.', 409)
      if (action === 'refresh') limit('refresh:' + p.id, 20)
      if (action === 'refresh' && !p.remote)
        ensure(false, 'Check the provider dashboard for this reference. Do not send again.', 409)
      try {
        const payload = { id: p.id, account: open(p.account), amount: p.amount, remote: p.remote }
        const result =
          action === 'withdraw' ? await provider.create(payload) : await provider.read(payload)
        ensure(
          result.remote &&
            (!p.remote || p.remote === result.remote) &&
            ['Processing', 'Paid', 'Failed', 'Reversed'].includes(result.status),
        )
        run(
          "UPDATE payouts SET status=?,remote=? WHERE id=? AND (status IN ('Submitting','Processing','Check provider') OR (status='Paid' AND ?='Reversed'))",
          result.status,
          result.remote,
          p.id,
          result.status,
        )
        return { done: true }
      } catch {
        run("UPDATE payouts SET status='Check provider' WHERE id=? AND status='Submitting'", p.id)
        ensure(
          false,
          'Could not confirm transfer. Check provider status before any further action.',
          502,
        )
      }
    }
    ensure(false, 'Unknown action.', 404)
  }
  return { request, close: () => db.close() }
}
