<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { message } from '../../services/riderClient'
import { fixture } from '../../services/riderPreview'
import { docs, money, display, today, type Status } from './dispatch'

const { office: data, documents: images, suffix } = fixture
const tabs = ['Applications', 'Dispatch', 'Withdrawals', 'Support'] as const
const page = ref<(typeof tabs)[number]>('Applications')
const selected = ref(''),
  search = ref(''),
  filter = ref('')
const current = computed(() => data.value.users.find((r) => r.id === selected.value))
const users = computed(() =>
  data.value.users.filter(
    (u) =>
      (!filter.value || u.status === filter.value) &&
      [u.name, u.id, u.city, u.email].join(' ').toLowerCase().includes(search.value.toLowerCase()),
  ),
)
const compared = ref(false)
const reason = ref(''),
  error = ref('')
watch([selected, () => current.value?.status], () => {
  compared.value = false
  reason.value = ''
  error.value = ''
})
function review(status: Status) {
  if (!current.value) return
  try {
    fixture.review(status, reason.value, compared.value)
  } catch (e) {
    error.value = message(e)
  }
}
</script>
<template>
  <div class="ops">
    <p>Local rider preview · Sample data lasts until you refresh this tab.</p>
    <RouterLink to="/rider/login">Return to rider</RouterLink>
    <div class="tools">
      <button v-for="tab in tabs" :key="tab" :aria-pressed="page === tab" @click="page = tab">
        {{ tab }} <span v-if="tab === 'Dispatch'">· {{ data.orders.length }}</span>
      </button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-if="page === 'Applications'" class="splitter">
      <div>
        <div class="tools">
          <input type="search" placeholder="Search riders" v-model="search" /><select
            aria-label="Filter status"
            v-model="filter"
          >
            <option value="">All riders</option>
            <option v-for="s in ['Pending', 'Approved', 'Rejected', 'Suspended']" :key="s">
              {{ s }}
            </option>
          </select>
        </div>
        <button
          class="person"
          v-for="u in users"
          :key="u.id"
          :aria-pressed="u.id === selected"
          @click="selected = u.id"
        >
          <span>{{ u.name }} · {{ u.city }}</span
          ><small>{{ u.since ? 'Online' : u.status }}</small>
        </button>
        <p v-if="!users.length">No matching riders.</p>
      </div>
      <div v-if="current" :key="current.id" class="box">
        <h2>{{ current.name }}</h2>
        <p>{{ current.status }} · {{ current.id }}</p>
        <p>{{ current.email }} · Verified · +91 {{ current.phone }}</p>
        <p>
          Born {{ current.dob }} · {{ current.address }}, {{ current.city }},
          {{ current.district }}, {{ current.state }} {{ current.pin }}
        </p>
        <p>
          {{ current.vehicle }} · {{ current.plate }} · Licence {{ current.licence }} · Expires
          {{ current.expiry }}
        </p>
        <section v-if="images.length" class="identity-check">
          <strong v-if="suffix">Aadhaar · XXXX XXXX {{ suffix }}</strong>
          <p v-if="current.status === 'Pending' && !suffix">
            Aadhaar details are missing. Reject with a reason and ask the rider to resubmit.
          </p>
          <p v-else-if="current.status === 'Pending'">
            Compare the rider’s name, photo and last four digits against the masked ID. This is a
            manual review.
          </p>
          <img v-if="images[1]" :src="images[1]" alt="Identity proof supplied by the rider" />
          <label v-if="current.status === 'Pending' && suffix" class="confirm-id">
            <input type="checkbox" v-model="compared" /> I checked the masked ID and the details
            match.
          </label>
        </section>
        <div class="documents">
          <template v-for="(image, i) in images" :key="i">
            <details v-if="i !== 1" :open="i === 0">
              <summary>{{ docs[i] }}</summary>
              <img :src="image" :alt="docs[i]" /></details
          ></template>
        </div>
        <p v-if="current.reason">{{ current.reason }}</p>
        <div class="tools">
          <button
            v-if="['Pending', 'Suspended'].includes(current.status)"
            class="accent"
            :disabled="
              images.length < 4 || (current.status === 'Pending' && (!compared || !suffix))
            "
            @click="review('Approved')"
          >
            {{ current.status === 'Pending' ? 'Approve rider' : 'Reactivate rider' }}
          </button>
          <template v-if="['Pending', 'Approved'].includes(current.status)">
            <input
              aria-label="Decision reason"
              v-model.trim="reason"
              placeholder="Reason if declining or suspending"
              maxlength="300"
            />
            <button
              :disabled="reason.length < 3"
              @click="review(current.status === 'Approved' ? 'Suspended' : 'Rejected')"
            >
              {{ current.status === 'Approved' ? 'Suspend' : 'Reject' }}
            </button></template
          >
        </div>
        <p v-if="current.status === 'Approved'">Bank payouts are disabled in this preview.</p>
      </div>
      <p v-else>Select an application to review the photo and documents.</p>
    </div>
    <template v-else-if="page === 'Dispatch'">
      <p v-if="!data.orders.length">No open deliveries or outstanding cash receipts.</p>
      <article class="box" v-for="j in data.orders" :key="j.id">
        <h3>{{ j.restaurant }} · {{ j.id }}</h3>
        <p>{{ j.items }} · {{ money(j.bill) }} cash · {{ j.city }}</p>
        <p>{{ j.stage }}</p>
      </article></template
    >
    <p v-else-if="page === 'Withdrawals'">Bank transfers are disabled in this preview.</p>
    <template v-else
      ><p v-if="!data.issues.length">No reports yet.</p>
      <div class="box" v-for="i in data.issues" :key="i.id">
        {{ i.rider }} · {{ display(today(i.created)) }}
        <p>{{ i.body }}</p>
      </div></template
    >
  </div>
