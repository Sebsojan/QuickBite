<script setup lang="ts">
import BusinessTimePicker from '../../components/common/BusinessTimePicker.vue'
import { computed, reactive, ref } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import QuickBiteLogo from '../../components/common/QuickBiteLogo.vue'
import RestaurantProfileOverview from '../../components/restaurant/RestaurantProfileOverview.vue'
import { showNotification } from '../../utils/notifications'
import RestaurantOnboardingSteps from '../../components/restaurant/RestaurantOnboardingSteps.vue'

import {
  validPinCode,
  validCity,
  validState,
  stateOptions,
  createEmptyProfile,
  cuisineOptions,
  workingDaysOptions,
  validateProfile,
  validPhone,
  useRestaurantSession,
  type RestaurantProfile,
} from '../../stores/restaurantSession'

const session = useRestaurantSession()
const router = useRouter()

const sections = [
  {
    key: 'business', title: 'Business details',
    icon: 'M3 9h18v12H3z M2 9l3-6h14l3 6 M9 21v-7h6v7'
  },
  {
    key: 'contact', title: 'Contact & location',
    icon: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6'
  },
  {
    key: 'operations', title: 'Business operations',
    icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v6l4 2'
  },
] as const

const activeSection = ref(0)
const cuisineSearch = ref('')
const error = ref('')

const identity = reactive({
  name: session.restaurant?.name ?? '',
  owner: session.restaurant?.owner ?? '',
  email: session.restaurant?.email ?? '',
})

const draft = reactive<RestaurantProfile>(
  createEmptyProfile(),
)

function restoreDraft() {
  const account = session.restaurant
  const profile = account?.profile

  identity.name = account?.name ?? ''
  identity.owner = account?.owner ?? ''
  identity.email = account?.email ?? ''

  Object.assign(
    draft,
    createEmptyProfile(),
    profile ?? {},
    {
      cuisines: [...(profile?.cuisines ?? [])],
      workingDays: [...(profile?.workingDays ?? [])],
    },
  )
  if (!profile && account?.phone) {
  draft.phone = account.phone
}
}

restoreDraft()

const hasCompletedProfile = computed(() => {
  const account = session.restaurant

  return Boolean(
    account?.profile &&
    Object.values(
      validateProfile(account, account.profile),
    ).every(Boolean),
  )
})

const editing = ref(
  !hasCompletedProfile.value ||
  session.restaurant?.applicationStatus === 'draft'
)

const validation = computed(() =>
  validateProfile(identity, draft),
)

const completedCount = computed(() =>
  Object.values(validation.value).filter(Boolean).length,
)

const completion = computed(() =>
  Math.round((completedCount.value / sections.length) * 100),
)

const canSave = computed(() =>
  completedCount.value === sections.length,
)

const incompleteSections = computed(() =>
  sections
    .filter((section) => !validation.value[section.key])
    .map((section) => section.title),
)

const currentSectionValid = computed(() =>
  validation.value[sections[activeSection.value]!.key],
)

const availableCuisines = computed(() => {
  const query = cuisineSearch.value.trim().toLowerCase()

  return cuisineOptions
    .filter(
      (item) =>
        item.toLowerCase().includes(query) &&
        !draft.cuisines.some(
          (selected) =>
            selected.toLowerCase() === item.toLowerCase(),
        ),
    )
    .slice(0, query ? cuisineOptions.length : 8)
})

const canAddCustom = computed(() => {
  const value = cuisineSearch.value.trim()

  return (
    value.length > 0 &&
    value.length <= 48 &&
    ![...cuisineOptions, ...draft.cuisines].some(
      (item) => item.toLowerCase() === value.toLowerCase(),
    )
  )
})

function addCuisine(value: string) {
  const clean = value.trim()

  if (
    !editing.value ||
    !clean ||
    clean.length > 48 ||
    draft.cuisines.length >= 5 ||
    draft.cuisines.some(
      (item) => item.toLowerCase() === clean.toLowerCase(),
    )
  ) {
    return
  }

  draft.cuisines.push(clean)
  cuisineSearch.value = ''
}

