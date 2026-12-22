
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useOrdersStore } from '../../stores/orders'
import '../../assets/customer/customer-theme.css'

const route = useRoute()
const orders = useOrdersStore()

const order = computed(() =>
  orders.getOrderById(String(route.params.id)),
)

const formatPrice = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
</script>

<template>
  <main class="confirmation-page qb-customer">
    <section v-if="order" class="confirmation-card">
      <div class="success-icon">✓</div>

      <h1>Order Placed Successfully!</h1>
      <p class="subtitle">Thank you for ordering with QuickBite.</p>

      <div class="order-number">
        <span>Order Number</span>
        <strong>{{ order.id }}</strong>
      </div>

      <div class="status">
        <span>Order Status</span>
        <strong>{{ order.status }}</strong>
      </div>

      <h2>Order Details</h2>

      <div
        v-for="item in order.items"
        :key="item.menuItem.id"
        class="order-item"
      >
        <span>{{ item.menuItem.name }} × {{ item.quantity }}</span>
        <strong>{{ formatPrice(item.menuItem.price * item.quantity) }}</strong>
      </div>

      <hr />

      <div class="total">
        <span>Total (Demo)</span>
        <strong>{{ formatPrice(order.total) }}</strong>
      </div>

      <div class="delivery">
        <h3>Delivery Address</h3>
        <p>{{ order.address.fullName }}</p>
        <p>{{ order.address.house }}, {{ order.address.street }}</p>
        <p>
          {{ order.address.city }}, {{ order.address.state }} -
          {{ order.address.pincode }}
        </p>
        <p>Phone: {{ order.address.phone }}</p>
        <p v-if="order.address.landmark">
          Landmark: {{ order.address.landmark }}
        </p>
      </div>

      <div class="actions">
        <RouterLink to="/orders" class="primary-button">
          View My Orders
        </RouterLink>

        <RouterLink to="/" class="secondary-button">
          Continue Shopping
        </RouterLink>
      </div>
    </section>

    <section v-else class="confirmation-card not-found">
      <h1>Order Not Found</h1>
      <p>This order may not exist in the current demo session.</p>
      <RouterLink to="/" class="primary-button">
        Back to Home
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.confirmation-page {
  min-height: 100vh;
  width: 100%;
  box-sizing: border-box;
  padding: 40px 20px;
  background: #101010;
  color: #ffffff;
}

.confirmation-card {
  max-width: 650px;
  margin: 0 auto;
  padding: 35px;
  box-sizing: border-box;
  background: #1b1b1b;
  border: 1px solid #333333;
  border-radius: 16px;
  text-align: center;
}

.confirmation-card h1,
.confirmation-card h2,
.confirmation-card h3 {
  color: #ffffff !important;
}

.success-icon {
  width: 70px;
  height: 70px;
  margin: 0 auto 20px;
  border-radius: 50%;
  background: #163b25;
  color: #54db83;
  display: grid;
  place-items: center;
  font-size: 38px;
  font-weight: bold;
}

h1 {
  margin-bottom: 8px;
  font-size: 28px;
}

.subtitle {
  color: #bbbbbb !important;
}

.order-number,
.status {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 16px;
  margin-top: 12px;
  border-radius: 9px;
  background: #292020;
  border: 1px solid #493030;
  color: #ffffff;
  text-align: left;
}

.order-number strong,
.status strong {
  color: #ff7777;
  text-align: right;
}

.confirmation-card h2 {
  text-align: left;
  margin-top: 30px;
}

.order-item,
.total {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid #333333;
  color: #eeeeee;
  text-align: left;
}

.order-item strong,
.total strong {
  color: #ffffff;
}

.total {
  font-size: 19px;
  border-bottom: none;
}

.delivery {
  margin-top: 25px;
  padding: 20px;
  background: #252525;
  border: 1px solid #383838;
  border-radius: 10px;
  text-align: left;
}

.delivery h3 {
  margin-top: 0;
  color: #f04444 !important;
}

.delivery p {
  margin: 7px 0;
  color: #dddddd !important;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.primary-button,
.secondary-button {
  flex: 1;
  min-width: 150px;
  padding: 14px;
  border-radius: 9px;
  text-decoration: none;
  font-weight: 700;
  text-align: center;
  box-sizing: border-box;
  transition: background 0.2s ease;
}

.primary-button {
  background: #f04444;
  color: #ffffff !important;
}

.primary-button:hover {
  background: #d83232;
}

.secondary-button {
  background: #292929;
  border: 1px solid #555555;
  color: #ffffff !important;
}

.secondary-button:hover {
  background: #383838;
}

.not-found p {
  color: #cccccc !important;
  margin-bottom: 25px;
}

@media (max-width: 550px) {
  .confirmation-card {
    padding: 22px 16px;
  }

  .actions {
    flex-direction: column;
  }

  .order-number,
  .status {
    flex-direction: column;
  }

  .order-number strong,
  .status strong {
    text-align: left;
  }
}
</style>
