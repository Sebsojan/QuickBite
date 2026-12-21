<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted } from 'vue'
import { restaurants, status } from './restaurants'
import Icon from '../../components/admin/AdminIcon.vue'
import { useRestaurantSession } from '../../stores/restaurantSession'
const props = defineProps<{
  focusId: string
  decisions: Record<string, string>
  notes: Record<string, string>
}>()
const emit = defineEmits<{
  change: [id: string, state: string, reason: string]
}>()
const restaurantSession = useRestaurantSession()

const data = computed(() => [
  ...restaurantSession.submittedApplications.map((account) => ({
    id: account.applicationReference!,
    name: account.name,
    city: account.profile?.city ?? '',
    owner: account.owner,
    email: account.email,
    cuisine: account.profile?.cuisine ?? '',
    initial: 'Pending',
    state: account.approved
      ? 'Active'
      : account.applicationStatus === 'rejected'
        ? 'Rejected'
        : 'Pending',
    photo: {
      backgroundImage: 'none',
      backgroundColor: '#262626',
    },
    isSubmitted: true,
  })),

  ...restaurants.map((r) => ({
    ...r,
    state: status(r, props.decisions),
    isSubmitted: false,
  })),
])
const filter = ref('All'),
  search = ref(''),
  start = ref(0)
const options = ['All', 'Pending', 'Active', 'Suspended', 'Rejected']
const matches = computed(() =>
  data.value.filter((r) =>
    [r.name, r.id, r.city]
      .join(' ')
      .toLowerCase()
      .includes(search.value.trim().toLowerCase()),
  ),
)
const count = (s: string) =>
  matches.value.filter((r) => s === 'All' || r.state === s).length
const results = computed(() =>
  matches.value.filter(
    (r) => filter.value === 'All' || r.state === filter.value,
  ),
)
const rows = computed(() => results.value.slice(start.value, start.value + 7))
const mobile = () => window.matchMedia('(max-width: 900px)').matches
const id = ref(props.focusId || (mobile() ? '' : restaurants[0]!.id))
const current = computed(() => data.value.find((r) => r.id === id.value))
const currentApplication = computed(() =>
  restaurantSession.submittedApplications.find(
    (account) => account.applicationReference === id.value
  )
)
const panel = ref<HTMLElement>(),
  list = ref<HTMLElement>()
function open(value: string) {
  id.value = value
  if (mobile()) nextTick(() => panel.value?.scrollIntoView({ block: 'start' }))
}
onMounted(() => {
  if (props.focusId) {
    start.value =
      Math.floor(data.value.findIndex((r) => r.id === props.focusId) / 7) * 7
    open(props.focusId)
  }
})
function close() {
  id.value = ''
  if (mobile()) list.value?.scrollIntoView()
}
watch([search, filter], () => {
  start.value = 0
  id.value = mobile() ? '' : rows.value[0]?.id || ''
})
function move(n: number) {
  start.value += n
  id.value = mobile() ? '' : rows.value[0]?.id || ''
}
const dialog = ref<HTMLDialogElement>(),
  action = ref(''),
  reason = ref(''),
  doc = ref('')
