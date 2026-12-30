<script setup lang="ts">
import DashboardIcon from '../components/restaurant/DashboardIcon.vue'
import {
  useCustomerDiscoveryStore,
  deliveryAreas,
} from '../stores/customerDiscovery'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useCustomerAddressesStore } from '../stores/customerAddresses'
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import QuickBiteLogo from '../components/common/QuickBiteLogo.vue'
import { useCartStore } from '../stores/cart'
import { useOrdersStore } from '../stores/orders'
import CustomerCartConflict from '../components/customer/CustomerCartConflict.vue'
import CustomerOrderNotifications from '../components/customer/CustomerOrderNotifications.vue'
const cart = useCartStore()
const orders = useOrdersStore()
let orderTimer: number | undefined
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const addressStore = useCustomerAddressesStore()
const discovery = useCustomerDiscoveryStore()
const accountMenu = ref<HTMLDetailsElement | null>(null)

function closeAccountMenu() {
  if (accountMenu.value) {
    accountMenu.value.open = false
  }
}

function handleOutsideClick(event: PointerEvent) {
  if (
    accountMenu.value &&
    event.target instanceof Node &&
    !accountMenu.value.contains(event.target)
  ) {
    closeAccountMenu()
  }
}

watch(() => route.fullPath, closeAccountMenu)

onMounted(() => {
  document.addEventListener('pointerdown', handleOutsideClick)

  void orders.syncOrders().catch(()=>{})

  orderTimer = window.setInterval(() => {
    void orders.syncOrders().catch(()=>{})
  }, 10000)
})

onUnmounted(() => {
  document.removeEventListener('pointerdown', handleOutsideClick)

  if (orderTimer !== undefined) {
    window.clearInterval(orderTimer)
  }
})


async function signOut() {
  auth.logout()
  cart.clearCart()

  await router.replace({
    name: 'customer-menu',
  })
}

const showCartBar = computed(() =>
  cart.itemCount > 0 &&
  (
    route.name === 'customer-menu' ||
    route.name === 'customer-restaurant-details'
  ),
)
</script>

<template>
  <div
  class="customer-layout"
  :class="{ 'with-cart-bar': showCartBar }"
>
    <header class="customer-header">
      <div class="header-container">
        <RouterLink
          :to="{ name: 'customer-menu' }"
          class="brand"
        >
          <QuickBiteLogo theme="light" />
        </RouterLink>
        <RouterLink
  v-if="auth.isAuthenticated"
  :to="{ name: 'customer-profile' }"
  class="header-location"
>
  <span class="location-icon">⌖</span>

  <span class="location-text">
    <small>Deliver to</small>

    <strong>
      {{
        addressStore.selectedAddress
          ? `${addressStore.selectedAddress.label}, ${addressStore.selectedAddress.city}`
          : 'Set delivery address'
      }}
    </strong>
  </span>

  <span class="location-arrow">⌄</span>
</RouterLink>

<label v-else class="header-location guest-location">
  <span class="location-icon">⌖</span>

  <span class="location-text">
    <small>Browse in</small>

    <select v-model="discovery.area" aria-label="Browse area">
      <option
        v-for="area in deliveryAreas"
        :key="area"
        :value="area"
      >
        {{ area }}
      </option>
    </select>
  </span>
</label>

        <nav class="customer-navigation desktop-customer-nav">
          <RouterLink :to="{ name: 'customer-menu' }">
            Explore
          </RouterLink>

          <RouterLink :to="{ name: 'customer-orders' }">
            My Orders
          </RouterLink>

          <RouterLink
            :to="{ name: 'customer-cart' }"
            class="cart-link"
          >
            Cart
           <span class="cart-count" aria-live="polite">
  <span :key="cart.itemCount" class="cart-count-value">
    {{ cart.itemCount }}
  </span>
</span>
          </RouterLink>
          <RouterLink
  v-if="!auth.isAuthenticated"
  :to="{ name: 'customer-login' }"
  class="sign-in-link"
