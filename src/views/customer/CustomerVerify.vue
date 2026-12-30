<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useAuthStore } from '../../stores/auth'
import EmailCheck from '../rider/EmailCheck.vue'
import { api } from '../rider/localData'
const auth = useAuthStore()
const emit = defineEmits<{ verified: [] }>()
const ready = ref(false)
onMounted(async () => {
  try {
    const result = await api<{ email: string }>('customer/session')
    if (result.email === auth.currentUser?.email.toLowerCase()) {
      emit('verified')
      return
    }
  } catch {
    /* Expired or missing session. */
  }
  ready.value = true
})
</script>
<template>
  <section v-if="ready" class="check">
    <h3>Verify your email</h3>
    <p>Only you can get the delivery code for your order.</p>
    <EmailCheck
      v-if="auth.currentUser"
      :fixed="auth.currentUser.email"
      role="customer"
      @verified="emit('verified')"
    />
  </section>
</template>
<style scoped>
.check {
  margin: 14px 0;
  min-width: 0;
}
.check p {
  margin: 8px 0 14px;
}
</style>
