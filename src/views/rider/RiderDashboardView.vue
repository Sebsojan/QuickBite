
<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useRiderStore } from '../../stores/rider'

const router = useRouter()
const riderStore = useRiderStore()

const nextStatus = computed(() => {
  if (!riderStore.activeDelivery) return null

  switch (riderStore.activeDelivery.status) {
    case 'accepted':
      return 'picked-up'
    case 'picked-up':
      return 'on-the-way'
    case 'on-the-way':
      return 'delivered'
    default:
      return null
  }
})

const nextStatusLabel = computed(() => {
  switch (nextStatus.value) {
    case 'picked-up':
      return 'Mark as Picked Up'
    case 'on-the-way':
      return 'Start Delivery'
    case 'delivered':
      return 'Mark as Delivered'
    default:
      return ''
  }
})

function updateStatus() {
  if (nextStatus.value) {
    riderStore.updateDeliveryStatus(nextStatus.value)
  }
}

function logout() {
  riderStore.logout()
  router.push('/rider/login')
}

function statusText(status: string) {
  switch (status) {
    case 'accepted':
      return 'Accepted'
    case 'picked-up':
      return 'Picked Up'
    case 'on-the-way':
      return 'On the Way'
    case 'delivered':
      return 'Delivered'
    default:
      return status
  }
}
</script>

<template>
  <div class="dashboard">
    <!-- Navigation Bar -->
    <header class="navbar">
      <h2 class="brand">
        <span class="brand-q">Q</span><span class="brand-text">uickBite</span>
        <span class="rider-label">Rider</span>
      </h2>

      <div class="profile">
        <span class="profile-name">
          {{ riderStore.rider?.name || 'Rider' }}
        </span>
        <button class="logout-btn" @click="logout">
          Logout
        </button>
      </div>
    </header>

    <main class="container">
      <!-- Welcome and Availability -->
      <section class="welcome">
        <div>
          <h1>
            Hello, {{ riderStore.rider?.name || 'Rider' }}!
          </h1>
          <p>Ready for your next delivery?</p>
        </div>

        <div class="availability">
          <span>Availability:</span>

          <button
            :class="riderStore.isOnline ? 'online' : 'offline'"
            @click="riderStore.toggleAvailability()"
          >
            {{ riderStore.isOnline ? 'Online' : 'Offline' }}
          </button>
        </div>
      </section>

      <!-- Statistics -->
      <section class="stats">
        <div class="stat-card">
          <h3>Available Requests</h3>
          <h1>{{ riderStore.availableDeliveries.length }}</h1>
        </div>

        <div class="stat-card">
          <h3>Completed Deliveries</h3>
          <h1>{{ riderStore.completedDeliveries }}</h1>
        </div>

        <div class="stat-card">
          <h3>Current Status</h3>
          <h1 class="status-value">
            {{ riderStore.isOnline ? 'Online' : 'Offline' }}
          </h1>
        </div>
      </section>

      <!-- Active Delivery -->
      <section class="section">
        <h2>Active Delivery</h2>

        <div v-if="riderStore.activeDelivery" class="delivery-card">
          <div class="card-heading">
            <h3>{{ riderStore.activeDelivery.restaurantName }}</h3>
            <span class="status-badge">
              {{ statusText(riderStore.activeDelivery.status) }}
            </span>
          </div>

          <p>
            <strong>Restaurant Address:</strong>
            {{ riderStore.activeDelivery.restaurantAddress }}
          </p>

          <p>
            <strong>Customer:</strong>
            {{ riderStore.activeDelivery.customerName }}
          </p>

          <p>
            <strong>Delivery Address:</strong>
            {{ riderStore.activeDelivery.customerAddress }}
          </p>

          <p>
            <strong>Items:</strong>
            {{ riderStore.activeDelivery.items }}
          </p>

          <div class="delivery-info">
            <span>Distance: {{ riderStore.activeDelivery.distance }}</span>
            <span>Amount: ₹{{ riderStore.activeDelivery.amount }}</span>
          </div>

          <button
            v-if="nextStatus"
            class="action-btn"
            @click="updateStatus"
          >
            {{ nextStatusLabel }}
          </button>
        </div>

        <div v-else class="empty">
          <p>You don't have an active delivery right now.</p>
        </div>
      </section>

      <!-- Available Delivery Requests -->
      <section class="section">
        <h2>Available Delivery Requests</h2>

        <div
          v-if="riderStore.availableDeliveries.length > 0"
          class="requests-grid"
        >
          <div
            v-for="delivery in riderStore.availableDeliveries"
            :key="delivery.id"
            class="delivery-card"
          >
            <h3>{{ delivery.restaurantName }}</h3>

            <p>
              <strong>Restaurant:</strong>
              {{ delivery.restaurantAddress }}
            </p>

            <p>
              <strong>Customer:</strong>
              {{ delivery.customerName }}
            </p>

            <p>
              <strong>Delivery Address:</strong>
              {{ delivery.customerAddress }}
            </p>

            <p>
              <strong>Items:</strong>
              {{ delivery.items }}
            </p>

            <div class="delivery-info">
              <span>Distance: {{ delivery.distance }}</span>
              <span>Amount: ₹{{ delivery.amount }}</span>
            </div>

            <button
              class="action-btn"
              :disabled="!riderStore.isOnline || !!riderStore.activeDelivery"
              @click="riderStore.acceptDelivery(delivery.id)"
            >
              Accept Delivery
            </button>
          </div>
        </div>

        <div v-else class="empty">
          <p v-if="!riderStore.isOnline">
            Go online to view available delivery requests.
          </p>
          <p v-else-if="riderStore.activeDelivery">
            Complete your active delivery to accept another request.
          </p>
          <p v-else>
            No delivery requests are currently available.
          </p>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.dashboard {
  min-height: 100vh;
  width: 100%;
  background: #f4f6f9;
  color: #111111;
  text-align: left;
}

