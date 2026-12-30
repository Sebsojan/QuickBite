<script setup lang="ts">
import { icons } from './icons'
defineProps<{ name: string; size?: number }>()
</script>
<template>
  <svg
    aria-hidden="true"
    :width="size || 19"
    :height="size || 19"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    v-html="icons[name]"
  />
</template>
