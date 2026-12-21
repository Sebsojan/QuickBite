
<script setup lang="ts">
import { useCartStore } from '../../stores/cart'

const cart = useCartStore()

const formatPrice = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
</script>

<template>
  <main class="cart-page">
    <header>
      <RouterLink to="/" class="back-link">← Continue shopping</RouterLink>
      <h1>Your Shopping Cart</h1>
    </header>

    <section v-if="cart.items.length === 0" class="empty-cart">
      <h2>Your cart is empty</h2>
      <p>Add delicious food from our restaurants.</p>
      <RouterLink to="/" class="primary-button">Explore restaurants</RouterLink>
    </section>

    <section v-else class="cart-layout">
      <div class="cart-items">
        <article
          v-for="item in cart.items"
          :key="item.menuItem.id"
          class="cart-item"
        >
          <img :src="item.menuItem.image" :alt="item.menuItem.name" />

          <div class="item-details">
            <h3>{{ item.menuItem.name }}</h3>
            <p>{{ formatPrice(item.menuItem.price) }} per item</p>

            <div class="quantity-controls">
              <button @click="cart.updateQuantity(item.menuItem.id, item.quantity - 1)">-</button>
              <span>{{ item.quantity }}</span>
              <button @click="cart.updateQuantity(item.menuItem.id, item.quantity + 1)">+</button>
            </div>
          </div>

          <div class="item-total">
            <strong>{{ formatPrice(item.menuItem.price * item.quantity) }}</strong>
            <button class="remove-button" @click="cart.removeItem(item.menuItem.id)">
              Remove
            </button>
          </div>
        </article>
      </div>

      <aside class="summary">
        <h2>Order Summary</h2>

        <div class="summary-row">
          <span>Items ({{ cart.itemCount }})</span>
          <span>{{ formatPrice(cart.subtotal) }}</span>
        </div>

        <div class="summary-row">
          <span>Delivery fee</span>
          <span>{{ formatPrice(cart.deliveryFee) }}</span>
        </div>

        <hr />

        <div class="summary-row total">
          <strong>Total</strong>
          <strong>{{ formatPrice(cart.total) }}</strong>
        </div>

        <RouterLink to="/checkout" class="checkout-button">
          Proceed to Checkout
        </RouterLink>
      </aside>
    </section>
  </main>
</template>

<style scoped>
.cart-page {
  max-width: 1050px;
  margin: auto;
  padding: 30px 20px;
  color: #252525;
}

.back-link {
  color: #e65b25;
  text-decoration: none;
}

h1 {
  margin: 25px 0;
}

.cart-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 25px;
  align-items: start;
}

.cart-items,
.summary {
  border: 1px solid #eee;
  border-radius: 12px;
  padding: 20px;
}

.cart-item {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 15px 0;
  border-bottom: 1px solid #eee;
}

.cart-item:last-child {
  border-bottom: none;
}

.cart-item img {
  width: 100px;
  height: 90px;
  object-fit: cover;
  border-radius: 8px;
}

.item-details {
  flex: 1;
}

.item-details h3 {
  margin: 0 0 6px;
}

.item-details p {
  color: #777;
  font-size: 14px;
}

.quantity-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.quantity-controls button {
  width: 30px;
  height: 30px;
  border: 1px solid #ddd;
  border-radius: 6px;
  background: white;
  cursor: pointer;
}

.item-total {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}

.remove-button {
  border: none;
  background: none;
  color: #d33;
  cursor: pointer;
}

.summary h2 {
  margin-top: 0;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  margin: 18px 0;
}

.total {
  font-size: 19px;
}

.checkout-button,
.primary-button {
  display: block;
  margin-top: 20px;
  padding: 13px;
  border-radius: 8px;
  background: #e65b25;
  color: white;
  text-align: center;
  text-decoration: none;
  font-weight: 600;
}

.empty-cart {
  padding: 65px 20px;
  text-align: center;
  border: 1px solid #eee;
  border-radius: 12px;
}

.empty-cart p {
  color: #777;
}

.primary-button {
  display: inline-block;
}

@media (max-width: 700px) {
  .cart-layout {
    grid-template-columns: 1fr;
  }

  .cart-item {
    gap: 10px;
  }

  .cart-item img {
    width: 75px;
    height: 75px;
  }
}
</style>
