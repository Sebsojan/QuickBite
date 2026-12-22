
<script setup lang="ts">
import { useCartStore } from '../../stores/cart'
import '../../assets/customer/customer-theme.css'

const cart = useCartStore()

const formatPrice = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
</script>

<template>
  <main class="cart-page qb-customer">
    <header class="cart-header">
      <RouterLink to="/" class="back-link">← Continue shopping</RouterLink>
      <h1>Your Shopping Cart</h1>
      <p>Review your items before placing your order.</p>
    </header>

    <section v-if="cart.items.length === 0" class="empty-cart">
      <h2>Your cart is empty</h2>
      <p>Add delicious food from our restaurants.</p>
      <RouterLink to="/" class="primary-button">Explore restaurants</RouterLink>
    </section>

    <section v-else class="cart-layout">
      <div class="cart-items">
        <h2>Your Items ({{ cart.itemCount }})</h2>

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
              <button
                aria-label="Decrease quantity"
                @click="cart.updateQuantity(item.menuItem.id, item.quantity - 1)"
              >−</button>

              <span>{{ item.quantity }}</span>

              <button
                aria-label="Increase quantity"
                @click="cart.updateQuantity(item.menuItem.id, item.quantity + 1)"
              >+</button>
            </div>
          </div>

          <div class="item-total">
            <strong>{{ formatPrice(item.menuItem.price * item.quantity) }}</strong>
            <button
              class="remove-button"
              @click="cart.removeItem(item.menuItem.id)"
            >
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
          Proceed to Checkout →
        </RouterLink>
      </aside>
    </section>
  </main>
</template>

<style scoped>
.cart-page {
  width: 100%;
  min-height: 100vh;
  max-width: none;
  margin: 0;
  padding: 35px max(5%, 20px);
  box-sizing: border-box;
  background: #101010;
  color: #ffffff;
}

.cart-header h1,
.cart-items h2,
.summary h2,
.empty-cart h2,
.item-details h3 {
  color: #ffffff !important;
}

.cart-header h1 {
  margin: 25px 0 8px;
  font-size: 32px;
}

.cart-header p,
.item-details p,
.empty-cart p {
  color: #cccccc !important;
}

.back-link {
  color: #f04444;
  text-decoration: none;
  font-weight: 600;
}

.back-link:hover {
  color: #ff7777;
}

.cart-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 25px;
  align-items: start;
  margin-top: 30px;
}

.cart-items,
.summary,
.empty-cart {
  background: #1b1b1b;
  border: 1px solid #333333;
  border-radius: 14px;
  padding: 22px;
}

.cart-items h2,
.summary h2 {
  margin-top: 0;
  margin-bottom: 20px;
}

.cart-item {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 18px 0;
  border-bottom: 1px solid #333333;
}

.cart-item:last-child {
  border-bottom: none;
}

.cart-item img {
  width: 100px;
  height: 90px;
  object-fit: cover;
  border-radius: 9px;
}

.item-details {
  flex: 1;
}

.item-details h3 {
  margin: 0 0 6px;
}

.item-details p {
  font-size: 14px;
}

.quantity-controls {
  display: flex;
  align-items: center;
  gap: 14px;
}

.quantity-controls span {
  color: #ffffff;
}

.quantity-controls button {
  width: 32px;
  height: 32px;
  border: 1px solid #444444;
  border-radius: 7px;
  background: #292929;
  color: #ffffff;
  font-size: 18px;
  cursor: pointer;
}

.quantity-controls button:hover {
  background: #f04444;
}

.item-total {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}

.item-total strong {
  color: #ffffff;
}

.remove-button {
  border: none;
  background: none;
  color: #ff6666;
  cursor: pointer;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: 18px 0;
  color: #ffffff;
}

.summary hr {
  border: none;
  border-top: 1px solid #444444;
}

.total {
  font-size: 19px;
  color: #ffffff;
}

.checkout-button,
.primary-button {
  display: block;
  margin-top: 22px;
  padding: 14px;
  border-radius: 9px;
  background: #f04444;
  color: #ffffff !important;
  text-align: center;
  text-decoration: none;
  font-weight: 700;
  transition: background 0.2s ease;
}

.checkout-button:hover,
.primary-button:hover {
  background: #d83232;
}

.empty-cart {
  margin-top: 30px;
  padding: 65px 20px;
  text-align: center;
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
    flex-wrap: wrap;
  }

  .cart-item img {
    width: 75px;
    height: 75px;
  }
}
</style>
