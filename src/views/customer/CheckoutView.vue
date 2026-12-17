<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore } from '../../stores/cart'
import { useOrdersStore } from '../../stores/orders'
import type { DeliveryAddress } from '../../types'

const router = useRouter()
const cart = useCartStore()
const orders = useOrdersStore()

const errorMessage = ref('')

const address = reactive<DeliveryAddress>({
  fullName: '',
  phone: '',
  house: '',
  street: '',
  city: '',
  state: '',
  pincode: '',
  landmark: '',
})

function placeOrder() {
  errorMessage.value = ''

  if (cart.items.length === 0) {
    errorMessage.value = 'Your cart is empty.'
    return
  }

  if (
    !address.fullName.trim() ||
    !address.phone.trim() ||
    !address.house.trim() ||
    !address.street.trim() ||
    !address.city.trim() ||
    !address.state.trim() ||
    !address.pincode.trim()
  ) {
    errorMessage.value = 'Please complete all required delivery details.'
    return
  }

  if (!/^[6-9]\d{9}$/.test(address.phone)) {
    errorMessage.value = 'Enter a valid 10-digit Indian mobile number.'
    return
  }

  if (!/^\d{6}$/.test(address.pincode)) {
    errorMessage.value = 'Enter a valid 6-digit PIN code.'
    return
  }

  const order = orders.createOrder({ ...address })

  if (!order) {
    errorMessage.value = 'Unable to place your order. Please try again.'
    return
  }

  router.push(`/order-confirmation/${order.id}`)
}
</script>

<template>
  <main class="checkout-page">
    <RouterLink to="/cart" class="back-link">← Back to cart</RouterLink>

    <h1>Checkout</h1>
    <p class="subtitle">Enter your delivery details to place your order.</p>

    <div v-if="cart.items.length === 0" class="empty-message">
      Your cart is empty.
      <RouterLink to="/">Browse restaurants</RouterLink>
    </div>

    <div v-else class="checkout-layout">
      <form class="address-form" @submit.prevent="placeOrder">
        <h2>Delivery Address</h2>

        <label>
          Full Name *
          <input v-model="address.fullName" type="text" placeholder="Your full name" />
        </label>

        <label>
          Mobile Number *
          <input v-model="address.phone" type="tel" maxlength="10" placeholder="10-digit mobile number" />
        </label>

        <label>
          House / Flat Number *
          <input v-model="address.house" type="text" placeholder="House or flat number" />
        </label>

        <label>
          Street / Area *
          <input v-model="address.street" type="text" placeholder="Street or area" />
        </label>

        <label>
          City *
          <input v-model="address.city" type="text" placeholder="City" />
        </label>

        <label>
          State *
          <input v-model="address.state" type="text" placeholder="State" />
        </label>

        <label>
          PIN Code *
          <input v-model="address.pincode" type="text" maxlength="6" placeholder="6-digit PIN code" />
        </label>

        <label>
          Landmark (Optional)
          <input v-model="address.landmark" type="text" placeholder="Nearby landmark" />
        </label>

        <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

        <button type="submit" class="place-order-button">
          Place Order · ₹{{ cart.total }}
        </button>
      </form>

      <aside class="summary">
        <h2>Order Summary</h2>

        <div v-for="item in cart.items" :key="item.menuItem.id" class="summary-item">
          <span>{{ item.menuItem.name }} × {{ item.quantity }}</span>
          <strong>₹{{ item.menuItem.price * item.quantity }}</strong>
        </div>

        <hr />

        <div class="summary-row">
          <span>Subtotal</span>
          <span>₹{{ cart.subtotal }}</span>
        </div>

        <div class="summary-row">
          <span>Delivery Fee</span>
          <span>₹{{ cart.deliveryFee }}</span>
        </div>

        <div class="summary-row total">
          <strong>Total</strong>
          <strong>₹{{ cart.total }}</strong>
        </div>

        <p class="mock-note">Sprint 1 demo · Mock order placement</p>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.checkout-page {
  max-width: 1050px;
  margin: auto;
  padding: 30px 20px;
  color: #252525;
}

.back-link {
  color: #e65b25;
  text-decoration: none;
}

h1 {
  margin-bottom: 5px;
}

.subtitle {
  color: #777;
  margin-bottom: 30px;
}

.checkout-layout {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 25px;
  align-items: start;
}

.address-form,
.summary {
  padding: 25px;
  border: 1px solid #eee;
  border-radius: 12px;
}

.address-form h2,
.summary h2 {
  margin-top: 0;
}

.address-form label {
  display: block;
  margin-bottom: 16px;
  font-weight: 600;
  font-size: 14px;
}

.address-form input {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin-top: 7px;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 7px;
  font: inherit;
}

.address-form input:focus {
  outline: 2px solid #e65b25;
  border-color: transparent;
}

.error {
  color: #d22;
  font-size: 14px;
}

.place-order-button {
  width: 100%;
  padding: 14px;
  border: none;
  border-radius: 8px;
  background: #e65b25;
  color: white;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
}

.summary-item,
.summary-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: 17px 0;
}

.summary-item {
  font-size: 14px;
}

.total {
  font-size: 19px;
}

.mock-note {
  color: #777;
  font-size: 12px;
  text-align: center;
}

.empty-message {
  padding: 30px;
  border: 1px solid #eee;
  border-radius: 10px;
}

@media (max-width: 750px) {
  .checkout-layout {
    grid-template-columns: 1fr;
  }
}
</style>
