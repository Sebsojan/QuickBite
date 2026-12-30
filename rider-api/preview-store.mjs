// Never open the SMTP, test-payout or live database in the console OTP preview.
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { ensure, service } from './core.mjs'

export const previewAdmin = 'admin@example.test'
export const previewEmail = /^[a-z0-9._+-]+@example\.test$/i

export function previewStorage(home = homedir()) {
  const dir = join(home, '.quickbite', 'local-preview')
  const file = join(dir, 'riders.sqlite')
  const keyFile = join(dir, 'riders.key')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  if (!existsSync(keyFile)) {
    if (existsSync(file)) throw Error('Restore the original preview riders.key alongside riders.sqlite.')
    writeFileSync(keyFile, randomBytes(32), { flag: 'wx', mode: 0o600 })
  }
  const key = readFileSync(keyFile)
  if (key.length !== 32) throw Error('Invalid preview key. Restore the original riders.key.')
  const fingerprint = createHash('sha256').update(key).digest('hex')
  if (!existsSync(file)) writeFileSync(file, '', { flag: 'wx', mode: 0o600 })
  const db = new DatabaseSync(file)
  try {
    // Do not write new records into an existing database with the wrong key.
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table'").get()) {
      db.exec('BEGIN IMMEDIATE')
      db.exec('CREATE TABLE preview_metadata(key_id TEXT NOT NULL)')
      db.prepare('INSERT INTO preview_metadata VALUES (?)').run(fingerprint)
      db.exec('COMMIT')
    }
    if (db.prepare('SELECT key_id FROM preview_metadata').get()?.key_id !== fingerprint)
      throw Error('Preview key mismatch. Restore the matching riders.key and riders.sqlite together.')
  } finally {
    db.close()
  }
  return { file, key }
}

export function openPreview(mail, home = homedir()) {
  const storage = previewStorage(home)
  const app = service({
    ...storage,
    admins: [previewAdmin],
    mail,
    provider: null,
    temporaryAuth: true,
  })
  try {
    // A saved approval is not evidence that a rider is still sharing live GPS.
    const db = new DatabaseSync(storage.file)
    try {
      db.exec(
        'UPDATE riders SET since=NULL, seen=NULL, location=NULL WHERE since IS NOT NULL OR seen IS NOT NULL OR location IS NOT NULL',
      )
    } finally {
      db.close()
    }
  } catch (e) {
    app.close()
    throw e
  }
  return {
    async request(route, body, ...rest) {
      if (route.endsWith('/send') || route.endsWith('/verify')) {
        ensure(
          typeof body?.email === 'string' && previewEmail.test(body.email),
          'Local preview accepts only @example.test addresses.',
        )
      }
      return app.request(route, body, ...rest)
    },
    close: app.close,
  }
}
