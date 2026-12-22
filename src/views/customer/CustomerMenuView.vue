<script setup lang="ts">
import {
  useCustomerDiscoveryStore,
  deliveryAreas,
} from '../../stores/customerDiscovery'
import CustomerAddToCart from '../../components/customer/CustomerAddToCart.vue'
import { ref, computed } from 'vue'
import { mockMenuItems, mockRestaurants } from '../../data/mockData'
import heroImage from '../../assets/restaurant-dashboard/food-spread.webp'
import CustomerActiveOrders from '../../components/customer/CustomerActiveOrders.vue'


const searchQuery = ref('')
const selectedCuisine = ref('All')
const discovery = useCustomerDiscoveryStore()
const sortBy = ref('recommended')

const cuisines = computed(() => [
  'All',
  ...new Set(
    mockRestaurants.flatMap((restaurant) =>
      restaurant.cuisine.split(',').map((cuisine) => cuisine.trim()),
    ),
  ),
])

function matchesSearch(...values: string[]) {
  const query = searchQuery.value.trim().toLowerCase()

  return values.some((value) =>
    value.toLowerCase().includes(query),
  )
}

const visibleRestaurants = computed(() =>
  mockRestaurants.filter((restaurant) => {
    const matchesCuisine =
      selectedCuisine.value === 'All' ||
      restaurant.cuisine
        .split(',')
        .map((cuisine) => cuisine.trim())
        .includes(selectedCuisine.value)

    const matchesRestaurant = matchesSearch(
      restaurant.name,
      restaurant.cuisine,
    )

    const matchesMenu = mockMenuItems.some(
      (item) =>
        item.restaurantId === restaurant.id &&
        matchesSearch(item.name, item.category, item.description),
    )

    return matchesCuisine && (matchesRestaurant || matchesMenu)
  }),
)
const areaRestaurants = computed(() =>
  visibleRestaurants.value.filter((restaurant) =>
    discovery.matchesArea(restaurant.id),
  ),
)
const sortedRestaurants = computed(() => {
  const restaurants = [...areaRestaurants.value]

  if (sortBy.value === 'rating') {
    return restaurants.sort(
      (a, b) => b.rating - a.rating,
    )
  }

  if (sortBy.value === 'delivery') {
    return restaurants.sort(
      (a, b) =>
        parseInt(a.deliveryTime, 10) -
        parseInt(b.deliveryTime, 10),
    )
  }

  return restaurants
})
const filteredMenu = computed(() =>
  mockMenuItems.filter((item) => {
    const restaurant = areaRestaurants.value.find(
      (restaurant) => restaurant.id === item.restaurantId,
    )

    if (!restaurant) return false

    return (
      matchesSearch(item.name, item.category, item.description) ||
      matchesSearch(restaurant.name, restaurant.cuisine)
    )
  }),
)

function getRestaurantName(id: string) {
  return mockRestaurants.find(
    (restaurant) => restaurant.id === id,
  )?.name ?? 'Restaurant'
}

function selectCuisine(cuisine: string) {
  selectedCuisine.value = cuisine
}


</script>

<template>
  <main class="page">
    <CustomerActiveOrders />

    <section class="welcome">
  <div class="hero-content">
   <h1>
  You crave it.<br />
  <span style="color: #c90035">We deliver it.</span>
</h1>

    <p>
      Discover your favourite dishes and explore
      restaurants near you.
    </p>

    <a href="#restaurants" class="hero-button">
      Explore restaurants →
    </a>
  </div>

  <img
    :src="heroImage"
    alt="A selection of delicious Indian dishes"
    class="hero-image"
  />
</section>
<div class="discovery-search">
  <input
    v-model="searchQuery"
    type="search"
    aria-label="Search restaurants and dishes"
    placeholder="Search restaurants, dishes or cuisines..."
  />

  <button
    v-if="searchQuery"
    type="button"
    @click="searchQuery = ''"
  >
    Clear
  </button>
</div>

<section class="food-categories">
  <h2>Explore by cuisine</h2>

  <div class="category-list">
    <button
      v-for="cuisine in cuisines"
      :key="cuisine"
      type="button"
      class="cuisine-button"
      :class="{ selected: selectedCuisine === cuisine }"
      :aria-pressed="selectedCuisine === cuisine"
      @click="selectCuisine(cuisine)"
    >
      {{ cuisine }}
    </button>
  </div>
