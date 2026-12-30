<script setup lang="ts">
import { reactive, ref, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useCartStore } from '../../stores/cart'
import { useOrdersStore } from '../../stores/orders'
import { useAuthStore } from '../../stores/auth'
import { useCustomerAddressesStore } from '../../stores/customerAddresses'
import { mockRestaurants } from '../../data/mockData'
import type { DeliveryAddress, PaymentMethod } from '../../types'

import { api, ApiError, message } from '../rider/localData'
import CustomerVerify from './CustomerVerify.vue'
const verified = ref(false)
const router = useRouter()
const cart = useCartStore()
const orders = useOrdersStore()
const auth = useAuthStore()
const addressStore = useCustomerAddressesStore()

const errorMessage = ref('')
const placingOrder = ref(false)

const paymentMethod = ref<PaymentMethod>('Cash on delivery')

const paymentOptions: {
  value: PaymentMethod
  description: string
}[] = [
  {
    value: 'Cash on delivery',
    description: 'Pay when your order arrives',
  },
]

const address = reactive<DeliveryAddress>({
  fullName: auth.currentUser?.name ?? '',
  phone: '',
  house: '',
  street: '',
  city: '',
  state: 'Kerala',
  pincode: '',
  landmark: '',
})

function useSavedAddress(addressId: string) {
  addressStore.selectAddress(addressId)

  const saved = addressStore.selectedAddress

  if (saved) {
    Object.assign(address, {
      fullName: saved.fullName,
      phone: saved.phone,
      house: saved.house,
      street: saved.street,
      city: saved.city,
      state: saved.state,
      pincode: saved.pincode,
      landmark: saved.landmark ?? '',
    })
  }
}

if (addressStore.selectedAddress) {
  useSavedAddress(addressStore.selectedAddress.id)
}

const restaurant = computed(() =>
  mockRestaurants.find((item) => item.id === cart.items[0]?.menuItem.restaurantId),
)

async function placeOrder() {
  errorMessage.value = ''

  if (!verified.value || placingOrder.value || !cart.items.length) return

  if (
    !address.fullName.trim() ||
    !address.house.trim() ||
    !address.street.trim() ||
    !address.city.trim() ||
    !address.state.trim()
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

  placingOrder.value = true

  try {
    const customer = auth.currentUser
    if (!customer) return
    const items = cart.items.map((o) => ({ id: o.menuItem.id, quantity: o.quantity }))
    const key = 'qb.checkout.' + customer.id
    const signature = JSON.stringify(items)
    const prior = JSON.parse(localStorage.getItem(key) || 'null')
    const nonce = prior?.signature === signature ? prior.nonce : crypto.randomUUID()
    localStorage.setItem(key, JSON.stringify({ signature, nonce }))
    const result = await api<{ id: string }>('customer/checkout', {
      email: customer.email,
      items,
      address,
      nonce,
      total: cart.total,
    })
    const order = orders.createOrder({ ...address }, paymentMethod.value, result.id)

    if (!order) {
      errorMessage.value = 'Unable to place your order.'
      return
    }

    localStorage.removeItem(key)
    await router.push(`/order-confirmation/${order.id}`)
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) verified.value = false
    errorMessage.value = message(e)
  } finally {
    placingOrder.value = false
  }
}
</script>

<template>
  <main class="checkout-page">
    <RouterLink to="/cart" class="back-link"> ← Back to cart </RouterLink>

    <div class="checkout-steps">
      <RouterLink to="/cart">✓ Cart</RouterLink>
      <span>›</span>
      <strong>Checkout</strong>
      <span>›</span>
      <span>Confirmation</span>
    </div>

    <h1>Checkout</h1>

    <div v-if="!cart.items.length" class="empty-message">
      <h2>Your cart is empty</h2>
      <p>Add something delicious before checking out.</p>

      <RouterLink to="/" class="primary-button"> Explore restaurants </RouterLink>
    </div>

    <form v-else class="checkout-layout" @submit.prevent="placeOrder">
      <div class="checkout-main">
        <section class="checkout-card">
          <h2>Delivery address</h2>

          <div v-if="addressStore.addresses.length" class="saved-address-grid">
            <button
              v-for="saved in addressStore.addresses"
              :key="saved.id"
              type="button"
              class="saved-address"
              :class="{
                active: addressStore.selectedAddress?.id === saved.id,
              }"
              :aria-pressed="addressStore.selectedAddress?.id === saved.id"
              @click="useSavedAddress(saved.id)"
            >
              <strong>{{ saved.label }}</strong>
              <span> {{ saved.street }}, {{ saved.city }} </span>

              <small v-if="addressStore.selectedAddress?.id === saved.id"> ✓ Selected </small>
            </button>
          </div>

          <RouterLink :to="{ name: 'customer-profile' }" class="manage-address">
            + Add or manage saved addresses
          </RouterLink>

          <div class="form-grid">
            <label>
              Full name *
              <input v-model="address.fullName" required />
            </label>

            <label>
              Mobile number *
              <input v-model="address.phone" type="tel" maxlength="10" required />
            </label>

            <label>
              House / Flat number *
              <input v-model="address.house" required />
            </label>

            <label>
              Street / Area *
              <input v-model="address.street" required />
            </label>

            <label>
              City *
              <input v-model="address.city" required />
            </label>

            <label>
              State *
              <input v-model="address.state" required />
            </label>

            <label>
              PIN code *
              <input v-model="address.pincode" inputmode="numeric" maxlength="6" required />
            </label>

            <label>
              Landmark (optional)
              <input v-model="address.landmark" />
            </label>
          </div>
        </section>

        <section class="checkout-card">
          <h2>Payment method</h2>

          <label
            v-for="option in paymentOptions"
            :key="option.value"
            class="payment-option"
            :class="{
              active: paymentMethod === option.value,
            }"
          >
            <input v-model="paymentMethod" type="radio" name="payment" :value="option.value" />

            <div>
              <strong>{{ option.value }}</strong>
              <p>{{ option.description }}</p>
            </div>
          </label>

          <CustomerVerify v-if="!verified" @verified="verified = true" />
          <p v-else>Email verified · {{ auth.currentUser?.email }}</p>
        </section>
      </div>

      <aside class="checkout-card summary">
        <h2>Order summary</h2>

        <div v-if="restaurant" class="restaurant-info">
          <img :src="restaurant.image" :alt="restaurant.name" />
          <div>
            <strong>{{ restaurant.name }}</strong>
            <p>{{ restaurant.deliveryTime }}</p>
          </div>
        </div>

        <div v-for="item in cart.items" :key="item.menuItem.id" class="summary-item">
          <span> {{ item.menuItem.name }} × {{ item.quantity }} </span>
          <strong> ₹{{ item.menuItem.price * item.quantity }} </strong>
        </div>

        <hr />

        <div class="summary-row">
          <span>Item subtotal</span>
          <span>₹{{ cart.subtotal }}</span>
        </div>

        <div class="summary-row">
          <span>Delivery fee</span>
          <span>₹{{ cart.deliveryFee }}</span>
        </div>

        <hr />

        <div class="summary-row total">
          <strong>Total</strong>
          <strong>₹{{ cart.total }}</strong>
        </div>

        <p v-if="errorMessage" class="error" role="alert">
          {{ errorMessage }}
        </p>

        <button type="submit" class="primary-button" :disabled="placingOrder || !verified">
          {{ placingOrder ? 'Placing order...' : `Place order · ₹${cart.total}` }}
        </button>
      </aside>
    </form>
  </main>
