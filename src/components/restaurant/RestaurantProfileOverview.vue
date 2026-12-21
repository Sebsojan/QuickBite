<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import QuickBiteLogo from '../common/QuickBiteLogo.vue'
import BusinessTimePicker from '../common/BusinessTimePicker.vue'
import Icon from './DashboardIcon.vue'
import { clearNotifications } from '../../utils/notifications'
import {
  useRestaurantSession,
  workingDaysOptions,
  type RestaurantProfile,
} from '../../stores/restaurantSession'

const props = defineProps<{
  profile: RestaurantProfile
  restaurantName: string
  owner: string
  email: string
  message?: string
}>()

const emit = defineEmits<{
  edit: []
}>()

const router = useRouter()
const session = useRestaurantSession()

const collapsed = ref(false)
const accountOpen = ref(false)

const navigation = [
  { name: 'Home', page: 'Overview', icon: 'grid' },
  { name: 'Orders', page: 'Orders', icon: 'bag' },
  {
    name: 'Menu Management',
    page: 'Menu Management',
    icon: 'menu',
  },
  {
    name: 'Sales & Analytics',
    page: 'Sales & Analytics',
    icon: 'chart',
  },
  { name: 'Reviews', page: 'Reviews', icon: 'star' },
  { name: 'Settings', page: 'Settings', icon: 'settings' },
]

const initials = computed(() =>
  props.owner
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((item) => item[0]?.toUpperCase())
    .join(''),
)

function navigate(page: string) {
  accountOpen.value = false

  void router.push({
    name: 'restaurant-dashboard',
    query: page === 'Overview' ? {} : { page },
  })
}

function toggleSidebar() {
  collapsed.value = !collapsed.value
  accountOpen.value = false
}

async function signOut() {
  accountOpen.value = false

  clearNotifications()
  session.signOut()

  await router.replace({
    name: 'restaurant-login',
  })
}
</script>

