<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Icon from '../../components/admin/AdminIcon.vue'
import { money, type OrderStatus } from './adminDemo'
import { type Order } from './orderDetails'
import { report, reportCsv, localDate, percent, pct, statusColors, riderColors } from './analytics'

const props = defineProps<{ orders: Order[]; decisions: Record<string, string>; range: number }>()
const emit = defineEmits<{ range: [days: number] }>()
const stats = computed(() => report(props.orders, props.decisions, props.range))
const fmt = (v: number) => v.toLocaleString('en-IN')
const mode = ref<'Orders'|'Revenue'>('Orders')
const selected = ref(0)
watch([() => props.range, mode], () => { selected.value = stats.value.daily.length - 1 }, { immediate: true })
const points = computed(() => stats.value.daily.map((d,i) => ({
  ...d, value: mode.value === 'Orders' ? d.count : d.revenue,
  x: i * 600 / Math.max(1,stats.value.daily.length-1),
})))
const max = computed(() => {
  const raw = Math.max(1,...points.value.map(p => p.value))
  const step = mode.value === 'Orders' ? 50 : 25000
  return Math.ceil(raw / (step * 4)) * step * 4
})
const plot = computed(() => points.value.map(p => ({ ...p, y: 180 - p.value / max.value * 180 })))
const path = computed(() => plot.value.map(p => p.x + ',' + p.y).join(' '))
const ticks = computed(() => {
  const size = plot.value.length
  return [...new Set(Array.from({length: 5},(_,i) => Math.round(i*(size-1)/4)))].map(i => plot.value[i]!)
})
const current = computed(() => plot.value[selected.value])
const chartLabel = (v: number) => mode.value === 'Orders' ? fmt(v) : v === 0 ? '₹0' : '₹' + (v / 1000).toLocaleString('en-IN') + 'k'
const chartAmount = (v: number) => mode.value === 'Orders' ? fmt(v) : money(v)
const dateLabel = (d: Date) => d.toLocaleDateString('en-IN',{day:'numeric',month:'short'})
const breakdown = computed(() => Object.entries(stats.value.counts).map(([name,count]) => ({
  name, count, color: statusColors[name as OrderStatus],
})))
const ring = computed(() => {
  let start = 0
  return 'conic-gradient(' + breakdown.value.map(d => {
    const end = start + percent(d.count, stats.value.total)
    const segment = d.color + ' ' + start + '% ' + end + '%'
    start = end
    return segment
  }).join(',') + ')'
})
const riderSegments = computed(() => Object.entries(stats.value.riderCounts).map(([name,count]) => ({
  name, count, color: riderColors[name]!,
})))
const top = computed(() => stats.value.restaurantRanking.slice(0,5))
function inspect(event: PointerEvent) {
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
  selected.value = Math.max(0,Math.min(plot.value.length-1,Math.round((event.clientX-bounds.left)/bounds.width*(plot.value.length-1))))
}
function step(n: number) { selected.value = Math.max(0,Math.min(plot.value.length-1,selected.value+n)) }
function download() {
  const blob = new Blob([reportCsv(stats.value,props.range)],{type:'text/csv;charset=utf-8'})
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'QuickBite-Analytics-' + props.range + 'days-' + localDate(new Date()) + '.csv'
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url),1000)
}
</script>

