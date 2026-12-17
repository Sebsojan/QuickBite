<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import Icon from './DashboardIcon.vue'
import { useRestaurantSession } from '../../stores/restaurantSession'
import { playOrderChime } from '../../utils/orderChime'

const session = useRestaurantSession()
const router = useRouter()

const editingPassword = ref(false)

type PasswordField = 'current' | 'new' | 'confirm'

const passwordFields: {
  key: PasswordField
  label: string
  autocomplete: string
}[] = [
  {
    key: 'current',
    label: 'Current password',
    autocomplete: 'current-password',
  },
  {
    key: 'new',
    label: 'New password',
    autocomplete: 'new-password',
  },
  {
    key: 'confirm',
    label: 'Confirm new password',
    autocomplete: 'new-password',
  },
]

const passwords = reactive({
  current: '',
  new: '',
  confirm: '',
})

const visible = reactive({
  current: false,
  new: false,
  confirm: false,
})

const touched = reactive({
  current: false,
  new: false,
  confirm: false,
})

const submitted = ref(false)
const incorrectCurrent = ref(false)

const passwordError = ref('')
const passwordSuccess = ref('')
const soundError = ref('')
const soundBusy = ref(false)

const validationErrors = computed(() => ({
  current: !passwords.current
    ? 'Enter your current password.'
    : incorrectCurrent.value
      ? 'Your current password is incorrect.'
      : '',

  new: !passwords.new
    ? 'Enter a new password.'
    : passwords.new.length < 8
      ? 'Password must contain at least 8 characters.'
      : passwords.new === passwords.current
        ? 'Choose a password different from your current password.'
        : '',

  confirm: !passwords.confirm
    ? 'Confirm your new password.'
    : passwords.confirm !== passwords.new
      ? 'Passwords do not match.'
      : '',
}))

function fieldError(field: PasswordField) {
  if (
    submitted.value ||
    touched[field] ||
    (field === 'confirm' && passwords.confirm)
  ) {
    return validationErrors.value[field]
  }

  return ''
}

const passwordLengthProgress = computed(() =>
  Math.min(100, (passwords.new.length / 8) * 100),
)

function onPasswordInput(field: PasswordField) {
  passwordError.value = ''

  if (field === 'current') {
    incorrectCurrent.value = false
  }
}

function clearPasswordFields() {
  passwords.current = ''
  passwords.new = ''
  passwords.confirm = ''

  visible.current = false
  visible.new = false
  visible.confirm = false

  touched.current = false
  touched.new = false
  touched.confirm = false

  submitted.value = false
  incorrectCurrent.value = false
  passwordError.value = ''
}

function openPasswordForm() {
  clearPasswordFields()
  passwordSuccess.value = ''
  editingPassword.value = true
}

function cancelPasswordChange() {
  clearPasswordFields()
  editingPassword.value = false
}

function savePassword() {
  submitted.value = true
  passwordError.value = ''
  passwordSuccess.value = ''

  if (
    Object.values(validationErrors.value).some(Boolean)
  ) {
    return
  }

  const result = session.changePassword(
    passwords.current,
    passwords.new,
  )

  if (result === 'incorrect-current') {
    incorrectCurrent.value = true
    return
  }

  if (result === 'invalid-new') {
    passwordError.value =
      'Password must contain at least 8 characters.'
    return
  }

  if (result === 'same-password') {
    passwordError.value =
      'Choose a different password.'
    return
  }

  if (result !== 'success') {
    passwordError.value =
      'Unable to update your password. Please try again.'
    return
  }

  clearPasswordFields()
  editingPassword.value = false

  passwordSuccess.value =
    'Your password has been updated for this demo session.'
}

async function toggleSound() {
  if (soundBusy.value) return

  soundError.value = ''

  if (session.orderSoundEnabled) {
    session.setOrderSoundEnabled(false)
    return
  }

  soundBusy.value = true

  try {
    const played = await playOrderChime(true)

    if (!played) {
      soundError.value =
        'Unable to enable audio. Please check your browser.'
      return
    }

    session.setOrderSoundEnabled(true)
  } finally {
    soundBusy.value = false
  }
}
</script>

