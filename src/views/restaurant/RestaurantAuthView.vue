<script setup lang="ts">
import QuickBiteLogo from '../../components/common/QuickBiteLogo.vue'
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import restaurantPhoto from '../../assets/restaurant-sign-in.webp'
import registrationPhoto from '../../assets/restaurant-registration.webp'
import RestaurantOnboardingSteps from '../../components/restaurant/RestaurantOnboardingSteps.vue'
import {
  restaurantDemoAccounts,
  restaurantDemoPassword,
  useRestaurantSession,
  validPhone,
} from '../../stores/restaurantSession'

const props = defineProps<{ mode: 'login' | 'register' | 'reset' }>()
const session = useRestaurantSession()
const router = useRouter()

const labels = {
  login: { title: 'Restaurant sign in', description: 'Use your business email to access your restaurant workspace.' },
  register: {
  title: 'Create your account',
  description: 'Set up your restaurant partner account.',
},
  reset: { title: 'Reset your password', description: 'Enter the business email you used to register.' },
}

const email = ref('')
const password = ref('')
const confirmation = ref('')
const phone = ref('')
const owner = ref('')
const showPassword = ref(false)
const showConfirmationPassword = ref(false)
const message = ref('')
const submitted = ref(false)
const heading = ref<HTMLElement>()
const confirmationInput = ref<HTMLInputElement>()
const passwordMismatch = ref(false)
const title = computed(() => {
  if (!submitted.value) return labels[props.mode].title
  return props.mode === 'register' ? 'Registration submitted' : 'Check your email'
})

watch(() => props.mode, async (mode) => {
  if (mode !== 'reset') email.value = ''
  password.value = ''
  confirmation.value = ''
  phone.value = ''
  owner.value = ''
  showPassword.value = false
  showConfirmationPassword.value = false
  passwordMismatch.value = false
  message.value = ''
  submitted.value = false
  await nextTick()
  heading.value?.focus()
})

function fillDemoAccount(address: string) {
  email.value = address
  password.value = restaurantDemoPassword
  message.value = ''
}

async function showConfirmation() {
  submitted.value = true
  await nextTick()
  heading.value?.focus()
}

async function submit() {
  message.value = ''

  if (props.mode === 'reset') {
    await showConfirmation()
    return
  }

  if (props.mode === 'register') {
    if (password.value !== confirmation.value) {
      passwordMismatch.value = true
      await nextTick()
      confirmationInput.value?.focus()
      return
    }

    if (!validPhone(phone.value)) {
  message.value = 'Enter a valid Indian phone number.'
  return
}

if (!session.register(
  owner.value.trim(),
  email.value,
  phone.value,
  password.value,
)) {
  message.value = 'This email already has a restaurant account.'
  return
}

password.value = ''
confirmation.value = ''

await router.replace({ name: 'restaurant-profile' })
return
  }

  const result = session.signIn(email.value, password.value)
  if (result === 'invalid') {
    message.value = 'Email or password is incorrect.'
    return
  }
  if (result === 'pending') {
  await router.replace({ name: 'restaurant-approval-status' })
  return
}

  await router.replace({ name: result === 'profile' ? 'restaurant-profile' : 'restaurant-dashboard' })
}
</script>

<template>
  <main class="auth" :class="{ registration: mode === 'register' }">
    <div v-if="mode === 'register'" class="registration-top">
  <div class="registration-bar">
    <RouterLink class="brand" :to="{ name: 'home' }">
      <QuickBiteLogo theme="dark" />
    </RouterLink>

    <RouterLink
      class="registration-sign-in"
      :to="{ name: 'restaurant-login' }"
    >
      Sign in
    </RouterLink>
  </div>

  <RestaurantOnboardingSteps :step="1" />
</div>

    <div class="auth-panel">
      <div class="auth-content">
        <RouterLink v-if="mode !== 'register'" class="brand" :to="{ name: 'home' }">
          <QuickBiteLogo theme="dark" />
        </RouterLink>
        <header>
          <h1 ref="heading" tabindex="-1">{{ title }}</h1>
          <p v-if="!submitted">{{ labels[mode].description }}</p>
        </header>

        <div v-if="submitted" class="confirmation">
          <p v-if="mode === 'register'">
            Your registration has been submitted for admin approval. Once approved, you can sign in and complete your
            restaurant profile.
          </p>
          <template v-else>
            <p>If an account exists for this email, we’ll send a password reset link.</p>
            <p class="note">Sprint 1 demo. No email was sent.</p>
          </template>
          <RouterLink class="primary" :to="{ name: 'restaurant-login' }">Return to sign in</RouterLink>
        </div>

        <template v-else>
          <form @submit.prevent="submit" @input="message = ''">
            <div v-if="mode === 'register'" class="registration-names">
  <label class="field">
    Owner or manager name
    <input
      v-model.trim="owner"
      name="owner"
      autocomplete="name"
      pattern=".*\S.*"
      required
    />
  </label>

  <label class="field">
    Phone number
    <input
      v-model.trim="phone"
      type="tel"
      name="phone"
      autocomplete="tel"
      placeholder="+91 98765 43210"
      required
    />
  </label>
