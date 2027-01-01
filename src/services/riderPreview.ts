// Imported only by the explicit, loopback-only Vite preview. Fixture state
// lasts one page load. No HTTP, location, file storage or external identities.
import { computed, ref } from 'vue'
import {
  blank,
  interval,
  stages,
  today,
  type Job,
  type Rider,
  type Status,
  type Office,
} from '../views/rider/dispatch'
import { sampleCode, type RiderClient } from './riderClient'

export function createPreview() {
  const sample: Rider = {
    ...blank(),
    id: 'sample',
    name: 'Alex Thomas',
    email: 'rider@example.test',
    phone: '9000000000',
    city: 'Kochi',
    vehicle: 'Scooter',
    plate: 'KL TEST 01',
    licence: 'TEST 0000',
    expiry: '2035-01-30',
    since: null,
    linked: false,
    status: 'Approved',
    reason: '',
  }
  const application = ref<Rider | null>(null)
  const documents = ref<string[]>([])
  const suffix = ref('')
  let signedIn = ''
  let pending = ''
  const currentRider = () => {
    const r = signedIn === sample.email ? sample : application.value
    return r && r.email === signedIn ? r : null
  }
  const rider = () => {
    const r = currentRider()
    if (!r || r.status !== 'Approved')
      throw Error('This preview requires an approved sample rider.')
    return r
  }

  const issues = ref<Office['issues']>([])
  const jobs = ref<Job[]>([
    {
      id: 'SAMPLE-01',
      restaurant: 'Spice Garden',
      items: '2 × Chicken Biriyani',
      fee: 65,
      bill: 390,
      city: 'Kochi',
      pickup: 'Test Street',
      km: 1.2,
      stage: 'Ready',
      finished: 0,
      week: '',
      settled: null,
    },
  ])
  const declined = new Set<string>()
  const active = (id: string) => jobs.value.find((j) => j.rider === id && j.stage !== 'Delivered')
  const office = computed<Office>(() => ({
    users: application.value ? [application.value] : [],
    orders: jobs.value,
    issues: issues.value,
    payouts: [],
    provider: '',
  }))
  function review(status: Status, reason: string, compared: boolean) {
    const r = application.value
    if (!r) throw Error('Submit a sample application first.')
    if (
      status === 'Approved' &&
      r.status === 'Pending' &&
      (!compared || !suffix.value || documents.value.length < 4)
    )
      throw Error('Review the sample documents first.')
    if (status !== 'Approved' && reason.trim().length < 3) throw Error('Provide a reason.')
    r.reason = status === 'Approved' ? '' : reason
    r.status = status
    r.since = null
  }

  const client: RiderClient = {
    async session() {
      if (!signedIn) return null
      const me = currentRider()
      const task = me ? active(me.id) : undefined
      return {
        board: {
          email: signedIn,
          me: me ? { ...me } : null,
          serverTime: Date.now(),
          task: task ? { ...task } : null,
          offers:
            me?.since && !task && !declined.has(me.id)
              ? jobs.value.filter((j) => j.stage === 'Ready' && !j.rider).map((j) => ({ ...j }))
              : [],
          history: jobs.value.filter((j) => j.stage === 'Delivered' && j.rider === me?.id),
          payouts: [],
          issues: issues.value.filter((i) => i.rider === me?.id),
        },
        photo:
          me?.id === 'application'
            ? documents.value[0] || ''
            : new URL('../assets/rider/handoff.webp', import.meta.url).href,
      }
    },
    async requestCode(email) {
      pending = ''
      if (!['rider@example.test', 'applicant@example.test'].includes(email))
        throw Error('Use rider@example.test or applicant@example.test for this preview.')
      pending = email
    },
    async verifyEmail(email, code) {
      if (!pending || pending !== email || code !== sampleCode)
        throw Error('Enter the sample code shown on screen.')
      signedIn = pending
      pending = ''
    },
    async logout() {
      signedIn = ''
      pending = ''
    },
    async register({ form, aadhaarLast4, docs, consent }) {
      if (
        signedIn !== 'applicant@example.test' ||
        form.email !== signedIn ||
        (application.value && application.value.status !== 'Rejected')
      )
        throw Error('Use the sample applicant for registration.')
      if (
        aadhaarLast4 !== '1234' ||
        !consent ||
        docs.length < 4 ||
        !docs.slice(0, 4).every(Boolean)
      )
        throw Error('Use the sample details, four test images and consent checkbox.')
      documents.value = docs.filter((s): s is string => !!s)
      suffix.value = aadhaarLast4
      application.value = {
        ...form,
        email: signedIn,
        id: 'application',
        status: 'Pending',
        reason: '',
        since: null,
        linked: false,
      }
    },
    async setOnline(online) {
      const r = rider()
      if (!online && active(r.id)) throw Error('Finish the active delivery first.')
      r.since = online ? Date.now() : null
    },
    async decline(id) {
      const r = rider()
      if (jobs.value.some((j) => j.id === id && j.stage === 'Ready')) declined.add(r.id)
    },
    async claim(id) {
      const r = rider()
      const j = jobs.value.find((j) => j.id === id)
      if (!r.since || active(r.id) || declined.has(r.id) || !j || j.rider || j.stage !== 'Ready')
        throw Error('Order unavailable.')
      j.rider = r.id
      j.stage = 'Accepted'
    },
    async advance(id, next, code) {
      const j = active(rider().id)
      if (!j || j.id !== id || stages[stages.findIndex((s) => s === j.stage) + 1] !== next)
        throw Error('Check the delivery step.')
      if (next === 'Delivered') {
        if (code !== sampleCode) throw Error('Use the sample code shown on screen.')
        j.finished = Date.now()
        j.week = interval('Weekly', today(j.finished)).start
      }
      j.stage = next
    },
    async support(text) {
      issues.value.push({
        id: String(issues.value.length + 1),
        rider: rider().id,
        body: text,
        created: Date.now(),
      })
    },
  }
  return { client, office, documents, suffix, review }
}
export const fixture = createPreview()
export const previewSession = fixture.client