<template>
  <div class="settings-grid">

    <!-- ACCOUNT SETTINGS -->

    <section class="settings-card account-settings">
      <div class="settings-heading">
        <Icon name="user" :size="23" />

        <h2>Account settings</h2>
      </div>

      <div class="settings-divider"></div>

      <div class="account-information">
        <div class="settings-field">
          <span>Account holder</span>
          <strong>{{ session.restaurant?.owner }}</strong>
        </div>

        <div class="settings-field">
          <span>Business email</span>
          <strong>{{ session.restaurant?.email }}</strong>
        </div>

        <div class="settings-field">
          <span>Account status</span>

          <span class="approved-status">
            Approved
          </span>
        </div>
      </div>

      <div class="settings-divider"></div>

      <button
        type="button"
        class="profile-link"
        @click="
          router.push({ name: 'restaurant-profile' })
        "
      >
        <div>
          <strong>Restaurant profile</strong>

          <small>
            Manage your business information
          </small>
        </div>

        <Icon name="right" :size="20" />
      </button>
    </section>

    <!-- ACCOUNT SECURITY -->

    <section class="settings-card">
      <div class="settings-heading">
        <svg
          width="23"
          height="23"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <rect
            x="5"
            y="10"
            width="14"
            height="11"
            rx="2"
          />

          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          <path d="M12 14v3" />
        </svg>

        <h2>Account security</h2>
      </div>

      <div class="settings-divider"></div>

      <div v-if="!editingPassword">
        <h3>Change password</h3>

        <p class="settings-description">
          Update your restaurant account password.
        </p>

        <button
          type="button"
          class="settings-primary"
          @click="openPasswordForm"
        >
          Change password
        </button>
      </div>

      <form
  v-else
  class="password-form"
  novalidate
  @submit.prevent="savePassword"
>
  <div
    v-for="field in passwordFields"
    :key="field.key"
    class="password-field"
  >
    <label :for="'password-' + field.key">
      {{ field.label }}
    </label>

    <div class="password-input-wrapper">
      <input
        :id="'password-' + field.key"
        v-model="passwords[field.key]"
        :type="visible[field.key] ? 'text' : 'password'"
        :autocomplete="field.autocomplete"
        :class="{
          'input-invalid': fieldError(field.key),
          'input-valid':
            field.key === 'confirm' &&
            passwords.confirm &&
            !validationErrors.confirm &&
            !validationErrors.new,
        }"
        :aria-invalid="Boolean(fieldError(field.key))"
        :aria-describedby="
          'password-feedback-' + field.key
        "
        required
        @input="onPasswordInput(field.key)"
        @blur="touched[field.key] = true"
      />

      <button
        type="button"
        class="password-eye"
        :aria-label="
          (visible[field.key] ? 'Hide ' : 'Show ') +
          field.label.toLowerCase()
        "
        :aria-pressed="visible[field.key]"
        @click="
          visible[field.key] = !visible[field.key]
        "
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path
            d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"
          />

          <circle cx="12" cy="12" r="3" />

          <path
            v-if="visible[field.key]"
            d="M3 3l18 18"
          />
        </svg>
      </button>
    </div>

    <!-- PASSWORD LENGTH INDICATOR -->

    <div
      v-if="field.key === 'new' && passwords.new"
      class="password-length"
    >
      <div class="password-length-track">
        <div
          v-for="segment in 4"
          :key="segment"
          class="length-segment"
          :class="{
            filled:
              passwordLengthProgress >= segment * 25,
            complete: passwords.new.length >= 8,
          }"
        ></div>
      </div>
    </div>

    <!-- FIELD FEEDBACK -->

    <div
      :id="'password-feedback-' + field.key"
      aria-live="polite"
    >
      <p
        v-if="fieldError(field.key)"
        class="field-feedback field-feedback-error"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v6M12 16h.01" />
        </svg>

        {{ fieldError(field.key) }}
      </p>

      <p
        v-else-if="field.key === 'new'"
        class="field-feedback"
        :class="{
          'field-feedback-success':
            passwords.new.length >= 8,
        }"
      >
        {{
          passwords.new.length >= 8
            ? 'Minimum length satisfied.'
            : 'Use at least 8 characters.'
        }}
      </p>

      <p
        v-else-if="
          field.key === 'confirm' &&
          passwords.confirm &&
          !validationErrors.confirm &&
          !validationErrors.new
        "
        class="field-feedback field-feedback-success"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 3 3 5-6" />
        </svg>

        Passwords match.
      </p>
    </div>
  </div>

  <p
    v-if="passwordError"
    class="settings-error"
    role="alert"
  >
    {{ passwordError }}
  </p>

  <div class="password-actions">
    <button
      type="button"
      class="settings-secondary"
      @click="cancelPasswordChange"
    >
      Cancel
    </button>

    <button
      type="submit"
      class="settings-primary"
    >
      Update password
    </button>
  </div>
