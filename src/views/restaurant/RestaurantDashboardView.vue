<script setup lang="ts">
import RestaurantMenuManagement from '../../components/restaurant/RestaurantMenuManagement.vue'
import QuickBiteLogo from '../../components/common/QuickBiteLogo.vue'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRestaurantSession } from '../../stores/restaurantSession'
import Icon from '../../components/restaurant/DashboardIcon.vue'
import spread from '../../assets/restaurant-dashboard/food-spread.webp'
import biryani from '../../assets/restaurant-dashboard/dish-3.webp'
import RestaurantSettings from '../../components/restaurant/RestaurantSettings.vue'
import RestaurantOrdersPanel from '../../components/restaurant/RestaurantOrdersPanel.vue'
import RestaurantSalesAnalytics from '../../components/restaurant/RestaurantSalesAnalytics.vue'
import {
  useRestaurantOrders,
  getOrderRemaining,
} from '../../stores/restaurantOrders'
import {
  getAnalyticsPeriodRanges,
  calculateAnalyticsSummary,
  calculateAnalyticsTrend,
} from '../../utils/restaurantAnalytics'
import {
  showNotification,
  showKitchenNotification,
  clearNotifications,
} from '../../utils/notifications'

import {
  type RestaurantOrder as Order,
  preparationOptions,
  declineReasons,
} from '../../types/restaurantOrder'

const session = useRestaurantSession()
const router = useRouter()
const route = useRoute()
const orderStore = useRestaurantOrders()

const orders = computed(() => orderStore.orders)
const nav = [{name:'Overview',icon:'grid'},{name:'Orders',icon:'bag'},{name:'Menu Management',icon:'menu'},{name:'Sales & Analytics',icon:'chart'},{name:'Reviews',icon:'star'},{name:'Settings',icon:'settings'}]
const page = computed({
  get() {
    const selected = route.query.page

    return typeof selected === 'string' &&
      nav.some((item) => item.name === selected)
      ? selected
      : 'Overview'
  },

  set(value: string) {
    if (!nav.some((item) => item.name === value)) {
      return
    }

    void router.replace({
      name: 'restaurant-dashboard',
      query: value === 'Overview' ? {} : { page: value },
    })
  },
})
const collapsed = ref(false)
const accountOpen = ref(false)
const panel = ref<'order' | 'notifications' | null>(null)
const selectedId = ref<number|null>(null)
const selectedOrder = computed(()=>orders.value.find(o=>o.id===selectedId.value))
const filters = ['All','New','Preparing','Ready','Completed'] as const
type Filter = typeof filters[number]
const filter = ref<Filter>('All')
const count = (s: Filter) => orders.value.filter(o=>s==='All'?['New','Preparing','Ready','With rider'].includes(o.status):o.status===s).length
const shown = computed(()=>orders.value.filter(o=>filter.value==='All'?['New','Preparing','Ready','With rider'].includes(o.status):o.status===filter.value))
const now = ref(Date.now())

const period = ref<'Today' | '7 days'>('Today')

const overviewRanges = computed(() =>
  getAnalyticsPeriodRanges(
    period.value === 'Today'
      ? 'today'
      : 'last7days',
    now.value,
  ),
)

const todaySummary = computed(() => {
  const ranges = getAnalyticsPeriodRanges(
    'today',
    now.value,
  )

  return ranges
    ? calculateAnalyticsSummary(
        orders.value,
        ranges.current,
      )
    : null
})

const overviewSummary = computed(() => {
  if (!overviewRanges.value) return null

  return calculateAnalyticsSummary(
    orders.value,
    overviewRanges.value.current,
  )
})

const overviewTrend = computed(() => {
  if (!overviewRanges.value) return []

  return calculateAnalyticsTrend(
    orders.value,
    overviewRanges.value.current,
  )
})

const values = computed(() =>
  overviewTrend.value.map(point => point.sales),
)

const chartLabels = computed(() =>
  overviewTrend.value.map(point => point.label),
)

