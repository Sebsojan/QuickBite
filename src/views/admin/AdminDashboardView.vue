<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import {ApiError,message} from '../rider/localData'
import { useRouter } from 'vue-router'
import { useAdminSession } from '../../stores/adminSession'
import Icon from '../../components/admin/AdminIcon.vue'
import TrendChart from '../../components/admin/TrendChart.vue'
import { applications, orders, days, nav, money, type Page } from './adminDemo'
import Directory from './RestaurantDirectory.vue'
import RiderDirectory from './RiderDirectory.vue'
import OrderDirectory from './OrderDirectory.vue'
import AnalyticsView from './AnalyticsView.vue'
import { canCancel, cancellationKey, effectiveStatus, readCancellations, summarize } from './orderDetails'
import { directoryRiders, registeredRiders, riderStatus, riderOnline } from './riders'
import { restaurants, status } from './restaurants'
const focusId = ref('')
const session = useAdminSession(),
  router = useRouter()
const page = ref<Page>('Overview'),
  drawer = ref(false),
  range = ref(7),
  orderRange = ref(7),
  orderFocus = ref('')
const overview = computed(() => page.value === 'Overview')
const period = computed(() => days.slice(-range.value))
const cancellations = ref(readCancellations())
const allOrders = computed(() => orders.map(o => ({ ...o, status: effectiveStatus(o, cancellations.value) })))
const recent = computed(() => allOrders.value.slice(0, 5))
const overviewSummary = computed(() => summarize(allOrders.value.filter(o => o.daysAgo < range.value)))
const orderSummary = computed(() => summarize(allOrders.value.filter(o => o.daysAgo < orderRange.value)))
const orderCards = computed(() => [
  ['ShoppingBag', 'Total orders', orderSummary.value.total],
  ['Package', 'In progress', orderSummary.value.inProgress],
  ['ShoppingBag', 'Delivered', orderSummary.value.delivered],
  ['X', 'Cancelled', orderSummary.value.cancelled],
])
function cancelOrder(id: string, reason: string) {
  const order = allOrders.value.find(o => o.id === id)
  if (!order || !canCancel(order.status) || !reason.trim()) return
  cancellations.value[id] = { reason: reason.trim(), at: new Date().toISOString() }
  localStorage.setItem(cancellationKey, JSON.stringify(cancellations.value))
}
function openOrder(id: string) {
  go('Orders')
  orderRange.value = 7
  orderFocus.value = id
}
function resetOrders() {
  cancellations.value = {}
  localStorage.removeItem(cancellationKey)
}
const key = 'quickbite.demo.reviews'
const decisions = ref<Record<string, string>>(
  JSON.parse(localStorage.getItem(key) ?? '{}'),
)
const notes = ref<Record<string, string>>(
  JSON.parse(localStorage.getItem(key + '.notes') ?? '{}'),
)
function updateReview(id: string, state: string, reason: string) {
  decisions.value[id] = state
  notes.value[id] = reason
  localStorage.setItem(key, JSON.stringify(decisions.value))
  localStorage.setItem(key + '.notes', JSON.stringify(notes.value))
}
const pending = computed(() => [
  ...registeredRiders.value
    .filter(r => r.initial === 'Pending')
    .map(r => ({ id: r.id, kind: 'Riders', name: r.name })),
  ...applications.filter(a => a.kind!=='Riders'&&!decisions.value[a.id]),
])
const entries = computed(() =>
  overview.value
    ? pending.value.slice(0, 3)
    : applications.filter((a) => a.kind === page.value),
)
const cards = computed(() => [
  [
    'ShoppingBag',
    'Total orders',
    period.value.reduce((s, d) => s + d.count, 0).toLocaleString('en-IN'),
  ],
  [
    'IndianRupee',
    'Revenue',
    money(period.value.reduce((s, d) => s + d.amount, 0)),
  ],
  [
    'Store',
    'Active restaurants',
    String(
      restaurants.filter((r) => status(r, decisions.value) === 'Active').length,
    ),
  ],
  ['Bike', 'Active riders', String(directoryRiders.value.filter((r) => riderStatus(r, decisions.value) === 'Active').length)],
])
const riderCards = computed(() => [
  ['Bike', 'Total riders', String(directoryRiders.value.length)],
  ['Package', 'Pending', String(directoryRiders.value.filter((r) => riderStatus(r, decisions.value) === 'Pending').length)],
  ['Bike', 'Active', String(directoryRiders.value.filter((r) => riderStatus(r, decisions.value) === 'Active').length)],
  ['ChartColumn', 'Online', String(directoryRiders.value.filter((r) => riderOnline(r, decisions.value)).length)],
])
function review(a: { id: string; kind: string }) {
  go(a.kind === 'Restaurants' ? 'Restaurants' : 'Riders')
  focusId.value = a.id
}
function go(p: Page) {
  focusId.value = ''
  page.value = p
  drawer.value = false
  orderFocus.value = ''
  window.scrollTo(0, 0)
}
function resetReviews() {
  decisions.value = {}
  notes.value = {}
  localStorage.removeItem(key + '.notes')
  localStorage.removeItem(key)
}
const syncError=ref('')
let timer:number|undefined
async function load(){
 try{await session.refresh();syncError.value=''}
 catch(e){syncError.value=message(e);if(e instanceof ApiError&&[401,403].includes(e.status)){session.clear();await router.replace('/admin/login')}}
}
onMounted(()=>{void load();timer=window.setInterval(load,6000)})
onUnmounted(()=>window.clearInterval(timer))
async function logout() {
 try{await session.logout();await router.replace('/admin/login')}catch(e){syncError.value=message(e)}
}
</script>
<template>
  <div class="admin" @keydown.esc="drawer = false">
    <button
      v-if="drawer"
      class="shade"
      aria-label="Close navigation"
      @click="drawer = false"
    ></button>
    <aside :class="{ open: drawer }">
      <div class="brand">
        <img src="../../assets/admin/logo.webp" alt="QuickBite" /><img
          src="../../assets/admin/logo.webp"
          alt=""
        />
      </div>
      <div class="portal">Administrator portal</div>
      <nav>
        <button
          v-for="(icon, p) in nav"
          :key="p"
          :aria-current="page === p ? 'page' : undefined"
          @click="go(p)"
        >
          <Icon :name="icon" />{{ p }}
        </button>
      </nav>
      <div class="account">
        <strong>AQ</strong>
        <div>Admin QuickBite<small>System administrator</small></div>
      </div>
      <button class="exit" @click="logout">
        <Icon name="LogOut" />Sign out
      </button>
    </aside>
    <main>
      <header>
        <button
          class="menu"
          aria-label="Open navigation"
          @click="drawer = true"
        >
          <Icon name="Menu" />
        </button>
        <h1>{{ overview ? 'Operations Command Center' : page }}</h1>
        <span class="demo">{{page==='Riders'?'Rider operations':'Sample reporting'}}</span>
      </header>
      <template v-if="overview">
        <div class="cards">
          <article v-for="[icon, label, value] in cards" :key="label">
            <i><Icon :name="icon!" /></i>
            <div>
              {{ label }}<strong>{{ value }}</strong>
            </div>
          </article>
        </div>
      </template>
      <AnalyticsView v-if="page === 'Analytics'" :orders="allOrders" :decisions="decisions" :range="range" @range="range = $event" />
      <Directory
        v-if="page === 'Restaurants'"
        :focus-id="focusId"
        :decisions="decisions"
        :notes="notes"
        @change="updateReview"
      />
      <div v-if="page === 'Riders'" class="cards">
        <article v-for="[icon, label, value] in riderCards" :key="label">
          <i><Icon :name="icon!" /></i><div>{{ label }}<strong>{{ value }}</strong></div>
        </article>
      </div>
      <p role="alert" v-if="syncError">{{syncError}}</p>
      <RiderDirectory
        v-if="page === 'Riders'"
        :focus-id="focusId"
      />
      <div class="panels" :class="{ split: overview }">
        <section v-if="overview">
          <div class="line">
            <div>
              <h2>Orders trend</h2>
              <small>Daily orders on QuickBite</small>
            </div>
            <div class="ranges">
              <button
                v-for="d in [7, 30, 90]"
                :key="d"
                :aria-pressed="range === d"
                @click="range = d"
              >
                {{ d }} days
              </button>
            </div>
          </div>
          <TrendChart :values="period" :key="range" />
        </section>
        <section v-if="overview">
          <div class="line">
            <h2>{{ overview ? 'Approval queue' : 'Registration requests' }}</h2>
            <span class="demo"
              >{{
                overview
                  ? pending.length
                  : entries.filter((a) => !decisions[a.id]).length
              }}
              pending</span
            >
          </div>
          <small v-if="overview">Requests awaiting review</small>
          <div v-for="a in entries" :key="a.id" class="request">
            <i
              ><Icon :name="a.kind === 'Restaurants' ? 'Utensils' : 'Bike'"
            /></i>
            <div class="name">
              {{ a.name
              }}<small>{{
                a.kind === 'Restaurants'
                  ? 'Restaurant registration'
                  : 'Rider onboarding'
              }}</small>
            </div>
            <span class="pill" :class="decisions[a.id]">{{
              decisions[a.id] || 'Pending'
            }}</span>
            <button class="red" @click="review(a)">
              {{ decisions[a.id] ? 'View' : 'Review' }}
            </button>
          </div>
          <p v-if="!entries.length">All requests reviewed.</p>
        </section>
      </div>
      <div v-if="page === 'Orders'" class="cards">
        <article v-for="[icon, label, value] in orderCards" :key="label">
          <i><Icon :name="String(icon)" /></i>
          <div>{{ label }}<strong>{{ Number(value).toLocaleString('en-IN') }}</strong></div>
        </article>
      </div>
      <OrderDirectory v-if="page === 'Orders'" :orders="allOrders" :cancellations="cancellations"
        :range="orderRange" :focus-id="orderFocus" @range="orderRange = $event" @cancel="cancelOrder" />
      <section v-if="overview" class="orders">
        <div class="line">
          <div><h2>Recent orders</h2><small>{{ overviewSummary.inProgress }} in progress · {{ overviewSummary.cancelled }} cancelled ({{ range }} days)</small></div>
          <button class="outline" @click="go('Orders')">View all orders <Icon name="ArrowRight" /></button>
        </div>
        <div class="scroll">
          <table>
            <thead><tr><th v-for="h in ['Order ID','Customer','Restaurant','Amount','Status','Placed at']" :key="h">{{ h }}</th></tr></thead>
            <tbody>
              <tr v-for="o in recent" :key="o.id">
                <td><button class="order-link" @click="openOrder(o.id)">#{{ o.id }}</button></td>
                <td>{{ o.customer }}</td><td>{{ o.restaurant }}</td><td>{{ money(o.amount) }}</td>
                <td><span class="pill" :class="o.status">{{ o.status }}</span></td><td>{{ o.time }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section v-if="page === 'Settings'">
        <h2>Dashboard preferences</h2>
        <p>Current reporting period</p>
        <select v-model="range" aria-label="Reporting period">
          <option v-for="d in [7, 30, 90]" :key="d" :value="d">
            {{ d }} days
          </option>
        </select>
        <p>Restaurant sample reviews are saved in this browser. Rider reviews use the delivery service.</p>
        <button
          class="outline"
          :disabled="!Object.keys(decisions).length"
          @click="resetReviews"
        >
          Reset demo approvals
        </button>
        <p>Order cancellations are saved in this browser.</p>
        <button class="outline" :disabled="!Object.keys(cancellations).length" @click="resetOrders">Reset demo cancellations</button>
      </section>
    </main>
  </div>
</template>
<style scoped src="./dashboard.css"></style>
