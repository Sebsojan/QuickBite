<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import foodImage from '../../assets/restaurant-dashboard/food-spread.webp'

const props = defineProps<{
  mode: 'login' | 'register'
}>()

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const name = ref('')
const email = ref('')
const password = ref('')
const confirmation = ref('')
const showPassword = ref(false)
const message = ref('')

const isRegister = computed(() =>
  props.mode === 'register',
)

watch(() => props.mode, () => {
  password.value = ''
  confirmation.value = ''
  message.value = ''
  showPassword.value = false
})

async function submit() {
  message.value = ''

  if (isRegister.value) {
    if (password.value !== confirmation.value) {
      message.value = 'Passwords do not match.'
      return
    }

    if (!await auth.register(
      name.value,
      email.value,
      password.value,
    )) {
      message.value = 'Invalid details or email already registered.'
      return
    }
  } else {
    if (!await auth.login(email.value, password.value)) {
      message.value = 'Email or password is incorrect.'
      return
    }
  }

  password.value = ''
  confirmation.value = ''

  const redirect = route.query.redirect

  if (
    typeof redirect === 'string' &&
    redirect.startsWith('/') &&
    !redirect.startsWith('//')
  ) {
    const target = router.resolve(redirect)

    const allowedRoutes = [
      'customer-checkout',
      'customer-orders',
      'order-confirmation',
      'customer-order-tracking',
      'customer-favourites',
'customer-restaurant-details',
    ]

    if (allowedRoutes.includes(String(target.name))) {
      await router.replace(target.fullPath)
      return
    }
  }

  await router.replace({ name: 'customer-menu' })
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-image">
      <img :src="foodImage" alt="Delicious Indian food" />

      <div class="image-content">
        <h2>Your favourites.<br />Delivered.</h2>
        <p>Discover great food with QuickBite.</p>
      </div>
    </div>

    <section class="auth-form-panel">
      <form class="auth-form" @submit.prevent="submit">
        <h1>
          {{ isRegister ? 'Create your account' : 'Welcome back' }}
        </h1>

        <p class="subtitle">
          {{
            isRegister
              ? 'Sign up to order your favourite food.'
              : 'Sign in to continue ordering.'
          }}
        </p>

        <label v-if="isRegister">
          Full name

          <input
            v-model="name"
            type="text"
            autocomplete="name"
            placeholder="Enter your name"
            required
          />
        </label>

        <label>
          Email address

          <input
            v-model="email"
            type="email"
            autocomplete="email"
            placeholder="you@example.com"
            required
          />
        </label>

        <label for="customer-password">Password</label>

        <div class="password-field">
          <input
            id="customer-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            :autocomplete="isRegister ? 'new-password' : 'current-password'"
            :minlength="isRegister ? 8 : undefined"
            placeholder="Enter your password"
            required
          />

          <button
            type="button"
            :aria-pressed="showPassword"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Hide' : 'Show' }}
          </button>
        </div>

        <label v-if="isRegister">
          Confirm password

          <input
            v-model="confirmation"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="new-password"
            placeholder="Confirm your password"
            required
          />
        </label>

        <p v-if="message" class="error-message" role="alert">
          {{ message }}
        </p>

        <button type="submit" class="submit-button">
          {{ isRegister ? 'Create account' : 'Sign in' }}
        </button>

        <p class="switch-mode">
          {{
            isRegister
              ? 'Already have an account?'
              : "Don't have an account?"
          }}

          <RouterLink
            :to="{
              name: isRegister
                ? 'customer-login'
                : 'customer-register',
              query: route.query,
            }"
          >
            {{ isRegister ? 'Sign in' : 'Register' }}
          </RouterLink>
        </p>

        <RouterLink
          :to="{ name: 'customer-menu' }"
          class="continue-guest"
        >
          Continue browsing
        </RouterLink>

        <p class="demo-note">
          Sprint 1 demo. Use sample credentials only.
        </p>
      </form>
    </section>
  </main>
</template>

<style scoped>
.auth-page {
  display: grid;
  grid-template-columns: 1fr 1fr;
  width: 100%;
  max-width: 1400px;
  margin: 40px auto;
  padding: 0 24px;
  box-sizing: border-box;
  gap: 28px;
}

.auth-image {
  position: relative;
  min-height: 620px;
  border-radius: 24px;
  overflow: hidden;
  background: #18181b;
}

.auth-image img {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  object-fit: cover;
}

.auth-image::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    transparent 30%,
    rgba(0, 0, 0, 0.85)
  );
}

.image-content {
  position: absolute;
  z-index: 1;
  bottom: 36px;
  left: 36px;
  right: 36px;
  color: white;
}

.image-content h2 {
  font-size: clamp(32px, 4vw, 48px);
  line-height: 1.1;
  margin: 0;
}

.auth-form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  background: white;
  border: 1px solid #e4e4e7;
  border-radius: 24px;
}

.auth-form {
  width: 100%;
  max-width: 430px;
}

.auth-form h1 {
  font-size: 32px;
  margin: 0;
}

.subtitle {
  color: #71717a;
  margin-bottom: 30px;
}

.auth-form label {
  display: block;
  margin-top: 18px;
  font-size: 14px;
  font-weight: 600;
}

.auth-form input {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 13px 14px;
  margin-top: 8px;
  border: 1px solid #d4d4d8;
  border-radius: 10px;
  background: #fafafa;
  font: inherit;
  font-size: 14px;
}

.auth-form input:focus {
  outline: 2px solid rgba(201, 0, 53, 0.15);
  border-color: #c90035;
}

.password-field {
  position: relative;
}

.password-field input {
  padding-right: 65px;
}

.password-field button {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  cursor: pointer;
  color: #71717a;
  font-size: 13px;
}

.submit-button {
  width: 100%;
  padding: 15px;
  margin-top: 24px;
  border: none;
  border-radius: 10px;
  background: #c90035;
  color: white;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.submit-button:hover {
  background: #a9002d;
}

.error-message {
  color: #b00030;
  background: #fff0f3;
  padding: 12px;
  border-radius: 8px;
  font-size: 13px;
}

.switch-mode {
  text-align: center;
  font-size: 14px;
  margin-top: 24px;
}

.switch-mode a,
.continue-guest {
  color: #c90035;
  font-weight: 600;
  text-decoration: none;
}

.continue-guest {
  display: block;
  text-align: center;
  font-size: 14px;
}

.demo-note {
  text-align: center;
  color: #71717a;
  font-size: 12px;
  margin-top: 24px;
}

@media (max-width: 760px) {
  .auth-page {
    grid-template-columns: 1fr;
    margin: 20px auto;
    padding: 0 16px;
  }

  .auth-image {
    min-height: 220px;
  }

  .image-content {
    bottom: 24px;
    left: 24px;
  }

  .auth-form-panel {
    padding: 28px 20px;
  }

  .auth-form h1 {
    font-size: 27px;
  }
}
</style>