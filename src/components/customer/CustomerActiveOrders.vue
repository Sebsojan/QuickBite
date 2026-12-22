<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  useOrdersStore,
  isActiveOrder,
  trackingSteps,
} from '../../stores/orders'
import { mockRestaurants } from '../../data/mockData'
import type { Order, OrderStatus } from '../../types'

const orders = useOrdersStore()

const activeOrders = computed(() =>
  orders.orders.filter((order) =>
    isActiveOrder(order.status),
  ),
)

const messages: Partial<Record<OrderStatus, string>> = {
  Placed: 'Your order has been placed',
  Confirmed: 'Your order is confirmed',
  Preparing: 'Your food is being prepared',
  'Ready for pickup': 'Your food is ready',
  'Out for Delivery': 'Your food is on the way!',
}

function getRestaurant(order: Order) {
  return mockRestaurants.find(
    (restaurant) =>
      restaurant.id === order.items[0]?.menuItem.restaurantId,
  )
}

function progress(status: OrderStatus) {
  return (
    (trackingSteps.indexOf(status) + 1) /
    trackingSteps.length
  ) * 100
}
</script>

<template>
  <section v-if="activeOrders.length" class="active-orders">
    <div class="section-heading">
      <h2>Active orders ({{ activeOrders.length }})</h2>

      <RouterLink to="/orders">
        View all orders →
      </RouterLink>
    </div>

    <article
      v-for="order in activeOrders"
      :key="order.id"
      class="active-card"
    >
      <div class="active-main">
        <img
          v-if="getRestaurant(order)"
          :src="getRestaurant(order)?.image"
          :alt="getRestaurant(order)?.name"
        />

        <div class="active-info">
          <span class="status-indicator">
            {{ order.status }}
          </span>

          <h3>{{ messages[order.status] }}</h3>

          <p>
            {{ getRestaurant(order)?.name ?? 'Restaurant' }}
            · ₹{{ order.total }}
          </p>
        </div>

        <RouterLink
          class="track-button"
          :to="{
            name: 'customer-order-tracking',
            params: { id: order.id },
          }"
        >
          Track order →
        </RouterLink>
      </div>

      <div class="progress-track">
        <div
          class="progress-fill"
          :style="{ width: `${progress(order.status)}%` }"
        ></div>
      </div>
    </article>
  </section>
</template>

<style scoped>
.active-orders {
  margin-bottom: 28px;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.section-heading h2 {
  margin: 0;
  font-size: 21px;
}

.section-heading a {
  color: #c90035;
  text-decoration: none;
  font-size: 14px;
}

.active-card {
  background: #fff4f7;
  border: 1px solid #efc5d2;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 12px;
}

.active-main {
  display: flex;
  align-items: center;
  gap: 18px;
}

.active-main img {
  width: 80px;
  height: 80px;
  border-radius: 12px;
  object-fit: cover;
}

.active-info {
  flex: 1;
  min-width: 0;
}

.active-info h3 {
  margin: 8px 0;
  font-size: 20px;
}

.active-info p {
  margin: 0;
  color: #777;
  font-size: 14px;
}

.status-indicator {
  font-size: 12px;
  font-weight: 600;
  color: #c90035;
}

.track-button {
  padding: 12px 18px;
  background: #c90035;
  color: white;
  border-radius: 9px;
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
}

.progress-track {
  height: 5px;
  background: #eedde3;
  border-radius: 5px;
  margin-top: 20px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #c90035;
  border-radius: 5px;
  transition: width 0.5s ease;
}

@media (max-width: 600px) {
  .active-main {
    flex-wrap: wrap;
    gap: 12px;
  }

  .active-main img {
    width: 60px;
    height: 60px;
  }

  .active-info h3 {
    font-size: 17px;
  }

  .track-button {
    width: 100%;
    text-align: center;
    box-sizing: border-box;
  }
}
</style>