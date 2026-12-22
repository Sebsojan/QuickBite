
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import QuickBiteLogo from '../../components/common/QuickBiteLogo.vue'
import { useRestaurantSession } from '../../stores/restaurantSession'
import RestaurantOnboardingSteps from '../../components/restaurant/RestaurantOnboardingSteps.vue'

const router = useRouter()
const session = useRestaurantSession()

const account = computed(() => session.restaurant)
const showDetails = ref(false)
const message = ref('')

const status = computed(() => {
  if (account.value?.approved) return 'approved'
  return account.value?.applicationStatus ?? 'pending'
})

const submittedDate = computed(() => {
  if (!account.value?.submittedAt) return 'Not available'

  return new Date(account.value.submittedAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
})

async function signOut() {
  session.signOut()
  await router.replace({ name: 'restaurant-login' })
}
async function correctApplication() {
  if (session.startCorrection()) {
    await router.replace({ name: 'restaurant-profile' })
  }
}
async function refreshStatus() {
  if (account.value?.approved) {
    await router.replace({ name: 'restaurant-dashboard' })
    return
  }

  message.value = 'Mock application status checked.'
}
</script>

<template>
  <main class="approval-page">
    <header class="topbar">
      <QuickBiteLogo theme="dark" />

      <div class="header-actions">
        <span>{{ account?.name }}</span>
        <button class="link" @click="signOut">
          Sign out
        </button>
      </div>
    </header>

<RestaurantOnboardingSteps :step="status === 'approved' ? 5 : 4" />

<section class="status-card" aria-live="polite">
      <div class="status-icon" :class="status">
        <svg width="42" height="42" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5h5" />
        </svg>
      </div>

      <h1>
        {{
          status === 'approved'
            ? 'Your application is approved'
            : status === 'rejected'
              ? 'Your application was rejected'
              : 'Your application is under review'
        }}
      </h1>

      <span class="status-badge" :class="status">
        {{
          status === 'approved'
            ? 'Approved'
            : status === 'rejected'
              ? 'Rejected'
              : 'Pending approval'
        }}
      </span>

      <p class="description">
        {{
          status === 'approved'
            ? 'Your restaurant dashboard is ready.'
            : status === 'rejected'
              ? 'Your application has not been approved.'
              : 'Your restaurant details and verification documents are awaiting review. Your dashboard will be available once approved.'
        }}
      </p>
      <div v-if="status === 'rejected'" class="rejection-reason">
  <strong>Reason for rejection</strong>

  <p>{{ account?.rejectionReason || 'No reason provided.' }}</p>
</div>

      <div class="application-info">
        <div>
          <span>Application reference</span>
          <strong>{{ account?.applicationReference ?? 'Not available' }}</strong>
        </div>

        <div>
          <span>Submission date</span>
          <strong>{{ submittedDate }}</strong>
        </div>
      </div>

      <div class="actions">
        <button class="link" @click="showDetails = !showDetails">
          {{ showDetails ? 'Hide details' : 'View submitted details' }}
        </button>

        <button
  v-if="status === 'rejected'"
  class="secondary"
  @click="correctApplication"
>
  Correct application
</button>

<button
  v-else
  class="secondary"
  @click="refreshStatus"
>
  {{ status === 'approved' ? 'Open dashboard' : 'Refresh status' }}
</button>
      </div>

      <section v-if="showDetails" class="details">
        <h2>Application details</h2>

        <p>Restaurant: {{ account?.name }}</p>
        <p>Owner: {{ account?.owner }}</p>
        <p>Business email: {{ account?.email }}</p>
        <p>Food licence: {{ account?.documents?.foodLicence ?? 'Not available' }}</p>
        <p>Business registration: {{ account?.documents?.businessRegistration ?? 'Not available' }}</p>
      </section>

      <p v-if="message" class="message" role="status">
        {{ message }}
      </p>
    </section>
  </main>
</template>

<style scoped>
.approval-page {
font-family: Inter, system-ui, sans-serif;
  min-height: 100vh;
  padding: 24px clamp(16px, 6vw, 96px);
  background: #101010;
  color: #f5f5f5;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 24px;
  border-bottom: 1px solid #383838;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.status-card {
  max-width: 950px;
  margin: 48px auto;
  padding: clamp(24px, 5vw, 50px);
  text-align: center;
  border: 1px solid #444;
  border-radius: 16px;
  background: #171717;
}

.status-icon {
  display: grid;
  place-items: center;
  width: 86px;
  height: 86px;
  margin: 0 auto 20px;
  color: #ffb627;
  background: #342710;
  border-radius: 50%;
}

h1 {
  margin: 0 0 16px;
  font-size: clamp(25px, 4vw, 40px);
}

.status-badge {
  display: inline-block;
  padding: 8px 18px;
  border-radius: 30px;
  background: #342710;
  color: #ffb627;
  font-weight: 600;
}

.approved {
  background: #153321;
  color: #72da91;
}

.rejected {
  background: #411b22;
  color: #ff7185;
}

.description {
  max-width: 650px;
  margin: 20px auto 28px;
  color: #ccc;
  line-height: 1.6;
}

.application-info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  padding: 24px 0;
  border-top: 1px solid #444;
}

.application-info span {
  display: block;
  margin-bottom: 8px;
  color: #aaa;
}

.application-info strong {
  overflow-wrap: anywhere;
}

.actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 20px;
  margin-top: 24px;
}

button {
font: inherit;
  cursor: pointer;
  font-weight: 600;
}

.link {
  border: none;
  background: transparent;
  color: #ff416b;
  text-decoration: underline;
}

.secondary {
  padding: 12px 22px;
  background: transparent;
  border: 1px solid #777;
  border-radius: 8px;
  color: white;
}

.details {
  margin-top: 24px;
  padding: 20px;
  text-align: left;
  background: #111;
  border-radius: 12px;
  overflow-wrap: anywhere;
}

.message {
  margin-top: 20px;
  color: #aaa;
}

@media (max-width: 600px) {
  .application-info {
    grid-template-columns: 1fr;
  }

  .header-actions {
    gap: 10px;
  }

  .header-actions span {
    display: none;
  }
}
.rejection-reason {
  padding: 20px;
  margin: 24px 0;
  text-align: left;
  border: 1px solid #71303e;
  border-radius: 10px;
  background: #30191e;
  color: #ff9aaa;
}

.rejection-reason p {
  margin: 8px 0 0;
  overflow-wrap: anywhere;
}
</style>
