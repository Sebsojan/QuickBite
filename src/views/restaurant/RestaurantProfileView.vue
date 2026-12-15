<script setup lang="ts">
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useRestaurantSession } from '../../stores/restaurantSession'

const session = useRestaurantSession()
const router = useRouter()
const profile = reactive({
  phone: session.restaurant?.profile?.phone ?? '',
  address: session.restaurant?.profile?.address ?? '',
  cuisine: session.restaurant?.profile?.cuisine ?? '',
  opensAt: session.restaurant?.profile?.opensAt ?? '',
  closesAt: session.restaurant?.profile?.closesAt ?? '',
})

async function save() {
  session.saveProfile(profile)
  await router.replace({ name: 'restaurant-dashboard' })
}
</script>

<template>
  <main class="profile">
    <h1>Complete your restaurant profile</h1>
    <p>Save the required details to open your dashboard.</p>
    <form @submit.prevent="save">
      <label>Phone number <input v-model.trim="profile.phone" type="tel" autocomplete="tel" required /></label>
      <label>Restaurant address <input v-model.trim="profile.address" autocomplete="street-address" required /></label>
      <label>Cuisine <input v-model.trim="profile.cuisine" required /></label>
      <div class="hours">
        <label>Opens at <input v-model="profile.opensAt" type="time" required /></label>
        <label>Closes at <input v-model="profile.closesAt" type="time" required /></label>
      </div>
      <button type="submit">Save and open dashboard</button>
    </form>
  </main>
</template>

<style scoped>
.profile { max-width: 32rem; margin: 3rem auto; padding: 0 1.25rem; color: #18281f; font-family: system-ui, sans-serif; }
form, label { display: grid; gap: 0.55rem; }
form { gap: 1rem; margin-top: 1.75rem; }
.hours { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
input, button { box-sizing: border-box; width: 100%; min-width: 0; padding: 0.75rem; border-radius: 0.55rem; font: inherit; }
input { border: 1px solid #839389; }
button { border: 0; background: #153e2a; color: white; font-weight: 650; cursor: pointer; }
</style>
