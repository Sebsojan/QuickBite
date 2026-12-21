<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRestaurantOrders, getOrderRemaining, getPreparationRemaining } from '../../stores/restaurantOrders'
import { declineReasons, preparationOptions, orderResponseSeconds, type RestaurantOrder as Order } from '../../types/restaurantOrder'

const props = defineProps<{ now: number }>()
const emit = defineEmits<{
  review: [order: Order]
  ticket: [id: number]
  advance: [order: Order, minutes: number]
  decline: [order: Order, reason: string]
}>()

const store = useRestaurantOrders()
const mode = ref<'active' | 'history'>('active')
const activeFilters = ['All', 'New', 'Preparing', 'Ready', 'With rider'] as const
const historyFilters = ['All', 'Completed', 'Declined', 'Expired'] as const
const activeFilter = ref<typeof activeFilters[number]>('All')
const historyFilter = ref<typeof historyFilters[number]>('All')
const search = ref('')
const historyDate = ref('')
const selectedId = ref<number | null>(null)
const preparation = ref(15)
const declining = ref(false)
const declineReason = ref<string>(declineReasons[0])

const activeOrders = computed(() => store.activeOrders.filter(o =>
  activeFilter.value === 'All' || o.status === activeFilter.value,
))
const selected = computed(() =>
  activeOrders.value.find(o => o.id === selectedId.value) ?? activeOrders.value[0],
)
const historyOrders = computed(() => {
  const term = search.value.trim().toLowerCase()
  return store.historyOrders.filter(o => {
    const matchesStatus = historyFilter.value === 'All' || o.status === historyFilter.value
    const text = [`#QB${o.id}`, o.customerName, o.dish, ...o.items.map(item => item.name)].join(' ').toLowerCase()
    return matchesStatus && text.includes(term) && (!historyDate.value || dateKey(closedTime(o)) === historyDate.value)
  }).sort((a, b) => closedTime(b) - closedTime(a))
})

watch(() => selected.value?.id, () => {
  preparation.value = selected.value?.prep ?? 15
  declining.value = false
  declineReason.value = declineReasons[0]
}, { immediate: true })

