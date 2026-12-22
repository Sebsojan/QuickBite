
<script setup lang="ts">
import { ref, computed } from 'vue'
import '../../assets/customer/customer-theme.css'
import { mockMenuItems, mockRestaurants } from '../../data/mockData'
import { useCartStore } from '../../stores/cart'

const cart = useCartStore()

const searchQuery = ref('')
const selectedRestaurantId = ref(mockRestaurants[0]?.id ?? '')

const filteredRestaurants = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  if (!query) return mockRestaurants

  return mockRestaurants.filter((restaurant) =>
    restaurant.name.toLowerCase().includes(query) ||
    restaurant.cuisine.toLowerCase().includes(query),
  )
})

const selectedRestaurant = computed(() => {
  return (
    filteredRestaurants.value.find(
      (restaurant) => restaurant.id === selectedRestaurantId.value,
    ) ?? filteredRestaurants.value[0]
  )
})

const filteredMenu = computed(() => {
  if (!selectedRestaurant.value) return []

  return mockMenuItems.filter(
    (item) =>
      item.restaurantId === selectedRestaurant.value?.id,
  )
})

function selectRestaurant(restaurantId: string) {
  selectedRestaurantId.value = restaurantId
}

function addToCart(item: (typeof mockMenuItems)[number]) {
  cart.addItem(item)
}

const formatPrice = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
</script>

<template>
  <main class="page qb-customer">
    <!-- Header -->
    <header class="header">
      <div class="brand">
        <h1>QuickBite<span class="brand-dot">.</span></h1>
        <p>Delicious food, delivered to your door.</p>
      </div>

      <nav class="header-actions">
        <RouterLink to="/orders" class="orders-link">
          My Orders
        </RouterLink>

        <RouterLink to="/cart" class="cart-button">
          🛒 Cart ({{ cart.itemCount }})
        </RouterLink>
      </nav>
    </header>

    <!-- Welcome and Search -->
    <section class="welcome">
      <span class="welcome-label">YOUR FAVOURITE FOOD, JUST A CLICK AWAY</span>

      <h2>
        Good food.
        <span>Great mood.</span>
      </h2>

      <p>
        Discover amazing restaurants and order your favourite meals.
      </p>

      <input
        v-model="searchQuery"
        type="search"
        class="search-input"
        placeholder="Search restaurants or cuisine..."
        aria-label="Search restaurants by name or cuisine"
      />
    </section>

    <!-- Restaurant Section -->
    <section class="restaurants">
      <div class="section-heading">
        <div>
          <span class="section-label">EXPLORE</span>
          <h2>Popular Restaurants</h2>
        </div>

        <span class="restaurant-count">
          {{ filteredRestaurants.length }} restaurants
        </span>
      </div>

      <p v-if="filteredRestaurants.length === 0" class="empty-message">
        No restaurants found. Try another search.
      </p>

      <div v-else class="restaurant-list">
        <button
          v-for="restaurant in filteredRestaurants"
          :key="restaurant.id"
          class="restaurant-card"
          :class="{
            active: selectedRestaurant?.id === restaurant.id,
          }"
          @click="selectRestaurant(restaurant.id)"
        >
          <img
            :src="restaurant.image"
            :alt="restaurant.name"
            loading="lazy"
          />

          <div class="restaurant-info">
            <h3>{{ restaurant.name }}</h3>
            <p>{{ restaurant.cuisine }}</p>

            <span class="restaurant-meta">
              <span class="rating">★ {{ restaurant.rating }}</span>
              <span>·</span>
              <span>{{ restaurant.deliveryTime }}</span>
            </span>
          </div>

          <span class="restaurant-arrow">›</span>
        </button>
      </div>
    </section>

    <!-- Menu Section -->
    <section v-if="selectedRestaurant" class="menu">
      <div class="section-heading">
        <div>
          <span class="section-label">FRESHLY PREPARED</span>
          <h2>{{ selectedRestaurant.name }} Menu</h2>
          <p>Choose something delicious today.</p>
        </div>
      </div>

      <p v-if="filteredMenu.length === 0" class="empty-message">
        No menu items available for this restaurant.
      </p>

      <div v-else class="menu-grid">
        <article
          v-for="item in filteredMenu"
          :key="item.id"
          class="menu-card"
        >
          <div class="menu-image-wrapper">
            <img
              :src="item.image"
              :alt="item.name"
              loading="lazy"
            />

            <span class="category">{{ item.category }}</span>
          </div>

          <div class="menu-content">
            <h3>{{ item.name }}</h3>

            <p>{{ item.description }}</p>

            <div class="menu-footer">
              <strong>{{ formatPrice(item.price) }}</strong>

              <button
                class="add-button"
                :disabled="!item.isAvailable"
                @click="addToCart(item)"
              >
                {{ item.isAvailable ? '+ Add' : 'Unavailable' }}
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- No restaurant selected -->
    <section
      v-else-if="filteredRestaurants.length === 0"
      class="empty-message"
    >
      Search for another restaurant to explore its menu.
    </section>

    <!-- Footer -->
    <footer class="customer-footer">
      <p>© 2026 QuickBite. Good food, delivered fast.</p>
    </footer>
  </main>