function removeCuisine(value: string) {
  if (!editing.value) return

  draft.cuisines = draft.cuisines.filter(
    (item) => item !== value,
  )
}

function toggleDay(day: string) {
  if (!editing.value) return

  if (draft.workingDays.includes(day)) {
    draft.workingDays = draft.workingDays.filter(
      (item) => item !== day,
    )
  } else {
    draft.workingDays.push(day)
  }

  draft.workingDays = workingDaysOptions.filter(
    (item) => draft.workingDays.includes(item),
  )
}

function selectSection(index: number) {
  activeSection.value = index
  error.value = ''
}

function startEditing() {
  restoreDraft()
  editing.value = true
  error.value = ''
}

function cancelEditing() {
  restoreDraft()
  editing.value = false
  error.value = ''

  showNotification({
    type: 'info',
    title: 'Changes discarded',
    message: 'Your saved profile remains unchanged.',
  })
}

async function save() {
  if (!editing.value) return

  if (!canSave.value) {
    error.value = 'Complete all required sections before saving.'

    const incomplete = sections.findIndex(
      (section) => !validation.value[section.key],
    )

    if (incomplete >= 0) {
      activeSection.value = incomplete
    }

    return
  }

  const isOnboarding = !hasCompletedProfile.value

  if (!session.saveProfile(draft, identity)) {
    error.value = 'Unable to save your profile.'
    return
  }

  editing.value = false
error.value = ''

if (session.restaurant?.applicationStatus === 'draft') {
  await router.replace({ name: 'restaurant-documents' })
  return
}

if (isOnboarding) {
  await router.replace({
    name: 'restaurant-dashboard',
  })

  showNotification({
    type: 'success',
    title: 'Restaurant profile completed',
    message: 'Your restaurant dashboard is ready.',
  })
} else {
  showNotification({
    type: 'success',
    title: 'Profile updated',
    message: 'Your restaurant information has been saved.',
  })
}
}

const hasUnsavedChanges = computed(() => {
  const account = session.restaurant
  const saved = account?.profile ?? createEmptyProfile()

  return (
    identity.name !== (account?.name ?? '') ||
    identity.owner !== (account?.owner ?? '') ||
    JSON.stringify(draft) !== JSON.stringify(saved)
  )
})

onBeforeRouteLeave(() => {
  if (!editing.value || !hasUnsavedChanges.value) {
    return true
  }

  return window.confirm('Discard your unsaved profile changes?')
})

</script>

<template>
  <RestaurantProfileOverview
    v-if="hasCompletedProfile && !editing"
    :profile="session.restaurant?.profile ?? draft"
    :restaurant-name="session.restaurant?.name ?? identity.name"
    :owner="session.restaurant?.owner ?? identity.owner"
    :email="identity.email"
    @edit="startEditing"
  />

  <main v-else class="profile-page">
    <div class="workspace">

      <header class="topbar">
        <QuickBiteLogo theme="dark" />

        <div class="header-actions">
          <span
  class="approved"
  :class="{ 'draft-badge': !session.restaurant?.approved }"
>
  <span class="status-dot"></span>
  {{ session.restaurant?.approved ? 'Approved' : 'Draft application' }}
</span>

          <button
  v-if="hasCompletedProfile && session.restaurant?.approved"
  class="secondary small-button"
  type="button"
  @click="router.push({ name: 'restaurant-dashboard' })"
>
  Dashboard
</button>
        </div>
      </header>

<RestaurantOnboardingSteps
  v-if="session.restaurant?.applicationStatus === 'draft'"
  :step="2"
/>

