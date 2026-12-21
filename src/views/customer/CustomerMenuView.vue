
<script setup lang="ts">
import { ref, computed } from 'vue'
import { mockMenuItems, mockRestaurants } from '../../data/mockData'
import { useCartStore } from '../../stores/cart'

const cart = useCartStore()

const selectedRestaurantId = ref(mockRestaurants[0]?.id ?? '')

const selectedRestaurant = computed(() =>
  mockRestaurants.find((restaurant) => restaurant.id === selectedRestaurantId.value),
)

const filteredMenu = computed(() =>
  mockMenuItems.filter(
    (item) => item.restaurantId === selectedRestaurantId.value,
  ),
)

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
  <main class="page">
    <header class="header">
      <div>
        <h1>QuickBite</h1>
        <p>Delicious food, delivered to your door.</p>
      </div>

      <RouterLink to="/cart" class="cart-button">
        🛒 Cart ({{ cart.itemCount }})
      </RouterLink>
    </header>

    <section class="welcome">
      <h2>Discover delicious food</h2>
      <p>Choose a restaurant and explore its menu.</p>
    </section>

    <section class="restaurants">
      <h2>Restaurants</h2>

      <div class="restaurant-list">
        <button
          v-for="restaurant in mockRestaurants"
          :key="restaurant.id"
          class="restaurant-card"
          :class="{ active: selectedRestaurantId === restaurant.id }"
          @click="selectedRestaurantId = restaurant.id"
        >
          <img :src="restaurant.image" :alt="restaurant.name" />
          <div>
            <h3>{{ restaurant.name }}</h3>
            <p>{{ restaurant.cuisine }}</p>
            <span>★ {{ restaurant.rating }} · {{ restaurant.deliveryTime }}</span>
          </div>
        </button>
      </div>
    </section>

    <section class="menu">
      <h2>{{ selectedRestaurant?.name }} Menu</h2>

      <div class="menu-grid">
        <article v-for="item in filteredMenu" :key="item.id" class="menu-card">
          <img :src="item.image" :alt="item.name" />

          <div class="menu-content">
            <span class="category">{{ item.category }}</span>
            <h3>{{ item.name }}</h3>
            <p>{{ item.description }}</p>

            <div class="menu-footer">
              <strong>{{ formatPrice(item.price) }}</strong>
              <button
                :disabled="!item.isAvailable"
                @click="addToCart(item)"
              >
                {{ item.isAvailable ? 'Add +' : 'Unavailable' }}
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.page {
  max-width: 1100px;
  margin: 0 auto;
  padding: 30px 20px;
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
  color: #e65b25;
  font-size: 30px;
}

.header p,
.welcome p {
  color: #777;
}

.cart-button,
.menu-footer button {
  background: #e65b25;
  color: white;
  padding: 11px 18px;
  border-radius: 8px;
  text-decoration: none;
  border: none;
  cursor: pointer;
  font-weight: 600;
}

.welcome {
  margin: 35px 0;
  padding: 35px;
  border-radius: 14px;
  background: #fff1e9;
}

.welcome h2 {
  margin-top: 0;
  font-size: 28px;
}

.restaurants,
.menu {
  margin-top: 35px;
}

.restaurant-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 16px;
}

.restaurant-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px;
  text-align: left;
  background: white;
  border: 1px solid #ddd;
  border-radius: 12px;
  cursor: pointer;
}

.restaurant-card.active {
  border: 2px solid #e65b25;
  background: #fff8f4;
}

.restaurant-card img {
  width: 85px;
  height: 75px;
  object-fit: cover;
  border-radius: 8px;
}

.restaurant-card h3,
.menu-card h3 {
  margin: 0 0 6px;
}

.restaurant-card p,
.restaurant-card span {
  margin: 4px 0;
  color: #777;
  font-size: 13px;
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 20px;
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
  color: #e65b25;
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

  .welcome {
    padding: 22px;
  }

  .welcome h2 {
    font-size: 23px;
  }
}
</style>