</div>

            <label class="field">
              Business email
              <input v-model.trim="email" type="email" name="email" autocomplete="username"
                placeholder="you@restaurant.com" required />
            </label>

            <template v-if="mode !== 'reset'">
              <div class="field">
                <label for="restaurant-password">Password</label>
                <div class="password-field">
                  <input id="restaurant-password" v-model="password" name="password"
                    :type="showPassword ? 'text' : 'password'"
                    :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
                    :minlength="mode === 'register' ? 8 : undefined"
                    :aria-describedby="mode === 'register' ? 'password-hint' : undefined" required
                    @input="passwordMismatch = false" />
                  <button type="button" :aria-label="showPassword ? 'Hide password' : 'Show password'"
                    @click="showPassword = !showPassword">
                    <svg v-if="!showPassword" width="20" height="20" viewBox="0 0 24 24" fill="none"
                      stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"
                      aria-hidden="true">
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>

                    <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                      <path d="M3 3l18 18" />
                    </svg>
                  </button>
                </div>
                <span v-if="mode === 'register'" id="password-hint" class="note">Use at least 8 characters.</span>
              </div>
              <div v-if="mode === 'register'" class="field">
                <label for="restaurant-confirmation">Confirm password</label>
                <div class="password-field">
  <input
    id="restaurant-confirmation"
    ref="confirmationInput"
    v-model="confirmation"
    name="confirm-password"
    :type="showConfirmationPassword ? 'text' : 'password'"
    autocomplete="new-password"
    :aria-invalid="passwordMismatch || undefined"
    :aria-describedby="passwordMismatch ? 'confirmation-error' : undefined"
    required
    @input="passwordMismatch = false"
  />

  <button
    type="button"
    :aria-label="showConfirmationPassword ? 'Hide password' : 'Show password'"
    @click="showConfirmationPassword = !showConfirmationPassword"
  >
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      <path v-if="showConfirmationPassword" d="M3 3l18 18" />
    </svg>
  </button>