<div class="page-heading">
        <div>
          <h1>
            {{ hasCompletedProfile
              ? 'Restaurant Profile'
              : 'Complete your restaurant profile' }}
          </h1>

          <p>
            {{ hasCompletedProfile
              ? 'Manage your restaurant information.'
              : session.restaurant?.applicationStatus === 'draft'
  ? 'Complete all three sections to continue to verification documents.'
  : 'Complete all three sections to access your dashboard.' }}
          </p>
        </div>

        <button v-if="hasCompletedProfile && !editing" type="button" class="primary edit-button" @click="startEditing">
          Edit profile
        </button>
      </div>

      <section v-if="!hasCompletedProfile" class="progress-card">
        <div class="progress-heading">
          <span>Profile completion</span>
          <strong>{{ completion }}%</strong>
        </div>

        <div class="progress-track" role="progressbar" aria-label="Profile completion" :aria-valuenow="completion"
          :aria-valuemin="0" :aria-valuemax="100">
          <div class="progress-fill" :style="{ width: completion + '%' }"></div>
        </div>

        <small>{{ completedCount }} of 3 sections completed</small>
      </section>

      <nav class="section-navigation" aria-label="Profile sections">
        <button v-for="(section, index) in sections" :key="section.key" type="button" class="section-button"
          :class="{ active: activeSection === index }" :aria-pressed="activeSection === index"
          @click="selectSection(index)">
          <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="section.icon" />
          </svg>

          <span class="section-label">
            <strong>{{ section.title }}</strong>

            <small v-if="editing" :class="{ complete: validation[section.key] }">
              {{ validation[section.key]
                ? '✓ Completed'
                : 'Incomplete' }}
            </small>
          </span>
        </button>
      </nav>

      <form class="profile-card" @submit.prevent="save">

        <div class="section-heading">
          <h2>{{ sections[activeSection]?.title }}</h2>
        </div>

        <fieldset :disabled="!editing">

          <!-- BUSINESS DETAILS -->

          <div v-if="activeSection === 0" class="fields business-fields">

            <div class="two-columns">
              <label>
                <span class="field-label">Restaurant name <span v-if="editing" class="required-marker">*</span></span>
                <input v-model="identity.name" required />
              </label>

              <label>
                <span class="field-label">Owner or manager <span v-if="editing" class="required-marker">*</span></span>
                <input v-model="identity.owner" required />
              </label>
            </div>

            <label>
              <span class="field-label">
                Restaurant description
                <small class="optional-label">(optional)</small>
              </span>

              <textarea v-model="draft.description" rows="3" placeholder="Describe your restaurant..." />
            </label>

            <div class="field-group">
              <label><span class="field-label">Restaurant type <span v-if="editing"
                    class="required-marker">*</span></span></label>

              <div class="two-columns">
                <button v-for="type in ['Restaurant', 'Cloud kitchen'] as const" :key="type" type="button"
                  class="option-card" :class="{ selected: draft.restaurantType === type }"
                  :aria-pressed="draft.restaurantType === type" @click="draft.restaurantType = type">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"
                    stroke-linejoin="round" aria-hidden="true">
                    <path v-if="type === 'Restaurant'"
                      d="M4 3v6a3 3 0 0 0 6 0V3 M7 3v18 M19 3v18 M19 3c-4 2-5 6-5 9h5" />
                    <path v-else d="M3 10h18l-2 10H5z M9 6h6 M8 10V6h8v4 M1 10h2 M21 10h2" />
                  </svg>

                  <strong>{{ type }}</strong>

                  <span class="selection-indicator">
                    {{ draft.restaurantType === type ? '✓' : '○' }}
                  </span>
                </button>
              </div>
            </div>

            <div class="field-group">
              <div class="field-heading">
                <label><span class="field-label">Cuisine categories <span v-if="editing"
                      class="required-marker">*</span></span></label>
                <small>{{ draft.cuisines.length }}/5 selected</small>
              </div>

              <div class="chips">
                <button v-for="cuisine in draft.cuisines" :key="cuisine" class="chip selected-chip" type="button"
                  :aria-label="`Remove ${cuisine}`" @click="removeCuisine(cuisine)">
                  {{ cuisine }}
                  <span v-if="editing">×</span>
                </button>
              </div>

              <template v-if="editing">
                <input v-model="cuisineSearch" type="search" maxlength="48" placeholder="Search or add a cuisine..."
                  aria-label="Search cuisines" @keydown.enter.prevent="canAddCustom && addCuisine(cuisineSearch)" />

                <div class="chips">
                  <button v-for="cuisine in availableCuisines" :key="cuisine" class="chip" type="button"
                    :disabled="draft.cuisines.length >= 5" @click="addCuisine(cuisine)">
                    + {{ cuisine }}
                  </button>
                </div>

                <button v-if="canAddCustom" type="button" class="secondary custom-button"
                  :disabled="draft.cuisines.length >= 5" @click="addCuisine(cuisineSearch)">
                  + Add "{{ cuisineSearch.trim() }}"
                </button>
              </template>
            </div>

            <div class="field-group">
              <label><span class="field-label">Food classification <span v-if="editing"
                    class="required-marker">*</span></span></label>

              <div class="two-columns">
                <button type="button" class="option-card food-option"
                  :class="{ selected: draft.foodClassification === 'Vegetarian' }"
                  :aria-pressed="draft.foodClassification === 'Vegetarian'"
                  @click="draft.foodClassification = 'Vegetarian'">
                  <i class="food-dot green"></i>
                  Pure vegetarian
                </button>

                <button type="button" class="option-card food-option"
                  :class="{ selected: draft.foodClassification === 'Mixed' }"
                  :aria-pressed="draft.foodClassification === 'Mixed'" @click="draft.foodClassification = 'Mixed'">
                  <i class="food-dot red"></i>
                  Veg & non-veg
                </button>
              </div>
            </div>
          </div>

          <!-- CONTACT & LOCATION -->

          <div v-else-if="activeSection === 1" class="fields contact-fields">

            <div class="two-columns">
              <label>
                <span class="field-label">Business email <span v-if="editing" class="required-marker">*</span></span>
                <input v-model="identity.email" type="email" readonly />
              </label>

              <label>
                <span class="field-label">Contact number <span v-if="editing" class="required-marker">*</span></span>
                <input v-model="draft.phone" type="tel" autocomplete="tel" placeholder="+91" required />

                <small v-if="draft.phone && !validPhone(draft.phone)" class="field-error">
                  Enter a valid 10-digit contact number.
                </small>
              </label>
            </div>

            <label>
              <span class="field-label">
                Alternative contact
                <small class="optional-label">(optional)</small>
              </span>

              <input v-model="draft.alternatePhone" type="tel" placeholder="+91" />

              <small v-if="draft.alternatePhone &&
                !validPhone(draft.alternatePhone)" class="field-error">
                Enter a valid contact number.
              </small>
            </label>

            <label>
              <span class="field-label">Restaurant address <span v-if="editing" class="required-marker">*</span></span>

              <textarea v-model="draft.address" rows="3" placeholder="Building, street and area" required />
            </label>

            <label><span class="field-label">
                Landmark
                <small class="optional-label">(optional)</small>
              </span>


              <input v-model="draft.landmark" placeholder="Nearby landmark" />
            </label>

            <div class="three-columns">
              <label>
                <span class="field-label">City <span v-if="editing" class="required-marker">*</span></span>
                <input v-model.trim="draft.city" placeholder="Enter city" autocomplete="address-level2" required />

                <small v-if="draft.city && !validCity(draft.city)" class="field-error">
                  Enter a valid city name.
                </small>
              </label>

              <label>
                <span class="field-label">State <span v-if="editing" class="required-marker">*</span></span>
                <input v-model.trim="draft.state" list="restaurant-states" placeholder="Search or select state"
                  autocomplete="address-level1" required />

                <datalist id="restaurant-states">
                  <option v-for="state in stateOptions" :key="state" :value="state" />
                </datalist>

                <small v-if="draft.state && !validState(draft.state)" class="field-error">
                  Select a valid state or union territory.
                </small>
              </label>

              <label>
                <span class="field-label">PIN code <span v-if="editing" class="required-marker">*</span></span>
                <input v-model.trim="draft.pinCode" inputmode="numeric" maxlength="6" pattern="[1-9][0-9]{5}"
                  placeholder="6 digits" required />
                <small v-if="draft.pinCode && !validPinCode(draft.pinCode)" class="field-error">
                  Enter a 6-digit PIN code starting from 1-9.
                </small>
              </label>
            </div>
          </div>

          <!-- BUSINESS OPERATIONS -->

          <div v-else class="fields">
            <div class="field-group">
              <label>
                <span class="field-label">
                  Working days
                  <span v-if="editing" class="required-marker">*</span>
                </span>
              </label>

              <div class="days">
                <button v-for="day in workingDaysOptions" :key="day" type="button" class="day-button"
                  :class="{ selected: draft.workingDays.includes(day) }" :aria-pressed="draft.workingDays.includes(day)"
                  @click="toggleDay(day)">
                  {{ day }}
                </button>
              </div>
            </div>

            <BusinessTimePicker v-model:opensAt="draft.opensAt" v-model:closesAt="draft.closesAt"
              :disabled="!editing" />
          </div>

        </fieldset>

        <p v-if="error" class="field-error" role="alert">
          {{ error }}
        </p>
        <footer v-if="editing" class="form-footer">

          <template v-if="!hasCompletedProfile">
            <button type="button" class="secondary" :disabled="activeSection === 0"
              @click="selectSection(activeSection - 1)">
              ← Previous
            </button>

            <div class="footer-actions">
              <button v-if="activeSection < sections.length - 1" type="button" class="primary"
                :disabled="!currentSectionValid" @click="selectSection(activeSection + 1)">
                Continue →
              </button>

              <button v-else type="submit" class="primary" :disabled="!canSave">
                {{ session.restaurant?.applicationStatus === 'draft'
  ? 'Save & continue to documents'
  : 'Save & open dashboard' }}
              </button>
            </div>
          </template>

          <div v-else class="footer-actions edit-actions">
            <button type="button" class="secondary" @click="cancelEditing">
              Cancel
            </button>

            <button type="submit" class="primary" :disabled="!canSave">
  {{
    session.restaurant?.applicationStatus === 'draft'
      ? 'Save & continue to documents'
      : 'Save changes'
  }}