const needsReason = computed(() => ['Suspend', 'Reject'].includes(action.value))
const states: Record<string, string> = {
  Approve: 'Approved',
  Reject: 'Rejected',
  Suspend: 'Suspended',
  Reactivate: 'Active',
}
function promptAction(a: string, preview = '') {
  action.value = a
  doc.value = preview
  reason.value = ''
  nextTick(() => dialog.value?.showModal())
}
function confirm() {
  if (
    !current.value ||
    !action.value ||
    (needsReason.value && !reason.value.trim())
  )
    return
    if (current.value.isSubmitted) {
  const decision =
    action.value === 'Approve'
      ? 'approved'
      : action.value === 'Reject'
        ? 'rejected'
        : null

  if (
    !decision ||
    !restaurantSession.reviewApplication(
  id.value,
  decision,
  reason.value.trim(),
)
  ) {
    return
  }
}
  emit('change', id.value, states[action.value]!, reason.value.trim())
  dialog.value?.close()
  if (filter.value !== 'All') filter.value = 'All'
  nextTick(() => {
    start.value = Math.max(
      0,
      Math.floor(results.value.findIndex((r) => r.id === id.value) / 7) * 7,
    )
  })
}
</script>
<template>
  <div class="directory" :class="{ wide: !current }">
    <section ref="list">
      <div class="search">
        <Icon name="Search" /><input
          type="search"
          v-model="search"
          placeholder="Search name, ID or city"
          aria-label="Search restaurants"
        />
      </div>
      <div class="filters">
        <button
          v-for="s in options"
          :key="s"
          :aria-pressed="filter === s"
          @click="filter = s"
        >
          {{ s }} {{ count(s) }}
        </button>
      </div>
      <div class="records">
        <div class="row headings">
          <span>Restaurant</span><span class="city">City</span
          ><span>Status</span>
        </div>
        <button
          v-for="r in rows"
          :key="r.id"
          class="row"
          :aria-current="r.id === id"
          @click="open(r.id)"
        >
          <span class="title"
            ><span class="photo" :style="r.photo"></span
            ><span
              >{{ r.name
              }}<small
                >{{ r.id }}<span class="local"> · {{ r.city }}</span></small
              ></span
            ></span
          >
          <span class="city">{{ r.city }}</span><span
            class="badge"
            :class="r.state"
            >{{ r.state }}</span
          ><Icon name="ChevronRight" />
        </button>
        <p v-if="!rows.length">
          No matching restaurants. Try another name or status.
        </p>
      </div>
      <footer v-if="results.length">
        <span
          >{{ start + 1 }}–{{ start + rows.length }} of
          {{ results.length }}</span
        ><button
          aria-label="Previous page"
          :disabled="!start"
          @click="move(-7)"
        >
          <Icon name="ChevronLeft" /></button
        ><button
          aria-label="Next page"
          :disabled="start + 7 >= results.length"
          @click="move(7)"
        >
          <Icon name="ChevronRight" />
        </button>
      </footer>
    </section>
    <section ref="panel" v-if="current" class="detail">
      <div class="between">
        <h2>
          {{
            current.state === 'Pending'
              ? 'Review application'
              : 'Restaurant details'
          }}
        </h2>
        <button class="close" aria-label="Close details" @click="close">
          <Icon name="X" />
        </button>
      </div>
      <div class="photo banner" :style="current.photo"></div>
      <div class="between">
        <div>
          <h2>{{ current.name }}</h2>
          <small>{{ current.id }}</small>
        </div>
        <span class="badge" :class="current.state">{{ current.state }}</span>
      </div>
      <dl>
        <dt>Owner</dt>
        <dd>{{ current.owner }}</dd>
        <dt>Location</dt>
        <dd>{{ current.city }}</dd>
        <dt>Cuisine</dt>
        <dd>{{ current.cuisine }}</dd>
        <dt>Contact</dt>
        <dd>{{ current.email }}</dd>
      </dl>
      <h3>Documents</h3>
      <button
        v-for="d in ['Food licence', 'Business registration']"
        :key="d"
        class="document"
        @click="promptAction('', d)"
      >
        <Icon name="Package" />{{ d }}<span>Preview</span>
      </button>
      <p
        v-if="current.state === 'Suspended' || current.state === 'Rejected'"
        class="reason"
      >
        Reason ·
        {{
          notes[id] ||
          (decisions[id]
            ? 'No reason recorded'
            : current.state === 'Suspended'
              ? 'Licence renewal pending'
              : 'Incomplete registration')
        }}
      </p>
      <div
  class="actions"
  v-if="current.state !== 'Rejected' &&
    (!current.isSubmitted || current.state === 'Pending')"
>
        <button
          v-if="current.state === 'Pending'"
          @click="promptAction('Reject')"
        >
          Reject
        </button>
        <button
          class="primary"
          v-for="a in [
            current.state === 'Pending'
              ? 'Approve'
              : current.state === 'Active'
                ? 'Suspend'
                : 'Reactivate',
          ]"
          :key="a"
          @click="promptAction(a)"
        >
          {{ a }}
        </button>
      </div>
    </section>
    <dialog ref="dialog" aria-labelledby="dialog-heading">
      <template v-if="current">
        <div class="between">
          <h2 id="dialog-heading">{{ doc || action + ' restaurant?' }}</h2>
          <button
            class="close"
            aria-label="Close dialog"
            @click="dialog?.close()"
          >
            <Icon name="X" />
          </button>
        </div>
        <p>{{ current.name }} · {{ current.id }}</p>
        <div v-if="doc" class="sample">
  <template v-if="currentApplication">
    <strong>{{ doc }}</strong>

    <p>
      {{
        doc === 'Food licence'
          ? currentApplication.documents?.foodLicence
          : currentApplication.documents?.businessRegistration
      }}
    </p>

    <p>Mock document submission. File preview is not available.</p>
  </template>

  <template v-else>
    <strong>Sample document · Demo only</strong>

    <p>
      {{ doc }} · {{ doc === 'Food licence' ? 'FL' : 'BR' }}-{{ current.id }}
    </p>

    {{ current.owner }} · {{ current.city }}

    <p>Simulated verification passed</p>
  </template>
</div>
        <form v-else @submit.prevent="confirm">
          <label v-if="needsReason"
            >Reason (required)<textarea
              v-model="reason"
              required
              maxlength="300"
              rows="3"
            ></textarea>
          </label>
          <p v-else>This will mark the restaurant as active.</p>
          <div class="actions">
            <button type="button" @click="dialog?.close()">Cancel</button
            ><button class="primary" :disabled="needsReason && !reason.trim()">
              Confirm {{ action.toLowerCase() }}
            </button>
          </div>
        </form></template
      >
    </dialog>
  </div>
</template>
<style scoped src="./directory.css"></style>
