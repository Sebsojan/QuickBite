import { homedir } from 'node:os'
import { join } from 'node:path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import nodemailer from 'nodemailer'
import { service } from './core.mjs'
import { server } from './http.mjs'
import { configure } from './provider.mjs'
const dir = join(homedir(), '.quickbite')
mkdirSync(dir, { recursive: true, mode: 0o700 })
const settings = join(dir, 'rider.env')
if (existsSync(settings)) process.loadEnvFile(settings)
const env = process.env
for (const k of ['QB_ADMIN_EMAIL', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM']) {
  if (!env[k]) throw Error('Set ' + k + ' in ' + settings + ' before starting. See example.env.')
}
// Production never reuses a training database or test payout history.
const base = env.QB_PAYOUT_MODE === 'live' ? 'rider-live' : 'rider'
const keyFile = join(dir, base + '.key')
const file = join(dir, base + '.sqlite')
if (!existsSync(keyFile)) {
  if (existsSync(file)) throw Error('Restore the rider.key that belongs to your database.')
  writeFileSync(keyFile, randomBytes(32), { mode: 0o600, flag: 'wx' })
}
const key = readFileSync(keyFile)
if (key.length !== 32) throw Error('Invalid encryption key.')
const smtp = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: Number(env.SMTP_PORT),
  secure: env.SMTP_PORT === '465',
  requireTLS: true,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  connectionTimeout: 10000,
  socketTimeout: 20000,
})
async function mail(to, pin, role) {
  const result = await smtp.sendMail({
    from: env.SMTP_FROM,
    to,
    subject: 'QuickBite ' + role + ' verification',
    text:
      'Your QuickBite ' +
      role +
      ' code is ' +
      pin +
      '. It expires in five minutes. Never share a sign-in code with anyone, including a delivery rider.',
  })
  if (!result.accepted?.length) throw Error('Email rejected.')
}
const provider = configure(env)
const app = service({
  file,
  key,
  admins: env.QB_ADMIN_EMAIL.toLowerCase()
    .split(',')
    .map((s) => s.trim()),
  mail,
  provider,
})
server(app, env.QB_SECURE === 'true').listen(8787, '127.0.0.1', () =>
  console.log(
    'QuickBite delivery API on 127.0.0.1:8787. Payouts ' + (provider?.label || 'disabled') + '.',
  ),
)