</button>
          </div>

        </footer>

        <small v-if="editing && !canSave" class="completion-note">
          Complete: {{ incompleteSections.join(', ') }}.
        </small>

      </form>

    </div>
  </main>
</template>

<style scoped>
.profile-page {
  --background: #101010;
  --surface: #181818;
  --border: #343434;
  --text: #f5f5f5;
  --muted: #b1b1b1;
  --accent: #cf0031;
  --accent-light: #ff7896;

  min-height: 100dvh;
  padding: 24px;
  background: var(--background);
  color: var(--text);
  color-scheme: dark;
  font-family: Inter, system-ui, sans-serif;
}

.profile-page * {
  box-sizing: border-box;
}

.workspace {
  width: min(100%, 1100px);
  margin: auto;
}

.topbar,
.page-heading,
.header-actions,
.section-heading,
.progress-heading,
.field-heading,
.form-footer,
.footer-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.topbar {
  padding-bottom: 20px;
  border-bottom: 1px solid var(--border);
}

.header-actions {
  justify-content: flex-end;
}

.approved {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border-radius: 20px;
  background: #203a26;
  color: #a6dfac;
  font-size: 12px;
}

.status-dot {
  width: 7px;
  height: 7px;
  background: #83d88a;
  border-radius: 50%;
}