</template>

<style scoped>
.checkout-page {
  max-width: 1280px;
  margin: auto;
  padding: 30px 24px 60px;
  color: #222;
}

.back-link,
.manage-address {
  color: #c90035;
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
}

.checkout-steps {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  color: #888;
  font-size: 14px;
  margin: 20px 0 30px;
}

.checkout-steps a {
  color: #28864d;
  text-decoration: none;
}

.checkout-steps strong {
  color: #c90035;
}

h1 {
  margin: 0 0 24px;
  font-size: 32px;
}

.checkout-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 370px;
  gap: 24px;
  align-items: start;
}

.checkout-main {
  display: grid;
  gap: 20px;
}

.checkout-card {
  padding: 24px;
  background: #fff;
  border: 1px solid #e6e6e6;
  border-radius: 16px;
}

.checkout-card h2 {
  font-size: 21px;
  margin: 0 0 22px;
}

.saved-address-grid,
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.saved-address {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 7px;
  padding: 16px;
  border: 1px solid #ddd;
  border-radius: 10px;
  background: white;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.saved-address.active,
.payment-option.active {
  border-color: #c90035;
  background: #fff5f8;
}

.saved-address span {
  font-size: 13px;
  color: #666;
  overflow-wrap: anywhere;
}

.saved-address small {
  color: #c90035;
}

.manage-address {
  display: block;
  margin: 18px 0;
}

.form-grid label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
}

.form-grid input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px;
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  font: inherit;
  font-weight: 400;
}

.form-grid input:focus {
  outline: 2px solid #c90035;
  outline-offset: 1px;
}

.payment-option {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  margin-bottom: 12px;
  border: 1px solid #ddd;
  border-radius: 10px;
  cursor: pointer;
}

.payment-option input {
  accent-color: #c90035;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.payment-option p {
  color: #777;
  font-size: 13px;
  margin: 5px 0 0;
}

.summary {
  position: sticky;
  top: 100px;
}

.restaurant-info {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 18px;
  border-bottom: 1px solid #eee;
}

.restaurant-info img {
  width: 70px;
  height: 64px;
  object-fit: cover;
  border-radius: 8px;
}

.restaurant-info p {
  color: #777;
  font-size: 13px;
  margin: 5px 0;
}

.summary-item,
.summary-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 14px;
  margin: 18px 0;
}

hr {
  border: none;
  border-top: 1px solid #eee;
}

.total {
  font-size: 21px;
}

.primary-button {
  display: block;
  box-sizing: border-box;
  width: 100%;
  background: #c90035;
  color: white;
  border: none;
  border-radius: 9px;
  padding: 15px;
  font: inherit;
  font-weight: 700;
  text-decoration: none;
  text-align: center;
  cursor: pointer;
  transition: background 0.2s ease;
}

.primary-button:hover {
  background: #a8002d;
}

.primary-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.demo-note {
  color: #777;
  font-size: 12px;
  line-height: 1.5;
}

.summary .demo-note {
  text-align: center;
  margin-bottom: 0;
}

.error {
  color: #c90035;
  font-size: 14px;
}

.empty-message {
  padding: 50px 20px;
  background: white;
  border: 1px solid #eee;
  border-radius: 16px;
  text-align: center;
}

.empty-message .primary-button {
  max-width: 240px;
  margin: 20px auto 0;
}

@media (max-width: 900px) {
  .checkout-layout {
    grid-template-columns: 1fr;
  }

  .summary {
    position: static;
  }
}

@media (max-width: 600px) {
  .checkout-page {
    padding: 20px 16px 40px;
  }

  .checkout-card {
    padding: 18px;
  }

  .form-grid,
  .saved-address-grid {
    grid-template-columns: 1fr;
  }

  .checkout-steps {
    gap: 8px;
    font-size: 12px;
  }
}
</style>
