<script setup lang="ts">
import CustomerAddToCart from '../../components/customer/CustomerAddToCart.vue'
import CustomerFavouriteButton from '../../components/customer/CustomerFavouriteButton.vue'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { mockRestaurants, mockMenuItems } from '../../data/mockData'

const route = useRoute()

const selectedCategory = ref('All')

const restaurant = computed(() =>
  mockRestaurants.find(
    (item) => item.id === route.params.id,
  ),
)

const menuItems = computed(() =>
  mockMenuItems.filter(
    (item) => item.restaurantId === restaurant.value?.id,
  ),
)

const categories = computed(() => [
  'All',
  ...new Set(menuItems.value.map((item) => item.category)),
])

const filteredItems = computed(() =>
  menuItems.value.filter(
    (item) =>
      selectedCategory.value === 'All' ||
      item.category === selectedCategory.value,
  ),
)

watch(() => route.params.id, () => {
  selectedCategory.value = 'All'
})
</script>

<template>
  <main class="restaurant-page">
    <RouterLink
      :to="{ name: 'customer-menu' }"
      class="back-link"
    >
      ← Explore restaurants
    </RouterLink>

    <template v-if="restaurant">
      <section class="restaurant-banner">
        <img
          :src="restaurant.image"
          :alt="restaurant.name"
        />

        <div class="restaurant-information">
          <h1>{{ restaurant.name }}</h1>
          <CustomerFavouriteButton
  :restaurant-id="restaurant.id"
/>
          <p>{{ restaurant.cuisine }}</p>

          <div class="restaurant-meta">
            <span class="rating">
              ★ {{ restaurant.rating }}
            </span>

            <span>{{ restaurant.deliveryTime }}</span>
          </div>
        </div>
      </section>

      <section class="restaurant-menu">
        <h2>Explore our menu</h2>

        <div class="menu-categories">
          <button
            v-for="category in categories"
            :key="category"
            type="button"
            :class="{ selected: selectedCategory === category }"
            :aria-pressed="selectedCategory === category"
            @click="selectedCategory = category"
          >
            {{ category }}
          </button>
        </div>

        <div v-if="filteredItems.length" class="menu-grid">
          <article
            v-for="item in filteredItems"
            :key="item.id"
            class="menu-card"
          >
            <img :src="item.image" :alt="item.name" />

            <div class="menu-content">
              <span class="category">{{ item.category }}</span>

              <h3>{{ item.name }}</h3>

              <p>{{ item.description }}</p>

              <div class="menu-footer">
                <strong>₹{{ item.price }}</strong>

                <CustomerAddToCart :item="item" />
              </div>
            </div>
          </article>
        </div>

        <p v-else>No menu items available.</p>
      </section>
    </template>

    <section v-else class="not-found">
      <h1>Restaurant not found</h1>
      <p>This restaurant is not available.</p>
    </section>
  </main>
</template>

<style scoped>
.restaurant-page {
  width: 100%;
  max-width: 1760px;
  margin: 0 auto;
  padding: 28px clamp(16px, 3vw, 48px);
  box-sizing: border-box;
}

.back-link {
  display: inline-block;
  margin-bottom: 24px;
  color: #c90035;
  text-decoration: none;
  font-weight: 600;
  font-size: 14px;
}

.restaurant-banner {
  display: grid;
  grid-template-columns: 1fr 1.5fr;
  overflow: hidden;
  background: white;
  border: 1px solid #e4e4e7;
  border-radius: 20px;
}

.restaurant-banner > img {
  width: 100%;
  height: 280px;
  object-fit: cover;
}

.restaurant-information {
  padding: 32px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
}

.restaurant-information h1 {
  font-size: clamp(30px, 4vw, 46px);
  margin: 0;
}

.restaurant-information p {
  color: #71717a;
}

.restaurant-meta {
  display: flex;
  align-items: center;
  gap: 20px;
  font-size: 14px;
}

.rating {
  padding: 6px 12px;
  border-radius: 8px;
  background: #e8f5e9;
  color: #238636;
  font-weight: 600;
}

.restaurant-menu {
  margin-top: 36px;
}

.menu-categories {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 18px;
}

.menu-categories button {
  flex-shrink: 0;
  padding: 10px 22px;
  border: 1px solid #e4e4e7;
  border-radius: 24px;
  background: white;
  cursor: pointer;
  font: inherit;
  font-size: 14px;
}

.menu-categories button.selected {
  border-color: #c90035;
  background: #c90035;
  color: white;
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  gap: 24px;
}

.menu-card {
  overflow: hidden;
  background: white;
  border: 1px solid #e4e4e7;
  border-radius: 16px;
}

.menu-card > img {
  width: 100%;
  height: 190px;
  object-fit: cover;
}

.menu-content {
  padding: 18px;
}

.category {
  color: #c90035;
  font-size: 12px;
  font-weight: 600;
}

.menu-content h3 {
  margin: 8px 0;
}

.menu-content p {
  color: #71717a;
  min-height: 45px;
  font-size: 14px;
}

.menu-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 18px;
}

.menu-footer button {
  background: #c90035;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 10px 18px;
  font-weight: 600;
  cursor: pointer;
}

.menu-footer button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.not-found {
  padding: 50px 20px;
  text-align: center;
}

@media (max-width: 700px) {
  .restaurant-banner {
    grid-template-columns: 1fr;
  }

  .restaurant-banner > img {
    height: 200px;
  }

  .restaurant-information {
    padding: 24px;
  }
}
</style>