<template>
  <div
    class="qb-dash profile-overview"
    :class="{ collapsed }"
    @keydown.esc="accountOpen = false"
  >
    <!-- SIDEBAR -->

    <aside class="qb-sidebar">
      <div class="brand">
        <QuickBiteLogo
          theme="dark"
          class="dashboard-logo-full"
        />

        <QuickBiteLogo
          theme="dark"
          :compact="true"
          class="dashboard-logo-compact"
        />

        <button
          type="button"
          class="icon-button collapse-button"
          :aria-label="
            collapsed
              ? 'Expand sidebar'
              : 'Collapse sidebar'
          "
          :aria-expanded="!collapsed"
          @click="toggleSidebar"
        >
          <Icon
            :name="collapsed ? 'expand' : 'collapse'"
            :size="17"
          />
        </button>
      </div>

      <nav
        class="navigation"
        aria-label="Restaurant navigation"
      >
        <button
          v-for="item in navigation"
          :key="item.name"
          type="button"
          class="nav-item"
          :aria-label="item.name"
          @click="navigate(item.page)"
        >
          <!-- Home icon -->

          <svg
            v-if="item.name === 'Home'"
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 10l9-7 9 7" />
            <path d="M5 9v12h14V9" />
            <path d="M9 21v-8h6v8" />
          </svg>

          <Icon
            v-else
            :name="item.icon"
            :size="21"
          />

          <span class="nav-label">
            {{ item.name }}
          </span>

          <span
            v-if="collapsed"
            class="nav-tooltip"
          >
            {{ item.name }}
          </span>
        </button>
      </nav>

      <!-- ACCOUNT DROPDOWN -->

      <div class="sidebar-bottom">
        <Transition name="pop">
          <div
            v-if="accountOpen"
            class="account-menu"
          >
            <button
              type="button"
              @click="signOut"
            >
              <Icon name="logout" />
              Sign out
            </button>
          </div>
        </Transition>

        <button
          type="button"
          class="account"
          aria-label="Account menu"
          :aria-expanded="accountOpen"
          @click="accountOpen = !accountOpen"
        >
          <span class="avatar">
            {{ initials }}
          </span>

          <span class="account-copy">
            <strong>{{ owner }}</strong>
            <small>Restaurant owner</small>
          </span>

          <Icon
            class="account-chevron"
            name="down"
            :size="16"
          />
        </button>
      </div>
    </aside>

    <!-- MAIN CONTENT -->

    <main
      class="qb-main"
      @click="accountOpen = false"
    >
      <header class="topbar">
        <div class="restaurant">
          <div>
            <strong>{{ restaurantName }}</strong>

            <small>
              {{ profile.cuisines.join(', ') }}
            </small>
          </div>
        </div>

        <div class="header-actions">
          <span class="overview-approved">
            <span></span>
            Approved
          </span>
        </div>
      </header>

      <div class="overview-heading">
        <h1>Restaurant Profile</h1>

        <button
          type="button"
          class="overview-edit"
          @click="emit('edit')"
        >
          <Icon name="settings" :size="17" />
          Edit profile
        </button>
      </div>

      <p
        v-if="message"
        class="overview-message"
        role="status"
      >
        {{ message }}
      </p>

      <div class="profile-overview-grid">

        <!-- BUSINESS DETAILS -->

        <section class="overview-card business-card">
          <div class="business-icon">
            <Icon name="chef" :size="32" />
          </div>

          <div class="business-title">
            <h2>{{ restaurantName }}</h2>
            <p>{{ profile.restaurantType }}</p>
          </div>

          <div class="overview-divider"></div>

          <div class="overview-field">
            <span>Owner or manager</span>
            <strong>{{ owner }}</strong>
          </div>

          <div class="overview-field">
            <span>Restaurant description</span>

            <p class="business-description">
              {{
                profile.description ||
                  'No description provided.'
              }}
            </p>
          </div>

          <div class="overview-divider"></div>

          <div class="overview-field">
            <span>Cuisine categories</span>

            <div class="overview-chips">
              <span
                v-for="cuisine in profile.cuisines"
                :key="cuisine"
                class="overview-chip"
              >
                {{ cuisine }}
              </span>
            </div>
          </div>

          <div class="overview-field">
            <span>Food classification</span>

            <div class="food-classification">
              <i
                :class="
                  profile.foodClassification === 'Vegetarian'
                    ? 'vegetarian-dot'
                    : 'mixed-dot'
                "
              ></i>

              {{
                profile.foodClassification === 'Vegetarian'
                  ? 'Pure vegetarian'
                  : 'Veg & non-veg'
              }}
            </div>
          </div>
        </section>

        <div class="overview-right">

          <!-- CONTACT & LOCATION -->

          <section class="overview-card">
            <h2>Contact & location</h2>

            <div class="overview-divider"></div>

            <div class="contact-details">
              <div class="overview-field">
                <span>Business email</span>
                <strong>{{ email }}</strong>
              </div>

              <div class="overview-field">
                <span>Contact number</span>
                <strong>{{ profile.phone }}</strong>
              </div>

              <div
                v-if="profile.alternatePhone"
                class="overview-field"
              >
                <span>Alternative contact</span>

                <strong>
                  {{ profile.alternatePhone }}
                </strong>
              </div>

              <div class="overview-field">
                <span>Restaurant address</span>
                <strong>{{ profile.address }}</strong>

                <strong>
                  {{ profile.city }},
                  {{ profile.state }} -
                  {{ profile.pinCode }}
                </strong>
              </div>

              <div
                v-if="profile.landmark"
                class="overview-field"
              >
                <span>Landmark</span>
                <strong>{{ profile.landmark }}</strong>
              </div>
            </div>
          </section>

          <!-- BUSINESS OPERATIONS -->

          <section class="overview-card overview-operations">
            <h2>Business operations</h2>

            <div class="overview-divider"></div>

            <div class="overview-field">
              <span>Working days</span>

              <div class="overview-days">
                <span
                  v-for="day in workingDaysOptions"
                  :key="day"
                  :class="{
                    selected: profile.workingDays.includes(day),
                  }"
                >
                  {{ day }}
                </span>
              </div>
            </div>

            <BusinessTimePicker
              :opens-at="profile.opensAt"
              :closes-at="profile.closesAt"
              disabled
            />
          </section>
        </div>
      </div>
    </main>
  </div>
