<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useCartStore } from '../../stores/cart'
import {
  useOrdersStore,
  isActiveOrder,
  trackingSteps,
} from '../../stores/orders'
import { mockRestaurants } from '../../data/mockData'
import type { Order } from '../../types'

const orders = useOrdersStore()
const cart = useCartStore()
const router = useRouter()
const reorderError = ref('')

const selectedTab = ref('All')

const activeOrders = computed(() =>
  orders.orders.filter((order) =>
    isActiveOrder(order.status),
  ),
)

const pastOrders = computed(() =>
  orders.orders.filter((order) =>
    !isActiveOrder(order.status),
  ),
)

const filteredOrders = computed(() => {
  if (selectedTab.value === 'Active') {
    return activeOrders.value
  }

  if (selectedTab.value === 'Past') {
    return pastOrders.value
  }

  return [...activeOrders.value, ...pastOrders.value]
})

const tabs = computed(() => [
  { name: 'All', count: orders.orders.length },
  { name: 'Active', count: activeOrders.value.length },
  { name: 'Past', count: pastOrders.value.length },
])

function restaurantFor(order: Order) {
  return mockRestaurants.find(
    (restaurant) =>
      restaurant.id === order.items[0]?.menuItem.restaurantId,
  )
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('en-IN')
}

function progress(order: Order) {
  const index = trackingSteps.indexOf(order.status)

  return Math.max(0, (index + 1) / trackingSteps.length * 100)
}
function reorder(order: Order) {
  reorderError.value = ''

  if (
    cart.itemCount > 0 &&
    !window.confirm(
      'Replace your current cart with this order?',
    )
  ) {
    return
  }

  const success = cart.reorderItems(order.items)

  if (!success) {
    reorderError.value =
      'Some items are no longer available. Please explore the current menu.'
    return
  }

  router.push({ name: 'customer-cart' })
}
</script>

<template>
  <main class="history-page">
    <RouterLink to="/" class="back-link">
      ← Continue shopping
    </RouterLink>

    <h1>My orders</h1>

    <p class="subtitle">
      Track active orders and view your order history.
    </p>
    <p v-if="reorderError" class="reorder-error" role="alert">
  {{ reorderError }}
</p>

    <div class="order-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.name"
        :class="{ active: selectedTab === tab.name }"
        :aria-pressed="selectedTab === tab.name"
        @click="selectedTab = tab.name"
      >
        {{ tab.name }} ({{ tab.count }})
      </button>
    </div>

    <section v-if="!filteredOrders.length" class="empty-state">
      <h2>
        {{
          selectedTab === 'Active'
            ? 'No active orders'
            : selectedTab === 'Past'
              ? 'No past orders'
              : 'No orders yet'
        }}
      </h2>

      <p>Your orders will appear here.</p>


      <RouterLink to="/" class="primary-button">
        Explore restaurants

      </RouterLink>

    </section>

    <section v-else class="order-list">
      <article
        v-for="order in filteredOrders"
        :key="order.id"
        class="order-card"
      >
        <div class="order-header">
          <img
            v-if="restaurantFor(order)"
            :src="restaurantFor(order)?.image"
            :alt="restaurantFor(order)?.name"
          />

          <div class="order-info">
            <h2>
              {{ restaurantFor(order)?.name ?? 'Restaurant' }}
            </h2>

            <p>{{ order.id }}</p>
            <p>{{ formatDate(order.createdAt) }}</p>
          </div>

          <span
            class="order-status"
            :class="{
              delivered: order.status === 'Delivered',
              failed: ['Cancelled', 'Rejected'].includes(order.status),
            }"
          >
            {{ order.status }}
          </span>
        </div>

        <div class="order-items">
          <div
            v-for="item in order.items"
            :key="item.menuItem.id"
            class="order-item"
          >
            <span>
              {{ item.menuItem.name }} × {{ item.quantity }}
            </span>

            <strong>
              ₹{{ item.menuItem.price * item.quantity }}
            </strong>
          </div>
        </div>

        <div
          v-if="isActiveOrder(order.status)"
          class="progress-track"
        >
          <div
            class="progress-fill"
            :style="{ width: `${progress(order)}%` }"
          ></div>
        </div>

        <div class="order-footer">
  <div>
    <strong>Total: ₹{{ order.total }}</strong>
    <p>{{ order.paymentMethod ?? 'Payment not recorded' }}</p>
  </div>

  <button
    v-if="order.status === 'Delivered'"
    type="button"
    class="reorder-button"
    @click="reorder(order)"
  >
    Order again
  </button>

  <RouterLink
    class="primary-button"
    :to="{
      name: 'customer-order-tracking',
      params: { id: order.id },
    }"
  >
    {{
      isActiveOrder(order.status)
        ? 'Track order →'
        : 'View details →'
    }}
  </RouterLink>