</template>
<style scoped>
.ops .identity-check {
  padding: 14px;
  border-radius: 12px;
  background: #8881;
  border: 1px solid #81818a66;
  font-variant-numeric: tabular-nums;
}
.ops .identity-check img {
  display: block;
  margin: 12px 0;
  max-width: 100%;
  max-height: 420px;
}
.ops .confirm-id {
  display: flex;
  gap: 9px;
  align-items: flex-start;
  line-height: 1.45;
  cursor: pointer;
  font-weight: 600;
}
.ops .confirm-id input {
  flex: none;
  width: 18px;
  height: 18px;
  accent-color: #cc1537;
  margin: 2px 0;
}

.ops {
  overflow-wrap: anywhere;
  margin-top: 18px;
}
.ops .tools {
  display: flex;
  gap: 9px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.ops :is(button, input, select) {
  font: inherit;
  border: 1px solid #81818a66;
  background: transparent;
  color: inherit;
  border-radius: 10px;
  min-width: 0;
  padding: 11px;
  max-width: 100%;
}
.ops option {
  color: #202026;
  background: white;
}
.ops input {
  flex: 1 1 145px;
}
.ops button {
  cursor: pointer;
}
.ops button:disabled {
  opacity: 0.45;
}
.ops button[aria-pressed='true'],
.ops button.accent {
  color: white;
  background: #cc1537;
}
.ops .person {
  display: flex;
  width: 100%;
  justify-content: space-between;
  text-align: left;
  gap: 8px;
  margin-bottom: 6px;
}
.ops .box {
  border: 1px solid #81818a66;
  border-radius: 14px;
  padding: 18px;
  margin-bottom: 14px;
}
.ops p {
  margin: 10px 0;
  font-size: 14px;
  line-height: 1.55;
}
.ops [role='alert'] {
  color: #fa4b5c;
}
.ops summary {
  cursor: pointer;
  padding: 8px 0;
}
.ops .documents {
  margin-bottom: 16px;
}
.ops img {
  max-width: 100%;
  max-height: 540px;
  object-fit: contain;
}
.ops details:first-child img {
  width: 100px;
  height: 100px;
  object-fit: cover;
  border-radius: 50%;
}
.splitter {
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
}
@media (max-width: 850px) {
  .splitter {
    display: block;
  }
}
</style>
