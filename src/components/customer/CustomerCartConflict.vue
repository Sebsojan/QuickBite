<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useCartStore } from '../../stores/cart'
import { mockRestaurants } from '../../data/mockData'

const cart = useCartStore()
const dialog = ref<HTMLDialogElement | null>(null)

function restaurantName(id?: string) {
  return mockRestaurants.find(
    (restaurant) => restaurant.id === id,
  )?.name ?? 'another restaurant'
}

const currentRestaurant = computed(() =>
  restaurantName(cart.items[0]?.menuItem.restaurantId),
)

const newRestaurant = computed(() =>
  restaurantName(cart.pendingReplacement?.restaurantId),
)

watch(
  () => cart.pendingReplacement,
  async (item) => {
    await nextTick()

    if (!dialog.value) return

    if (item && !dialog.value.open) {
      dialog.value.showModal()
    } else if (!item && dialog.value.open) {
      dialog.value.close()
    }
  },
  { immediate: true },
)
</script>

<template>
  <dialog
    ref="dialog"
    class="cart-dialog"
    aria-labelledby="cart-dialog-title"
    @cancel.prevent="cart.cancelCartReplacement()"
  >
    <div class="dialog-content">
      <h2 id="cart-dialog-title">
        Replace your cart?
      </h2>

      <p>
        Your cart contains items from
        <strong>{{ currentRestaurant }}</strong>.
      </p>

      <p>
        To add food from
        <strong>{{ newRestaurant }}</strong>,
        you need to start a new cart.
      </p>

      <div class="dialog-actions">
        <button
          type="button"
          class="cancel-button"
          autofocus
          @click="cart.cancelCartReplacement()"
        >
          Keep current cart
        </button>

        <button
          type="button"
          class="replace-button"
          @click="cart.confirmCartReplacement()"
        >
          Replace cart
        </button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.cart-dialog {
  width: min(460px, calc(100% - 32px));
  max-width: 100%;
  padding: 0;
  border: 1px solid #e4e4e7;
  border-radius: 20px;
  color: #18181b;
  background: #ffffff;
  box-sizing: border-box;
}

.cart-dialog::backdrop {
  background: rgba(0, 0, 0, 0.55);
}

.dialog-content {
  padding: 28px;
}

.dialog-content h2 {
  margin: 0 0 18px;
  font-size: 25px;
}

.dialog-content p {
  color: #52525b;
  line-height: 1.6;
  font-size: 14px;
}

.dialog-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 24px;
}

.dialog-actions button {
  padding: 13px 10px;
  border-radius: 10px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.cancel-button {
  background: white;
  border: 1px solid #d4d4d8;
  color: #18181b;
}

.replace-button {
  border: 1px solid #c90035;
  background: #c90035;
  color: white;
}

.replace-button:hover {
  background: #a9002d;
}

@media (max-width: 450px) {
  .dialog-actions {
    grid-template-columns: 1fr;
  }
}
.cart-dialog[open] {
  animation: dialog-appear 0.25s ease-out;
}

.cart-dialog[open]::backdrop {
  animation: backdrop-appear 0.2s ease-out;
}

@keyframes dialog-appear {
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.96);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes backdrop-appear {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cart-dialog[open],
  .cart-dialog[open]::backdrop {
    animation: none;
  }
}
</style>