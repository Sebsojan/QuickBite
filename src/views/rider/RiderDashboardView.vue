<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useRiderStore } from '../../stores/rider'
import { api, message } from './localData'
import { money, today, sum, stages, display, type Job } from './dispatch'
import RiderWallet from './RiderWallet.vue'
import Brand from './RiderBrand.vue'
import Icon from './RiderIcon.vue'
import './rider.css'

const nav = [
  ['Overview', 'layout-dashboard'],
  ['Deliveries', 'package'],
  ['History', 'history'],
  ['Earnings', 'wallet'],
  ['Payouts', 'arrow-up-right'],
  ['Profile', 'user-round'],
  ['Settings', 'settings'],
  ['Support', 'headset'],
] as const
type Tab = (typeof nav)[number][0]
const page = ref<Tab>('Overview'),
  router = useRouter(),
  store = useRiderStore()
const r = computed(() => store.rider)
const note = ref(''),
  posting = ref(false),
  pin = ref(''),
  menuOpen = ref(false),
  alertsOpen = ref(false),
  filter = ref(''),
  issue = ref('')
const alerts = ref(localStorage.getItem('qb.rider.alerts') !== 'off')
const activeJob = computed(() => store.board?.task)
const requests = computed(() => store.board?.offers || [])
const orders = computed(() => store.board?.history || [])
const history = computed(() =>
  orders.value.filter((j) =>
    (j.id + j.city + j.restaurant).toLowerCase().includes(filter.value.toLowerCase()),
  ),
)
const todays = computed(() =>
  orders.value.filter((j) => today(j.finished) === today(store.board?.serverTime)),
)
const duration = computed(() => {
  const minutes = Math.floor(Math.max(0, (store.board?.serverTime || 0) - (r.value?.since || 0)) / 60000)
  return r.value?.since ? Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm' : 'Offline'
})
const stats = computed(
  () =>
    [
      ['Today’s earnings', money(sum(todays.value)), 'wallet', 'mint'],
      ['Completed today', todays.value.length, 'package-check', 'rose'],
      ['Total deliveries', orders.value.length, 'bike', 'amber'],
      ['Online time', duration.value, 'clock-3', 'blue'],
    ] as const,
)
const labels = [
  'Arrived at restaurant',
  'Picked up',
  'Start delivery',
  'Arrived at customer',
  'Confirm delivery',
]
const step = computed(() => stages.findIndex((s) => s === activeJob.value?.stage))
function goto(p: Tab) {
  page.value = p
  alertsOpen.value = false
  menuOpen.value = false
  note.value = ''
}
function location(): Promise<number[]> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(Error('GPS requires HTTPS or localhost.'))
    navigator.geolocation.getCurrentPosition(
      (p) => resolve([p.coords.latitude, p.coords.longitude]),
      () => reject(Error('Allow location access to receive nearby requests.')),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 },
    )
  })
}
async function refresh() {
  await store.restore()
  if (!store.isAuthenticated) await router.replace('/rider/login')
}
async function perform(action: string, body: object = {}) {
  if (posting.value) return
  posting.value = true
  note.value = ''
  try {
    if (action === 'online')
      body = store.isOnline ? { online: false } : { online: true, point: await location() }
    await api('rider/' + action, body)
    if (action === 'advance') {
      pin.value = ''
      if (step.value === 4) note.value = 'Delivery confirmed. Earnings updated.'
    }
    if (action === 'support') {
      issue.value = ''
      note.value = 'Message sent to support.'
    }
    if (action === 'online')
      note.value = store.isOnline ? 'You’re offline.' : 'You’re online. Looking for nearby orders.'
  } catch (e) {
    note.value = message(e)
  } finally {
    try {
      await refresh()
    } catch (e) {
      note.value = message(e)
    }
    posting.value = false
  }
}
function advance(j: Job) {
  return perform('advance', { next: stages[step.value + 1], id: j.id, code: pin.value })
}
async function signout() {
  try {
    await store.logout()
    await router.replace('/rider/login')
  } catch (e) {
    note.value = message(e)
  }
}
function updateAlerts() {
  alerts.value = !alerts.value
  localStorage.setItem('qb.rider.alerts', alerts.value ? 'on' : 'off')
}
let ticks = 0,
  timer: number | undefined,
  loading = false
