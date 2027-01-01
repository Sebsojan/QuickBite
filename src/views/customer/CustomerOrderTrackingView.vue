<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  useOrdersStore,
  trackingSteps,
  isActiveOrder,
} from '../../stores/orders'
import { mockRestaurants } from '../../data/mockData'
import type { OrderStatus } from '../../types'

const route = useRoute()
const orders = useOrdersStore()

const order = computed(() =>
  orders.getOrderById(String(route.params.id)),
)

const restaurant = computed(() =>
  mockRestaurants.find(
    (item) =>
      item.id === order.value?.items[0]?.menuItem.restaurantId,
  ),
)

const currentStep = computed(() =>
  order.value
    ? trackingSteps.indexOf(order.value.status)
    : -1,
)

const active = computed(() =>
  order.value ? isActiveOrder(order.value.status) : false,
)

const descriptions: Record<OrderStatus, string> = {
  Placed: 'Waiting for the restaurant to accept your order.',
  Confirmed: 'The restaurant has accepted your order.',
  Preparing: 'The kitchen is preparing your food.',
  'Ready for pickup': 'Your food is ready for collection.',
  'Out for Delivery': 'Your order is on its way.',
  Delivered: 'Your order has been delivered. Enjoy your meal!',
  Cancelled: 'This order has been cancelled.',
  Rejected: 'The restaurant could not accept this order.',
}

const statusSymbols: Record<OrderStatus, string> = {
  Placed: '1',
  Confirmed: '2',
  Preparing: '3',
  'Ready for pickup': '4',
  'Out for Delivery': '5',
  Delivered: '✓',
  Cancelled: '×',
  Rejected: '×',
}

function cancelOrder() {
  if (
    order.value &&
    window.confirm('Are you sure you want to cancel this order?')
  ) {
    orders.cancelOrder(order.value.id)
  }
}

function rejectOrder() {
  if (
    order.value &&
    window.confirm('Simulate restaurant rejection?')
  ) {
    orders.rejectDemoOrder(order.value.id)
  }
}
</script>

<template>
  <main class="tracking-page">
    <RouterLink to="/orders" class="back-link">
      ← My orders
    </RouterLink>

    <h1>Order tracking</h1>

    <div v-if="order" class="tracking-layout">
      <div class="tracking-main">
        <section class="tracking-card status-card">
          <div class="status-symbol">
            {{ statusSymbols[order.status] }}
          </div>

          <p class="order-reference">{{ order.id }}</p>
          <h2>{{ order.status }}</h2>

          <p class="status-description" aria-live="polite">
            {{ descriptions[order.status] }}
          </p>

          <span class="demo-badge">
            Simulated delivery
          </span>
        </section>

        <section
          v-if="order.status !== 'Cancelled' &&
            order.status !== 'Rejected'"
          class="tracking-card"
        >
          <h2>Order progress</h2>

          <ol class="timeline">
            <li
              v-for="(step, index) in trackingSteps"
              :key="step"
              :class="{
                completed: index < currentStep,
                current: index === currentStep,
              }"
              :aria-current="
                index === currentStep ? 'step' : undefined
              "
            >
              <div class="timeline-marker">
                {{ index < currentStep ? '✓' : index + 1 }}
              </div>

              <div>
                <strong>{{ step }}</strong>
                <p>{{ descriptions[step] }}</p>
              </div>
            </li>
          </ol>
        </section>

        <section v-if="active" class="tracking-card demo-controls">
          <h2>Delivery simulation</h2>

          <p>
            Demo controls only. Real restaurant and rider
            updates will be connected later.
          </p>

          <div class="button-group">
            <button
              v-if="!order.demoNextUpdateAt"
              class="primary-button"
              @click="orders.startSimulation(order.id)"
            >
              Start delivery demo
            </button>

            <button
              v-else
              class="secondary-button"
              @click="orders.pauseSimulation(order.id)"
            >
              Pause demo
            </button>

            <button
              class="secondary-button"
              @click="orders.advanceOrder(order.id)"
            >
              Next status
            </button>

            <button
              v-if="order.status === 'Placed'"
              class="secondary-button"
              @click="rejectOrder"
            >
              Simulate rejection
            </button>
          </div>

          <p v-if="order.demoNextUpdateAt" class="running">
            Simulation running · Updates every 5 seconds
          </p>
        </section>

        <button
          v-if="['Placed', 'Confirmed'].includes(order.status)"
          class="cancel-button"
          @click="cancelOrder"
        >
          Cancel order
        </button>
      </div>

      <aside class="tracking-main">
        <section class="tracking-card">
          <h2>Restaurant</h2>

          <div v-if="restaurant" class="restaurant-info">
            <img
              :src="restaurant.image"
              :alt="restaurant.name"
            />

            <div>
              <strong>{{ restaurant.name }}</strong>
              <p>{{ restaurant.cuisine }}</p>
            </div>
          </div>
        </section>

        <section class="tracking-card">
          <h2>Delivery address</h2>

          <strong>{{ order.address.fullName }}</strong>

          <p>
            {{ order.address.house }},
            {{ order.address.street }}
          </p>

          <p>
            {{ order.address.city }},
            {{ order.address.state }}
            – {{ order.address.pincode }}
          </p>
        </section>

        <section class="tracking-card">
          <h2>Order summary</h2>

          <div
            v-for="item in order.items"
            :key="item.menuItem.id"
            class="summary-row"
          >
            <span>
              {{ item.menuItem.name }} × {{ item.quantity }}
            </span>

            <strong>
              ₹{{ item.menuItem.price * item.quantity }}
            </strong>
          </div>

          <div class="summary-row">
            <span>Delivery fee</span>
            <span>₹{{ order.deliveryFee }}</span>
          </div>

          <hr />

          <div class="summary-row total">
            <strong>Total</strong>
            <strong>₹{{ order.total }}</strong>
          </div>

          <p>
            Payment:
            {{ order.paymentMethod ?? 'Not recorded' }}
          </p>

          <p
            v-if="['Cancelled', 'Rejected'].includes(order.status)"
          >
            {{
              order.paymentMethod === 'UPI (Demo)' ||
              order.paymentMethod === 'Card (Demo)'
                ? 'Demo payment authorization released.'
                : 'No payment collected in this demo.'
            }}
          </p>
        </section>
      </aside>
    </div>

    <section v-else class="tracking-card">
      <h2>Order not found</h2>

      <RouterLink to="/orders" class="back-link">
        Return to My Orders
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.tracking-page {
  max-width: 1280px;
  margin: auto;
  padding: 30px 24px 60px;
}

