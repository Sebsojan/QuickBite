
<script setup lang="ts">
import { useOrdersStore } from '../../stores/orders'
import '../../assets/customer/customer-theme.css'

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

function formatPrice(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
}
</script>

<template>
  <main class="history-page qb-customer">
    <RouterLink to="/" class="back-link">
      ← Continue shopping
    </RouterLink>

    <header class="page-header">
      <h1>My Orders</h1>
      <p class="subtitle">Your food orders, all in one place.</p>
    </header>

    <section v-if="orders.orders.length === 0" class="empty-state">
      <div class="empty-icon">🛍️</div>
      <h2>No orders yet</h2>
      <p>Your orders will appear here after checkout.</p>
      <RouterLink to="/" class="primary-button">
        Explore Restaurants
      </RouterLink>
    </section>

    <section v-else class="order-list">
      <article
        v-for="order in orders.orders"
        :key="order.id"
        class="order-card"
      >
        <div class="order-header">
          <div>
            <span class="order-label">ORDER NUMBER</span>
            <h2>{{ order.id }}</h2>
            <span class="order-date">{{ formatDate(order.createdAt) }}</span>
          </div>

          <span
            class="status"
            :class="{ cancelled: order.status === 'Cancelled' }"
          >
            {{ order.status }}
          </span>
        </div>

        <div class="items-heading">Order Items</div>

        <div
          v-for="item in order.items"
          :key="item.menuItem.id"
          class="order-item"
        >
          <span>{{ item.menuItem.name }} × {{ item.quantity }}</span>
          <strong>{{ formatPrice(item.menuItem.price * item.quantity) }}</strong>
        </div>

        <div class="order-footer">
          <strong>Total: {{ formatPrice(order.total) }}</strong>

          <RouterLink :to="`/order-confirmation/${order.id}`">
            View Details →
          </RouterLink>
        </div>

        <div v-if="order.status !== 'Cancelled'" class="tracking-section">
          <h3>Order Tracking</h3>

          <div class="tracking">
            <div
              v-for="(step, index) in trackingSteps"
              :key="step"
              class="tracking-step"
              :class="{
                completed: isStepCompleted(index, order.status)
              }"
            >
              <div class="step-indicator">
                {{ isStepCompleted(index, order.status) ? '✓' : index + 1 }}
              </div>
              <span>{{ step }}</span>
            </div>
          </div>
        </div>

        <div v-else class="cancelled-message">
          This order has been cancelled.
        </div>
      </article>
    </section>
  </main>
</template>

<style scoped>
.history-page {
  width: 100%;
  min-height: 100vh;
  max-width: none;
  margin: 0;
  padding: 35px max(5%, 20px);
  box-sizing: border-box;
  background: #101010;
  color: #ffffff;
}

.back-link {
  color: #f04444;
  text-decoration: none;
  font-weight: 600;
}

.back-link:hover {
  color: #ff7777;
}

.page-header {
  margin: 25px 0 30px;
}

.page-header h1,
.order-card h2,
.empty-state h2,
.tracking-section h3 {
  color: #ffffff !important;
}

.page-header h1 {
  margin-bottom: 6px;
  font-size: 32px;
}

.subtitle {
  color: #aaaaaa !important;
}

.order-card,
.empty-state {
  margin-top: 20px;
  padding: 24px;
  background: #1b1b1b;
  border: 1px solid #333333;
  border-radius: 14px;
}

.order-header,
.order-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.order-label {
  color: #f04444;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1px;
}

.order-header h2 {
  margin: 6px 0;
  font-size: 19px;
}

.order-date {
  color: #999999;
  font-size: 13px;
}

.status {
  padding: 8px 13px;
  border-radius: 20px;
  background: #302020;
  border: 1px solid #713333;
  color: #ff7777;
  font-size: 13px;
  font-weight: 600;
}

.status.cancelled {
  background: #292929;
  border-color: #555555;
  color: #bbbbbb;
}

.items-heading {
  margin-top: 24px;
  margin-bottom: 8px;
  color: #ffffff;
  font-weight: 700;
}

.order-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid #333333;
  color: #dddddd;
  font-size: 14px;
}

.order-item strong {
  color: #ffffff;
}

.order-footer {
  margin-top: 18px;
  color: #ffffff;
}

.order-footer a {
  color: #f04444;
  text-decoration: none;
  font-weight: 600;
}

.order-footer a:hover {
  color: #ff7777;
}

.tracking-section {
  margin-top: 25px;
  padding-top: 20px;
  border-top: 1px solid #333333;
}

.tracking-section h3 {
  margin-top: 0;
  font-size: 16px;
}

.tracking {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-top: 20px;
}

.tracking-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  color: #888888;
  text-align: center;
  font-size: 12px;
}

.step-indicator {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 2px solid #555555;
  border-radius: 50%;
  background: #252525;
  color: #aaaaaa;
  font-weight: 700;
}

.tracking-step.completed {
  color: #ff7777;
}

.tracking-step.completed .step-indicator {
  background: #f04444;
  border-color: #f04444;
  color: #ffffff;
}

.cancelled-message {
  margin-top: 20px;
  padding: 12px;
  background: #292929;
  border-radius: 8px;
  color: #bbbbbb;
}

.empty-state {
  padding: 65px 20px;
  text-align: center;
}

.empty-icon {
  font-size: 42px;
  margin-bottom: 15px;
}

.empty-state p {
  color: #aaaaaa !important;
}

.primary-button {
  display: inline-block;
  padding: 13px 20px;
  margin-top: 15px;
  border-radius: 9px;
  background: #f04444;
  color: #ffffff !important;
  text-decoration: none;
  font-weight: 700;
}

.primary-button:hover {
  background: #d83232;
}

@media (max-width: 550px) {
  .order-header,
  .order-footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .tracking {
    gap: 5px;
  }

  .tracking-step {
    font-size: 10px;
  }

  .order-card {
    padding: 18px;
  }
}
</style>
