
<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useRiderStore } from '../../stores/rider'

const router = useRouter()
const riderStore = useRiderStore()

const activeTab = ref<'login' | 'register'>('login')

const name = ref('')
const email = ref('')
const phone = ref('')
const password = ref('')
const confirmPassword = ref('')
const errorMessage = ref('')

function handleLogin() {
  errorMessage.value = ''

  if (!name.value.trim() || !email.value.trim() || !password.value) {
    errorMessage.value = 'Please fill in all login fields.'
    return
  }

  riderStore.login(name.value.trim(), email.value.trim())
  router.push('/rider/dashboard')
}

function handleRegister() {
  errorMessage.value = ''

  if (
    !name.value.trim() ||
    !email.value.trim() ||
    !phone.value.trim() ||
    !password.value ||
    !confirmPassword.value
  ) {
    errorMessage.value = 'Please fill in all registration fields.'
    return
  }

  if (password.value.length < 6) {
    errorMessage.value = 'Password must contain at least 6 characters.'
    return
  }

  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Passwords do not match.'
    return
  }

  // Sprint 1 mock registration
  riderStore.login(name.value.trim(), email.value.trim(), phone.value.trim())
  router.push('/rider/dashboard')
}
</script>

<template>
  <main class="auth-page">
    <section class="auth-card">

      <h1 class="brand">
        <span class="brand-q">Q</span><span class="brand-text">uickBite</span>
      </h1>

      <p class="rider-label">Rider Portal</p>

      <div class="tabs">
        <button
          :class="{ active: activeTab === 'login' }"
          @click="activeTab = 'login'; errorMessage = ''"
        >
          Login
        </button>

        <button
          :class="{ active: activeTab === 'register' }"
          @click="activeTab = 'register'; errorMessage = ''"
        >
          Register
        </button>
      </div>

      <!-- LOGIN FORM -->
      <form v-if="activeTab === 'login'" @submit.prevent="handleLogin">
        <h2>Welcome Back!</h2>
        <p class="subtitle">Sign in to manage your deliveries.</p>

        <div class="form-group">
          <label>Full Name</label>
          <input
            v-model="name"
            type="text"
            placeholder="Enter your name"
          />
        </div>

        <div class="form-group">
          <label>Email Address</label>
          <input
            v-model="email"
            type="email"
            placeholder="Enter your email"
          />
        </div>

        <div class="form-group">
          <label>Password</label>
          <input
            v-model="password"
            type="password"
            placeholder="Enter your password"
          />
        </div>

        <p v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </p>

        <button type="submit" class="submit-btn">
          Login
        </button>

        <p class="switch-text">
          Don't have an account?
          <span @click="activeTab = 'register'; errorMessage = ''">
            Register here
          </span>
        </p>
      </form>

      <!-- REGISTRATION FORM -->
      <form v-else @submit.prevent="handleRegister">
        <h2>Create Rider Account</h2>
        <p class="subtitle">Register to start delivering with QuickBite.</p>

        <div class="form-group">
          <label>Full Name</label>
          <input
            v-model="name"
            type="text"
            placeholder="Enter your full name"
          />
        </div>

        <div class="form-group">
          <label>Email Address</label>
          <input
            v-model="email"
            type="email"
            placeholder="Enter your email"
          />
        </div>

        <div class="form-group">
          <label>Phone Number</label>
          <input
            v-model="phone"
            type="tel"
            placeholder="Enter your phone number"
          />
        </div>

        <div class="form-group">
          <label>Password</label>
          <input
            v-model="password"
            type="password"
            placeholder="Create a password"
          />
        </div>

        <div class="form-group">
          <label>Confirm Password</label>
          <input
            v-model="confirmPassword"
            type="password"
            placeholder="Confirm your password"
          />
        </div>

        <p v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </p>

        <button type="submit" class="submit-btn">
          Create Account
        </button>

        <p class="switch-text">
          Already have an account?
          <span @click="activeTab = 'login'; errorMessage = ''">
            Login here
          </span>
        </p>
      </form>

      <p class="demo-note">
        Sprint 1 demonstration – mock registration and login only.
      </p>

    </section>
  </main>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.auth-page {
  min-height: 100vh;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: #f4f6f9;
}

.auth-card {
  width: 100%;
  max-width: 440px;
  padding: 35px;
  background: #ffffff;
  border-radius: 16px;
  box-shadow: 0 8px 30px #00000012;
  text-align: center;
}

.brand {
  margin: 0;
  font-size: 34px;
  font-weight: 800;
}

.brand-q {
  color: #e31e24;
  font-style: italic;
}

.brand-text {
  color: #111111;
  font-style: italic;
}

.rider-label {
  margin: 5px 0 25px;
  color: #e31e24;
  font-weight: 700;
  font-style: italic;
}

.tabs {
  display: flex;
  margin-bottom: 25px;
  border-bottom: 2px solid #eeeeee;
}

.tabs button {
  flex: 1;
  padding: 12px;
  border: none;
  background: transparent;
  color: #777777;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}

.tabs button.active {
  color: #e31e24;
  border-bottom: 3px solid #e31e24;
}

.auth-card h2 {
  margin-bottom: 8px;
  color: #111111;
}

.subtitle {
  margin-bottom: 24px;
  color: #777777;
  font-size: 14px;
}

.form-group {
  margin-bottom: 16px;
  text-align: left;
}

.form-group label {
  display: block;
  margin-bottom: 7px;
  color: #333333;
  font-size: 14px;
  font-weight: 600;
}

.form-group input {
  width: 100%;
  padding: 12px;
  border: 1px solid #dddddd;
  border-radius: 8px;
  outline: none;
  font-size: 14px;
}

.form-group input:focus {
  border-color: #e31e24;
}

.submit-btn {
  width: 100%;
  padding: 13px;
  margin-top: 8px;
  border: none;
  border-radius: 8px;
  background: #e31e24;
  color: white;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
}

.submit-btn:hover {
  background: #bd171c;
}

.error-message {
  color: #e31e24;
  font-size: 13px;
  text-align: left;
}

.switch-text {
  margin-top: 20px;
  font-size: 13px;
  color: #777777;
}

.switch-text span {
  color: #e31e24;
  font-weight: 700;
  cursor: pointer;
}

.demo-note {
  margin-top: 22px;
  color: #999999;
  font-size: 11px;
}

@media (max-width: 480px) {
  .auth-card {
    padding: 25px 20px;
  }
}
</style>