>
  Sign in
</RouterLink>

<details
  v-else
  ref="accountMenu"
  class="customer-account"
  @keydown.esc="closeAccountMenu"
>
  <summary class="account-trigger">
    <span class="account-avatar">
      {{ auth.currentUser?.name.charAt(0).toUpperCase() }}
    </span>

    <span class="account-name">
      {{ auth.currentUser?.name }}
    </span>

    <span class="account-chevron"></span>
  </summary>

  <div class="account-dropdown">
    <div class="account-dropdown-header">
      <strong>{{ auth.currentUser?.name }}</strong>
      <span>{{ auth.currentUser?.email }}</span>
    </div>

    <RouterLink
      :to="{ name: 'customer-profile' }"
      @click="closeAccountMenu"
    >
      My profile
    </RouterLink>

    <RouterLink
      :to="{ name: 'customer-orders' }"
      @click="closeAccountMenu"
    >
      My orders
    </RouterLink>
    <RouterLink
  :to="{ name: 'customer-favourites' }"
  @click="closeAccountMenu"
>
  My favourites
</RouterLink>

    <button
      type="button"
      class="account-signout"
      @click="signOut"
    >
      Sign out
    </button>
  </div>
</details>
        </nav>

      </div>
    </header>

    <div class="customer-content">
      <RouterView />
    </div>

    <footer class="customer-footer">
      <QuickBiteLogo theme="light" />
      <p>© {{ new Date().getFullYear() }} QuickBite</p>
    </footer>
    <nav class="mobile-navigation" aria-label="Mobile navigation">
  <RouterLink
    :to="{ name: 'customer-menu' }"
    :class="{
      active: route.name === 'customer-menu' ||
        route.name === 'customer-restaurant-details',
    }"
  >
    <DashboardIcon name="grid" :size="23" />
    <span>Explore</span>
  </RouterLink>

  <RouterLink
    :to="{ name: 'customer-orders' }"
    :class="{
      active: route.name === 'customer-orders' ||
        route.name === 'customer-order-tracking',
    }"
  >
    <DashboardIcon name="clock" :size="23" />
    <span>Orders</span>
  </RouterLink>

  <RouterLink
    :to="{ name: 'customer-cart' }"
    :class="{
      active: route.name === 'customer-cart' ||
        route.name === 'customer-checkout',
    }"
  >
    <div class="mobile-cart-icon">
      <DashboardIcon name="bag" :size="23" />

      <span
        v-if="cart.itemCount"
        class="mobile-cart-count"
      >
        {{ cart.itemCount }}
      </span>
    </div>

    <span>Cart</span>
  </RouterLink>

  <RouterLink
    :to="{
      name: auth.isAuthenticated
        ? 'customer-profile'
        : 'customer-login',
    }"
    :class="{
      active: route.name === 'customer-profile' ||
        route.name === 'customer-favourites' ||
        route.name === 'customer-login' ||
        route.name === 'customer-register',
    }"
  >
    <DashboardIcon name="user" :size="23" />
    <span>Account</span>
  </RouterLink>
</nav>
    <CustomerCartConflict />
    <CustomerOrderNotifications />
    <Transition name="cart-bar">
  <RouterLink
    v-if="showCartBar"
    :to="{ name: 'customer-cart' }"
    class="floating-cart"
  >
    <div class="floating-cart-info">
      <strong>
        {{ cart.itemCount }}
        {{ cart.itemCount === 1 ? 'item' : 'items' }}
      </strong>

      <span>₹{{ cart.subtotal }} · Item subtotal</span>
    </div>

    <strong class="floating-cart-action">
      View cart →
    </strong>
  </RouterLink>
</Transition>
  </div>
</template>

<style scoped>
.customer-layout {
  --qb-primary: #c90035;
  --qb-background: #fafaf9;
  --qb-text: #18181b;
  --qb-border: #e4e4e7;

  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--qb-background);
  color: var(--qb-text);
  font-family: 'Inter', system-ui, sans-serif;
}