function select(order: Order) {
  selectedId.value = order.id
  if (window.matchMedia('(max-width: 1050px)').matches) emit('review', order)
}
function closedTime(order: Order) { return order.completedAt ?? order.closedAt ?? order.received }
function dateKey(timestamp: number) {
  const date = new Date(timestamp)
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}
function currency(amount: number) { return '₹' + amount.toLocaleString('en-IN') }
function time(timestamp: number) { return new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(timestamp) }
function dateTime(timestamp: number) { return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(timestamp) }
function duration(seconds: number) { return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') }
function remaining(order: Order) { return Math.min(orderResponseSeconds, getOrderRemaining(order, props.now)) }
function statusClass(status: string) { return 'status-' + status.toLowerCase().replace(' ', '-') }
function actionLabel(order: Order) {
  if (order.status === 'Preparing') return 'Mark ready'
  if (order.status === 'Ready') return 'Confirm rider handoff'
  return 'Simulate delivery completion'
}
function confirmDecline(order: Order) {
  emit('decline', order, declineReason.value)
  declining.value = false
}
</script>

<template>
  <section class="orders-workspace">
    <div class="workspace-tabs" role="group" aria-label="Order views">
      <button :aria-pressed="mode === 'active'" @click="mode = 'active'">
        Active orders <span>{{ store.activeOrders.length }}</span>
      </button>
      <button :aria-pressed="mode === 'history'" @click="mode = 'history'">
        Order history <span>{{ store.historyOrders.length }}</span>
      </button>
    </div>

    <div v-if="mode === 'active'" class="active-layout">
      <section class="order-surface queue">
        <h2>Active orders</h2>
        <div class="order-filters" role="group" aria-label="Active order filters">
          <button v-for="filter in activeFilters" :key="filter" :aria-pressed="activeFilter === filter" @click="activeFilter = filter">
            {{ filter }} <span>{{ filter === 'All' ? store.activeOrders.length : store.count(filter) }}</span>
          </button>
        </div>

        <div v-if="!activeOrders.length" class="no-orders">No matching active orders.</div>
        <div v-else class="order-list">
          <button v-for="order in activeOrders" :key="order.id" class="queue-order" :class="{ selected: selected?.id === order.id }"
            :aria-label="'View order QB' + order.id" :aria-pressed="selected?.id === order.id" @click="select(order)">
            <div class="queue-top"><strong>#QB{{ order.id }}</strong><span class="order-status" :class="statusClass(order.status)">{{ order.status }}</span></div>
            <div class="queue-dish">
  <img :src="order.photo" alt="" />
  <div>
    <strong>{{ order.dish }}</strong>
    <small>
      {{ order.customerName }} · {{ order.quantity }} {{ order.quantity === 1 ? 'item' : 'items' }}
    </small>
  </div>
</div>
            <div class="queue-bottom"><span>{{ time(order.received) }}</span><span v-if="order.status === 'New'" class="queue-timer">{{ duration(remaining(order)) }} left</span><strong>{{ currency(order.amount) }}</strong></div>
          </button>
        </div>
      </section>

      <section class="order-surface order-inspector" aria-label="Selected order details">
        <div v-if="!selected" class="no-orders">Select an active order to view its details.</div>
        <template v-else>
          <header class="inspector-header">
            <div><h2>Order #QB{{ selected.id }}</h2><small>{{ selected.customerName }} · Received {{ time(selected.received) }}</small></div>
            <span class="order-status" :class="statusClass(selected.status)">{{ selected.status }}</span>
          </header>
          <div class="items-heading"><h3>Order items</h3><small>{{ selected.quantity }} {{ selected.quantity === 1 ? 'item' : 'items' }}</small></div>
          <div v-for="item in selected.items" :key="item.id" class="inspector-item">
            <img :src="item.photo" :alt="item.name" />
            <div><strong>{{ item.name }}</strong><small>Qty: {{ item.quantity }} · {{ currency(item.unitPrice) }} each</small><small v-if="item.instructions">{{ item.instructions }}</small></div>
            <strong>{{ currency(item.quantity * item.unitPrice) }}</strong>
          </div>
          <div class="order-total"><span>Order total</span><strong>{{ currency(selected.amount) }}</strong></div>
          <div class="instructions"><h3>Customer instructions</h3><p>{{ selected.note || 'No special instructions.' }}</p></div>

          <template v-if="selected.status === 'New'">
            <div class="accept-timer">
              <small>Time to accept</small>
              <strong>{{ duration(remaining(selected)) }}</strong>
              <div class="timer-track" role="progressbar" aria-label="Time remaining" :aria-valuenow="remaining(selected)" :aria-valuemin="0" :aria-valuemax="orderResponseSeconds"><span :style="{ width: remaining(selected) / orderResponseSeconds * 100 + '%' }"></span></div>
              <small>3-minute acceptance limit</small>
            </div>
            <template v-if="declining">
              <label class="decline-label">Decline reason
                <select v-model="declineReason">
                  <option v-for="reason in declineReasons" :key="reason">{{ reason }}</option>
                </select>
              </label>
              <div class="action-row">
                <button class="secondary-action" @click="declining = false">Go back</button>
                <button class="decline-action" @click="confirmDecline(selected)">Confirm decline</button>
              </div>
            </template>
            <template v-else>
              <h3>Preparation time</h3>
              <div class="prep-options" role="group" aria-label="Preparation time">
                <button v-for="minutes in preparationOptions" :key="minutes" :aria-pressed="preparation === minutes" @click="preparation = minutes">{{ minutes }} min</button>
              </div>
              <div class="action-row">
                <button class="decline-action" @click="declining = true">Decline order</button>
                <button class="primary-action" :disabled="remaining(selected) === 0" @click="emit('advance', selected, preparation)">Accept order</button>
              </div>
            </template>
          </template>
          <template v-else>
            <div class="instructions">
              <h3>{{ selected.status === 'Preparing' ? 'Preparing order' : selected.status === 'Ready' ? 'Ready for pickup' : 'With rider' }}</h3>
              <p v-if="selected.status === 'Preparing'">Estimated preparation: {{ selected.prep }} min · {{ duration(getPreparationRemaining(selected, now)) }} remaining</p>
              <p v-else-if="selected.status === 'Ready'">Confirm when the rider collects this order.</p>
              <p v-else>{{ selected.riderName || 'Demo rider' }} · Simulated delivery</p>
            </div>
            <div class="action-row">
              <button v-if="selected.ticket && ['Preparing', 'Ready'].includes(selected.status)" class="secondary-action" @click="emit('ticket', selected.id)">View KOT</button>
              <button class="primary-action" @click="emit('advance', selected, preparation)">{{ actionLabel(selected) }}</button>
            </div>
          </template>
        </template>
      </section>
    </div>

    <section v-else class="order-surface history-panel">
      <h2>Order history</h2>
      <div class="history-controls">
        <label><span>Search orders</span><input v-model="search" type="search" placeholder="Order ID, customer or item" /></label>
        <label><span>Status</span><select v-model="historyFilter"><option v-for="filter in historyFilters" :key="filter">{{ filter }}</option></select></label>
        <label><span>Closed date</span><input v-model="historyDate" type="date" /></label>
        <button class="secondary-action" @click="search = ''; historyFilter = 'All'; historyDate = ''">Clear filters</button>
      </div>
      <div class="history-scroll">
        <table>
          <thead><tr><th>Order ID</th><th>Customer / dish</th><th>Closed</th><th>Total</th><th>Status</th><th></th></tr></thead>
          <tbody>
            <tr v-for="order in historyOrders" :key="order.id">
              <td><strong>#QB{{ order.id }}</strong></td>
              <td><div class="queue-dish"><img :src="order.photo" alt="" /><div>{{ order.customerName }}<small>{{ order.dish }}</small></div></div></td>
              <td>{{ dateTime(closedTime(order)) }}</td><td>{{ currency(order.amount) }}</td>
              <td><span class="order-status" :class="statusClass(order.status)">{{ order.status }}</span></td>
              <td><button class="secondary-action" :aria-label="'View order QB' + order.id" @click="emit('review', order)">View</button></td>
            </tr>
            <tr v-if="!historyOrders.length"><td colspan="6" class="no-orders">No orders match your filters.</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </section>
</template>

<style scoped>
.orders-workspace{display:grid;gap:18px;min-width:0}
.workspace-tabs,.order-filters,.action-row,.history-controls{display:flex;gap:8px;flex-wrap:wrap}
.workspace-tabs{border-bottom:1px solid #343434}
.workspace-tabs button{padding:11px 17px;border-radius:8px 8px 0 0;color:#bbb;border-bottom:2px solid transparent}
.workspace-tabs button[aria-pressed="true"]{color:#fff;background:#222;border-bottom-color:#e22b49}
.workspace-tabs span,.order-filters span{font-size:11px;color:#aaa}
.active-layout{display:grid;grid-template-columns:minmax(275px, 0.9fr) minmax(0,1.35fr);gap:18px;align-items:start}
.order-surface{min-width:0;background:#181818;border:1px solid #343434;border-radius:14px;padding:18px}
.order-surface h2{font-size:20px;margin:0 0 14px}.order-surface h3{font-size:14px;margin:0 0 8px}
.order-surface p{margin:0;color:#b1b1b1}.order-surface small{display:block;color:#b1b1b1;font-size:12px}
.order-filters{margin-bottom:14px}
.order-filters button,.prep-options button,.secondary-action{padding:8px 11px;border:1px solid #444;border-radius:7px;background:#232323;color:#ececec}
.order-filters button[aria-pressed="true"],.prep-options button[aria-pressed="true"]{background:#f2f2f2;color:#111;border-color:#f2f2f2}
.order-filters button[aria-pressed="true"] span{color:#555}
.order-list{display:grid;gap:10px}
.queue-order{display:grid!important;justify-items:stretch!important;align-items:stretch!important;gap:10px!important;text-align:left;width:100%;padding:12px;border:1px solid #383838!important;border-radius:10px;background:#1b1b1b!important}
.queue-order:hover{background:#252525!important}.queue-order.selected{border-color:#a43a4f!important;background:#281c20!important}
.queue-top,.queue-bottom,.inspector-header,.items-heading,.order-total{display:flex;align-items:center;justify-content:space-between;gap:10px}
.queue-bottom{font-size:12px;color:#b1b1b1}.queue-bottom strong{color:#f5f5f5;font-size:14px}
.queue-timer{color:#efc46c}
.queue-dish{display:flex;align-items:center;gap:10px;min-width:0}.queue-dish img{width:45px;height:45px;border-radius:8px;object-fit:cover;flex-shrink:0}.queue-dish div{min-width:0;overflow-wrap:anywhere}
.order-status{display:inline-flex;align-items:center;flex-shrink:0;padding:4px 8px;font-size:11px;font-weight:650;border-radius:5px;background:#363636;color:#e1e1e1}
.status-new{background:#edc36f;color:#16120b}.status-preparing{background:#46375b;color:#e1c7ff}.status-ready,.status-completed{background:#23432e;color:#a5e7b5}.status-with-rider{background:#25354b;color:#a8cef5}.status-declined{background:#492a31;color:#f3b2bf}.status-expired{background:#403523;color:#edc36f}
.inspector-header{border-bottom:1px solid #343434;padding-bottom:14px;margin-bottom:14px;align-items:flex-start}
.inspector-header h2{margin:0 0 4px}
.inspector-item{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:12px;align-items:center;padding:9px 0}.inspector-item img{width:52px;height:52px;border-radius:8px;object-fit:cover}
.order-total{border-top:1px solid #343434;padding:14px 0}.order-total strong{font-size:20px}
.instructions,.accept-timer{border:1px solid #393939;border-radius:10px;background:#202020;padding:13px;margin:0 0 15px}
.accept-timer{background:#242016;border-color:#62512e;color:#edc36f}.accept-timer>strong{display:block;font-size:30px;line-height:1.2;font-variant-numeric:tabular-nums;margin:4px 0 8px}
.timer-track{background:#594b32;border-radius:4px;height:5px;margin-bottom:7px;overflow:hidden}.timer-track span{display:block;height:100%;background:#edc36f}
.prep-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:16px}
.action-row{display:flex;gap:10px}.action-row button{flex:1;padding:11px;border-radius:8px;font-weight:650}
.primary-action{background:#f2f2f2!important;color:#111!important}.decline-action{background:#2c2023!important;color:#f7bbc7!important;border:1px solid #78434b!important}
.decline-label,.history-controls label{display:grid;gap:6px;color:#bbb;font-size:12px}.decline-label{margin-bottom:14px}
.history-controls{align-items:end;margin-bottom:16px}.history-controls label:first-child{flex:1;min-width:180px}
.history-controls input,.history-controls select,.decline-label select{border:1px solid #444;border-radius:7px;background:#222;color:#f4f4f4;padding:9px;min-width:0}
.history-scroll{overflow:auto}.history-scroll table{width:100%;border-collapse:collapse;min-width:680px;text-align:left}
.history-scroll th,.history-scroll td{padding:12px 8px;border-bottom:1px solid #343434}.history-scroll th{color:#aaa;font-size:12px;font-weight:500}
.no-orders{padding:28px 8px;text-align:center;color:#b1b1b1}
button{font:inherit;cursor:pointer;color:inherit;min-width:0;background:none;border:0;box-sizing:border-box}
button:disabled{opacity:.5;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media(max-width:1050px){.active-layout{grid-template-columns:minmax(0,1fr)}.order-inspector{display:none}.queue-order.selected{border-color:#383838!important;background:#1b1b1b!important}}
@media(max-width:640px){.order-surface{padding:12px}.workspace-tabs button{flex:1;padding:10px 8px}.history-controls label{flex:1 1 120px}.history-controls label:first-child{flex-basis:100%}.queue-dish img{width:40px;height:40px}}
</style>
