<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { useCartStore } from '../../stores/cart'
import { useAuthStore } from '../../stores/auth'
import CustomerSavedAddresses from '../../components/customer/CustomerSavedAddresses.vue'

const auth = useAuthStore()
const router = useRouter()
const cart = useCartStore()

async function signOut() {
  auth.logout()
  cart.clearCart()

  await router.replace({ name: 'customer-menu' })
}
</script>

<template>
  <main class="profile-page">
    <h1>My account</h1>
    <p class="subtitle">Manage your QuickBite account.</p>

    <section class="profile-card">
      <div class="profile-header">
        <div class="profile-avatar">
          {{ auth.currentUser?.name.charAt(0).toUpperCase() }}
        </div>

        <div>
          <h2>{{ auth.currentUser?.name }}</h2>
          <p>{{ auth.currentUser?.email }}</p>
        </div>
      </div>

      <div class="profile-details">
        <div>
          <span>Full name</span>
          <strong>{{ auth.currentUser?.name }}</strong>
        </div>

        <div>
          <span>Email address</span>
          <strong>{{ auth.currentUser?.email }}</strong>
        </div>
      </div>
    </section>

    <RouterLink
      :to="{ name: 'customer-orders' }"
      class="profile-link"
    >
      <div>
        <strong>My orders</strong>
        <p>Track active orders and view your order history.</p>
      </div>

      <span>→</span>
    </RouterLink>
    <CustomerSavedAddresses />
    <RouterLink
  :to="{ name: 'customer-favourites' }"
  class="profile-link"
>
  <div>
    <strong>My favourites</strong>
    <p>View your saved restaurants.</p>
  </div>

  <span>→</span>
</RouterLink>

<button
  type="button"
  class="profile-signout"
  @click="signOut"
>
  Sign out
</button>
  </main>
</template>

<style scoped>
.profile-page {
  max-width: 1000px;
  margin: auto;
  padding: 36px 24px 60px;
}

h1 {
  margin: 0 0 8px;
  font-size: 32px;
}

.subtitle {
  color: #777;
  margin-bottom: 28px;
}

.profile-card,
.profile-link {
  background: white;
  border: 1px solid #e7e7e7;
  border-radius: 16px;
  padding: 24px;
}

.profile-header {
  display: flex;
  align-items: center;
  gap: 18px;
  padding-bottom: 24px;
  border-bottom: 1px solid #eee;
}

.profile-avatar {
  display: grid;
  place-items: center;
  width: 72px;
  height: 72px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #fce8ed;
  color: #c90035;
  font-size: 28px;
  font-weight: 700;
}

.profile-header h2 {
  margin: 0 0 6px;
}

.profile-header p,
.profile-link p {
  color: #777;
  margin: 5px 0 0;
  overflow-wrap: anywhere;
}

.profile-details {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  padding-top: 24px;
}

.profile-details div {
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-wrap: anywhere;
}

.profile-details span {
  color: #777;
  font-size: 13px;
}

.profile-link {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-top: 18px;
  color: #222;
  text-decoration: none;
}

.profile-link:hover {
  border-color: #c90035;
}

.profile-link > span {
  color: #c90035;
  font-size: 24px;
}

@media (max-width: 600px) {
  .profile-page {
    padding: 24px 16px;
  }

  .profile-details {
    grid-template-columns: 1fr;
  }

  .profile-card,
  .profile-link {
    padding: 18px;
  }
}
.profile-signout {
  display: block;
  width: 100%;
  border: 1px solid #ebc8d2;
  border-radius: 10px;
  background: #fff5f8;
  color: #c90035;
  padding: 13px;
  margin-top: 24px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.profile-signout:hover {
  background: #fce8ed;
}
</style>