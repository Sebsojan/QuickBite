import type { Board, Details, Stage } from '../views/rider/dispatch'

// Frontend operations only. The HTTP paths and identity provider belong to
// the shared backend contract. Do not infer signed-in status from browser storage.
export interface RiderClient {
  session(): Promise<{ board: Board; photo: string } | null>
  requestCode(email: string): Promise<void>
  verifyEmail(email: string, code: string): Promise<void>
  logout(): Promise<void>
  register(input: {
    form: Details
    aadhaarLast4: string
    docs: (string | null)[]
    consent: boolean
  }): Promise<void>
  setOnline(online: boolean): Promise<void>
  claim(id: string): Promise<void>
  decline(id: string): Promise<void>
  advance(id: string, next: Stage, code: string): Promise<void>
  support(text: string): Promise<void>
}

export const preview =
  import.meta.env.DEV &&
  import.meta.env.MODE === 'rider-preview' &&
  ['127.0.0.1', 'localhost', '[::1]'].includes(window.location.hostname)
export const sampleCode = import.meta.env.DEV ? '123456' : ''
export const unavailable = 'Rider sign-in is paused until the shared service is connected.'

export async function riderClient(): Promise<RiderClient | null> {
  if (import.meta.env.DEV && preview) return (await import('./riderPreview')).previewSession
  return null
}

export async function requireRiderClient(): Promise<RiderClient> {
  const client = await riderClient()
  if (!client) throw Error(unavailable)
  return client
}
export function message(e: unknown) {
  return e instanceof Error ? e.message : 'Please try again.'
}
