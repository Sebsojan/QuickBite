<script setup lang="ts">
import logo from '../../assets/branding/quickbite-logo.png'

withDefaults(
  defineProps<{
    theme?: 'light' | 'dark'
  }>(),
  {
    theme: 'light',
  },
)
</script>

<template>
  <span class="qb-logo">
    <img
      :src="logo"
      alt="QuickBite"
      class="qb-logo-original"
    />

    <img
      v-if="theme === 'dark'"
      :src="logo"
      alt=""
      aria-hidden="true"
      class="qb-logo-white"
    />
  </span>
</template>

<style scoped>
.qb-logo {
  position: relative;
  display: inline-block;
  width: 180px;
  max-width: 100%;
  line-height: 0;
}

.qb-logo-original {
  display: block;
  width: 100%;
  height: auto;
}

.qb-logo-white {
  position: absolute;
  inset: 0;
  width: 100%;
  height: auto;
  filter: brightness(0) invert(1);
  clip-path: inset(0 0 0 26%);
  pointer-events: none;
}
</style>