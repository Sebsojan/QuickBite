<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { mockRestaurants } from '../../data/mockData'
import { useCustomerFavouritesStore } from '../../stores/customerFavourites'
import CustomerFavouriteButton from '../../components/customer/CustomerFavouriteButton.vue'

const favourites = useCustomerFavouritesStore()

const restaurants = computed(() =>
  mockRestaurants.filter((restaurant) =>
    favourites.isFavourite(restaurant.id),
  ),
)
</script>

<template>
  <main class="favourites-page">
    <RouterLink to="/" class="back-link">
      ← Explore restaurants
    </RouterLink>

    <h1>My favourites</h1>
    <p class="subtitle">Your favourite restaurants, all in one place.</p>

    <div v-if="!restaurants.length" class="empty-state">
      <div class="empty-heart">♡</div>
      <h2>No favourites yet</h2>
      <p>Save the restaurants you love.</p>

      <RouterLink to="/" class="primary-button">
        Explore restaurants
      </RouterLink>
    </div>

    <div v-else class="restaurant-grid">
      <article
        v-for="restaurant in restaurants"
        :key="restaurant.id"
        class="restaurant-card"
      >
        <RouterLink
          :to="{
            name: 'customer-restaurant-details',
            params: { id: restaurant.id },
          }"
          class="restaurant-link"
        >
          <img
            :src="restaurant.image"
            :alt="restaurant.name"
          />

          <div class="restaurant-info">
            <h2>{{ restaurant.name }}</h2>

            <p>{{ restaurant.cuisine }}</p>

            <span>
              ★ {{ restaurant.rating }}
              · {{ restaurant.deliveryTime }}
            </span>
          </div>
        </RouterLink>

        <div class="card-actions">
          <CustomerFavouriteButton
            :restaurant-id="restaurant.id"
          />
        </div>
      </article>
    </div>
  </main>
</template>

<style scoped>
.favourites-page {
  max-width: 1760px;
  margin: auto;
  padding: 30px clamp(16px, 3vw, 48px) 60px;
}

.back-link {
  color: #c90035;
  text-decoration: none;
  font-size: 14px;
}

h1 {
  font-size: 32px;
  margin: 22px 0 8px;
}

.subtitle {
  color: #777;
  margin-bottom: 28px;
}

.restaurant-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 22px;
}

.restaurant-card {
  background: white;
  border: 1px solid #e5e5e5;
  border-radius: 16px;
  overflow: hidden;
}

.restaurant-link {
  display: block;
  color: inherit;
  text-decoration: none;
}

.restaurant-card img {
  width: 100%;
  height: 210px;
  object-fit: cover;
}

.restaurant-info {
  padding: 18px;
}

.restaurant-info h2 {
  margin: 0;
  font-size: 19px;
}

.restaurant-info p,
.restaurant-info span {
  font-size: 13px;
  color: #777;
}

.card-actions {
  padding: 0 18px 18px;
}

.empty-state {
  padding: 65px 20px;
  background: white;
  border: 1px solid #eee;
  border-radius: 16px;
  text-align: center;
}

.empty-heart {
  color: #c90035;
  font-size: 56px;
}

.empty-state p {
  color: #777;
}

.primary-button {
  display: inline-block;
  background: #c90035;
  color: white;
  padding: 12px 20px;
  border-radius: 8px;
  text-decoration: none;
}
</style>