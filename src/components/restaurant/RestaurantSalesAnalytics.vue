<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import Icon from './DashboardIcon.vue'
import { useRestaurantAnalytics } from '../../composables/useRestaurantAnalytics'

import type {
  AnalyticsPeriod,
  AnalyticsTab,
  AnalyticsMetric,
  AnalyticsComparison,
} from '../../types/restaurantAnalytics'

import './restaurant-analytics.css'

const {
  period,
  activeTab,
  activeMetric,
  customRange,
  ranges,
  isValidRange,
  summary,
  previousSummary,
  comparisons,
  chartData,
  menuPerformance,
  operations,
  hourlyActivity,
  insights,
  hasData,
  setPeriod,
} = useRestaurantAnalytics()

const periods: {
  value: AnalyticsPeriod
  label: string
}[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last7days', label: 'Last 7 days' },
  { value: 'last30days', label: 'Last 30 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'custom', label: 'Custom range' },
]

const tabs: {
  value: AnalyticsTab
  label: string
  icon: string
}[] = [
  { value: 'overview', label: 'Overview', icon: 'grid' },
  { value: 'menu', label: 'Menu Performance', icon: 'menu' },
  { value: 'operations', label: 'Operations', icon: 'settings' },
]

const metrics: {
  value: AnalyticsMetric
  label: string
}[] = [
  { value: 'sales', label: 'Sales' },
  { value: 'orders', label: 'Completed orders' },
  { value: 'averageOrderValue', label: 'Avg. order value' },
]

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const currency = (value: number) =>
  currencyFormatter.format(value)

const number = (value: number) =>
  value.toLocaleString('en-IN')

function duration(value: number | null) {
  return value === null ? 'N/A' : `${value} min`
}

function comparisonText(
  comparison: AnalyticsComparison | undefined,
) {
  if (!comparison || comparison.change === null) {
    return 'No comparable data'
  }

  if (comparison.change === 0) {
    return 'No change'
  }

  return `${comparison.change > 0 ? '+' : ''}${comparison.change}%`
}

const selectedRange = computed(() => {
  if (!ranges.value) return ''

  const start = dateFormatter.format(
    ranges.value.current.start,
  )

  const end = dateFormatter.format(
    ranges.value.current.end - 1,
  )

  return start === end ? start : `${start} - ${end}`
})

const cards = computed(() => {
  if (!summary.value) return []

  const current = summary.value
  const comparison = comparisons.value
  const rateChange =
    current.totalOrders > 0 &&
    (previousSummary.value?.totalOrders ?? 0) > 0
      ? comparison?.completionRateChange
      : undefined

  const averageComparison =
    current.completedOrders > 0 &&
    (previousSummary.value?.completedOrders ?? 0) > 0
      ? comparison?.averageOrderValue
      : undefined

  return [
    {
      label: 'Total sales',
      value: currency(current.totalSales),
      icon: 'chart',
      change: comparisonText(comparison?.sales),
      direction: comparison?.sales.change == null ? 'unchanged' : comparison.sales.direction,
    },
    {
      label: 'Completed orders',
      value: number(current.completedOrders),
      icon: 'bag',
      change: comparisonText(comparison?.completedOrders),
      direction:
        comparison?.completedOrders.change == null ? 'unchanged' : comparison.completedOrders.direction,
    },
    {
      label: 'Average order value',
      value: current.completedOrders > 0 ? currency(current.averageOrderValue) : 'N/A',
      icon: 'menu',
      change: comparisonText(averageComparison),
      direction:
        averageComparison?.change == null ? 'unchanged' : averageComparison.direction,
    },
    {
      label: 'Completion rate',
      value: current.totalOrders > 0 ? `${current.completionRate}%` : 'N/A',
      icon: 'check',
      change:
        rateChange === undefined
          ? 'No comparable data'
          : `${rateChange > 0 ? '+' : ''}${rateChange} pp`,
      direction:
        rateChange === undefined || rateChange === 0
          ? 'unchanged'
          : rateChange > 0 ? 'up' : 'down',
    },
  ]
})

const selectedPoint = ref<number | null>(null)

watch(
  [period, activeMetric, customRange],
  () => { selectedPoint.value = null },
  { deep: true },
)

const chartStep = computed(() => {
  const maximum = Math.max(
    1,
    ...chartData.value.map(point => point.value),
  )

  const roughStep = maximum / 4
  const magnitude =
    Math.pow(10, Math.floor(Math.log10(roughStep)))

  const normalized = roughStep / magnitude

  const multiplier =
    normalized <= 1 ? 1 :
    normalized <= 2 ? 2 :
    normalized <= 2.5 ? 2.5 :
    normalized <= 5 ? 5 : 10

  const step = multiplier * magnitude

  return activeMetric.value === 'orders'
    ? Math.max(1, Math.ceil(step))
    : Math.max(1, step)
})

const chartMaximum = computed(() =>
  chartStep.value * 4,
)

const chartTicks = computed(() =>
  Array.from(
    { length: 5 },
    (_, index) => chartStep.value * (4 - index),
  ),
)

const compactNumber = new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

function formatAxisValue(value: number) {
  const formatted = compactNumber.format(value)

  return activeMetric.value === 'orders'
    ? formatted
    : `₹${formatted}`
}

const chartSelected = computed(() =>
  selectedPoint.value === null
    ? undefined
    : chartData.value[selectedPoint.value],
)

function formatMetric(value: number) {
  return activeMetric.value === 'orders'
    ? number(value)
    : currency(value)
}

const menuSort = ref<'revenue' | 'quantity'>('revenue')

const sortedMenu = computed(() =>
  [...menuPerformance.value].sort((a, b) =>
    menuSort.value === 'revenue'
      ? b.totalRevenue - a.totalRevenue
      : b.quantitySold - a.quantitySold,
  ),
)

const totalMenuQuantity = computed(() =>
  menuPerformance.value.reduce(
    (sum, item) => sum + item.quantitySold,
    0,
  ),
)

const totalMenuRevenue = computed(() =>
  menuPerformance.value.reduce(
    (sum, item) => sum + item.totalRevenue,
    0,
  ),
)

const hourlyMaximum = computed(() =>
  Math.max(1, ...hourlyActivity.value.map(point => point.orders)),
)

const totalIncomingOrders = computed(() =>
  hourlyActivity.value.reduce(
    (sum, point) => sum + point.orders,
    0,
  ),
)

function percentage(value: number, maximum: number) {
  return `${maximum > 0 ? (value / maximum) * 100 : 0}%`
}

function changePeriod(event: Event) {
  setPeriod(
    (event.target as HTMLSelectElement).value as AnalyticsPeriod,
  )
}
</script>

<template>
  <section class="ra-workspace">

    <div class="ra-toolbar">
      <div class="ra-period-info">
        <span>Reporting period</span>
        <strong>{{ selectedRange || 'Select a valid date range' }}</strong>
      </div>

      <select
        class="ra-select"
        :value="period"
        aria-label="Reporting period"
        @change="changePeriod"
      >
        <option
          v-for="option in periods"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </select>
    </div>

    <div v-if="period === 'custom'" class="ra-custom-dates">
      <label>
        Start date
        <input
          v-model="customRange.startDate"
          type="date"
          :max="customRange.endDate || undefined"
        />
      </label>

      <label>
        End date
        <input
          v-model="customRange.endDate"
          type="date"
          :min="customRange.startDate || undefined"
        />
      </label>
    </div>

    <nav class="ra-tabs" aria-label="Analytics sections">
      <button
        v-for="tab in tabs"
        :key="tab.value"
        type="button"
        :aria-pressed="activeTab === tab.value"
        @click="activeTab = tab.value"
      >
        <Icon :name="tab.icon" :size="18" />
        {{ tab.label }}
      </button>
    </nav>

    <div
      v-if="!isValidRange || !summary"
      class="ra-card ra-empty"
      role="alert"
    >
      Select a valid start and end date to view analytics.
    </div>

    <template v-else>

      <!-- Overview -->
      <template v-if="activeTab === 'overview'">

        <div v-if="!hasData" class="ra-notice">
          No finalized orders in this period. Analytics will update
          when orders are completed, declined or expired.
        </div>

        <div class="ra-kpi-grid">
          <article
            v-for="card in cards"
            :key="card.label"
            class="ra-card ra-kpi"
          >
            <div class="ra-kpi-heading">
              <span>{{ card.label }}</span>
              <Icon :name="card.icon" :size="20" />
            </div>

            <strong class="ra-kpi-value">{{ card.value }}</strong>

            <small>
              <span :class="`ra-change-${card.direction}`">
                {{ card.change }}
              </span>
              vs previous period
            </small>
          </article>
        </div>

        <article class="ra-card ra-trend">
          <div class="ra-section-heading">
            <div>
              <h2>Sales performance</h2>
              <small>Completed order activity over time</small>
            </div>

            <div class="ra-metric-buttons">
              <button
                v-for="metric in metrics"
                :key="metric.value"
                type="button"
                :aria-pressed="activeMetric === metric.value"
                @click="activeMetric = metric.value"
              >
                {{ metric.label }}
              </button>
            </div>
          </div>

          <div v-if="summary.completedOrders === 0" class="ra-chart-empty">
            <Icon name="chart" :size="32" />
            <strong>No completed orders yet</strong>
            <p>Complete an order or select another date range to view sales performance.</p>
          </div>

          <div v-if="summary.completedOrders > 0" class="ra-chart-reading" aria-live="polite">
            <template v-if="chartSelected">
              <strong>{{ formatMetric(chartSelected.value) }}</strong>
              <small>{{ chartSelected.label }}</small>
            </template>
            <template v-else>
              <small>Select a bar to view its value.</small>
            </template>
          </div>

          <div v-if="summary.completedOrders > 0" class="ra-chart-scroll">
            <div
              class="ra-chart-layout"
              :style="{
                minWidth: `${Math.max(300, chartData.length * 62 + 70)}px`,
              }"
            >
              <div class="ra-chart-axis">
                <span
                  v-for="tick in chartTicks"
                  :key="tick"
                >
                  {{ formatAxisValue(tick) }}
                </span>
              </div>
              <div class="ra-bars ra-trend-bars">
              <button
                v-for="(point, index) in chartData"
                :key="point.start"
                type="button"
                class="ra-bar-button"
                :aria-pressed="selectedPoint === index"
                :aria-label="`${point.label}: ${formatMetric(point.value)}`"
                :title="`${point.label}: ${formatMetric(point.value)}`"
                @click="selectedPoint = index"
              >
                <span class="ra-bar-track">
                  <span
                    class="ra-bar-fill"
                    :style="{
                      height: percentage(point.value, chartMaximum),
                    }"
                  />
                </span>
                <span class="ra-bar-label">{{ point.label }}</span>
              </button>
              </div>
            </div>
          </div>
        </article>

        <article class="ra-card">
          <h2>Business insights</h2>

          <div class="ra-insights">
            <div
              v-for="insight in insights"
              :key="insight.id"
              class="ra-insight"
              :class="`ra-insight-${insight.type}`"
            >
              <div class="ra-insight-icon">
                <Icon
                  :name="insight.type === 'positive' ? 'check' : insight.type === 'warning' ? 'bell' : 'chart'"
                  :size="20"
                />
              </div>

              <div>
                <strong>{{ insight.title }}</strong>
                <p>{{ insight.description }}</p>
              </div>
            </div>
          </div>
        </article>

      </template>

      <!-- Menu performance -->
      <template v-else-if="activeTab === 'menu'">

        <div class="ra-kpi-grid ra-kpi-grid-two">
          <article class="ra-card ra-kpi">
            <div class="ra-kpi-heading">
              <span>Items sold</span>
              <Icon name="menu" />
            </div>
            <strong class="ra-kpi-value">
              {{ number(totalMenuQuantity) }}
            </strong>
          </article>

          <article class="ra-card ra-kpi">
            <div class="ra-kpi-heading">
              <span>Menu revenue</span>
              <Icon name="chart" />
            </div>
            <strong class="ra-kpi-value">
              {{ currency(totalMenuRevenue) }}
            </strong>
          </article>
        </div>

        <article class="ra-card">
          <div class="ra-section-heading">
            <h2>Menu item performance</h2>

            <select
              v-model="menuSort"
              class="ra-select"
              aria-label="Sort menu performance"
            >
              <option value="revenue">By revenue</option>
              <option value="quantity">By quantity sold</option>
            </select>
          </div>

          <div v-if="!sortedMenu.length" class="ra-empty">
            No completed menu sales in this period.
          </div>

          <div v-else class="ra-menu-list">
            <div
              v-for="(item, index) in sortedMenu"
              :key="item.id"
              class="ra-menu-row"
            >
              <span class="ra-menu-rank">{{ index + 1 }}</span>

              <img
                v-if="item.photo"
                :src="item.photo"
                :alt="item.name"
                loading="lazy"
              />
              <div v-else class="ra-menu-placeholder">
                <Icon name="menu" />
              </div>

              <div class="ra-menu-details">
                <strong>{{ item.name }}</strong>
                <small>
                  {{ item.quantitySold }} sold /
                  {{ item.orderCount }} orders
                </small>

                <div class="ra-progress">
                  <span :style="{ width: `${item.revenueShare}%` }" />
                </div>
              </div>

              <div class="ra-menu-revenue">
                <strong>{{ currency(item.totalRevenue) }}</strong>
                <small>{{ item.revenueShare }}% of revenue</small>
              </div>
            </div>
          </div>
        </article>

      </template>

      <!-- Operations -->
      <template v-else-if="activeTab === 'operations' && operations">

        <div class="ra-kpi-grid">
          <article class="ra-card ra-kpi">
            <div class="ra-kpi-heading">
              <span>Avg. acceptance</span>
              <Icon name="clock" />
            </div>
            <strong class="ra-kpi-value">
              {{ duration(operations.averageAcceptanceMinutes) }}
            </strong>
            <small>{{ operations.acceptanceSampleCount }} samples</small>
          </article>

          <article class="ra-card ra-kpi">
            <div class="ra-kpi-heading">
              <span>Avg. preparation</span>
              <Icon name="pot" />
            </div>
            <strong class="ra-kpi-value">
              {{ duration(operations.averagePreparationMinutes) }}
            </strong>
            <small>{{ operations.preparationSampleCount }} samples</small>
          </article>

          <article class="ra-card ra-kpi">
            <div class="ra-kpi-heading">
              <span>Avg. rider handoff</span>
              <Icon name="ready" />
            </div>
            <strong class="ra-kpi-value">
              {{ duration(operations.averageHandoffMinutes) }}
            </strong>
            <small>{{ operations.handoffSampleCount }} samples</small>
          </article>

          <article class="ra-card ra-kpi">
            <div class="ra-kpi-heading">
              <span>Completion rate</span>
              <Icon name="check" />
            </div>
            <strong class="ra-kpi-value">
              {{ summary.totalOrders > 0 ? operations.completionRate + '%' : 'N/A' }}
            </strong>
            <small>Of finalized orders</small>
          </article>
        </div>

        <article class="ra-card">
          <h2>Order outcomes</h2>

          <div class="ra-outcome-bar">
            <span
              class="ra-completed"
              :style="{
                width: percentage(operations.completedOrders, summary.totalOrders),
              }"
            />
            <span
              class="ra-declined"
              :style="{
                width: percentage(operations.declinedOrders, summary.totalOrders),
              }"
            />
            <span
              class="ra-expired"
              :style="{
                width: percentage(operations.expiredOrders, summary.totalOrders),
              }"
            />
          </div>

          <div class="ra-outcome-legend">
            <span>
              <i class="ra-completed" />
              Completed <strong>{{ operations.completedOrders }}</strong>
            </span>
            <span>
              <i class="ra-declined" />
              Declined <strong>{{ operations.declinedOrders }}</strong>
            </span>
            <span>
              <i class="ra-expired" />
              Expired <strong>{{ operations.expiredOrders }}</strong>
            </span>
          </div>
        </article>

        <article class="ra-card">
          <div class="ra-section-heading">
            <div>
              <h2>Hourly order activity</h2>
              <small>Incoming orders grouped by receipt hour</small>
            </div>
            <strong>{{ totalIncomingOrders }} orders</strong>
          </div>

          <div class="ra-chart-scroll">
            <div class="ra-bars ra-hourly-bars">
              <div
                v-for="point in hourlyActivity"
                :key="point.hour"
                class="ra-bar-button"
                :title="`${point.label}: ${point.orders} orders`"
              >
                <span class="ra-hourly-value">{{ point.orders }}</span>
                <span class="ra-bar-track">
                  <span
                    class="ra-bar-fill"
                    :style="{
                      height: percentage(point.orders, hourlyMaximum),
                    }"
                  />
                </span>
                <span class="ra-bar-label">{{ point.label }}</span>
              </div>
            </div>
          </div>
        </article>

      </template>
    </template>
  </section>
</template>