</template>

<!-- Reuse the existing dashboard theme -->

<style
  scoped
  src="../../views/restaurant/restaurant-dashboard.css"
></style>

<style scoped>
.profile-overview {
  background: #101010;
}

.overview-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 24px 0 20px;
}

.overview-heading h1 {
  margin: 0;
}

.overview-edit {
  background: #f5f5f5 !important;
  color: #111 !important;
  padding: 12px 20px;
  min-height: 44px;
  border-radius: 8px;
  font-size: 14px !important;
  font-weight: 650 !important;
}

.overview-edit:hover {
  background: #ddd !important;
}

.overview-approved {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 12px;
  border-radius: 20px;
  background: #203a26;
  color: #a6dfac;
  font-size: 12px;
}

.overview-approved span {
  width: 7px;
  height: 7px;
  background: #83d88a;
  border-radius: 50%;
}

.profile-overview-grid {
  display: grid;
  grid-template-columns:
    minmax(0, 2fr)
    minmax(0, 3fr);
  gap: 16px;
  align-items: start;
}

.overview-right {
  min-width: 0;
  display: grid;
  gap: 16px;
}

.overview-card {
  min-width: 0;
  background: #181818;
  border: 1px solid #343434;
  border-radius: 14px;
  padding: 24px;
  display: grid;
  gap: 20px;
}

.business-card {
  align-content: start;
}

.business-icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  color: #f27d99;
  background: #34151d;
  border: 1px solid #65313e;
  border-radius: 14px;
}

.business-title h2 {
  font-size: 26px;
}

.business-title p {
  color: #aaa;
  margin-top: 6px;
}

.overview-divider {
  height: 1px;
  background: #343434;
}

.overview-field {
  min-width: 0;
  display: grid;
  gap: 8px;
}

.overview-field > span {
  color: #aaa;
  font-size: 13px;
}

.overview-field > strong {
  font-size: 15px;
  font-weight: 550;
  overflow-wrap: anywhere;
}

.business-description {
  color: #ddd;
  font-size: 15px;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.overview-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.overview-chip {
  padding: 8px 14px;
  border: 1px solid #383838;
  border-radius: 20px;
  background: #282828;
  font-size: 13px;
}

.food-classification {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 14px;
}

.food-classification i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.vegetarian-dot {
  background: #65c970;
}

.mixed-dot {
  background: #cf0031;
}

.contact-details {
  display: grid;
  grid-template-columns:
    repeat(2, minmax(0, 1fr));
  gap: 22px;
}

.overview-days {
  display: grid;
  grid-template-columns:
    repeat(7, minmax(0, 1fr));
  gap: 6px;
}

.overview-days span {
  padding: 10px 4px;
  text-align: center;
  border: 1px solid #383838;
  border-radius: 8px;
  background: #242424;
  color: #888;
  font-size: 12px;
}

.overview-days .selected {
  background: #34151d;
  border-color: #65313e;
  color: #f27d99;
}

/* Fit our existing timeline inside the overview card */

.overview-operations :deep(.business-time-picker) {
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.overview-operations :deep(.time-cards) {
  grid-template-columns:
    repeat(2, minmax(0, 1fr));
  grid-template-rows: auto;
}

.overview-operations :deep(.saved-time) {
  font-size: clamp(18px, 2vw, 26px);
}

.overview-message {
  background: #203a26;
  color: #a6dfac;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 16px !important;
}

/* Responsive layout */

@media (max-width: 1100px) {
  .profile-overview-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .overview-heading {
    flex-wrap: wrap;
    margin: 16px 0;
  }

  .overview-heading h1 {
    font-size: 24px;
  }

  .overview-edit {
    padding: 10px 14px;
  }

  .overview-card {
    padding: 16px;
  }

  .contact-details {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }

  .overview-days {
    grid-template-columns:
      repeat(4, minmax(0, 1fr));
  }

  .overview-operations :deep(.time-cards) {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>