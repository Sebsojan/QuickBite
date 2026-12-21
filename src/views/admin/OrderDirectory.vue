<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import Icon from '../../components/admin/AdminIcon.vue'
import { money, type OrderStatus } from './adminDemo'
import { canCancel, orderDetails, type Order, type Cancellations } from './orderDetails'
const props = defineProps<{
  orders: Order[]
  cancellations: Cancellations
  range: number
  focusId: string
}>()
const emit = defineEmits<{ cancel: [id: string, reason: string]; range: [days: number] }>()
const search = ref('')
const filter = ref('All')
const start = ref(0)
const selectedId = ref('')
const panel = ref<HTMLElement>()
const list = ref<HTMLElement>()
const dialog = ref<HTMLDialogElement>()
const reason = ref('')
const statuses = ['All', 'Pending', 'Preparing', 'On the way', 'Delivered', 'Cancelled']
const mobile = () => window.matchMedia('(max-width: 900px)').matches
const dated = computed(() => props.orders.filter(o => o.daysAgo < props.range))
const matches = computed(() => {
  const q = search.value.trim().replace(/^#/, '').toLowerCase()
  return dated.value.filter(o => [o.id, o.customer, o.restaurant].join(' ').toLowerCase().includes(q))
})
const counts = computed(() => Object.fromEntries(statuses.map(s => [s, matches.value.filter(o => s === 'All' || o.status === s).length])))
const results = computed(() => matches.value.filter(o => filter.value === 'All' || o.status === filter.value))
const rows = computed(() => results.value.slice(start.value, start.value + 7))
const current = computed(() => props.orders.find(o => o.id === selectedId.value))
const detail = computed(() => current.value ? orderDetails(
  current.value, current.value.status, props.cancellations[current.value.id],
) : undefined)
const statusClass = (s: OrderStatus) => s.toLowerCase().replaceAll(' ', '-')
function select(id: string) {
  selectedId.value = id
  if (mobile()) nextTick(() => panel.value?.scrollIntoView({ block: 'start' }))
}
function close() {
  selectedId.value = ''
  if (mobile()) list.value?.scrollIntoView({ block: 'start' })
}
function resetSelection() {
  start.value = 0
  selectedId.value = mobile() ? '' : rows.value[0]?.id ?? ''
}
watch([search, filter, () => props.range], resetSelection)
if (props.focusId) {
  const index = results.value.findIndex(o => o.id === props.focusId)
  if (index >= 0) { start.value = Math.floor(index / 7) * 7; select(props.focusId) }
  else resetSelection()
} else resetSelection()
function move(n: number) {
  start.value += n * 7
  selectedId.value = mobile() ? '' : rows.value[0]?.id ?? ''
}
function changeRange(e: Event) {
  emit('range', Number((e.target as HTMLSelectElement).value))
}
function confirmCancel() {
  if (!current.value || !canCancel(current.value.status) || !reason.value.trim()) return
  const id = current.value.id
  emit('cancel', id, reason.value.trim())
  dialog.value?.close()
  filter.value = 'All'
  nextTick(() => {
    start.value = Math.max(0, Math.floor(results.value.findIndex(o => o.id === id) / 7) * 7)
    selectedId.value = id
  })
}
function promptCancel() {
  reason.value = ''
  dialog.value?.showModal()
}
</script>

<template>
  <div class="directory order-directory" :class="{ wide: !current }">
    <section ref="list">
      <div class="order-toolbar">
        <div class="search">
          <Icon name="Search" />
          <input v-model="search" type="search" aria-label="Search orders" placeholder="Search order ID, customer or restaurant" />
        </div>
        <select :value="range" aria-label="Order date filter" @change="changeRange">
          <option :value="1">Today</option>
          <option :value="7">Last 7 days</option>
          <option :value="30">Last 30 days</option>
          <option :value="90">Last 90 days</option>
        </select>
      </div>
      <div class="filters">
        <button v-for="s in statuses" :key="s" :aria-pressed="filter === s" @click="filter = s">
          {{ s }} {{ counts[s] }}
        </button>
      </div>
      <div class="records">
        <div class="row headings order-row">
          <span>Order ID</span><span>Customer / Restaurant</span><span>Amount</span><span>Status</span>
        </div>
        <button v-for="o in rows" :key="o.id" class="row order-row" :aria-current="selectedId === o.id" @click="select(o.id)">
          <span class="order-id">#{{ o.id }}<small>{{ o.time }}</small></span>
          <span class="customer">{{ o.customer }}<small>{{ o.restaurant }}</small></span>
          <span class="amount">{{ money(o.amount) }}</span>
          <span class="badge" :class="statusClass(o.status)">{{ o.status }}</span>
        </button>
        <p v-if="!rows.length">No matching orders. Try another search, date or status.</p>
      </div>
      <footer v-if="results.length">
        <span>{{ start + 1 }}–{{ start + rows.length }} of {{ results.length.toLocaleString('en-IN') }}</span>
        <button aria-label="Previous page" :disabled="start === 0" @click="move(-1)"><Icon name="ChevronLeft" /></button>
        <button aria-label="Next page" :disabled="start + 7 >= results.length" @click="move(1)"><Icon name="ChevronRight" /></button>
      </footer>
    </section>

    <section v-if="current && detail" ref="panel" class="order-detail">
      <div class="between">
        <h2>Order details</h2>
        <button class="close" aria-label="Close details" @click="close"><Icon name="X" /></button>
      </div>
      <div class="between order-heading">
        <h2>#{{ current.id }}</h2>
        <span class="badge" :class="statusClass(current.status)">{{ current.status }}</span>
      </div>
      <div class="info-grid">
        <div><small>Customer</small><strong>{{ current.customer }}</strong></div>
        <div><small>Restaurant</small><strong>{{ current.restaurant }}</strong></div>
        <div><small>Rider</small><strong>{{ detail.rider }}</strong></div>
        <div><small>Placed at</small><strong>{{ current.time }}</strong></div>
      </div>
      <div class="order-breakdown">
        <div class="items">
          <h3>Items</h3>
          <div v-for="item in detail.items" :key="item.name" class="item-line">
            <span>{{ item.name }}</span><small>×{{ item.quantity }}</small><strong>{{ money(item.amount) }}</strong>
          </div>
          <div class="total-line"><span>Delivery fee</span><span>{{ money(detail.delivery) }}</span></div>
          <div class="total-line total"><strong>Total</strong><strong>{{ money(current.amount) }}</strong></div>
          <div class="payment"><small>Payment · {{ detail.method }}</small><strong>{{ detail.payment }}</strong></div>
        </div>
        <div class="tracking">
          <h3>Order timeline</h3>
          <ol>
            <li v-for="step in detail.timeline" :key="step.label" :class="step.state">
              <i>{{ step.state === 'complete' ? '✓' : step.state === 'cancelled' ? '×' : '' }}</i>
              <div><strong>{{ step.label }}</strong><small>{{ step.text }}</small></div>
            </li>
          </ol>
        </div>
      </div>
      <div v-if="current.status === 'Cancelled'" class="reason">
        <strong>Cancellation reason</strong>
        <p>{{ cancellations[current.id]?.reason || 'Demo order cancelled before fulfilment' }}</p>
      </div>
      <div v-if="canCancel(current.status)" class="actions">
        <button class="cancel-order" @click="promptCancel">Cancel order</button>
      </div>
      <small v-else-if="current.status === 'On the way'">Cancellation is unavailable after pickup.</small>
    </section>

    <dialog ref="dialog" aria-labelledby="order-cancel-heading">
      <div class="between">
        <h2 id="order-cancel-heading">Cancel order #{{ current?.id }}?</h2>
        <button class="close" aria-label="Close dialog" @click="dialog?.close()"><Icon name="X" /></button>
      </div>
      <p>The order will be marked cancelled. No real payment or refund will be processed.</p>
      <form @submit.prevent="confirmCancel">
        <label>Reason (required)<textarea v-model="reason" maxlength="300" rows="3" required /></label>
        <div class="actions">
          <button type="button" @click="dialog?.close()">Keep order</button>
          <button class="primary" :disabled="!reason.trim()">Confirm cancellation</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<style scoped src="./directory.css"></style>
<style scoped src="./orderDirectory.css"></style>
