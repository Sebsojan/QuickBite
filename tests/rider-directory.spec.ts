import { describe, it, expect, beforeEach } from 'vitest'
import { data } from '../src/views/rider/localData'
import { blank, interval, today, type Rider } from '../src/views/rider/dispatch'
import { riderStatus, directoryRiders } from '../src/views/admin/riders'
import { report } from '../src/views/admin/analytics'
const rider: Rider = {
  ...blank(),
  name: 'Test',
  id: 'r1',
  status: 'Pending',
  since: null,
  reason: '',
  linked: false,
}
beforeEach(() => {
  data.value = { users: [], issues: [], orders: [], provider: '', payouts: [] }
})
describe('Shared rider directory', () => {
  it('only lists submitted riders', () => {
    expect(report([], {}, 7).totalRiders).toBe(0)
    data.value = { ...data.value, users: [rider] }
    expect(report([], {}, 7).riderCounts.Pending).toBe(1)
    expect(riderStatus(directoryRiders.value[0]!, { r1: 'Approved' })).toBe('Pending')
  })
  it('reflects approved, online and suspended accounts', () => {
    for (const [status, since, key] of [
      ['Approved', null, 'Offline'],
      ['Approved', 1, 'Online'],
      ['Suspended', null, 'Suspended'],
    ] as const) {
      data.value = { ...data.value, users: [{ ...rider, status, since }] }
      expect(report([], {}, 7).riderCounts[key]).toBe(1)
    }
  })
  it('respects IST midnight and previous calendar periods', () => {
    const d = today(Date.parse('2026-12-27T18:30:00Z'))
    expect(d).toBe('2026-12-28')
    expect(interval('Weekly', d, -1)).toEqual({ start: '2026-12-21', end: '2026-12-27' })
    expect(interval('Daily', d, -1).start).toBe('2026-12-27')
    expect(interval('Monthly', '2024-03-31', -1).end).toBe('2024-02-29')
  })
})
