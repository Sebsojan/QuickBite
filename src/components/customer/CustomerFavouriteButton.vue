<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useCustomerFavouritesStore } from '../../stores/customerFavourites'

const props = defineProps<{
  restaurantId: string
}>()

const auth = useAuthStore()
const favourites = useCustomerFavouritesStore()
const route = useRoute()
const router = useRouter()

const saved = computed(() =>
  favourites.isFavourite(props.restaurantId),
)

function toggle() {
  if (!auth.isAuthenticated) {
    router.push({
      name: 'customer-login',
      query: { redirect: route.fullPath },
    })
    return
  }

  favourites.toggleFavourite(props.restaurantId)
}
</script>

<template>
  <button
    type="button"
    class="favourite-button"
    :class="{ saved }"
    :aria-pressed="saved"
    :aria-label="
      saved ? 'Remove from favourites' : 'Save to favourites'
    "
    @click="toggle"
  >
    <span class="heart" aria-hidden="true">
      {{ saved ? '♥' : '♡' }}
    </span>

    {{ saved ? 'Saved' : 'Save restaurant' }}
  </button>
</template>

<style scoped>
.favourite-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: white;
  border: 1px solid #ddd;
  border-radius: 9px;
  padding: 9px 15px;
  color: #555;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.heart {
  font-size: 23px;
  line-height: 1;
  color: #c90035;
}

.favourite-button:hover,
.favourite-button.saved {
  background: #fff0f4;
  border-color: #c90035;
  color: #c90035;
}

.favourite-button:active {
  transform: scale(0.94);
}

.favourite-button.saved .heart {
  animation: heart-pop 0.3s ease;
}

@keyframes heart-pop {
  50% {
    transform: scale(1.35);
  }
}

@media (prefers-reduced-motion: reduce) {
  .favourite-button.saved .heart {
    animation: none;
  }
}
</style>