</form>

      <div
  v-if="passwordSuccess"
  class="settings-success feedback-notice"
  role="status"
>
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12 3 3 5-6" />
  </svg>

  <div>
    <strong>Password updated successfully</strong>
    <p>{{ passwordSuccess }}</p>
  </div>

  <button
    type="button"
    class="dismiss-notice"
    aria-label="Dismiss success message"
    @click="passwordSuccess = ''"
  >
    &times;
  </button>
</div>
    </section>

    <!-- ORDER NOTIFICATIONS -->

    <section class="settings-card">
      <div class="settings-heading">
        <Icon name="bell" :size="23" />

        <h2>Order notifications</h2>
      </div>

      <div class="settings-divider"></div>

      <div class="notification-setting">
        <div>
          <h3>New order alert sound</h3>

          <p class="settings-description">
            Play a double chime when a new order arrives.
          </p>
        </div>

        <button
          type="button"
          class="sound-switch"
          role="switch"
          :aria-checked="session.orderSoundEnabled"
          aria-label="New order alert sound"
          :disabled="soundBusy"
          @click="toggleSound"
        >
          <span
            class="switch-track"
            :class="{
              active: session.orderSoundEnabled,
            }"
          ></span>

          {{
            session.orderSoundEnabled
              ? 'On'
              : 'Off'
          }}
        </button>
      </div>

      <div
  v-if="soundError"
  class="settings-error feedback-notice"
  role="alert"
>
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v6M12 16h.01" />
  </svg>

  <div>
    <strong>Unable to enable alert sound</strong>
    <p>{{ soundError }}</p>
  </div>

  <button
    type="button"
    class="dismiss-notice"
    aria-label="Dismiss error message"
    @click="soundError = ''"
  >
    &times;
  </button>
</div>
    </section>

  </div>
</template>

<style scoped>
.settings-grid {
  display: grid;
  grid-template-columns:
    repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 16px;
}

.settings-card {
  min-width: 0;
  padding: 22px;
  border: 1px solid #343434;
  border-radius: 14px;
  background: #181818;
  color: #f5f5f5;
  display: grid;
  gap: 18px;
}

.account-settings {
  grid-column: 1 / -1;
}

.settings-heading {
  display: flex;
  align-items: center;
  gap: 12px;
}

.settings-heading h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.5px;
}

.settings-divider {
  height: 1px;
  background: #343434;
}