.customer-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: #ffffff;
  border-bottom: 1px solid var(--qb-border);
}

.header-container {
  max-width: 1760px;
  min-height: 76px;
  margin: 0 auto;
  padding: 12px clamp(16px, 3vw, 48px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  box-sizing: border-box;
}

.brand {
  display: flex;
  align-items: center;
  width: 160px;
}

.customer-navigation {
  display: flex;
  align-items: center;
  gap: 28px;
}

.customer-navigation a {
  color: var(--qb-text);
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
  transition: color 0.2s;
}

.customer-navigation a:hover,
.customer-navigation a.router-link-exact-active {
  color: var(--qb-primary);
}

.customer-navigation .cart-link {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--qb-primary);
  color: white;
  padding: 10px 16px;
  border-radius: 10px;
}

.customer-navigation .cart-link:hover,
.customer-navigation .cart-link.router-link-exact-active {
  background: #a9002d;
  color: white;
}

.cart-count {
  background: rgba(255, 255, 255, 0.2);
  min-width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 12px;
}

.customer-content {
  flex: 1;
  min-width: 0;
}

.customer-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 24px 32px;
  background: #ffffff;
  border-top: 1px solid var(--qb-border);
}

.customer-footer :deep(.qb-logo) {
  width: 130px;
}

.customer-footer p {
  color: #71717a;
  font-size: 13px;
}

@media (max-width: 640px) {
  .header-container {
    padding: 12px 16px;
    flex-wrap: wrap;
    gap: 16px;
  }

  .brand {
    width: 125px;
  }

  .customer-navigation {
    gap: 14px;
  }

  .customer-navigation a {
    font-size: 12px;
  }

  .customer-navigation .cart-link {
    padding: 8px 12px;
  }

  .customer-footer {
    flex-direction: column;
    padding: 20px;
  }
}
.cart-count-value {
  display: inline-block;
  animation: cart-pop 0.3s ease-out;
}