</template>

<style scoped>
.page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 30px 24px;
}

.brand h1 {
  margin: 0;
  color: #ffffff;
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -1px;
}

.brand-dot {
  color: #f04444;
}

.brand p {
  margin: 5px 0 0;
  color: #a3a3a3;
  font-size: 13px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.orders-link {
  color: #ffffff !important;
  text-decoration: none;
  font-weight: 600;
  font-size: 14px;
}

.orders-link:hover {
  color: #f04444 !important;
}

.welcome {
  margin: 40px 0;
  padding: 45px;
  border-radius: 16px;
  background: linear-gradient(120deg, #291414, #1b1b1b);
  border: 1px solid #482323;
}

.welcome-label,
.section-label {
  color: #f04444;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

.welcome h2 {
  margin: 16px 0 10px;
  color: #ffffff;
  font-size: 42px;
  line-height: 1.15;
}

.welcome h2 span {
  color: #f04444;
}

.welcome p {
  margin-bottom: 0;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
}

.section-heading h2 {
  margin: 6px 0;
  font-size: 25px;
}

.section-heading p {
  margin: 5px 0;
}

.restaurant-count {
  color: #a3a3a3;
  font-size: 13px;
}

.restaurants,
.menu {
  margin-top: 42px;
}

.restaurant-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 18px;
}

.restaurant-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 13px;
  text-align: left;
  color: #ffffff;
  background: #1b1b1b;
  border: 1px solid #333333;
  border-radius: 14px;
  cursor: pointer;
  transition: 0.2s ease;
}

.restaurant-card:hover {
  transform: translateY(-3px);
  border-color: #f04444;
}

.restaurant-card.active {
  border: 1px solid #f04444;
  background: #291919;
}

.restaurant-card img {
  width: 85px;
  height: 78px;
  object-fit: cover;
  border-radius: 10px;
}

.restaurant-info {
  flex: 1;
}

.restaurant-info h3 {
  margin: 0 0 5px;
  color: #ffffff;
  font-size: 16px;
}

.restaurant-info p {
  margin: 0 0 7px;
  font-size: 13px;
}

.restaurant-meta {
  display: flex;
  gap: 7px;
  color: #a3a3a3;
  font-size: 12px;
}

.rating {
  color: #f5b942;
}

.restaurant-arrow {
  color: #f04444;
  font-size: 25px;
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 22px;
}

.menu-card {
  overflow: hidden;
  background: #1b1b1b;
  border: 1px solid #333333;
  border-radius: 14px;
  transition: 0.2s ease;
}

.menu-card:hover {
  transform: translateY(-4px);
  border-color: #f04444;
}

.menu-image-wrapper {
  position: relative;
  height: 180px;
}

.menu-image-wrapper img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.category {
  position: absolute;
  bottom: 12px;
  left: 12px;
  padding: 6px 10px;
  color: #ffffff;
  background: #f04444;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
}

.menu-content {
  padding: 17px;
}

.menu-content h3 {
  margin: 0 0 8px;
  color: #ffffff;
  font-size: 17px;
}

.menu-content p {
  min-height: 42px;
  font-size: 13px;
}

.menu-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
}

.menu-footer strong {
  color: #ffffff;
  font-size: 18px;
}

.add-button {
  padding: 9px 17px;
  color: #ffffff;
  background: #f04444;
  border: none;
  border-radius: 8px;
  font-weight: 700;
  cursor: pointer;
}

.add-button:hover:not(:disabled) {
  background: #d83232;
}

.add-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.empty-message {
  padding: 18px;
  color: #a3a3a3;
  background: #1b1b1b;
  border: 1px dashed #333333;
  border-radius: 10px;
}

.customer-footer {
  margin-top: 60px;
  padding: 22px 0;
  border-top: 1px solid #333333;
  text-align: center;
}

.customer-footer p {
  color: #777777;
  font-size: 12px;
}

@media (max-width: 600px) {
  .page {
    padding: 20px 14px;
  }

  .header {
    align-items: flex-start;
  }

  .header-actions {
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
  }

  .welcome {
    margin: 25px 0;
    padding: 25px 20px;
  }

  .welcome h2 {
    font-size: 32px;
  }

  .section-heading h2 {
    font-size: 21px;
  }

  .restaurant-list {
    grid-template-columns: 1fr;
  }

  .menu-grid {
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 12px;
  }

  .menu-image-wrapper {
    height: 140px;
  }

  .menu-content {
    padding: 12px;
  }

  .menu-footer {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