.account-information {
  display: grid;
  grid-template-columns:
    repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.settings-field {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.settings-field > span:first-child {
  color: #aaa;
  font-size: 13px;
}

.settings-field strong {
  font-size: 15px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.approved-status {
  justify-self: start;
  background: #203a26;
  color: #a6dfac;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
}

.profile-link {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  color: #f5f5f5;
  background: transparent;
  border: 0;
  border-radius: 8px;
  padding: 10px;
  cursor: pointer;
  font: inherit;
}

.profile-link:hover {
  background: #252525;
}

.profile-link small {
  display: block;
  color: #aaa;
  margin-top: 5px;
  font-size: 12px;
}

h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.settings-description {
  color: #aaa;
  font-size: 13px;
  line-height: 1.6;
  margin: 8px 0 0;
}

.settings-primary,
.settings-secondary {
  border-radius: 8px;
  padding: 11px 18px;
  min-height: 42px;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
}

.settings-primary {
  color: #141414;
  background: #f5f5f5;
  border: 1px solid #f5f5f5;
}

.settings-primary:hover {
  background: #ddd;
}

.settings-card > div > .settings-primary {
  margin-top: 20px;
}

.settings-secondary {
  background: #242424;
  color: #f5f5f5;
  border: 1px solid #444;
}

.password-form,
.password-form label {
  display: grid;
  gap: 10px;
}

.password-form {
  gap: 17px;
}

.password-form label {
  font-size: 13px;
  font-weight: 550;
}

.password-form input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  background: #101010;
  border: 1px solid #414141;
  color: #f5f5f5;
  font: inherit;
  border-radius: 8px;
  padding: 13px;
}

.password-form input:focus {
  outline: 1px solid #f5f5f5;
}

.password-form small {
  color: #aaa;
  font-size: 12px;
}

.password-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
}

.notification-setting {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.sound-switch {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-shrink: 0;
  border: 0;
  color: #f5f5f5;
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  padding: 6px 0;
}

.sound-switch:disabled {
  opacity: 0.6;
  cursor: wait;
}

.switch-track {
  position: relative;
  width: 40px;
  height: 23px;
  border-radius: 20px;
  background: #505050;
  transition: background 0.2s;
}

.switch-track::after {
  content: '';
  position: absolute;
  width: 17px;
  height: 17px;
  left: 3px;
  top: 3px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.2s;
}

.switch-track.active {
  background: #328649;
}

.switch-track.active::after {
  transform: translateX(17px);
}

.settings-error,
.settings-success {
  font-size: 13px;
  line-height: 1.5;
  padding: 12px;
  border-radius: 8px;
  margin: 0;
}

.settings-error {
  color: #ff9b9b;
  background: #391c20;
}

.settings-success {
  color: #a6dfac;
  background: #203a26;
}

button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}

@media (max-width: 1000px) {
  .account-information {
    grid-template-columns:
      repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .settings-grid,
  .account-information {
    grid-template-columns: minmax(0, 1fr);
  }

  .settings-card {
    padding: 16px;
  }

  .notification-setting {
    flex-wrap: wrap;
  }
}
/* PASSWORD VALIDATION */

.password-field {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.password-input-wrapper {
  position: relative;
}

.password-input-wrapper input {
  padding-right: 48px;
  min-height: 46px;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.password-eye {
  position: absolute;
  top: 50%;
  right: 7px;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  padding: 0;
  background: transparent;
  border: 0;
  border-radius: 6px;
  color: #a5a5a5;
  cursor: pointer;
}

.password-eye:hover {
  background: #252525;
  color: #fff;
}

.password-form input.input-invalid {
  border-color: #e34d69;
  background: #1c1215;
}

.password-form input.input-invalid:focus {
  outline: none;
  box-shadow: 0 0 0 3px #dc174225;
}

.password-form input.input-valid {
  border-color: #478e5d;
}

.password-form input.input-valid:focus {
  outline: none;
  box-shadow: 0 0 0 3px #478e5d25;
}

/* INLINE FEEDBACK */

.field-feedback {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  color: #aaa;
  font-size: 12px;
  line-height: 1.5;
  font-weight: 450;
}

.field-feedback svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.field-feedback-error {
  color: #ff879e;
}

.field-feedback-success {
  color: #86ce9a;
}

/* PASSWORD LENGTH INDICATOR */

.password-length {
  margin-top: 1px;
}

.password-length-track {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
}

.length-segment {
  height: 4px;
  border-radius: 4px;
  background: #353535;
  transition: background 0.2s ease;
}

.length-segment.filled {
  background: #d91846;
}

.length-segment.filled.complete {
  background: #4ca66b;
}

/* SUCCESS AND ERROR NOTICES */

.feedback-notice {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border-radius: 9px;
}

.feedback-notice > svg {
  flex-shrink: 0;
  margin-top: 1px;
}

.feedback-notice > div {
  flex: 1;
  min-width: 0;
}

.feedback-notice strong {
  display: block;
  font-size: 13px;
  font-weight: 650;
}

.feedback-notice p {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.6;
}

.settings-error {
  background: #2d171d;
  color: #ff9aaf;
  border: 1px solid #643040;
}

.settings-success {
  background: #192d21;
  color: #a6dfac;
  border: 1px solid #305b3e;
}

.dismiss-notice {
  background: transparent;
  border: 0;
  color: inherit;
  cursor: pointer;
  font-size: 20px;
  line-height: 1;
  padding: 2px 5px;
  border-radius: 5px;
}

.dismiss-notice:hover {
  background: #ffffff10;
}

/* MOBILE PASSWORD FORM */

@media (max-width: 480px) {
  .password-input-wrapper input {
    font-size: 16px;
    min-height: 48px;
  }

  .password-eye {
    width: 38px;
    height: 38px;
  }

  .password-actions {
    display: grid;
    grid-template-columns: 1fr 1.4fr;
    gap: 8px;
  }

  .password-actions button {
    padding: 12px 8px;
  }
}
</style>