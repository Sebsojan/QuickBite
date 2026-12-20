<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main>
    <h1>QuickBite</h1>
    <RouterLink :to="{ name: 'restaurant-login' }">Restaurant sign in</RouterLink>
  </main>
</template>