onMounted(() => {
  timer = window.setInterval(async () => {
    if (loading || posting.value || document.hidden) return
    loading = true
    try {
      if (store.isOnline && ++ticks % 8 === 0) {
        try {
          const point = await location()
          if (store.isOnline && !posting.value)
            await api('rider/online', { online: true, point, heartbeat: true })
        } catch (e) {
          note.value = message(e)
        }
      }
      await refresh()
    } catch (e) {
      note.value = message(e)
    } finally {
      loading = false
    }
  }, 5000)
})
onUnmounted(() => window.clearInterval(timer))
</script>
<template>
  <main v-if="r && store.isAuthenticated" class="qb-rider dash">
    <header class="top">
      <div class="wrap row between">
        <button class="home" aria-label="Rider overview" @click="goto('Overview')"><Brand /></button>
        <div class="row">
          <button class="icon-btn bell" aria-label="Notifications" @click="alertsOpen = !alertsOpen">
            <Icon name="bell" /><i v-if="alerts && requests.length" />
          </button>
          <button aria-label="Open profile" class="avatar" @click="goto('Profile')">
            <img v-if="store.avatar" :src="store.avatar" alt="Profile photo" />
          </button>
          <button
            class="icon-btn menu"
            aria-label="Toggle menu"
            :aria-expanded="menuOpen"
            @click="menuOpen = !menuOpen"
          >
            <Icon :name="menuOpen ? 'x' : 'menu'" />
          </button>
        </div>

        <div v-if="alertsOpen" class="notices card">
          {{
            !alerts
              ? 'Alerts are off'
              : activeJob
                ? 'You have a delivery in progress.'
                : requests.length + ' available orders'
          }}
        </div>
      </div>
    </header>
    <div class="wrap layout">
      <nav :class="{ open: menuOpen }" aria-label="Rider navigation">
        <button
          v-for="[p, icon] in nav"
          :key="p"
          :aria-current="page === p ? 'page' : undefined"
          @click="goto(p)"
        >
          <Icon :name="icon" />{{ p }}
        </button>
        <button class="logout" @click="signout"><Icon name="log-out" />Log out</button>
      </nav>
      <section class="content">
        <div class="row between greeting">
          <div>
            <h1>{{ page === 'Overview' ? 'Hello, ' + r.name.split(' ')[0] + '.' : page }}</h1>
            <p class="muted" v-if="page === 'Overview'">
              {{
                activeJob
                  ? 'Your delivery is in progress.'
                  : store.isOnline
                    ? 'Ready for your next delivery.'
                    : 'Go online to receive nearby deliveries.'
              }}
            </p>
          </div>
          <div class="availability">
            <span :class="{ green: store.isOnline }">{{
              store.isOnline ? '● Online' : '○ Offline'
            }}</span>
            <button
              class="power"
              :key="String(store.isOnline)"
              :class="{ on: store.isOnline }"
              :aria-pressed="store.isOnline"
              :disabled="posting || (!!activeJob && store.isOnline)"
              @click="perform('online')"
            >
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                fill="none"
                aria-hidden="true"
              >
                <path d="M12 3v9M6.2 6.2a8.5 8.5 0 1 0 11.6 0" />
              </svg>
              {{ store.isOnline ? 'Go offline' : 'Go online' }}
            </button>
          </div>
        </div>
        <p class="note" v-if="note" role="status">{{ note }}</p>
        <div class="stats" v-if="page === 'Overview'">
          <div
            v-for="[label, value, icon, color] in stats"
            :key="label"
            class="card metric"
            :class="color"
          >
            <Icon :name="icon" :size="21" />
            <p>{{ label }}</p>
            <b>{{ value }}</b>
          </div>
        </div>
        <button v-if="page === 'Overview'" class="payout-shortcut" @click="goto('Payouts')">
          <Icon name="wallet" :size="21" />
          <span>Weekly withdrawals</span>
          <strong>View payouts <Icon name="arrow-right" :size="16" /></strong>
        </button>
        <template v-if="page === 'Overview' || page === 'Deliveries'">
          <div class="row between sub">
            <h2>{{ activeJob ? 'Current delivery' : 'Delivery requests' }}</h2>
            <button class="link" @click="goto('Earnings')">View earnings →</button>
          </div>
          <div class="row location">
            <Icon name="map-pin" :size="16" />{{
              activeJob
                ? 'Assigned to you'
                : store.isOnline
                  ? 'Using GPS · Up to 8 km from pickup'
                  : 'Location sharing off'
            }}
          </div>
          <div v-if="!activeJob && !requests.length" class="card empty">
            <Icon :name="store.isOnline ? 'map-pin' : 'bike'" :size="44" />
            <h3>{{ store.isOnline ? 'Looking for nearby orders' : 'You’re offline' }}</h3>
            <p class="muted">
              {{
                store.isOnline
                  ? 'Keep this screen open. New requests appear here automatically.'
                  : 'Tap Go online to start receiving orders.'
              }}
            </p>
          </div>
          <article class="card job" v-for="j in activeJob ? [activeJob] : requests" :key="j.id">
            <div class="row jobhead">
              <div class="tile"><Icon name="store" :size="24" /></div>
              <div class="grow">
                <h3>{{ j.restaurant }}</h3>
                <p class="muted">{{ j.id }}</p>
              </div>
              <div class="pay">{{ money(j.fee) }}<small>Delivery fee</small></div>
            </div>
            <div class="stops">
              <div>
                <small>Pickup {{ j.km !== undefined ? ' · ' + j.km + ' km away' : '' }}</small
                >{{ j.pickup }}
              </div>
              <div>
                <small>Drop-off</small
                ><template v-if="j.address"
                  >{{ j.address.fullName }} ·
                  <a class="link" :href="'tel:+91' + j.address.phone">{{ j.address.phone }}</a><br />{{
                    [
                      j.address.house,
                      j.address.street,
                      j.address.landmark,
                      j.city,
                      j.address.state,
                      j.address.pincode,
                    ]
                      .filter(Boolean)
                      .join(', ')
                  }}</template
                ><template v-else>{{ j.city }}</template>
              </div>
            </div>
            <div class="row travel">
              <span>{{ j.items }}</span> <b>Collect {{ money(j.bill) }} in cash</b>
            </div>
            <template v-if="activeJob">
              <div class="row between step">
                <b>{{ j.stage }}</b
                ><span>Step {{ step + 1 }} of 6</span>
              </div>
              <progress :value="step + 1" max="6" />
              <label v-if="j.stage === 'At customer'" class="field"
                >Ask the customer for their delivery code after handover and payment.
                <div class="ctrl">
                  <input
                    inputmode="numeric"
                    autocomplete="off"
                    maxlength="6"
                    v-model.trim="pin"
                    placeholder="6-digit delivery code"
                  /></div
              ></label>
              <button
                class="btn full"
                :disabled="posting || (j.stage === 'At customer' && pin.length !== 6)"
                @click="advance(j)"
              >
                {{ labels[step] }}
              </button>
            </template>
            <div v-else class="row jobactions">
              <button
                class="btn secondary"
                :disabled="posting"
                @click="perform('decline', { id: j.id })"
              >
                Decline
              </button>
              <button class="btn grow" :disabled="posting" @click="perform('claim', { id: j.id })">
                Accept order
              </button>
            </div>
          </article></template
        >
        <RiderWallet
          v-else-if="page === 'Earnings' || page === 'Payouts'"
          :payouts-only="page === 'Payouts'"
          :busy="posting"
          @perform="perform"
        />
        <template v-else-if="page === 'History'"
          ><label class="ctrl"
            ><Icon name="search" /><input
              v-model="filter"
              placeholder="Search order, city or restaurant"
          /></label>
          <div v-for="j in history" :key="j.id" class="row between card line">
            <div>
              <b>{{ j.restaurant }} · {{ j.city }}</b>
              <p class="muted">{{ j.id }} · {{ display(today(j.finished)) }}</p>
            </div>
            <strong class="green">+{{ money(j.fee) }}</strong>
          </div>
          <p v-if="!history.length" class="sub muted">No matching deliveries.</p></template
        >
        <div v-else-if="page === 'Profile'" class="card details">
          <img class="avatar" :src="store.avatar" alt="Profile photo" />
          <h2>{{ r.name }}</h2>
          <p>{{ r.email }} · +91 {{ r.phone }}</p>
          <p>{{ r.city }}, {{ r.state }}</p>
          <p>{{ r.vehicle }} · {{ r.plate }}</p>
          <p>Licence ending {{ r.licence.slice(-4) }} · Expires {{ r.expiry }}</p>
          <p>{{ r.linked ? 'Bank account •••• ' + r.last4 : 'Bank account not linked' }}</p>
          <button class="btn secondary" @click="signout">Log out</button>
        </div>
        <div v-else-if="page === 'Settings'" class="card details">
          <h2>Location &amp; alerts</h2>
          <p class="muted">
            Go online to share your location for dispatch. Your availability expires after 90 seconds
            without an update. An accepted order remains yours.
          </p>
          <label class="tick"
            ><input type="checkbox" :checked="alerts" @change="updateAlerts" />Show new order
            alerts</label
          >
        </div>
        <div v-else class="card details">
          <h2>Report an issue</h2>
          <form @submit.prevent="perform('support', { text: issue })">
            <label class="ctrl">
              <textarea
                v-model.trim="issue"
                maxlength="500"
                placeholder="Include your order or payout reference. Never include a code or bank details."
                required
                rows="4"
              ></textarea>
            </label>
            <button class="btn" :disabled="posting">Send to support</button>
          </form>
          <p v-for="i in store.board?.issues" :key="i.id">
            {{ display(today(i.created)) }} · {{ i.body }}
          </p>
        </div>
        <footer>QuickBite Rider · All times in IST</footer>
      </section>
    </div>
  </main>
