<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useOrdersStore } from '../../stores/orders'

const route = useRoute()
const orders = useOrdersStore()

const order = computed(() =>
  orders.getOrderById(String(route.params.id)),
)
</script>

<template>
  <main class="confirmation-page">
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

      <div v-for="item in order.items" :key="item.menuItem.id" class="order-item">
        <span>{{ item.menuItem.name }} × {{ item.quantity }}</span>
        <strong>₹{{ item.menuItem.price * item.quantity }}</strong>
      </div>

      <hr />

      <div class="total">
        <span>Order total</span>
        <strong>₹{{ order.total }}</strong>
      </div>
      <div class="status">
  <span>Payment method</span>

  <strong>
    {{ order.paymentMethod ?? 'Not recorded' }}
  </strong>
</div>

<div v-if="order.paymentMethod" class="status">
  <span>Payment status</span>

  <strong>
    {{
      order.paymentMethod === 'Cash on delivery'
        ? 'Pay on delivery'
        : 'Simulated payment authorized'
    }}
  </strong>
</div>

      <div class="delivery">
        <h3>Delivery Address</h3>
        <p>{{ order.address.fullName }}</p>
        <p>{{ order.address.house }}, {{ order.address.street }}</p>
        <p>{{ order.address.city }}, {{ order.address.state }} - {{ order.address.pincode }}</p>
        <p>Phone: {{ order.address.phone }}</p>
      </div>

      <div class="actions">
        <RouterLink
  :to="{
    name: 'customer-order-tracking',
    params: { id: order.id },
  }"
  class="primary-button"
>
  Track order
</RouterLink>
        <RouterLink to="/" class="secondary-button">Continue Shopping</RouterLink>
      </div>
    </section>

    <section v-else class="confirmation-card">
      <h1>Order Not Found</h1>
      <p>This order may not exist in the current demo session.</p>
      <RouterLink to="/" class="primary-button">Back to Home</RouterLink>
    </section>
  </main>
</template>

<style scoped>
.confirmation-page {
  max-width: 650px;
  margin: 40px auto;
  padding: 20px;
  color: #252525;
}

.confirmation-card {
  padding: 30px;
  border: 1px solid #eee;
  border-radius: 14px;
  text-align: center;
}

.success-icon {
  width: 65px;
  height: 65px;
  margin: auto;
  border-radius: 50%;
  background: #e3f8e9;
  color: #218838;
  display: grid;
  place-items: center;
  font-size: 35px;
  font-weight: bold;
}

h1 {
  margin-bottom: 8px;
}

.subtitle {
  color: #777;
}

.order-number,
.status {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 15px;
  margin-top: 12px;
  border-radius: 8px;
  background: #fff0f4;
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
  padding: 12px 0;
  border-bottom: 1px solid #eee;
}

.total {
  font-size: 19px;
}

.delivery {
  margin-top: 25px;
  padding: 18px;
  background: #f8f8f8;
  border-radius: 8px;
  text-align: left;
}

.delivery p {
  margin: 6px 0;
  color: #666;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 25px;
}

.primary-button,
.secondary-button {
  flex: 1;
  padding: 13px;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 600;
}

.primary-button {
  background: #c90035;
  color: white;
}

.secondary-button {
  border: 1px solid #ddd;
  color: #333;
}
</style>