</div>
                <span v-if="passwordMismatch" id="confirmation-error" class="field-error" role="alert">Passwords must
                  match.</span>
              </div>
              <RouterLink v-if="mode === 'login'" class="forgot" :to="{ name: 'restaurant-forgot-password' }">Forgot
                password?</RouterLink>
            </template>

            <p v-if="message" class="form-message" role="alert">{{ message }}</p>
            <button class="primary" type="submit">
              {{ mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account & continue' : 'Send reset link' }}
            </button>
          </form>

          <p v-if="mode === 'login'" class="alternate">
            New to QuickBite? <RouterLink :to="{ name: 'restaurant-register' }">Register your restaurant</RouterLink>
          </p>
          <p v-else-if="mode === 'reset'" class="alternate">
            <RouterLink :to="{ name: 'restaurant-login' }">Back to sign in</RouterLink>
          </p>

          <details v-if="mode === 'login'" class="demo">
            <summary>Try a demo account</summary>
            <p class="note">Choose an account to fill in sample credentials.</p>
            <div class="demo-options">
              <button v-for="account in restaurantDemoAccounts" :key="account.email" type="button"
                @click="fillDemoAccount(account.email)">
                {{ account.label }}
              </button>
            </div>
          </details>
          <p v-else-if="mode === 'register'" class="note">
            Sprint 1 demo. Use a sample email and password.
          </p>
        </template>
      </div>
    </div>

    <aside v-if="mode === 'register'" class="registration-guide">
  <img
    :src="registrationPhoto"
    alt="Chef preparing a restaurant dish"
  />
</aside>

    <aside v-if="mode !== 'register'" class="auth-visual" aria-hidden="true">
      <img :src="restaurantPhoto" alt="" fetchpriority="high" />
    </aside>
  </main>
</template>

<style scoped>
.auth {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.92fr);
  align-items: stretch;
  min-height: 100svh;
  box-sizing: border-box;
  padding: 1rem;
  background: #f7f6f0;
  color: #19291f;
  font-family: system-ui, sans-serif;
}

.auth-panel {
  display: grid;
  align-items: center;
  justify-items: center;
}

.auth-content {
  width: min(100%, 27rem);
  box-sizing: border-box;
  padding: clamp(1.25rem, 4.4vw, 3rem) 0;
}

.auth-visual {
  position: relative;
  min-height: 35rem;
  border-radius: 1.6rem;
  overflow: hidden;
  background: #1e392d;
}

.auth-visual img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.brand {
  display: inline-flex;
  gap: 0.6rem;
  align-items: center;
  color: #153e2a;
  font-size: 1.28rem;
  font-weight: 800;
  letter-spacing: -0.05em;
  text-decoration: none;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 2.15rem;
  height: 2.15rem;
  border-radius: 0.65rem;
  background: #153e2a;
  color: #f6edcf;
  font-size: 1.4rem;
}

header {
  margin: clamp(2rem, 5vw, 4rem) 0 1.75rem;
}

h1 {
  margin: 0;
  font-size: clamp(2rem, 4vw, 3.25rem);
  line-height: 1.02;
  letter-spacing: -0.06em;
}

header p,
.confirmation p {
  margin: 0.85rem 0 0;
  color: #46574c;
  line-height: 1.55;
}

form,
.field {
  display: grid;
  gap: 0.45rem;
}

form {
  gap: 1rem;
}

.field {
  font-size: 0.92rem;
  font-weight: 650;
}

input,
button {
  box-sizing: border-box;
  min-width: 0;
  font: inherit;
}

input {
  width: 100%;
  min-height: 3rem;
  padding: 0.7rem 0.85rem;
  border: 1px solid #87968b;
  border-radius: 0.7rem;
  background: #fffefa;
  color: #19291f;
  font-size: 1rem;
  font-weight: 400;
}

input::placeholder {
  color: #627066;
}

.password-field {
  position: relative;
}

.password-field input {
  padding-right: 4.75rem;
}

.password-field button {
  position: absolute;
  inset: 0.35rem 0.4rem 0.35rem auto;
  padding-inline: 0.55rem;
  border: 0;
  border-radius: 0.45rem;
  background: transparent;
  color: #21563d;
  cursor: pointer;
}

.forgot {
  justify-self: end;
  font-size: 0.9rem;
}

a {
  color: #21563d;
  font-weight: 650;
  text-underline-offset: 0.15em;
}

.primary {
  display: grid;
  place-items: center;
  width: 100%;
  min-height: 3.15rem;
  box-sizing: border-box;
  padding: 0.75rem 1rem;
  border: 0;
  border-radius: 0.7rem;
  background: #153e2a;
  color: #fff;
  font: inherit;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}

.primary:hover {
  background: #245c40;
}

:focus-visible {
  outline: 2px solid #236340;
  outline-offset: 3px;
}

.alternate {
  margin: 1.25rem 0;
  font-size: 0.9rem;
  color: #46574c;
}

.note {
  font-size: 0.85rem;
  color: #46574c;
  font-weight: 400;
}

.form-message {
  margin: 0;
  padding: 0.8rem 0.9rem;
  border-radius: 0.65rem;
  background: #f4e7d0;
  color: #613d15;
  line-height: 1.45;
}

.field-error {
  color: #9a2c24;
}

.confirmation .primary {
  margin-top: 1.5rem;
}

.demo {
  margin-top: 1.4rem;
  padding-top: 1rem;
  border-top: 1px solid #cbd3c9;
}

.demo summary {
  width: fit-content;
  color: #28523b;
  font-size: 0.875rem;
  font-weight: 650;
  cursor: pointer;
}

.demo-options {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.demo-options button {
  padding: 0.35rem 0.55rem;
  border: 1px solid #aab8aa;
  border-radius: 0.4rem;
  background: transparent;
  color: #254f38;
  font-size: 0.8rem;
  cursor: pointer;
}

.demo-options button:hover {
  background: #e3ecdf;
}

@media (max-width: 760px) {
  .auth {
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    padding: 1.25rem;
  }

  .auth-visual {
    display: none;
  }
}

.registration {
  grid-template-columns: minmax(16rem, 24rem) minmax(0, 38rem);
  grid-template-rows: auto 1fr;
  align-content: start;
  align-items: start;
  justify-content: center;
  gap: clamp(1.75rem, 5vw, 5.5rem);
  padding: 0 clamp(1.25rem, 5vw, 4rem) 4rem;
  background: #fbf8f2;
}

.registration-bar {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 5.25rem;
  border-bottom: 1px solid #ddd8ce;
}

.registration-sign-in {
  padding: 0.45rem 0.9rem;
  border: 1px solid #adbaaf;
  border-radius: 999px;
  background: #fffefa;
  font-size: 0.875rem;
  text-decoration: none;
}

.registration-sign-in:hover {
  background: #e6eee6;
}

.registration-guide {
  grid-column: 1;
  grid-row: 2;
  overflow: hidden;
  border-radius: 1.3rem;
  background: #153e2a;
  color: #fffefa;
}

.registration-guide img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 12 / 5;
  object-fit: cover;
}

.guide-content {
  padding: clamp(1.25rem, 3vw, 2rem);
}

.guide-content h2 {
  margin: 0;
  font-size: 1.35rem;
  letter-spacing: -0.025em;
}

.guide-content ol {
  display: grid;
  gap: 1.1rem;
  margin: 1.35rem 0 0;
  padding-inline-start: 1.4rem;
}

.guide-content li {
  padding-inline-start: 0.3rem;
}

.guide-content li::marker {
  font-weight: 750;
  color: #e9c28a;
}

.guide-content li[aria-current] strong {
  color: #f2d4a5;
}

.guide-content li span {
  display: block;
  margin-top: 0.2rem;
  color: #e1ece4;
  font-size: 0.875rem;
  line-height: 1.45;
}

.registration .auth-panel {
  grid-column: 2;
  grid-row: 2;
  display: block;
  min-width: 0;
}

.registration .auth-content {
  width: 100%;
  padding: clamp(1.25rem, 4vw, 2.5rem);
  border: 1px solid #e1dbcf;
  border-radius: 1.3rem;
  background: #fffefa;
  box-shadow: 0 12px 38px #3227160c;
}

.registration header {
  margin: 0 0 1.65rem;
}

.registration h1 {
  font-size: clamp(2rem, 3.5vw, 2.8rem);
  letter-spacing: -0.055em;
}

.registration-names {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: end;
  gap: 0.75rem;
}

.registration .note {
  margin-bottom: 0;
}

@media (max-width: 760px) {
  .registration {
    grid-template-columns: minmax(0, 34rem);
    grid-template-rows: auto auto auto;
    gap: 1.5rem;
    padding: 0 1rem 2rem;
  }

  .registration-bar {
    min-height: 4.25rem;
  }

  .registration .auth-panel {
    grid-column: 1;
    grid-row: 2;
  }

  .registration-guide {
    grid-row: 3;
  }
}

@media (max-width: 480px) {
  .registration-names {
    grid-template-columns: 1fr;
  }
}

/* QuickBite dark brand theme */

.auth {
  background: #101010;
  color: #f5f5f5;
  color-scheme: dark;
}

.auth-visual {
  background: #181818;
}

.brand {
  color: #f5f5f5;
}

header p,
.confirmation p,
.alternate,
.note {
  color: #b1b1b1;
}

input {
  background: #181818;
  border-color: #343434;
  color: #f5f5f5;
}

input::placeholder {
  color: #999999;
}

.password-field button,
a,
.demo summary {
  color: #ff7896;
}

.primary {
  background: #cf0031;
  color: #ffffff;
}

.primary:hover {
  background: #ad0029;
}

:focus-visible {
  outline-color: #ff7896;
}

.form-message {
  background: #302022;
  color: #ffb4b4;
}

.field-error {
  color: #ff9b9b;
}

.demo {
  border-color: #343434;
}

.demo-options button {
  background: #181818;
  border-color: #444444;
  color: #f5f5f5;
}

.demo-options button:hover {
  background: #292929;
}

.registration {
  background: #101010;
}

.registration-bar {
  border-color: #343434;
}

.registration-sign-in {
  background: #181818;
  border-color: #444444;
  color: #f5f5f5;
}

.registration-sign-in:hover {
  background: #292929;
}

.registration-guide {
  background: #181818;
  color: #f5f5f5;
  border: 1px solid #343434;
}

.guide-content li::marker,
.guide-content li[aria-current] strong {
  color: #ff7896;
}

.guide-content li span {
  color: #b1b1b1;
}

.registration .auth-content {
  background: #181818;
  border-color: #343434;
  box-shadow: none;
}

.password-field input {
  padding-right: 3rem;
}

.password-field button {
  display: grid;
  place-items: center;
  width: 2.5rem;
  padding: 0;
  color: #b1b1b1;
}

.password-field button:hover {
  color: #f5f5f5;
}

.registration {
  grid-template-columns: minmax(0, 5fr) minmax(0, 8fr);
  grid-template-rows: auto auto;
  column-gap: 28px;
  row-gap: 24px;
  align-items: stretch;
  padding: 0 clamp(20px, 6vw, 96px) 40px;
}

.registration-top {
  max-width: none;
}

.registration-guide {
  position: relative;
  min-height: 440px;
  border-radius: 14px;
  overflow: hidden;
}

.registration-guide img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  aspect-ratio: auto;
  object-fit: cover;
}

.registration .auth-content {
  padding: clamp(24px, 4vw, 48px);
  border-radius: 14px;
}

@media (max-width: 760px) {
  .registration {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto auto;
    gap: 20px;
    padding: 0 16px 24px;
  }

  .registration-guide {
    grid-column: 1;
    grid-row: 3;
    min-height: 230px;
  }
}
.registration > .registration-top {
  grid-column: 1 / -1;
  grid-row: 1;
  width: 100%;
  min-width: 0;
}

.registration-top .registration-bar {
  width: 100%;
}
</style>