.page-heading {
  margin: 30px 0 24px;
}

h1,
h2,
h3,
p {
  margin: 0;
}

h1 {
  font-size: clamp(24px, 3vw, 34px);
  letter-spacing: -1.2px;
}

.page-heading p {
  color: var(--muted);
  margin-top: 8px;
}

.progress-card,
.profile-card {
  padding: 24px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
}

.progress-card strong {
  color: var(--accent-light);
}

.progress-track {
  height: 6px;
  margin: 12px 0 8px;
  border-radius: 20px;
  background: #353535;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--accent);
  transition: width .3s ease;
}

small {
  color: var(--muted);
  font-size: 12px;
}

.section-navigation {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 20px 0;
}

button,
input,
textarea {
  font: inherit;
}

button {
  cursor: pointer;
}

.section-button {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 10px;
  padding: 20px 12px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
  color: var(--text);
  transition: background .2s, border-color .2s;
}

.section-button:hover {
  background: #242424;
}

.section-button.active {
  border-color: var(--accent);
  background: #34151d;
}

.section-icon {
  width: 26px;
  height: 26px;
  color: var(--muted);
}

.active .section-icon {
  color: var(--accent-light);
}

.section-label {
  display: grid;
  gap: 6px;
}

.complete {
  color: #83d88a !important;
}

