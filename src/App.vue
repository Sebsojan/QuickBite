<script setup lang="ts">
import AppNotifications from './components/common/AppNotifications.vue'
import { RouterView } from 'vue-router'
</script>

<template>
  <RouterView />
   <AppNotifications />
</template>

<style>
body {
  margin: 0;
}
</style>