/* QuickBite Branding */
.brand {
  margin: 0;
  font-size: 26px;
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
  margin-left: 8px;
  color: #e31e24;
  font-size: 16px;
  font-style: italic;
}

/* Navigation */
.navbar {
  width: 100%;
  padding: 18px 5%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  background: #ffffff;
  box-shadow: 0 2px 8px #0000000d;
}

.profile {
  display: flex;
  align-items: center;
  gap: 15px;
}

.profile-name {
  font-weight: 600;
}

.logout-btn {
  padding: 9px 15px;
  border: none;
  border-radius: 7px;
  background: #eeeeee;
  color: #111111;
  cursor: pointer;
}

.logout-btn:hover {
  background: #dddddd;
}

/* Main Container */
.container {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 30px 20px;
}

/* Welcome Section */
.welcome {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
  margin-bottom: 25px;
}

.welcome h1 {
  margin: 0 0 7px;
  font-size: 28px;
}

.welcome p {
  margin: 0;
  color: #777777;
}

/* Availability */
.availability {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 600;
}

.online,
.offline {
  padding: 11px 18px;
  border: none;
  border-radius: 8px;
  color: #ffffff;
  font-weight: 700;
  cursor: pointer;
}

.online {
  background: #198754;
}

.offline {
  background: #e31e24;
}

/* Statistics */
.stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 35px;
}

.stat-card {
  min-width: 0;
  padding: 22px;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 3px 12px #00000008;
}

.stat-card h3 {
  margin: 0 0 12px;
  color: #777777;
  font-size: 15px;
}

.stat-card h1 {
  margin: 0;
  color: #e31e24;
  font-size: 30px;
}

.stat-card .status-value {
  font-size: 24px;
}

/* Delivery Sections */
.section {
  margin-bottom: 35px;
}

.section > h2 {
  margin: 0 0 18px;
  font-size: 21px;
}

.requests-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.delivery-card {
  min-width: 0;
  margin-bottom: 15px;
  padding: 22px;
  border-left: 4px solid #e31e24;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 3px 12px #00000008;
}

.delivery-card h3 {
  margin: 0 0 14px;
}

.delivery-card p {
  margin: 10px 0;
  color: #555555;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.card-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.status-badge {
  padding: 6px 10px;
  border-radius: 20px;
  background: #fff0f0;
  color: #e31e24;
  font-size: 12px;
  font-weight: 700;
}

.delivery-info {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin: 18px 0;
  font-weight: 600;
}

/* Buttons */
.action-btn {
  width: 100%;
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  background: #e31e24;
  color: #ffffff;
  font-weight: 700;
  cursor: pointer;
}

.action-btn:hover {
  background: #bd171c;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Empty State */
.empty {
  padding: 22px;
  border-radius: 10px;
  background: #ffffff;
  color: #777777;
}

/* Responsive Design */
@media (max-width: 700px) {
  .stats,
  .requests-grid {
    grid-template-columns: 1fr;
  }

  .navbar {
    padding: 15px 20px;
    flex-wrap: wrap;
  }

  .container {
    padding: 22px 15px;
  }

  .welcome h1 {
    font-size: 23px;
  }

  .profile {
    gap: 8px;
  }
}

@media (max-width: 420px) {
  .brand {
    font-size: 23px;
  }

  .profile-name {
    font-size: 13px;
  }

  .delivery-info {
    flex-direction: column;
  }
}
</style>
