import { describe, expect, it } from 'vitest'
import { blank, interval, stages, today } from '../src/views/rider/dispatch'
import { createPreview } from '../src/services/riderPreview'
import { requireRiderClient, riderClient } from '../src/services/riderClient'

describe('Frontend-only rider flow', () => {
  it('does not expose test identities when the development preview is off', async () => {
    expect(await riderClient()).toBeNull()
    await expect(requireRiderClient()).rejects.toThrow('paused')
  })
  it('keeps sample IDs, documents, OTP and approvals in this preview only', async () => {
    const { client, office, review } = createPreview()
    expect(office.value.users).toHaveLength(0)
    await expect(client.requestCode('rider@example.org')).rejects.toThrow()
    const email = 'applicant@example.test'
    await client.requestCode(email)
    await expect(client.verifyEmail(email, '123000')).rejects.toThrow()
    await client.verifyEmail(email, '123456')
    const request = {
      form: { ...blank(), name: 'Sample applicant', email },
      docs: ['photo', 'ID', 'licence', 'RC'],
      consent: true,
      aadhaarLast4: '1234',
    }
    await expect(client.register({ ...request, docs: [] })).rejects.toThrow()
    await client.register(request)
    expect(office.value.users[0]?.status).toBe('Pending')
    await expect(client.setOnline(true)).rejects.toThrow()
    expect(() => review('Approved', '', false)).toThrow()
    review('Rejected', 'Check sample', false)
    await client.register(request)
    review('Approved', '', true)
    expect((await client.session())?.board.me?.status).toBe('Approved')
    expect(await createPreview().client.session()).toBeNull()
    await client.logout()
    expect(await client.session()).toBeNull()
    await expect(client.verifyEmail(email, '123456')).rejects.toThrow()
  })
  it('only offers a sample order once and updates history and earnings', async () => {
    const { client } = createPreview()
    await client.requestCode('rider@example.test')
    await client.verifyEmail('rider@example.test', '123456')
    const state = async () => (await client.session())!.board
    expect((await state()).offers).toEqual([])
    await client.setOnline(true)
    const job = (await state()).offers![0]!
    await client.claim(job.id)
    await expect(client.claim(job.id)).rejects.toThrow()
    await expect(client.setOnline(false)).rejects.toThrow()
    await expect(client.advance(job.id, 'Delivered', '123456')).rejects.toThrow()
    for (const step of stages.slice(1, -1)) await client.advance(job.id, step, '')
    await expect(client.advance(job.id, 'Delivered', '000000')).rejects.toThrow()
    await client.advance(job.id, 'Delivered', '123456')
    expect((await state()).offers).toEqual([])
    expect((await state()).task).toBeNull()
    expect((await state()).history?.[0]?.fee).toBe(job.fee)
    expect((await state()).payouts).toEqual([])
  })
  it('respects IST midnight and previous calendar periods', () => {
    const d = today(Date.parse('2026-12-27T18:30:00Z'))
    expect(d).toBe('2026-12-28')
    expect(interval('Weekly', d, -1)).toEqual({ start: '2026-12-21', end: '2026-12-27' })
    expect(interval('Daily', d, -1).start).toBe('2026-12-27')
    expect(interval('Monthly', '2024-03-31', -1).end).toBe('2024-02-29')
  })
})