.back-link {
  color: #c90035;
  text-decoration: none;
  font-size: 14px;
}

h1 {
  margin: 22px 0;
  font-size: 32px;
}

.tracking-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  align-items: start;
  gap: 24px;
}

.tracking-main {
  display: grid;
  gap: 20px;
}

.tracking-card {
  background: white;
  border: 1px solid #e5e5e5;
  border-radius: 16px;
  padding: 24px;
}

.tracking-card h2 {
  margin: 0 0 18px;
  font-size: 21px;
}

.tracking-card p {
  color: #777;
  font-size: 14px;
  line-height: 1.5;
}

.status-card {
  position: relative;
  background: #fff4f7;
  border-color: #f0c5d1;
}

.status-card h2 {
  font-size: 28px;
  margin-bottom: 8px;
}

.status-symbol {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: #c90035;
  color: white;
  font-size: 25px;
  font-weight: 700;
}

.order-reference {
  overflow-wrap: anywhere;
}

.demo-badge {
  display: inline-block;
  padding: 6px 12px;
  background: white;
  border-radius: 20px;
  color: #c90035;
  font-size: 12px;
}

.timeline {
  list-style: none;
  padding: 0;
  margin: 0;
}

.timeline li {
  position: relative;
  display: flex;
  gap: 18px;
  min-height: 82px;
  color: #999;
}

.timeline li:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 17px;
  top: 36px;
  bottom: 0;
  width: 2px;
  background: #e5e5e5;
}

.timeline li.completed::after {
  background: #36945b;
}

.timeline-marker {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #eee;
  color: #777;
  font-weight: 700;
}

.timeline li.completed {
  color: #278347;
}

.timeline li.completed .timeline-marker {
  background: #e1f4e8;
  color: #278347;
}

.timeline li.current {
  color: #c90035;
}

.timeline li.current .timeline-marker {
  background: #c90035;
  color: white;
}

.timeline li strong {
  display: block;
  margin-top: 7px;
}

.timeline li p {
  margin: 6px 0 18px;
}

.restaurant-info {
  display: flex;
  align-items: center;
  gap: 14px;
}

.restaurant-info img {
  width: 76px;
  height: 76px;
  border-radius: 10px;
  object-fit: cover;
}

.restaurant-info p {
  margin-bottom: 0;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: 16px 0;
  font-size: 14px;
}

.total {
  font-size: 20px;
}

hr {
  border: 0;
  border-top: 1px solid #eee;
}

.button-group {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.primary-button,
.secondary-button,
.cancel-button {
  padding: 12px 18px;
  border: 1px solid #c90035;
  border-radius: 8px;
  background: #c90035;
  color: white;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.secondary-button,
.cancel-button {
  background: white;
  color: #c90035;
}

.running {
  color: #278347 !important;
  font-weight: 600;
}

@media (max-width: 900px) {
  .tracking-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .tracking-page {
    padding: 20px 16px 40px;
  }

  .tracking-card {
    padding: 18px;
  }
}
</style>