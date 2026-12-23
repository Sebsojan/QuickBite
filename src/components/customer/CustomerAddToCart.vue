<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { MenuItem } from '../../types'
import { useCartStore } from '../../stores/cart'

const props = defineProps<{
  item: MenuItem
}>()

const cart = useCartStore()
const plusButton = ref<HTMLButtonElement | null>(null)

const quantity = computed(() =>
  cart.items.find(
    (entry) => entry.menuItem.id === props.item.id,
  )?.quantity ?? 0,
)

async function increase() {
  const wasEmpty = quantity.value === 0

  cart.addItem(props.item)

  if (wasEmpty && quantity.value > 0) {
    await nextTick()
    plusButton.value?.focus()
  }
}

function decrease() {
  cart.updateQuantity(
    props.item.id,
    quantity.value - 1,
  )
}
</script>

<template>
  <div class="cart-control">
    <button
      v-if="quantity === 0"
      type="button"
      class="add-button"
      :disabled="!item.isAvailable"
      :aria-label="`Add ${item.name} to cart`"
      @click="increase"
    >
      {{ item.isAvailable ? 'ADD +' : 'Unavailable' }}
    </button>

    <div v-else class="quantity-control">
      <button
        type="button"
        :aria-label="`Remove one ${item.name}`"
        @click="decrease"
      >
        −
      </button>

      <span class="quantity-count" aria-live="polite">
        <span :key="quantity" class="quantity-value">
          {{ quantity }}
        </span>
      </span>

      <button
        ref="plusButton"
        type="button"
        :disabled="!item.isAvailable"
        :aria-label="`Add one ${item.name}`"
        @click="increase"
      >
        +
      </button>
    </div>
  </div>
</template>

<style scoped>
.cart-control {
  display: inline-flex;
}

.add-button {
  min-height: 38px;
  min-width: 96px;
  padding: 10px 18px;
  border: none;
  border-radius: 10px;
  background: #c90035;
  color: white;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s ease, background 0.2s ease;
}

.add-button:hover {
  background: #a9002d;
}

.add-button:active,
.quantity-control button:active {
  transform: scale(0.9);
}

.quantity-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 38px;
  border: 1px solid #c90035;
  border-radius: 10px;
  background: #fff0f3;
  overflow: hidden;
  animation: control-appear 0.25s ease-out;
}

.quantity-control button {
  width: 36px;
  height: 38px;
  border: none;
  background: transparent;
  color: #c90035;
  font-size: 20px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s ease, background 0.2s ease;
}

.quantity-control button:hover {
  background: #fbd5df;
}

.quantity-count {
  min-width: 26px;
  text-align: center;
  color: #c90035;
  font-size: 15px;
  font-weight: 700;
}

.quantity-value {
  display: inline-block;
  animation: quantity-pop 0.25s ease-out;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@keyframes control-appear {
  from {
    opacity: 0;
    transform: scale(0.9);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes quantity-pop {
  0% {
    transform: scale(0.8);
  }

  50% {
    transform: scale(1.3);
  }

  100% {
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation: none !important;
    transition: none !important;
  }
}
</style>