<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useAuthStore } from '../../stores/auth'
import {
  useCustomerAddressesStore,
  type SavedAddress,
} from '../../stores/customerAddresses'
import type { DeliveryAddress } from '../../types'

const auth = useAuthStore()
const addressStore = useCustomerAddressesStore()

const showForm = ref(false)
const editingId = ref<string>()
const addressLabel = ref('Home')
const error = ref('')

function emptyAddress(): DeliveryAddress {
  return {
    fullName: auth.currentUser?.name ?? '',
    phone: '',
    house: '',
    street: '',
    city: '',
    state: 'Kerala',
    pincode: '',
    landmark: '',
  }
}

const form = reactive<DeliveryAddress>(emptyAddress())

function addAddress() {
  editingId.value = undefined
  addressLabel.value = 'Home'
  Object.assign(form, emptyAddress())
  error.value = ''
  showForm.value = true
}

function editAddress(address: SavedAddress) {
  editingId.value = address.id
  addressLabel.value = address.label

  const { id, label, ...details } = address
  Object.assign(form, details)

  error.value = ''
  showForm.value = true
}

function saveAddress() {
  error.value = ''

  if (
    !form.fullName.trim() ||
    !form.house.trim() ||
    !form.street.trim() ||
    !form.city.trim() ||
    !form.state.trim()
  ) {
    error.value = 'Please complete all required fields.'
    return
  }

  if (!/^[6-9]\d{9}$/.test(form.phone)) {
    error.value = 'Enter a valid 10-digit mobile number.'
    return
  }

  if (!/^\d{6}$/.test(form.pincode)) {
    error.value = 'Enter a valid 6-digit PIN code.'
    return
  }

  addressStore.saveAddress(
    { ...form },
    addressLabel.value,
    editingId.value,
  )

  showForm.value = false
}

function deleteAddress(id: string) {
  if (window.confirm('Delete this saved address?')) {
    addressStore.removeAddress(id)
  }
}
</script>

<template>
  <section class="saved-addresses">
    <div class="section-header">
      <h2>Saved addresses</h2>

      <button class="primary-button" @click="addAddress">
        + Add address
      </button>
    </div>

    <div
      v-if="!addressStore.addresses.length && !showForm"
      class="empty-address"
    >
      <h3>No saved addresses</h3>
      <p>Add an address for faster checkout.</p>
    </div>

    <div class="address-grid">
      <article
        v-for="address in addressStore.addresses"
        :key="address.id"
        class="address-card"
        :class="{
          selected:
            addressStore.selectedAddress?.id === address.id,
        }"
      >
        <div class="address-heading">
          <strong>{{ address.label }}</strong>

          <span
            v-if="addressStore.selectedAddress?.id === address.id"
            class="selected-label"
          >
            Selected
          </span>
        </div>

        <strong>{{ address.fullName }}</strong>

        <p>
          {{ address.house }}, {{ address.street }},
          {{ address.city }}, {{ address.state }}
          – {{ address.pincode }}
        </p>

        <p>{{ address.phone }}</p>

        <div class="address-actions">
          <button
            v-if="addressStore.selectedAddress?.id !== address.id"
            @click="addressStore.selectAddress(address.id)"
          >
            Select
          </button>

          <button @click="editAddress(address)">
            Edit
          </button>

          <button @click="deleteAddress(address.id)">
            Delete
          </button>
        </div>
      </article>
    </div>

    <form
      v-if="showForm"
      class="address-form"
      @submit.prevent="saveAddress"
    >
      <h3>
        {{ editingId ? 'Edit address' : 'Add new address' }}
      </h3>

      <div class="form-grid">
        <label>
          Full name
          <input v-model="form.fullName" required />
        </label>

        <label>
          Mobile number
          <input
            v-model="form.phone"
            type="tel"
            maxlength="10"
            required
          />
        </label>

        <label>
          House / Flat number
          <input v-model="form.house" required />
        </label>

        <label>
          Street / Area
          <input v-model="form.street" required />
        </label>

        <label>
          City
          <input v-model="form.city" required />
        </label>

        <label>
          State
          <input v-model="form.state" required />
        </label>

        <label>
          PIN code
          <input
            v-model="form.pincode"
            inputmode="numeric"
            maxlength="6"
            required
          />
        </label>

        <label>
          Landmark (optional)
          <input v-model="form.landmark" />
        </label>
      </div>

      <div class="label-options">
        <button
          v-for="label in ['Home', 'Work', 'Other']"
          :key="label"
          type="button"
          :class="{ active: addressLabel === label }"
          :aria-pressed="addressLabel === label"
          @click="addressLabel = label"
        >
          {{ label }}
        </button>
      </div>

      <p v-if="error" class="error">{{ error }}</p>

      <div class="form-actions">
        <button
          type="button"
          class="secondary-button"
          @click="showForm = false"
        >
          Cancel
        </button>

        <button type="submit" class="primary-button">
          Save address
        </button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.saved-addresses {
  margin-top: 28px;
}

.section-header,
.address-heading,
.address-actions,
.form-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.section-header {
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.section-header h2 {
  margin: 0;
}

.address-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.address-card,
.address-form,
.empty-address {
  border: 1px solid #e5e5e5;
  border-radius: 14px;
  background: white;
  padding: 20px;
}

.address-card.selected {
  border-color: #c90035;
  background: #fff8fa;
}

.address-heading {
  margin-bottom: 18px;
}

.address-card p {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.address-actions {
  justify-content: flex-end;
  border-top: 1px solid #eee;
  padding-top: 12px;
}

.address-actions button {
  background: none;
  border: none;
  color: #c90035;
  cursor: pointer;
  padding: 8px;
}

.selected-label {
  background: #e6f5eb;
  color: #26743c;
  padding: 5px 10px;
  border-radius: 20px;
  font-size: 12px;
}

.primary-button,
.secondary-button {
  border: 1px solid #c90035;
  background: #c90035;
  color: white;
  padding: 11px 18px;
  border-radius: 8px;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.secondary-button {
  background: white;
  border-color: #ddd;
  color: #222;
}

.address-form {
  margin-top: 18px;
}

.address-form h3 {
  margin-top: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.form-grid label {
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 14px;
  font-weight: 600;
}

.form-grid input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font: inherit;
  font-weight: 400;
}

.form-grid input:focus {
  outline: 2px solid #c90035;
  outline-offset: 1px;
}

.label-options {
  display: flex;
  gap: 10px;
  margin: 20px 0;
}

.label-options button {
  border: 1px solid #ddd;
  background: white;
  border-radius: 20px;
  padding: 8px 18px;
  cursor: pointer;
}

.label-options button.active {
  border-color: #c90035;
  color: #c90035;
  background: #fceef2;
}

.form-actions {
  justify-content: flex-end;
}

.error {
  color: #c90035;
}

.empty-address {
  text-align: center;
  color: #777;
}

@media (max-width: 650px) {
  .address-grid,
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>