@keyframes cart-pop {
  0% {
    transform: scale(0.7);
    opacity: 0.5;
  }

  50% {
    transform: scale(1.4);
    opacity: 1;
  }

  100% {
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cart-count-value {
    animation: none;
  }
}
.customer-layout.with-cart-bar {
  padding-bottom: 96px;
  box-sizing: border-box;
}

.floating-cart {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 45;
  width: min(540px, calc(100% - 32px));
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 24px;
  border-radius: 16px;
  background: #c90035;
  color: white;
  text-decoration: none;
  box-shadow: 0 8px 30px rgba(201, 0, 53, 0.25);
}

.floating-cart-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.floating-cart-info span {
  font-size: 12px;
  opacity: 0.85;
}

.floating-cart-action {
  font-size: 15px;
}

.floating-cart:hover {
  background: #ad002e;
}

.cart-bar-enter-active,
.cart-bar-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.cart-bar-enter-from,
.cart-bar-leave-to {
  opacity: 0;
  transform: translate(-50%, 24px);
}

@media (max-width: 600px) {
  .floating-cart {
    bottom: 16px;
    padding: 14px 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cart-bar-enter-active,
  .cart-bar-leave-active {
    transition: none;
  }
}
.customer-navigation .sign-in-link {
  border: 1px solid #e4e4e7;
  padding: 10px 18px;
  border-radius: 10px;
}

.customer-account {
  display: flex;
  align-items: center;
  gap: 14px;
}

.account-name {
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 600;
}

.customer-account button {
  background: transparent;
  border: none;
  color: #c90035;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

@media (max-width: 760px) {
  .customer-navigation {
    flex-wrap: wrap;
  }

  .account-name {
    max-width: 90px;
  }
}
.customer-account {
  position: relative;
}

.account-trigger {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border-radius: 10px;
  cursor: pointer;
  list-style: none;
  transition: background 0.2s ease;
}

.account-trigger::-webkit-details-marker {
  display: none;
}

.account-trigger:hover {
  background: #fceef2;
}

.account-avatar {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #fce8ed;
  color: #c90035;
  font-weight: 700;
}

.account-chevron {
  width: 7px;
  height: 7px;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  transform: rotate(45deg);
  margin: -4px 3px 0;
}

.customer-account[open] .account-chevron {
  transform: rotate(225deg);
}

.account-dropdown {
  position: absolute;
  top: calc(100% + 12px);
  right: 0;
  width: 250px;
  padding: 8px;
  background: #fff;
  border: 1px solid #e9e9e9;
  border-radius: 14px;
  box-shadow: 0 12px 36px #00000018;
  z-index: 200;
  animation: account-enter 0.18s ease-out;
}

.account-dropdown-header {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 12px;
  border-bottom: 1px solid #eee;
  overflow-wrap: anywhere;
}

.account-dropdown-header span {
  font-size: 12px;
  color: #777;
}

.customer-account .account-dropdown a,
.customer-account .account-dropdown button {
  display: block;
  width: 100%;
  padding: 12px;
  background: transparent;
  border: 0;
  border-radius: 7px;
  color: #222;
  text-align: left;
  text-decoration: none;
  font-size: 14px;
  cursor: pointer;
}

.customer-account .account-dropdown a:hover,
.customer-account .account-dropdown button:hover {
  background: #fceef2;
}

.customer-account .account-dropdown .account-signout {
  color: #c90035;
}

@keyframes account-enter {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 600px) {
  .account-trigger .account-name {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .account-dropdown {
    animation: none;
  }
}
.header-location {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #222;
  text-decoration: none;
  padding: 6px 12px;
  border-radius: 8px;
  margin-right: auto;
}

.header-location:hover {
  background: #fceef2;
}

.location-icon {
  color: #c90035;
  font-size: 25px;
}

.location-text {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.location-text small {
  color: #777;
  font-size: 11px;
}

.location-text strong {
  font-size: 13px;
}

.location-arrow {
  color: #c90035;
}

@media (max-width: 600px) {
  .header-location {
    padding: 5px;
    gap: 5px;
  }

  .location-text strong {
    font-size: 11px;
  }

  .location-icon {
    font-size: 18px;
  }
}
.guest-location select {
  border: none;
  background: transparent;
  color: #222;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  max-width: 130px;
}
.mobile-navigation {
  display: none;
}

@media (max-width: 768px) {
  .desktop-customer-nav {
    display: none;
  }

  .mobile-navigation {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    background: white;
    border-top: 1px solid #e5e5e5;
    padding: 10px 8px;
    padding-bottom: calc(10px + env(safe-area-inset-bottom));
    box-shadow: 0 -5px 24px #00000008;
    z-index: 150;
  }

  .mobile-navigation a {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-height: 44px;
    color: #777;
    text-decoration: none;
    font-size: 11px;
    font-weight: 500;
  }

  .mobile-navigation a.active {
    color: #c90035;
    font-weight: 700;
  }

  .mobile-cart-icon {
    position: relative;
    display: flex;
  }

  .mobile-cart-count {
    position: absolute;
    top: -5px;
    right: -9px;
    min-width: 16px;
    height: 16px;
    padding: 0 3px;
    box-sizing: border-box;
    border-radius: 10px;
    background: #c90035;
    color: white;
    display: grid;
    place-items: center;
    font-size: 10px;
  }

  .customer-layout {
    padding-bottom: calc(74px + env(safe-area-inset-bottom));
  }

  .customer-layout.with-cart-bar {
    padding-bottom: calc(150px + env(safe-area-inset-bottom));
  }

  .floating-cart {
    bottom: calc(80px + env(safe-area-inset-bottom));
    width: calc(100% - 32px);
    max-width: 500px;
    box-sizing: border-box;
  }

  .header-location {
    margin-right: 0;
    min-width: 0;
  }

  .location-text {
    min-width: 0;
  }

  .location-text strong {
    display: block;
    max-width: 125px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
</style>