</section>

    <section id="restaurants" class="restaurants">
      <h2>Restaurants</h2>
      <label class="browse-area">
  Browse area

  <select v-model="discovery.area">
    <option
      v-for="area in deliveryAreas"
      :key="area"
      :value="area"
    >
      {{ area }}
    </option>
  </select>
</label>
      <div class="restaurant-sort">
  <button
    :class="{ active: sortBy === 'recommended' }"
    @click="sortBy = 'recommended'"
  >
    Recommended
  </button>

  <button
    :class="{ active: sortBy === 'rating' }"
    @click="sortBy = 'rating'"
  >
    ★ Top rated
  </button>

  <button
    :class="{ active: sortBy === 'delivery' }"
    @click="sortBy = 'delivery'"
  >
    Fast delivery
  </button>
</div>

      <div v-if="!areaRestaurants.length" class="no-results">
  <h3>No matching restaurants or dishes</h3>
  <p>Try a different search or cuisine.</p>

  <button
    type="button"
    @click="searchQuery = ''; selectCuisine('All')"
  >
    Clear filters
  </button>
</div>

      <div class="restaurant-list">
        <RouterLink
  v-for="restaurant in sortedRestaurants"
  :key="restaurant.id"
  class="restaurant-card"
  :to="{
    name: 'customer-restaurant-details',
    params: { id: restaurant.id },
  }"
>
          <img :src="restaurant.image" :alt="restaurant.name" />
          <div>
            <h3>{{ restaurant.name }}</h3>
            <p>{{ restaurant.cuisine }}</p>
            <span>★ {{ restaurant.rating }} · {{ restaurant.deliveryTime }}</span>
          </div>
        </RouterLink>
      </div>
    </section>

    <section v-if="filteredMenu.length" class="menu">
  <h2>
    {{ searchQuery.trim() ? 'Matching dishes' : 'Explore dishes' }}
  </h2>

      <div class="menu-grid">
        <article v-for="item in filteredMenu" :key="item.id" class="menu-card">
          <img :src="item.image" :alt="item.name" />

          <div class="menu-content">
            <span class="category">{{ item.category }}</span>
            <h3>{{ item.name }}</h3>
            <RouterLink
  :to="{
    name: 'customer-restaurant-details',
    params: { id: item.restaurantId },
  }"
  class="dish-restaurant"
>
  {{ getRestaurantName(item.restaurantId) }}
</RouterLink>
            <p>{{ item.description }}</p>

            <div class="menu-footer">
              <strong>₹{{ item.price }}</strong>
              <CustomerAddToCart :item="item" />
            </div>
          </div>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.page {
  width: 100%;
  max-width: 1760px;
  margin: 0 auto;
  padding: 28px clamp(16px, 3vw, 48px);
  box-sizing: border-box;
  color: #252525;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.header h1 {
  margin: 0;
  color: #c90035;
  font-size: 30px;
}

.header p,
.welcome p {
  color: #777;
}

.cart-button,
.menu-footer button {
  background: #c90035;
  color: white;
  padding: 11px 18px;
  border-radius: 8px;
  text-decoration: none;
  border: none;
  cursor: pointer;
  font-weight: 600;
}

.welcome {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: 350px;
  margin: 10px 0 40px;
  background: #fff0f1;
  border-radius: 24px;
  overflow: hidden;
}

.hero-content {
  padding: 48px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
}

.hero-content h1 {
  margin: 0;
  font-size: clamp(36px, 4vw, 56px);
  line-height: 1.08;
  letter-spacing: -2px;
  color: #18181b;
}

.hero-content p {
  margin: 20px 0 26px;
  max-width: 340px;
  font-size: 15px;
  line-height: 1.7;
  color: #52525b;
}

.hero-button {
  display: inline-flex;
  align-items: center;
  background: #c90035;
  color: white;
  padding: 14px 22px;
  border-radius: 10px;
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
}

.hero-button:hover {
  background: #a9002d;
}

.hero-image {
  width: 100%;
  height: 100%;
  min-height: 350px;
  object-fit: cover;
}