</div>
      </article>
    </section>
  </main>
</template>

<style scoped>
.history-page {
  max-width: 1150px;
  margin: auto;
  padding: 30px 24px 60px;
}

.back-link {
  color: #c90035;
  text-decoration: none;
  font-size: 14px;
}

h1 {
  font-size: 32px;
  margin: 22px 0 8px;
}

.subtitle {
  color: #777;
}

.order-tabs {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin: 25px 0;
}

.order-tabs button {
  padding: 10px 20px;
  border: 1px solid #ddd;
  border-radius: 24px;
  background: white;
  font: inherit;
  cursor: pointer;
}

.order-tabs button.active {
  background: #c90035;
  color: white;
  border-color: #c90035;
}

.order-list {
  display: grid;
  gap: 18px;
}

.order-card,
.empty-state {
  background: white;
  padding: 24px;
  border: 1px solid #e5e5e5;
  border-radius: 16px;
}

.order-header {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.order-header img {
  width: 80px;
  height: 80px;
  object-fit: cover;
  border-radius: 10px;
}

.order-info {
  flex: 1;
  min-width: 0;
}

.order-info h2 {
  margin: 0 0 7px;
  font-size: 21px;
}

.order-info p,
.order-footer p {
  margin: 5px 0;
  color: #777;
  font-size: 12px;
  overflow-wrap: anywhere;
}

.order-status {
  padding: 7px 12px;
  border-radius: 20px;
  background: #fff0d9;
  color: #946200;
  font-size: 12px;
  font-weight: 600;
}

.order-status.delivered {
  background: #e5f6eb;
  color: #278347;
}

.order-status.failed {
  background: #fce8ed;
  color: #c90035;
}

.order-items {
  margin-top: 20px;
}

.order-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #eee;
  font-size: 14px;
}

.progress-track {
  height: 5px;
  border-radius: 10px;
  background: #eee;
  margin-top: 20px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #c90035;
  border-radius: 10px;
  transition: width 0.5s ease;
}

.order-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 20px;
}

.primary-button {
  display: inline-block;
  padding: 11px 18px;
  background: #c90035;
  color: white;
  border-radius: 8px;
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
}

.primary-button:hover {
  background: #a8002d;
}

.empty-state {
  text-align: center;
  padding: 50px 20px;
}

.empty-state p {
  color: #777;
}

@media (max-width: 600px) {
  .history-page {
    padding: 24px 16px;
  }

  .order-card {
    padding: 16px;
  }

  .order-header {
    flex-wrap: wrap;
  }

  .order-header img {
    width: 60px;
    height: 60px;
  }

  .order-info h2 {
    font-size: 17px;
  }

  .order-footer {
    flex-wrap: wrap;
  }
}
.reorder-button {
  margin-left: auto;
  border: 1px solid #c90035;
  background: white;
  color: #c90035;
  padding: 11px 18px;
  border-radius: 8px;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.reorder-button:hover {
  background: #fff0f4;
}

.reorder-error {
  padding: 14px;
  background: #fff0f4;
  color: #c90035;
  border-radius: 8px;
  font-size: 14px;
}
</style>