<template>
  <div class="analytics">
    <div class="report-toolbar">
      <div class="period-label">Reporting period <small>{{ dateLabel(stats.daily[0]!.date) }} – {{ dateLabel(stats.daily.at(-1)!.date) }}</small></div>
      <div class="toolbar-actions">
        <div class="segments" aria-label="Reporting period">
          <button v-for="d in [7,30,90]" :key="d" :aria-pressed="range===d" @click="emit('range',d)">{{ d }} days</button>
        </div>
        <button class="export" @click="download">Export CSV <Icon name="ArrowRight"/></button>
      </div>
    </div>
    <div class="metrics">
      <article><span>Total orders</span><strong>{{ fmt(stats.total) }}</strong><small>Placed in selected period</small></article>
      <article><span>Delivered revenue</span><strong>{{ money(stats.revenue) }}</strong><small>Delivered orders only</small></article>
      <article><span>Avg delivered order value</span><strong>{{ money(Math.round(stats.average)) }}</strong><small>Revenue per delivered order</small></article>
      <article><span>Completion rate</span><strong>{{ stats.completion.toFixed(1) }}%</strong><small>{{ stats.cancellation.toFixed(1) }}% cancellation rate</small></article>
    </div>

    <div class="analytics-grid">
      <section>
        <div class="panel-head">
          <div><h2>Order &amp; revenue trend</h2><small>Daily performance</small></div>
          <div class="segments" aria-label="Trend metric">
            <button v-for="m in (['Orders','Revenue'] as const)" :key="m" :aria-pressed="mode===m" @click="mode=m">{{ m }}</button>
          </div>
        </div>
        <div v-if="current" class="point-readout"><small>{{ dateLabel(current.date) }}</small><strong>{{ chartAmount(current.value) }}</strong></div>
        <div class="plot" role="group" aria-label="Daily trend. Use left and right arrow keys to inspect data."
          tabindex="0" @pointermove="inspect" @pointerdown="inspect" @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)">
          <div v-for="i in [0,1,2,3,4]" :key="i" class="gridline" :style="{ bottom: i*25+'%' }"><span>{{ chartLabel(max*i/4) }}</span></div>
          <svg viewBox="0 0 600 180" preserveAspectRatio="none" role="img" :aria-label="mode + ' daily trend'">
            <defs><linearGradient id="analyticsFill" x2="0" y2="1"><stop stop-color="#f0174a" stop-opacity=".65"/><stop offset="100%" stop-color="#c60936" stop-opacity=".04"/></linearGradient></defs>
            <polygon :points="'0,180 '+path+' 600,180'" fill="url(#analyticsFill)"/>
            <polyline :points="path" fill="none" stroke="#f32156" stroke-width="2.6" vector-effect="non-scaling-stroke"/>
          </svg>
          <div v-if="current" class="marker" :style="{ left: current.x/6+'%', top: current.y/1.8+'%' }"></div>
          <span v-for="p in ticks" :key="p.x" class="tick" :style="{left:p.x/6+'%'}">{{ dateLabel(p.date) }}</span>
        </div>
      </section>

      <section>
        <div class="panel-head"><div><h2>Order status</h2><small>Selected reporting period</small></div></div>
        <div class="donut-layout">
          <div class="donut" :style="{background:stats.total ? ring : '#393940'}" role="img" :aria-label="breakdown.map(b=>b.name+' '+b.count).join(', ')">
            <div><strong>{{ fmt(stats.total) }}</strong><small>Total orders</small></div>
          </div>
          <div class="legend">
            <div v-for="b in breakdown" :key="b.name"><i :style="{background:b.color}"></i><span>{{ b.name }}</span><strong>{{ fmt(b.count) }}</strong><small>{{ pct(b.count,stats.total) }}</small></div>
          </div>
        </div>
      </section>

      <section>
        <div class="panel-head">
          <div><h2>Top restaurants</h2><small>Ranked by delivered orders</small></div>
          <span class="tag">Active {{ stats.restaurantCounts.Active }}</span>
        </div>
        <div class="ranking">
          <div class="rank-row rank-head"><span>Restaurant</span><span>Delivered</span><span>Revenue</span></div>
          <div v-for="(r,i) in top" :key="r.name" class="rank-row">
            <div><strong>{{ i+1 }}. {{ r.name }}</strong><div class="rank-track"><div :style="{width:percent(r.delivered,top[0]!.delivered)+'%'}"></div></div></div>
            <span>{{ fmt(r.delivered) }}</span><span>{{ money(r.revenue) }}</span>
          </div>
          <p v-if="!top.length">No delivered orders in this period.</p>
        </div>
        <div class="snapshot-line"><span>Restaurant registrations · current</span><small>{{ stats.restaurantCounts.Pending }} pending · {{ stats.restaurantCounts.Suspended }} suspended · {{ stats.restaurantCounts.Rejected }} rejected</small></div>
      </section>

      <section>
        <div class="panel-head"><div><h2>Rider availability</h2><small>Current snapshot · {{ stats.totalRiders }} riders</small></div><span class="tag">Active {{ stats.activeRiders }}</span></div>
        <div class="rider-metrics">
          <div v-for="r in riderSegments.slice(0,3)" :key="r.name"><small><i :style="{background:r.color}"></i>{{ r.name }}</small><strong>{{ r.count }}</strong></div>
        </div>
        <div class="stacked-bar" role="img" :aria-label="riderSegments.map(r=>r.name+' '+r.count).join(', ')">
          <span v-for="r in riderSegments" :key="r.name" :style="{width:percent(r.count,stats.totalRiders)+'%',background:r.color}"></span>
        </div>
        <div class="rider-legend">
          <div v-for="r in riderSegments" :key="r.name"><i :style="{background:r.color}"></i><span>{{ r.name }}</span><strong>{{ r.count }}</strong><small>{{ pct(r.count,stats.totalRiders) }}</small></div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped src="./analytics.css"></style>