#restaurants {
  scroll-margin-top: 100px;
}

@media (max-width: 760px) {
  .welcome {
    grid-template-columns: 1fr;
  }

  .hero-content {
    padding: 30px 24px;
  }

  .hero-image {
    height: 200px;
    min-height: 200px;
  }
}

.restaurants,
.menu {
  margin-top: 35px;
}

.restaurant-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: 24px;
}

.restaurant-card {
text-decoration: none;
color: inherit;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0;
  padding: 0;
  overflow: hidden;
  text-align: left;
  background: white;
  border: 1px solid #e4e4e7;
  border-radius: 18px;
  cursor: pointer;
  font: inherit;
  transition: 0.2s ease;
}

.restaurant-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.restaurant-card.active {
  border-color: #c90035;
  box-shadow: 0 0 0 1px #c90035;
  background: #fff8f9;
}

.restaurant-card img {
  width: 100%;
  height: 210px;
  object-fit: cover;
}

.restaurant-card > div {
  padding: 18px;
}

.restaurant-card h3 {
  font-size: 19px;
  color: #18181b;
}

@media (max-width: 600px) {
  .restaurant-card img {
    height: 180px;
  }
}

.restaurant-card p,
.restaurant-card span {
  margin: 4px 0;
  color: #777;
  font-size: 13px;
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  gap: 24px;
}

.menu-card {
  overflow: hidden;
  border: 1px solid #eee;
  border-radius: 12px;
  background: white;
}

.menu-card > img {
  width: 100%;
  height: 170px;
  object-fit: cover;
}

.menu-content {
  padding: 16px;
}

.category {
  color: #c90035;
  font-size: 12px;
  font-weight: 600;
}

.menu-card p {
  min-height: 40px;
  color: #777;
  font-size: 14px;
}

.menu-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.menu-footer strong {
  font-size: 18px;
}

.menu-footer button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 600px) {
  .page {
    padding: 20px 14px;
  }

  .header {
    align-items: flex-start;
  }

}
.food-categories {
  margin: 36px 0;
}

.food-categories h2 {
  font-size: 24px;
  margin-bottom: 18px;
}

.category-list {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding: 4px 0 10px;
}

.cuisine-button {
  flex-shrink: 0;
  padding: 12px 24px;
  border: 1px solid #e4e4e7;
  border-radius: 30px;
  background: white;
  color: #52525b;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s;
}

.cuisine-button:hover {
  border-color: #c90035;
  color: #c90035;
}

.cuisine-button.selected {
  background: #c90035;
  border-color: #c90035;
  color: white;
}
.discovery-search {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 18px;
  background: white;
  border: 1px solid #e4e4e7;
  border-radius: 12px;
}

.discovery-search:focus-within {
  border-color: #c90035;
}

.discovery-search input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  padding: 14px 0;
  font: inherit;
  font-size: 15px;
  background: transparent;
}

.discovery-search button,
.no-results button {
  border: none;
  background: transparent;
  color: #c90035;
  font-weight: 600;
  cursor: pointer;
}

.no-results {
  padding: 40px 20px;
  text-align: center;
  border: 1px dashed #d4d4d8;
  background: white;
  border-radius: 16px;
}

.no-results p {
  color: #71717a;
}
.dish-restaurant {
  display: inline-block;
  margin: 4px 0;
  font-size: 13px;
  font-weight: 600;
  color: #c90035;
  text-decoration: none;
}

.dish-restaurant:hover {
  text-decoration: underline;
}
.restaurant-sort {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 16px 0 20px;
}

.restaurant-sort button {
  background: white;
  border: 1px solid #e1e1e1;
  border-radius: 30px;
  padding: 10px 18px;
  color: #333;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.restaurant-sort button:hover {
  border-color: #c90035;
  color: #c90035;
}

.restaurant-sort button.active {
  background: #fff0f4;
  border-color: #c90035;
  color: #c90035;
}
.browse-area {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  color: #666;
  margin-top: 14px;
}

.browse-area select {
  padding: 10px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  background: white;
  color: #222;
  font: inherit;
  cursor: pointer;
}

.browse-area select:focus {
  outline: 2px solid #c90035;
}
</style>
