<script setup lang="ts">
import { ref } from 'vue'
import { api, message } from './localData'
const props = defineProps<{ role: 'admin' | 'rider' | 'customer'; fixed?: string }>()
const emit = defineEmits<{ verified: [email: string] }>()
const preview = import.meta.env.DEV && import.meta.env.VITE_QB_RIDER_PREVIEW === 'yes'
const email = ref(props.fixed || (preview ? props.role + '@example.test' : '')),
  sent = ref(false),
  pin = ref(''),
  busy = ref(false),
  error = ref('')
async function submit(resend = false) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    if (!sent.value || resend) {
      await api(props.role + '/send', { email: email.value })
      sent.value = true
      pin.value = ''
    } else {
      await api(props.role + '/verify', { email: email.value, code: pin.value })
      emit('verified', email.value.trim().toLowerCase())
    }
  } catch (e) {
    error.value = message(e)
  } finally {
    busy.value = false
  }
}
function change() {
  sent.value = false
  pin.value = ''
  error.value = ''
}
</script>
<template>
  <div class="verify" @keydown.enter.prevent="submit()">
    <small v-if="preview"
      >Local preview · Use an @example.test address. Check PowerShell for your code.</small
    >
    <label
      >Email address<input
        v-model.trim="email"
        type="email"
        autocomplete="email"
        placeholder="name@example.com"
        :disabled="sent || busy || !!fixed"
    /></label>
    <template v-if="sent">
      <label
        >Verification code<input
          v-model.trim="pin"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength="6"
          placeholder="6 digits"
      /></label>
      <small role="status"
        >{{ preview ? 'Look in PowerShell.' : 'Check your inbox.' }} The code expires in five
        minutes.</small
      >
      <div class="helpers">
        <button type="button" :disabled="busy" @click="submit(true)">Resend code</button
        ><button v-if="!fixed" type="button" :disabled="busy" @click="change">Change email</button>
      </div>
    </template>
    <p role="alert" v-if="error">{{ error }}</p>
    <button
      type="button"
      class="verify-action"
      :disabled="busy || (!sent ? !email : pin.length !== 6)"
      @click="submit()"
    >
      {{ busy ? 'Please wait…' : sent ? 'Verify email' : 'Send email code' }}
    </button>
  </div>
</template>
<style scoped>
.verify {
  display: grid;
  gap: 15px;
  min-width: 0;
  text-align: left;
}
.verify label {
  display: grid;
  gap: 7px;
  font-size: 15px;
  font-weight: 600;
}
.verify input {
  min-width: 0;
  width: 100%;
  border: 1px solid #8888;
  border-radius: 11px;
  color: inherit;
  background: #8881;
  padding: 15px;
  font: inherit;
  box-sizing: border-box;
}
.verify button {
  font: inherit;
  cursor: pointer;
  border: none;
}
.verify .verify-action {
  background: #de1735;
  color: white;
  padding: 15px;
  font-weight: 700;
  border-radius: 11px;
}
.verify button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.verify .helpers {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
.verify .helpers button {
  background: none;
  font-size: 14px;
  color: inherit;
  text-decoration: underline;
}
.verify p[role='alert'] {
  background: #641523;
  color: white;
  border-radius: 8px;
  padding: 10px;
  font-size: 14px;
}
</style>
