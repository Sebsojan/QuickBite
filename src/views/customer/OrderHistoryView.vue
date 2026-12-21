
<script setup lang="ts">
import { useOrdersStore } from '../../stores/orders'

const orders = useOrdersStore()

const trackingSteps = [
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
]

function isStepCompleted(stepIndex: number, status: string) {
  const currentIndex = trackingSteps.indexOf(status)
  return currentIndex !== -1 && stepIndex <= currentIndex
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('en-IN')
}
</script>

<template>
  <main class="history-page">
    <RouterLink to="/" class="back-link">← Continue shopping</RouterLink>

    <h1>My Orders</h1>
    <p class="subtitle">View your previous orders and their current status.</p>

    <section v-if="orders.orders.length === 0" class="empty-state">
      <h2>No orders yet</h2>
      <p>Your orders will appear here after checkout.</p>
      <RouterLink to="/" class="primary-button">Explore Restaurants</RouterLink>
    </section>

    <section v-else class="order-list">
      <article
        v-for="order in orders.orders"
        :key="order.id"
        class="order-card"
      >
        <div class="order-header">
          <div>
            <h2>{{ order.id }}</h2>
            <span>{{ formatDate(order.createdAt) }}</span>
          </div>

          <span class="status">{{ order.status }}</span>
        </div>

        <div
          v-for="item in order.items"
          :key="item.menuItem.id"
          class="order-item"
        >
          <span>{{ item.menuItem.name }} × {{ item.quantity }}</span>
          <strong>₹{{ item.menuItem.price * item.quantity }}</strong>
        </div>

        <div class="order-footer">
          <strong>Total: ₹{{ order.total }}</strong>
          <RouterLink :to="`/order-confirmation/${order.id}`">
            View Details →
          </RouterLink>
        </div>

        <div v-if="order.status !== 'Cancelled'" class="tracking">
          <span
            v-for="(step, index) in trackingSteps"
            :key="step"
            class="tracking-step"
            :class="{
              completed: isStepCompleted(index, order.status)
            }"
          >
            {{ step }}
          </span>
        </div>
      </article>
    </section>
  </main>
</template>

<style scoped>
.history-page {
  max-width: 900px;
  margin: auto;
  padding: 30px 20px;
  color: #252525;
}

.back-link {
  color: #e65b25;
  text-decoration: none;
}

.subtitle {
  color: #777;
}

.order-card,
.empty-state {
  margin-top: 20px;
  padding: 22px;
  border: 1px solid #eee;
  border-radius: 12px;
}

.order-header,
.order-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.order-header h2 {
  margin: 0 0 5px;
}

.order-header span,
.order-item {
  color: #777;
  font-size: 14px;
}

.status {
  padding: 7px 12px;
  border-radius: 20px;
  background: #e3f8e9;
  color: #218838;
  font-size: 13px;
}

.order-item {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid #eee;
}

.order-footer {
  margin-top: 15px;
}

.order-footer a {
  color: #e65b25;
  text-decoration: none;
}

.tracking {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin-top: 22px;
}

.tracking-step {
  padding: 8px 4px;
  border-top: 4px solid #ddd;
  color: #999;
  font-size: 11px;
  text-align: center;
}

.tracking-step.completed {
  border-color: #218838;
  color: #218838;
}

.primary-button {
  display: inline-block;
  padding: 12px 18px;
  margin-top: 12px;
  border-radius: 8px;
  background: #e65b25;
  color: white;
  text-decoration: none;
}

@media (max-width: 550px) {
  .order-header,
  .order-footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .tracking-step {
    font-size: 9px;
  }
}
</style>