const chartMax = computed(() => {
  const maximum = Math.max(0, ...values.value)
  const rawStep = Math.max(1, maximum / 4)

  const magnitude =
    10 ** Math.floor(Math.log10(rawStep))

  const step =
    [1, 2, 5, 10].find(
      value => value * magnitude >= rawStep,
    ) ?? 10

  return step * magnitude * 4
})

const points = computed(() =>
  values.value.map((value, index) => ({
    x: 44 + ((index + 0.5) * 326) / values.value.length,
    y: 176 - (150 * value) / chartMax.value,
  })),
)

const line = computed(() =>
  points.value
    .map(
      (point, index) =>
        `${index ? 'L' : 'M'}${point.x} ${point.y}`,
    )
    .join(' '),
)

const area = computed(() => {
  const first = points.value[0]
  const last = points.value[points.value.length - 1]

  if (!first || !last) return ''

  return `${line.value} L${last.x} 176 L${first.x} 176 Z`
})

const selectedPoint = ref<number | null>(null)
let timer: number | undefined
const profile = computed(() => session.restaurant?.profile)

const isOpen = computed(() => session.acceptingOrders)
const owner = computed(()=>session.restaurant?.owner || 'Restaurant owner')
const initials = computed(()=>owner.value.split(/\s+/).filter(Boolean).slice(0,2).map(v=>v[0]?.toUpperCase()).join(''))
const today = computed(()=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short'}).format(now.value))
const currency = (v:number) => '₹'+v.toLocaleString('en-IN')
const timeLabel = (v:number) => new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit'}).format(v).toUpperCase()
function notify(
  message: string,
  type: 'success' | 'error' | 'warning' | 'info' = 'info',
  title = 'Restaurant update',
) {
  showNotification({
    type,
    title,
    message,
  })
}
function selectPage(name:string){page.value=name;accountOpen.value=false;filter.value='All';panel.value=null}
function setFilter(s:Filter){filter.value=s}
const showingTicket = ref(false)
const ticketFromInline = ref(false)

function backFromTicket() {
  showingTicket.value = false

  if (ticketFromInline.value) {
    panel.value = null
    ticketFromInline.value = false
  }
}

function detail(order: Order) {
  showingTicket.value = false
  selectedId.value = order.id
  prep.value = order.prep ?? 15
  declining.value = false
  reason.value = 'Item unavailable'
  panel.value = 'order'
}
function openKitchenTicket(
  orderId: number,
  fromInline = false
) {
  const order = orderStore.findOrder(orderId)

  if (!order?.ticket) {
    notify(
      'A kitchen ticket is not available for this order.',
      'warning',
      'KOT unavailable',
    )
    return
  }

  detail(order)
ticketFromInline.value = fromInline
showingTicket.value = true
}

function reprintKitchenTicket() {
  const order = selectedOrder.value

  if (!order) return

  if (!orderStore.reprintTicket(order.id)) {
    notify(
      'This ticket cannot be reprinted.',
      'error',
      'Reprint unavailable',
    )
    return
  }

  notify(
    `Order #QB${order.id} · Duplicate ticket generated (demo).`,
    'success',
    'Kitchen ticket reprinted',
  )
}

function reviewNext(){const o=orders.value.filter(o=>o.status==='New').sort((a,b)=>a.received-b.received)[0];if(o)detail(o)}
const prep = ref(15)
const declining = ref(false)
const reason = ref('Item unavailable')
function advance() {
  advanceOrder(selectedOrder.value, prep.value, true)
}

function advanceOrder(order: Order | undefined, minutes: number, closeModal: boolean) {

  if (!order) return

  const orderId = order.id
  const previousStatus = order.status

  let success = false

  switch (previousStatus) {
    case 'New':
      success = orderStore.acceptOrder(
        orderId,
        minutes,
      )
      break

    case 'Preparing':
      success = orderStore.markReady(orderId)
      break

    case 'Ready':
      success = orderStore.simulatePickup(orderId)
      break

    case 'With rider':
      success = orderStore.simulateCompletion(orderId)
      break
  }

  if (!success) {
    notify(
      'This order is no longer available for that action.',
      'error',
      'Unable to update order',
    )

    if (closeModal) panel.value = null
    return
  }

  if (closeModal) panel.value = null

  switch (previousStatus) {
    case 'New':
      showKitchenNotification(
        orderId,
        () => openKitchenTicket(orderId),
      )
      break

    case 'Preparing':
      notify(
        `Order #QB${orderId} is waiting for rider pickup.`,
        'success',
        'Order ready',
      )
      break

    case 'Ready':
      notify(
        `Order #QB${orderId} collected by demo rider.`,
        'info',
        'Order picked up',
      )
      break

    case 'With rider':
      notify(
        `Order #QB${orderId} delivered successfully.`,
        'success',
        'Delivery completed',
      )
      break
  }
}

function reject() {
  declineOrder(selectedOrder.value, reason.value, true)
}

function declineOrder(order: Order | undefined, declineReason: string, closeModal: boolean) {

  if (!order) return

  const success = orderStore.declineOrder(
    order.id,
    declineReason,
  )

  if (!success) {
    notify(
      'This order can no longer be declined.',
      'error',
      'Unable to decline order',
    )

    if (closeModal) panel.value = null
    return
  }

  notify(
    `Order #QB${order.id} · ${declineReason}`,
    'error',
    'Order declined',
  )

  if (closeModal) panel.value = null
}
function remaining(order: Order) {
  return getOrderRemaining(order, now.value)
}
function countdown(o:Order){const s=remaining(o);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function toggleOpen() {
  const nextStatus = !isOpen.value

  if (!session.setAcceptingOrders(nextStatus)) {
    notify(
      'Unable to update restaurant availability.',
      'error',
      'Availability update failed',
    )

    return
  }

  notify(
    nextStatus
      ? 'Your restaurant is accepting new orders.'
      : 'Existing orders remain active.',
    nextStatus ? 'success' : 'info',
    nextStatus ? 'Restaurant opened' : 'Restaurant closed',
  )
}
async function signOut() {
  clearNotifications()
  session.signOut()

  await router.replace({
    name: 'restaurant-login',
  })
}
let lastFocus: HTMLElement | null = null
watch(panel, async (value, previous) => {
  if(value && !previous) lastFocus = document.activeElement as HTMLElement
  await nextTick()
  if(value) document.querySelector<HTMLElement>('.drawer button')?.focus()
  else lastFocus?.focus()
})
function esc(e:KeyboardEvent){
  if(e.key==='Escape'){panel.value=null;accountOpen.value=false}
  if(e.key==='Tab' && panel.value){
    const controls = Array.from(document.querySelectorAll<HTMLElement>('.drawer button:not(:disabled), .drawer input:not(:disabled), .drawer select:not(:disabled)'))
    const first = controls[0], last = controls[controls.length-1]
    if(e.shiftKey && document.activeElement===first){e.preventDefault();last?.focus()}
    else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus()}
  }
}

// Automatically display newly received orders
const pendingOrderPopups: number[] = []
const popupSession = useRestaurantSession()

watch(
  [
    () => popupSession.restaurant?.email,
    () => orders.value.map(order => order.id),
    panel,
    selectedId,
  ],
  ([email, ids, currentPanel, currentId], [previousEmail, previousIds]) => {
    // Reset the queue when switching restaurant accounts
    if (email !== previousEmail) {
      pendingOrderPopups.length = 0
      return
    }

    // Detect genuinely new orders
    for (const id of ids) {
      const order = orders.value.find(o => o.id === id)

      if (
        !previousIds.includes(id) &&
        order?.status === 'New' &&
        !pendingOrderPopups.includes(id)
      ) {
        pendingOrderPopups.push(id)
      }
    }

    // Do not reopen an order already being reviewed
    if (currentPanel === 'order') {
      const index = pendingOrderPopups.indexOf(currentId ?? -1)
      if (index !== -1) {
        pendingOrderPopups.splice(index, 1)
      }
    }

    // Do not interrupt an existing modal
    if (currentPanel !== null) return

    // Open the next valid incoming order
    while (pendingOrderPopups.length > 0) {
      const id = pendingOrderPopups.shift()
      const order = orders.value.find(o => o.id === id)

      if (
        order &&
        order.status === 'New' &&
        getOrderRemaining(order) > 0
      ) {
        now.value = Date.now()
        detail(order)
        break
      }
    }
  },
)
onMounted(() => {
  orderStore.expireNewOrders()

  timer = window.setInterval(() => {
    now.value = Date.now()

    const expiredIds =
      orderStore.expireNewOrders()

    if (expiredIds.length === 1) {
      notify(
        `Order #QB${expiredIds[0]} expired.`,
      )
    } else if (expiredIds.length > 1) {
      notify(
        `${expiredIds.length} orders expired.`,
      )
    }
  }, 1000)

  window.addEventListener('keydown', esc)
})
onUnmounted(() => {
  window.clearInterval(timer)
  window.removeEventListener('keydown', esc)
  clearNotifications()
})
</script>

<template>
  <div class="qb-dash" :class="{collapsed}" @click.self="accountOpen=false">
    <aside class="qb-sidebar">
      <div class="brand">
  <QuickBiteLogo
    theme="dark"
    class="dashboard-logo-full"
  />

  <QuickBiteLogo
    theme="dark"
    :compact="true"
    class="dashboard-logo-compact"
  />

  <button
    type="button"
    class="icon-button collapse-button"
    :aria-label="
      collapsed ? 'Expand sidebar' : 'Collapse sidebar'
    "
    :aria-expanded="!collapsed"
    @click="collapsed = !collapsed; accountOpen = false"
  >
    <Icon
      :name="collapsed ? 'expand' : 'collapse'"
      :size="17"
    />
  </button>
</div>
      <nav class="navigation" aria-label="Restaurant navigation">
        <span class="active-marker" :style="{transform:'translateY('+Math.max(0,nav.findIndex(n=>n.name===page))*48+'px)'}"></span>
        <button v-for="n in nav" :key="n.name" class="nav-item" :class="{active:page===n.name}" :aria-current="page===n.name?'page':undefined" :aria-label="n.name" @click="selectPage(n.name)">
          <Icon :name="n.icon" :size="21"/><span class="nav-label">{{ n.name }}</span>
          <span v-if="n.name==='Orders' && count('New')" class="nav-badge">{{ count('New') }}</span>
          <span class="nav-tooltip" v-if="collapsed">{{ n.name }}</span>
        </button>
      </nav>
      <div class="sidebar-bottom">
        <Transition name="pop"><div v-if="accountOpen" class="account-menu">
          <RouterLink :to="{name:'restaurant-profile'}" @click="accountOpen=false"><Icon name="user"/> Restaurant Profile</RouterLink>
          <button @click="signOut"><Icon name="logout"/> Sign out</button>
        </div></Transition>
        <button class="account" aria-label="Account menu" :aria-expanded="accountOpen" @click="accountOpen=!accountOpen">
          <span class="avatar">{{ initials }}</span><span class="account-copy"><strong>{{ owner }}</strong><small>Restaurant owner</small></span><Icon class="account-chevron" name="down" :size="16"/>
        </button>
      </div>
    </aside>
    <main class="qb-main">
      <header class="topbar">
        <div class="restaurant"><img :src="biryani" alt=""/><div><strong>{{ session.restaurant?.name || 'Clover Kitchen' }}</strong><small>{{ profile?.cuisine || 'Restaurant' }}</small></div></div>
        <div class="header-actions">
          <span class="date">Today, {{ today }}</span>
          <button class="open-switch" role="switch" :aria-checked="isOpen" aria-label="Accept new orders" @click="toggleOpen"><span class="track" :class="{on:isOpen}"></span>{{ isOpen?'Open':'Closed' }}</button>
          <button class="icon-button bell-button" aria-label="Order notifications" @click="panel='notifications'"><Icon name="bell" :size="22"/><i v-if="count('New')"></i></button>
        </div>
      </header>
      <h1>{{ page }}</h1>
      <div v-if="page==='Overview'" class="summary-grid">
        <section class="card new-card">
          <div class="metric-row"><div><strong class="metric">{{ count('New') }}</strong><div>New orders</div></div><Icon name="bag" :size="32"/></div>
          <button class="primary review" :disabled="!count('New')" @click="reviewNext">{{ count('New')?'Review next order':'All caught up' }}<Icon name="arrow" :size="19"/></button>
        </section>
        <div class="middle-grid">
          <button class="card metric-card preparing" @click="setFilter('Preparing')"><div><strong class="metric">{{ count('Preparing') }}</strong><div>Preparing</div></div><Icon name="pot" :size="27"/></button>
          <button class="card metric-card ready" @click="setFilter('Ready')"><div><strong class="metric">{{ count('Ready') }}</strong><div>Ready</div></div><Icon name="ready" :size="26"/></button>
          <button class="card metric-card done" @click="setFilter('Completed')"><div><strong class="metric">{{ todaySummary?.completedOrders ?? 0 }}</strong><div>Completed today</div></div><Icon name="check" :size="26"/></button>
        </div>
        <div class="photo-card"><img :src="spread" alt="Biryani, grilled chicken and other dishes from the kitchen"/></div>
      </div>
      <div v-if="page==='Overview'||page==='Sales & Analytics'" class="lower-grid" :class="{'single':page!=='Overview'}">
        <section v-if="page==='Overview'" class="card orders-card">
          <h2>Recent Orders</h2>
          
<button
  v-if="session.restaurant?.email === 'ready@example.com'"
  type="button"
  class="primary"
  style="margin-top: 12px;"
  :disabled="!isOpen"
  @click="orderStore.simulateIncomingOrder()"
>
  Simulate Incoming Order
</button>
          <div class="filters" role="group" aria-label="Order filters">
            <button v-for="f in filters" :key="f" :aria-pressed="filter===f" @click="setFilter(f)">{{ f }} <span>{{ count(f) }}</span></button>
          </div>
          <div class="table-scroll">
            <table><thead><tr><th>Order ID</th><th>Dish</th><th>Time</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              <tr v-for="o in shown.slice(0,5)" :key="o.id" @click="detail(o)">
                <td><button class="order-id" :aria-label="'View order QB'+o.id" @click.stop="detail(o)">#QB{{ o.id }}</button></td>
                <td><div class="dish"><img :src="o.photo" alt=""/><span>{{ o.dish }}</span></div></td>
                <td class="order-time">{{ timeLabel(o.received) }}</td><td>{{ currency(o.amount) }}</td>
                <td><span class="badge" :class="o.status.toLowerCase().replace(' ','-')">{{ o.status }}</span></td>
              </tr>
              <tr v-if="!shown.length"><td class="empty" colspan="5">No {{ filter==='All'?'active':filter.toLowerCase() }} orders</td></tr>
            </tbody></table>
          </div>
          <button v-if="page==='Overview' && shown.length>5" class="view-all" @click="page='Orders'">View all {{ filter.toLowerCase() }} orders <Icon name="arrow" :size="15"/></button>
        </section>
        <RestaurantSalesAnalytics v-if="page === 'Sales & Analytics'" />

        <section v-if="page === 'Overview'" class="card sales-card">
          <div class="section-head"><h2>Sales</h2><div class="range"><button v-for="p in (['Today','7 days'] as const)" :key="p" :aria-pressed="period===p" @click="period=p;selectedPoint=null">{{ p }}</button></div></div>
          <div class="sales-total">
  {{ currency(overviewSummary?.totalSales ?? 0) }}
</div>

<p class="subtle">
  {{ overviewSummary?.completedOrders ?? 0 }}
  completed orders
</p>
          <div class="chart">
  <svg
    viewBox="0 0 400 210"
    role="img"
    :aria-label="'Sales in ' + period"
  >
    <defs>
      <linearGradient
        id="qb-sales-fill"
        x1="0"
        x2="0"
        y1="0"
        y2="1"
      >
        <stop
          stop-color="#b6b6b6"
          stop-opacity=".32"
        />
        <stop
          offset="1"
          stop-color="#b6b6b6"
          stop-opacity=".04"
        />
      </linearGradient>
    </defs>

    <g v-for="i in 5" :key="i">
      <line
        x1="44"
        :y1="176 - (i - 1) * 37.5"
        x2="370"
        :y2="176 - (i - 1) * 37.5"
        stroke="#383838"
      />

      <text
        x="37"
        :y="180 - (i - 1) * 37.5"
        text-anchor="end"
      >
        {{
          Math.round(chartMax * (i - 1) / 4)
            .toLocaleString('en-IN')
        }}
      </text>
    </g>

    <path
      :d="area"
      fill="url(#qb-sales-fill)"
    />

    <path
      :key="period"
      class="sales-line"
      :d="line"
      fill="none"
      stroke="#f3f3f3"
      stroke-width="2.5"
      stroke-linejoin="round"
    />

    <g v-for="(p, i) in points" :key="i">
      <circle
        :cx="p.x"
        :cy="p.y"
        r="4"
        fill="#fafafa"
      />

      <text
        v-if="points.length <= 7 || i % 2 === 0"
        :x="p.x"
        y="197"
        text-anchor="middle"
      >
        {{ chartLabels[i] }}
      </text>
    </g>
  </svg>

  <div class="chart-targets">
    <button
      v-for="(v, i) in values"
      :key="i"
      type="button"
      :aria-label="chartLabels[i] + ': ' + currency(v)"
      @mouseenter="selectedPoint = i"
      @mouseleave="selectedPoint = null"
      @focus="selectedPoint = i"
      @blur="selectedPoint = null"
      @click="selectedPoint = i"
    ></button>
  </div>

  <div
    v-if="selectedPoint !== null"
    class="chart-tip"
  >
    {{ chartLabels[selectedPoint] }}
    ·
    {{ currency(values[selectedPoint] ?? 0) }}
  </div>
</div>
        </section>
      </div>
      <RestaurantOrdersPanel
        v-else-if="page === 'Orders'"
        :now="now"
        @review="detail"
        @ticket="id => openKitchenTicket(id, true)"
        @advance="(order, minutes) => advanceOrder(order, minutes, false)"
        @decline="(order, declineReason) => declineOrder(order, declineReason, false)"
      />
      <RestaurantMenuManagement
  v-else-if="page === 'Menu Management'"
  :now="now"
/>
      <RestaurantSettings v-else-if="page === 'Settings'" />

      <section v-else class="card planned"><Icon :name="nav.find(n=>n.name===page)?.icon||'grid'" :size="36"/><h2>{{ page }}</h2><p>This screen will be developed separately. The Overview is ready to explore.</p><button class="primary" @click="selectPage('Overview')">Back to Overview</button></section>
      <footer>Sample data · Restaurant demo</footer>
    </main>
    <Transition name="fade"><div v-if="panel" class="overlay" :class="{'order-overlay':panel==='order'}" @click.self="panel=null">
      <section class="drawer" :class="{'order-dialog':panel==='order'}" role="dialog" aria-modal="true" :aria-label="
  panel === 'notifications'
    ? 'Order notifications'
    : 'Order details'
">
        <div class="section-head"><h2>
  {{
    panel === 'notifications'
      ? 'Notifications'
      : showingTicket
  ? 'Kitchen order ticket'
  : 'Order #QB' + selectedOrder?.id
  }}
</h2>
<button class="icon-button" aria-label="Close dialog" @click="panel=null"><Icon name="close"/></button></div>
        <div v-if="panel==='notifications'" class="drawer-content">
          <p v-if="!count('New')" class="subtle">You're all caught up.</p><button v-for="o in orders.filter(o=>o.status==='New')" :key="o.id" class="notification" @click="detail(o)"><span>New order #QB{{ o.id }}<small>{{ o.dish }}</small></span><Icon name="right"/></button></div>
        <div
  v-else-if="showingTicket && selectedOrder?.ticket"
  class="drawer-content kot-preview"
>
  <div class="kot-paper">
    <div class="kot-heading">
      <span>Kitchen Order Ticket</span>

      <h2>
        {{ selectedOrder.ticket.restaurantName }}
      </h2>

      <small>{{ selectedOrder.ticket.id }}</small>
    </div>

    <div class="kot-information">
      <div>
        <span>Order ID</span>
        <strong>#QB{{ selectedOrder.id }}</strong>
      </div>

      <div>
        <span>Accepted at</span>
        <strong>
          {{ timeLabel(selectedOrder.ticket.acceptedAt) }}
        </strong>
      </div>

      <div>
        <span>Preparation time</span>
        <strong>
          {{ selectedOrder.ticket.preparationMinutes }} min
        </strong>
      </div>
    </div>

    <div class="kot-items-heading">
      <strong>Item</strong>
      <strong>Qty</strong>
    </div>

    <div
      v-for="item in selectedOrder.ticket.items"
      :key="item.id"
      class="kot-item"
    >
      <div>
        <strong>{{ item.name }}</strong>

        <small v-if="item.instructions">
          {{ item.instructions }}
        </small>
      </div>

      <strong>{{ item.quantity }}</strong>
    </div>

    <div
      v-if="selectedOrder.ticket.instructions"
      class="kot-instructions"
    >
      <h3>Customer instructions</h3>
      <p>{{ selectedOrder.ticket.instructions }}</p>
    </div>

    <div class="kot-information">
      <div>
        <span>Print count</span>
        <strong>{{ selectedOrder.ticket.printCount }}</strong>
      </div>

      <div>
        <span>Last generated</span>
        <strong>
          {{ timeLabel(selectedOrder.ticket.lastPrintedAt) }}
        </strong>
      </div>
    </div>

    <div class="kot-copy-status">
      {{
        selectedOrder.ticket.printCount > 1
          ? 'Duplicate ticket'
          : 'Original ticket'
      }}
    </div>
  </div>

  <div class="kot-actions">
    <button
      type="button"
      class="secondary"
      @click="backFromTicket"
    >
      Back to order
    </button>

    <button
      v-if="
        selectedOrder.status === 'Preparing' ||
        selectedOrder.status === 'Ready'
      "
      type="button"
      class="primary"
      @click="reprintKitchenTicket"
    >
      Reprint KOT
    </button>
  </div>

  <p class="subtle kot-demo-note">
    Demo kitchen ticket. No physical printer connected.
  </p>
</div>

          <div v-else-if="selectedOrder" class="drawer-content order-content">
          <div class="order-meta">
            <span class="badge" :class="selectedOrder.status.toLowerCase().replace(' ','-')">{{ selectedOrder.status }}</span>
            <span><Icon name="clock" :size="15"/> Received {{ timeLabel(selectedOrder.received) }}</span>
          </div>
          <div
  v-if="selectedOrder.ticket"
  class="kot-view-action"
>
  <button
    type="button"
    class="secondary"
    @click="openKitchenTicket(selectedOrder.id)"
  >
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      aria-hidden="true"
    >
      <path d="M5 3h14v18l-4-2-3 2-3-2-4 2V3Z" />
      <path d="M8 7h8M8 11h8M8 15h5" />
    </svg>

    View KOT
  </button>
</div>
          <div class="order-review-grid">
            <div class="review-items">
              <div class="order-summary">
                <div class="order-summary-heading"><h3>Order items</h3><span>{{ selectedOrder.quantity }} {{ selectedOrder.quantity===1?'item':'items' }}</span></div>
                <div
  v-for="item in selectedOrder.items"
  :key="item.id"
  class="order-item-row"
>
  <img
    :src="item.photo"
    :alt="item.name"
  />

  <div class="order-item-name">
    <strong>{{ item.name }}</strong>

    <small>
      Qty: {{ item.quantity }}
      · {{ currency(item.unitPrice) }} each
    </small>

    <small v-if="item.instructions">
      {{ item.instructions }}
    </small>
  </div>

  <strong class="order-price">
    {{
      currency(
        item.quantity * item.unitPrice,
      )
    }}
  </strong>
</div>
                <div class="order-total"><span>Order total</span><strong>{{ currency(selectedOrder.amount) }}</strong></div>
              </div>
              <div class="order-note"><h3>Customer instructions</h3><p>{{ selectedOrder.note || 'No special instructions.' }}</p></div>
            </div>

            <div class="review-controls">
              <template v-if="selectedOrder.status==='New'">
                <div class="acceptance-card">
                  <div class="acceptance-label"><Icon name="clock" :size="17"/><strong>Time to accept</strong></div>
                  <strong class="countdown-number">{{ countdown(selectedOrder) }}</strong>
                  <div class="countdown-track" role="progressbar" aria-label="Time remaining to accept" :aria-valuenow="remaining(selectedOrder)" :aria-valuemax="180" :aria-valuemin="0"><span :style="{ width: (remaining(selectedOrder)/180*100)+'%' }"></span></div>
                  <small>3-minute acceptance limit</small>
                </div>
                <section v-if="declining" class="order-control">
                  <h3>Decline reason</h3><label><span class="subtle">Select a reason</span><select v-model="reason">
  <option
    v-for="option in declineReasons"
    :key="option"
    :value="option"
  >
    {{ option }}
  </option>
</select></label>
                </section>
                <section v-else class="order-control">
                  <h3>Preparation time</h3>
                  <div class="prep-options" role="group" aria-label="Preparation time">
                    <button v-for="minutes in preparationOptions" :key="minutes" class="prep-option" :aria-pressed="prep===minutes" @click="prep=minutes"><strong>{{ minutes }}</strong><small>min</small></button>
                  </div>
                </section>
              </template>
              <section v-else-if="selectedOrder.status==='Preparing'" class="order-control status-control"><Icon name="pot" :size="28"/><h3>Preparing</h3><p>Estimated preparation time · {{ selectedOrder.prep }} min</p></section>
              <section v-else-if="selectedOrder.status==='Ready'" class="order-control status-control"><Icon name="ready" :size="28"/><h3>Ready for pickup</h3><p>Confirm when the rider collects this order.</p></section>
              <section v-else-if="selectedOrder.status==='With rider'" class="order-control status-control"><Icon name="bag" :size="28"/><h3>With rider</h3><p>Use this demo action to simulate the delivery event.</p></section>
              <section v-else class="order-control status-control"><Icon name="check" :size="28"/><h3>{{ selectedOrder.status==='Completed'?'Order completed':'Order closed' }}</h3><p>{{ selectedOrder.status==='Completed'?'This order has been delivered.':'This order is no longer awaiting review.' }}</p></section>
            </div>
          </div>
          <div v-if="selectedOrder.status==='New' && declining" class="order-actions"><button class="secondary cancel-decline" @click="declining=false">Go back</button><button class="primary decline-confirm" @click="reject">Confirm decline</button></div>
          <div v-else-if="selectedOrder.status==='New'" class="order-actions"><button class="secondary" @click="declining=true">Decline order</button><button class="primary" @click="advance"><Icon name="check" :size="18"/> Accept order</button></div>
          <div v-else class="order-actions single-action">
            <button v-if="selectedOrder.status==='Preparing'" class="primary" @click="advance"><Icon name="ready" :size="19"/> Mark ready</button>
            <button v-else-if="selectedOrder.status==='Ready'" class="primary" @click="advance">Confirm rider handoff <Icon name="arrow" :size="18"/></button>
            <button v-else-if="selectedOrder.status==='With rider'" class="primary" @click="advance">Simulate delivery completion</button>
            <button v-else class="secondary" @click="panel=null">Close</button>
          </div>
        </div>
      </section>
    </div></Transition>

  </div>
</template>
<style scoped src="./restaurant-dashboard.css"></style>
