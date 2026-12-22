
<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore } from '../../stores/cart'
import { useOrdersStore } from '../../stores/orders'
import '../../assets/customer/customer-theme.css'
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
  <main class="checkout-page qb-customer">
    <RouterLink to="/cart" class="back-link">
      ← Back to cart
    </RouterLink>

    <h1>Checkout</h1>
    <p class="subtitle">Almost there! Enter your delivery details.</p>

    <div v-if="cart.items.length === 0" class="empty-message">
      <h2>Your cart is empty</h2>
      <p>Add some delicious food before checking out.</p>
      <RouterLink to="/" class="browse-button">Browse restaurants</RouterLink>
    </div>

    <div v-else class="checkout-layout">
      <form class="address-form" @submit.prevent="placeOrder">
        <h2>Delivery Address</h2>
        <p class="form-description">Where should we deliver your food?</p>

        <label>
          Full Name *
          <input
            v-model="address.fullName"
            type="text"
            placeholder="Your full name"
            autocomplete="name"
          />
        </label>

        <label>
          Mobile Number *
          <input
            v-model="address.phone"
            type="tel"
            maxlength="10"
            placeholder="10-digit mobile number"
            autocomplete="tel"
          />
        </label>

        <label>
          House / Flat Number *
          <input
            v-model="address.house"
            type="text"
            placeholder="House or flat number"
          />
        </label>

        <label>
          Street / Area *
          <input
            v-model="address.street"
            type="text"
            placeholder="Street or area"
          />
        </label>

        <div class="form-row">
          <label>
            City *
            <input
              v-model="address.city"
              type="text"
              placeholder="City"
              autocomplete="address-level2"
            />
          </label>

          <label>
            State *
            <input
              v-model="address.state"
              type="text"
              placeholder="State"
              autocomplete="address-level1"
            />
          </label>
        </div>

        <label>
          PIN Code *
          <input
            v-model="address.pincode"
            type="text"
            maxlength="6"
            placeholder="6-digit PIN code"
            autocomplete="postal-code"
          />
        </label>

        <label>
          Landmark (Optional)
          <input
            v-model="address.landmark"
            type="text"
            placeholder="Nearby landmark"
          />
        </label>

        <p v-if="errorMessage" class="error" role="alert">
          {{ errorMessage }}
        </p>

        <button type="submit" class="place-order-button">
          Place Order · {{ formatPrice(cart.total) }}
        </button>
      </form>

      <aside class="summary">
        <h2>Order Summary</h2>

        <div
          v-for="item in cart.items"
          :key="item.menuItem.id"
          class="summary-item"
        >
          <span>{{ item.menuItem.name }} × {{ item.quantity }}</span>
          <strong>{{ formatPrice(item.menuItem.price * item.quantity) }}</strong>
        </div>

        <hr />

        <div class="summary-row">
          <span>Subtotal</span>
          <span>{{ formatPrice(cart.subtotal) }}</span>
        </div>

        <div class="summary-row">
          <span>Delivery Fee</span>
          <span>{{ formatPrice(cart.deliveryFee) }}</span>
        </div>

        <div class="summary-row total">
          <strong>Total</strong>
          <strong>{{ formatPrice(cart.total) }}</strong>
        </div>

        <p class="mock-note">Sprint 1 demo · Mock order placement</p>
      </aside>
    </div>
  </main>
</template>

<script lang="ts">
export default {
  methods: {
    formatPrice(amount: number) {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
      }).format(amount)
    },
  },
}
</script>

<style scoped>
.checkout-page {
  width: 100%;
  min-height: 100vh;
  max-width: none;
  margin: 0;
  padding: 35px max(5%, 20px);
  box-sizing: border-box;
  background: #101010;
  color: #ffffff;
}

.checkout-page h1,
.checkout-page h2,
.checkout-page label {
  color: #ffffff !important;
}

.checkout-page h1 {
  margin: 25px 0 5px;
  font-size: 32px;
}

.back-link {
  color: #f04444;
  text-decoration: none;
  font-weight: 600;
}

.subtitle {
  color: #cccccc !important;
  margin-bottom: 30px;
}

.checkout-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 25px;
  align-items: start;
}

.address-form,
.summary,
.empty-message {
  padding: 25px;
  background: #1b1b1b;
  border: 1px solid #333333;
  border-radius: 14px;
}

.address-form h2,
.summary h2 {
  margin-top: 0;
  margin-bottom: 10px;
}

.form-description {
  color: #aaaaaa !important;
  margin-bottom: 25px;
}

.address-form label {
  display: block;
  margin-bottom: 18px;
  font-weight: 600;
  font-size: 14px;
}

.address-form input {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin-top: 8px;
  padding: 13px;
  background: #252525;
  color: #ffffff;
  border: 1px solid #444444;
  border-radius: 8px;
  font: inherit;
  font-size: 14px;
}

.address-form input::placeholder {
  color: #888888;
}

.address-form input:focus {
  outline: none;
  border-color: #f04444;
  box-shadow: 0 0 0 3px #f0444420;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
}

.error {
  color: #ff7777 !important;
  background: #3a1717;
  border: 1px solid #713333;
  padding: 12px;
  border-radius: 8px;
  font-size: 14px;
}

.place-order-button,
.browse-button {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 14px;
  border: none;
  border-radius: 9px;
  background: #f04444;
  color: #ffffff !important;
  text-align: center;
  text-decoration: none;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s ease;
}

.place-order-button:hover,
.browse-button:hover {
  background: #d83232;
}

.summary-item,
.summary-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: 18px 0;
  color: #eeeeee;
  font-size: 14px;
}

.summary-item strong,
.summary-row strong {
  color: #ffffff;
}

.summary hr {
  border: none;
  border-top: 1px solid #444444;
}

.total {
  font-size: 19px;
}

.mock-note {
  color: #999999 !important;
  font-size: 12px;
  text-align: center;
  margin-top: 25px;
}

.empty-message {
  margin-top: 30px;
  text-align: center;
}

.empty-message p {
  color: #cccccc !important;
}

.browse-button {
  width: auto;
  display: inline-block;
  margin-top: 15px;
}

@media (max-width: 750px) {
  .checkout-layout {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