</template>
<style scoped>
.availability {
  display: flex;
  align-items: center;
  gap: 15px;
  font-weight: 650;
  font-size: 14px;
  color: #b9bac2;
}
.availability .power {
  padding: 14px 24px;
  font-size: 16px;
  font-weight: 800;
  background: #52e6a5;
  color: #062a1a;
  border-radius: 16px;
  box-shadow:
    0 5px 0 #238055,
    0 9px 22px #39dc891c;
  animation: pop 0.53s ease-out;
  transition: transform 0.15s;
}
.availability .power.on {
  background: #fc4153;
  color: #fff;
  box-shadow:
    0 5px 0 #a01a30,
    0 9px 22px #ff30451c;
}
.power:hover:enabled {
  transform: translateY(-3px);
}
.power:active:enabled {
  transform: translateY(3px) scale(0.97);
}
@keyframes pop {
  0% {
    transform: scale(0.92);
  }
  40% {
    transform: translateY(-6px) scale(1.045);
  }
  65% {
    transform: translateY(2px) scale(0.99);
  }
  85% {
    transform: translateY(-2px);
  }
  100% {
    transform: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .availability .power {
    animation: none;
    transition: none;
    transform: none !important;
  }
}
.dash {
  overflow-wrap: anywhere;
}
.job .field,
.line,
.job .btn.full {
  margin-top: 12px;
}
.avatar img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
}
.dash {
  background: #141416;
}
.wrap {
  width: min(1170px, 92%);
  margin: auto;
  position: relative;
}
.top {
  border-bottom: 1px solid var(--line);
  background: #19191b;
}
.top > .wrap {
  height: 82px;
}
.avatar {
  display: inline-grid;
  place-items: center;
  border-radius: 50%;
  width: 43px;
  height: 43px;
  font-size: 15px;
  color: #ffabb2;
  background: #4f262e;
  font-weight: 750;
}
.bell {
  position: relative;
}
.bell i {
  position: absolute;
  width: 9px;
  height: 9px;
  top: 7px;
  right: 8px;
  background: var(--red);
  border-radius: 50%;
  border: 1px solid #19191b;
}
.menu {
  display: none;
}
.layout {
  display: grid;
  grid-template-columns: 198px minmax(0, 1fr);
  gap: 4%;
  padding: 36px 0;
}
.layout nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.layout nav button {
  border-radius: 10px;
  min-height: 47px;
  padding: 12px 16px;
  gap: 14px;
  justify-content: flex-start;
  color: #c3c3cb;
  font-weight: 550;
}
.layout nav button:hover {
  background: #262629;
  color: #fff;
}
.layout nav button[aria-current] {
  color: #fff;
  background: var(--red);
  font-weight: 700;
}
.layout nav .logout {
  margin-top: 22px;
  color: #acacb4;
}
.dash .payout-shortcut {
  display: flex;
  width: 100%;
  margin-top: 14px;
  padding: 15px 19px;
  gap: 10px;
  justify-content: flex-start;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #1c1c1e;
  font-weight: 650;
  text-align: left;
}
.dash .payout-shortcut:hover {
  background: #242428;
  border-color: #56565b;
}
.payout-shortcut > svg {
  color: var(--green);
}
.payout-shortcut strong {
  display: inline-flex;
  align-items: center;
  margin-left: auto;
  gap: 5px;
  color: #ff7480;
  font-size: 14px;
  white-space: nowrap;
}
@media (max-width: 500px) {
  .dash .payout-shortcut {
    font-size: 14px;
    padding: 14px 12px;
  }
  .payout-shortcut > svg {
    display: none;
  }
}
.greeting {
  margin-bottom: 25px;
}
.greeting h1 {
  overflow-wrap: anywhere;
  font-size: 32px;
  font-weight: 760;
  line-height: 1.2;
  letter-spacing: -1.2px;
}
.greeting p {
  margin-top: 6px;
}
.card {
  padding: 22px;
  background: #1c1c1e;
  border-radius: 16px;
  border: 1px solid #343437;
}
.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
}
.metric {
  padding: 19px;
}
.metric p {
  font-size: 14px;
  color: #c3c2ca;
  margin: 12px 0 4px;
}
.metric b {
  font-size: 27px;
  letter-spacing: -0.8px;
}
.mint b,
.mint svg {
  color: var(--green);
}
.rose svg {
  color: var(--hot);
}
.amber svg {
  color: #f6b64f;
}
.blue svg {
  color: #91bbfc;
}
.sub {
  margin: 27px 0 9px;
}
.content h2 {
  font-size: 21px;
  letter-spacing: -0.5px;
}
.location,
.travel,
.job .muted,
.line .muted {
  font-size: 13px;
  color: var(--soft);
}
.location {
  gap: 6px;
  margin-bottom: 16px;
}
.location .link {
  margin-left: 6px;
  font-size: 13px;
}
.job {
  margin-bottom: 16px;
}
.jobhead {
  border-bottom: 1px solid var(--line);
  padding-bottom: 16px;
  margin-bottom: 16px;
  gap: 13px;
}
.job h3 {
  font-size: 17px;
  letter-spacing: -0.3px;
}
.tile {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  color: #ff6b76;
  background: #42252a;
}
.pay {
  font-weight: 750;
  font-size: 21px;
  text-align: right;
  color: var(--green);
}
.pay small {
  display: block;
  color: #edbd75;
  font-size: 13px;
}
.stops {
  position: relative;
}
.stops > div {
  font-weight: 620;
  padding-left: 25px;
  position: relative;
}
.stops > div + div {
  margin-top: 15px;
}
.stops small {
  display: block;
  font-size: 12px;
  color: var(--soft);
  font-weight: 500;
  margin-bottom: 2px;
}
.stops:before {
  content: '';
  height: calc(100% - 59px);
  border-left: 2px dotted #56565b;
  position: absolute;
  left: 6px;
  top: 19px;
}
.stops > div:before {
  content: '';
  position: absolute;
  top: 4px;
  left: 2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid var(--hot);
  background: #1c1c1e;
}
.stops > div + div:before {
  border-color: var(--green);
  border-radius: 3px;
}
.travel {
  margin: 19px 0;
  gap: 10px 22px;
}
.jobactions {
  gap: 12px;
}
.empty {
  text-align: center;
  padding: 50px 16px;
}
.empty svg {
  color: var(--hot);
}
.empty h3 {
  margin: 13px 0 6px;
}
.empty .btn {
  margin-top: 18px;
}
.empty button svg {
  color: inherit;
}
.note {
  padding: 14px;
  background: #33282a;
  border: 1px solid #72414a;
  border-radius: 9px;
  margin-bottom: 16px;
  overflow-wrap: anywhere;
}
.details {
  display: grid;
  gap: 18px;
  overflow-wrap: anywhere;
}
.details .tick {
  font-size: 16px;
}
.line {
  padding: 17px 0;
  border-bottom: 1px solid var(--line);
  gap: 15px;
}
.line > svg {
  color: #878994;
}
.line p {
  margin-top: 3px;
}
.step {
  font-size: 14px;
  color: var(--green);
}
progress {
  width: 100%;
  height: 7px;
  accent-color: var(--green);
  margin: 9px 0 18px;
  border: 0;
  display: block;
}
progress::-webkit-progress-bar {
  background: #37373b;
  border-radius: 4px;
}
progress::-webkit-progress-value {
  background: var(--green);
  border-radius: 4px;
}
.field {
  margin-bottom: 15px;
}
.notices {
  position: absolute;
  top: 72px;
  right: 0;
  z-index: 5;
  width: min(335px, 100%);
  display: grid;
  gap: 15px;
  box-shadow: 0 12px 28px #0005;
}
.notices > button {
  justify-content: space-between;
}
footer {
  color: #90919a;
  font-size: 12px;
  margin: 28px 0;
}
footer a {
  margin-left: 10px;
  text-decoration: underline;
}
@media (max-width: 1060px) {
  .stats {
    grid-template-columns: 1fr 1fr;
  }
  .layout {
    grid-template-columns: 165px minmax(0, 1fr);
  }
  .metric {
    padding: 16px;
  }
  .metric p {
    margin-top: 6px;
  }
  .metric b {
    font-size: 24px;
  }
}
@media (max-width: 780px) {
  .layout {
    display: block;
    padding-top: 22px;
  }
  .top > .wrap {
    height: 68px;
  }
  .menu {
    display: flex;
  }
  .top .row {
    gap: 6px;
  }
  .home:deep(.r-brand) {
    font-size: 19px;
  }
  .home:deep(.r-brand svg) {
    width: 31px;
    margin-right: 4px;
  }
  .home:deep(.r-brand b) {
    font-size: 9px;
    margin-left: 8px;
    padding-left: 8px;
  }
  .top .icon-btn,
  .avatar {
    width: 36px;
    height: 36px;
    font-size: 13px;
  }
  .layout nav {
    display: none;
  }
  .layout nav.open {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-bottom: 24px;
  }
  .layout nav .logout {
    margin-top: 0;
  }
  .layout nav button {
    font-size: 14px;
    padding: 10px;
    gap: 9px;
  }
  .greeting h1 {
    font-size: 26px;
  }
  .greeting p {
    font-size: 13px;
  }
  .greeting {
    margin-bottom: 19px;
  }
  .online {
    font-size: 13px;
  }
  .stats {
    gap: 10px;
  }
  .metric p {
    font-size: 13px;
  }
  .metric {
    padding: 14px;
  }
  .travel {
    gap: 8px 14px;
    font-size: 12px;
  }
  .job {
    padding: 17px;
  }
  .jobactions .btn {
    font-size: 14px;
    padding-inline: 8px;
  }
  .location {
    font-size: 12px;
  }
  .job h3 {
    font-size: 16px;
  }
  .wrap {
    width: 91%;
  }
  .content h2 {
    font-size: 19px;
  }
  .notices {
    top: 62px;
  }
}
@media (max-width: 368px) {
  .home:deep(.r-brand b) {
    display: none;
  }
  .jobactions {
    display: grid;
    grid-template-columns: 1fr;
  }
  .metric {
    padding: 11px;
  }
  .metric b {
    font-size: 21px;
  }
}
</style>
