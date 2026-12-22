
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import QuickBiteLogo from '../../components/common/QuickBiteLogo.vue'
import { useRestaurantSession } from '../../stores/restaurantSession'
import RestaurantOnboardingSteps from '../../components/restaurant/RestaurantOnboardingSteps.vue'

const router = useRouter()
const session = useRestaurantSession()

const foodLicence = ref('')
const businessRegistration = ref('')
const error = ref('')

const canSubmit = computed(() =>
  Boolean(foodLicence.value && businessRegistration.value)
)

function selectDocument(
  event: Event,
  type: 'foodLicence' | 'businessRegistration',
) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  error.value = ''

  if (type === 'foodLicence') {
    foodLicence.value = file?.name ?? ''
  } else {
    businessRegistration.value = file?.name ?? ''
  }
}

async function submit() {
  if (!canSubmit.value) return

  const success = session.submitApplication({
    foodLicence: foodLicence.value,
    businessRegistration: businessRegistration.value,
  })

  if (!success) {
    error.value = 'Unable to submit your application.'
    return
  }

  await router.replace({ name: 'restaurant-approval-status' })
}
</script>

<template>
  <main class="documents-page">
    <header class="topbar">
      <QuickBiteLogo theme="dark" />
    </header>

<RestaurantOnboardingSteps :step="3" />

<section class="document-card">
      <h1>Verification documents</h1>

      <p class="description">
        Provide the required documents for restaurant verification.
      </p>

      <form @submit.prevent="submit">
        <label class="upload-card">
          <strong>Food licence *</strong>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            required
            @change="selectDocument($event, 'foodLicence')"
          />
        </label>

        <label class="upload-card">
          <strong>Business registration *</strong>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            required
            @change="selectDocument($event, 'businessRegistration')"
          />
        </label>

        <p class="note">
          Demo only. Use sample documents. No files are uploaded to a server.
        </p>

        <p v-if="error" class="error" role="alert">
          {{ error }}
        </p>

        <div class="actions">
          <button
            type="button"
            class="secondary"
            @click="router.push({ name: 'restaurant-profile' })"
          >
            Back
          </button>

          <button
            type="submit"
            class="primary"
            :disabled="!canSubmit"
          >
            Submit application
          </button>
        </div>
      </form>
    </section>
  </main>
</template>

<style scoped>
.documents-page {
font-family: Inter, system-ui, sans-serif;
  min-height: 100vh;
  background: #101010;
  color: #f5f5f5;
  padding: 24px clamp(16px, 6vw, 96px);
}

.topbar {
  padding-bottom: 24px;
  border-bottom: 1px solid #383838;
}

.document-card {
  max-width: 760px;
  margin: 40px auto;
  padding: clamp(20px, 4vw, 40px);
  background: #181818;
  border: 1px solid #383838;
  border-radius: 16px;
}

h1 {
  margin: 0 0 12px;
  font-size: 30px;
}

.description {
  color: #bdbdbd;
  margin-bottom: 28px;
}

.upload-card {
  display: grid;
  gap: 16px;
  padding: 24px;
  margin-bottom: 16px;
  border: 1px dashed #555;
  border-radius: 12px;
  background: #141414;
}

input {
  width: 100%;
  color: #ccc;
}

input::file-selector-button {
  padding: 10px 16px;
  margin-right: 12px;
  border: 1px solid #555;
  border-radius: 8px;
  background: #292929;
  color: white;
  cursor: pointer;
}

.note {
  color: #aaa;
  font-size: 13px;
}

.actions {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 24px;
}

button {
font: inherit;
  padding: 13px 24px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
}

.primary {
  background: #e4003c;
  color: white;
  border: none;
}

.secondary {
  background: transparent;
  color: white;
  border: 1px solid #555;
}

.primary:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.error {
  color: #ff6b81;
}
</style>