.section-heading {
  padding-bottom: 20px;
  margin-bottom: 24px;
  border-bottom: 1px solid var(--border);
}

.section-heading h2 {
  font-size: 23px;
  letter-spacing: -.5px;
}


fieldset {
  min-width: 0;
  border: 0;
  padding: 0;
  margin: 0;
}

.fields,
.field-group,
label {
  display: grid;
  gap: 8px;
}

.fields {
  gap: 24px;
}

label {
  font-size: 14px;
  font-weight: 600;
}

label span {
  color: var(--accent-light);
}

label small {
  font-weight: 400;
}

.two-columns,
.three-columns {
  display: grid;
  gap: 16px;
}

.two-columns {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.three-columns {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

input,
textarea {
  width: 100%;
  min-width: 0;
  padding: 13px 14px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--background);
  color: var(--text);
}

input {
  min-height: 46px;
}

textarea {
  resize: vertical;
}

input::placeholder,
textarea::placeholder {
  color: #888;
}

input:focus,
textarea:focus {
  outline: 1px solid var(--accent-light);
  border-color: var(--accent-light);
}

input[readonly] {
  color: var(--muted);
}

.option-card {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 10px;
  min-height: 110px;
  padding: 18px 12px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: #222222;
  color: var(--text);
  transition: background .2s, border-color .2s;
}

.option-card svg {
  width: 30px;
  height: 30px;
}

.option-card.selected,
.day-button.selected {
  border-color: var(--accent);
  background: #34151d;
}

.option-card.selected svg,
.selected .selection-indicator {
  color: var(--accent-light);
}

.selection-indicator {
  font-size: 17px;
  color: var(--muted);
}

.chips,
.days {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip,
.day-button {
  padding: 9px 13px;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: #282828;
  color: var(--text);
  font-size: 13px;
}

.selected-chip {
  display: flex;
  gap: 10px;
  align-items: center;
  background: var(--accent);
  border-color: var(--accent);
  color: white;
}

.selected-chip span {
  font-size: 18px;
  line-height: 14px;
}

.custom-button {
  justify-self: start;
}

.food-option {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 54px;
  font-size: 14px;
}

.food-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.green {
  background: #65c970;
}

.red {
  background: #cf0031;
}

.days {
  gap: 10px;
}

.day-button {
  flex: 1;
  min-width: 60px;
  min-height: 46px;
  border-radius: 9px;
}

.day-button.selected {
  background: var(--accent);
  color: white;
}

.preparation-options {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.form-footer {
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid var(--border);
}

.primary,
.secondary {
  min-height: 44px;
  padding: 12px 20px;
  border-radius: 9px;
  font-weight: 650;
  transition: background .2s;
}

.primary {
  color: white;
  background: var(--accent);
  border: 1px solid var(--accent);
}

.primary:hover:not(:disabled) {
  background: #ad0029;
}

.secondary {
  color: var(--text);
  background: #242424;
  border: 1px solid #444;
}

.secondary:hover:not(:disabled) {
  background: #333;
}

.small-button {
  min-height: 36px;
  padding: 7px 12px;
  font-size: 12px;
}

button:disabled {
  cursor: not-allowed;
  opacity: .5;
}

fieldset:disabled button,
fieldset:disabled input,
fieldset:disabled textarea {
  opacity: 1;
}

button:focus-visible {
  outline: 2px solid var(--accent-light);
  outline-offset: 3px;
}

.field-error {
  color: #ff9b9b;
  font-size: 13px;
  margin-top: 8px;
}

.success-message {
  margin-top: 18px;
  padding: 12px;
  border-radius: 8px;
  background: #203a26;
  color: #a6dfac;
  font-size: 14px;
}

.completion-note {
  display: block;
  margin-top: 12px;
  text-align: right;
}

@media (max-width: 768px) {
  .profile-page {
    padding: 16px;
  }

  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .section-navigation {
    grid-template-columns: 1fr;
    gap: 8px;
  }

  .section-button {
    display: flex;
    justify-content: flex-start;
    text-align: left;
    gap: 14px;
    padding: 14px;
  }

  .profile-card,
  .progress-card {
    padding: 18px;
  }

  .three-columns {
    grid-template-columns: 1fr 1fr;
  }

  .two-columns,
  .three-columns {
    gap: 12px;
  }

  .form-footer,
  .footer-actions {
    gap: 8px;
  }

  .primary,
  .secondary {
    padding-inline: 12px;
    font-size: 13px;
  }
}

@media (max-width: 480px) {
  .profile-page {
    padding: 12px;
  }

  .profile-card {
    padding: 16px;
  }

  .two-columns,
  .three-columns {
    grid-template-columns: 1fr;
  }

  .option-card {
    min-height: 84px;
  }

  .food-option {
    min-height: 48px;
  }


  .form-footer {
    flex-wrap: wrap;
  }

  .footer-actions {
    flex: 1;
    justify-content: flex-end;
  }
}

@media (prefers-reduced-motion: reduce) {
  .profile-page * {
    transition: none;
  }
}

label .field-label {
  color: var(--text);
}

label .required-marker {
  color: var(--accent-light);
}

.edit-actions {
  margin-left: auto;
}

.optional-label {
  margin-left: 5px;
  font-size: 12px;
  font-weight: 400;
  color: var(--muted);
}

/* Wide desktop layout */
@media (min-width: 1200px) {
  .workspace {
    width: min(100%, 1480px);
  }

  .profile-page {
    padding: 24px 36px;
  }

  .topbar {
    padding-bottom: 14px;
  }

  .page-heading {
    margin: 20px 0 16px;
  }

  .progress-card {
    padding: 14px 20px;
  }

  .section-navigation {
    margin: 16px 0;
    gap: 14px;
  }

  .section-button {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: left;
    gap: 14px;
    padding: 16px;
    min-height: 76px;
  }

  .profile-card {
    padding: 22px;
  }

  .section-heading {
    margin-bottom: 18px;
    padding-bottom: 14px;
  }

  .fields {
    gap: 18px;
  }

  .business-fields,
  .contact-fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: 20px;
  }

  .business-fields > :first-child {
    grid-column: 1 / -1;
  }

  .contact-fields > :first-child,
  .contact-fields > :last-child {
    grid-column: 1 / -1;
  }

  .contact-fields > :nth-child(3) {
    grid-column: 2;
    grid-row: 2 / 4;
  }

  .contact-fields > :nth-child(4) {
    grid-column: 1;
    grid-row: 3;
  }

  .form-footer {
    margin-top: 20px;
    padding-top: 16px;
  }
}
.draft-badge {
  background: #342710;
  color: #ffb627;
}

.draft-badge .status-dot {
  background: #ffb627;
}
</style>
