<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAdminSession } from '../../stores/adminSession'
const session = useAdminSession()
const router = useRouter()
function logout() {
  session.logout()
  router.replace('/admin/login')
}
</script>
<template>
  <main>
    <img src="../../assets/admin/logo.webp" alt="QuickBite" width="205" />
    <h1>Admin dashboard</h1>
    <p>Signed in with the Sprint 1 demo account.</p>
    <button @click="logout">Sign out</button>
  </main>
</template>
<style scoped>
main { text-align:center; padding:12vh 1rem; font:16px system-ui; color:#19191b }
button { padding:14px 32px; background:#c40030; color:white; border:none; border-radius:10px; cursor:pointer; font:inherit }
</style>
