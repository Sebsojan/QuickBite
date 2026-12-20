<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { useRestaurantSession } from '../../stores/restaurantSession'

const session = useRestaurantSession()
const router = useRouter()

async function signOut() {
  session.signOut()
  await router.replace({ name: 'restaurant-login' })
}
</script>

<template>
  <main class="dashboard">
    <h1>Restaurant dashboard</h1>
    <p>Signed in as {{ session.restaurant?.name }}.</p>
    <nav aria-label="Restaurant account">
      <RouterLink :to="{ name: 'restaurant-profile' }">Edit restaurant profile</RouterLink>
      <button type="button" @click="signOut">Sign out</button>
    </nav>
  </main>
</template>

<style scoped>
.dashboard { max-width: 44rem; padding: 0 1.25rem; margin: 3rem auto; font-family: system-ui, sans-serif; color: #18281f; }
nav { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
</style>
