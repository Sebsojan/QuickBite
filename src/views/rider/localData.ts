import { shallowRef } from 'vue'
import type { Office } from './dispatch'
export const data = shallowRef<Office>({ users: [], orders: [], issues: [], payouts: [], provider: '' })
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}
export function message(e: unknown) {
  return e instanceof Error ? e.message : 'Please try again.'
}
export async function api<T = unknown>(path: string, body: unknown = {}): Promise<T> {
  const fallback = 'Delivery service unavailable. Check the API and try again.'
  const response = await fetch('/api/dispatch/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-QuickBite': '1' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  }).catch(() => {
    throw new ApiError(fallback, 503)
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) throw new ApiError(result?.error || fallback, response.status)
  return result
}
