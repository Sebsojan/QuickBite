<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted } from 'vue'
import { riders, riderStatus, riderOnline } from './riders'
import Icon from '../../components/admin/AdminIcon.vue'
const props = defineProps<{
  focusId: string
  decisions: Record<string, string>
  notes: Record<string, string>
}>()
const emit = defineEmits<{
  change: [id: string, state: string, reason: string]
}>()
const data = computed(() =>
  riders.map((r) => ({ ...r, state: riderStatus(r, props.decisions), online: riderOnline(r, props.decisions) })),
)
const filter = ref('All'),
  search = ref(''),
  availability = ref('All'),
  start = ref(0)
const options = ['All', 'Pending', 'Active', 'Suspended', 'Rejected']
const matches = computed(() =>
  data.value.filter((r) =>
    (availability.value === 'All' ||
      (r.state === 'Active' && r.online === (availability.value === 'Online'))) &&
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
const id = ref(props.focusId || (mobile() ? '' : riders[0]!.id))
const current = computed(() => data.value.find((r) => r.id === id.value))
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
watch([search, filter, availability], () => {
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
  const reviewedId = id.value
  emit('change', reviewedId, states[action.value]!, reason.value.trim())
  dialog.value?.close()
  filter.value = 'All'
  availability.value = 'All'
  nextTick(() => {
    start.value = Math.max(
      0,
      Math.floor(results.value.findIndex((r) => r.id === reviewedId) / 7) * 7,
    )
    id.value = reviewedId
  })
}
</script>
<template>
  <div class="directory rider-directory" :class="{ wide: !current }">
    <section ref="list">
      <div class="rider-toolbar">
        <div class="search">
          <Icon name="Search" /><input
            type="search"
            v-model="search"
            placeholder="Search name, ID or city"
            aria-label="Search riders"
          />
        </div>
        <select v-model="availability" aria-label="Filter by availability">
          <option value="All">All availability</option>
          <option value="Online">Online</option>
          <option value="Offline">Offline</option>
        </select>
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
          <span>Rider</span><span class="city">City</span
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
                >{{ r.id }}<span v-if="r.state === 'Active'" class="availability" :class="{ online: r.online }"> · {{ r.online ? 'Online' : 'Offline' }}</span><span class="local"> · {{ r.city }}</span></small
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
          No matching riders. Try another name, status or availability.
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
              : 'Rider details'
          }}
        </h2>
        <button class="close" aria-label="Close details" @click="close">
          <Icon name="X" />
        </button>
      </div>
      <div class="rider-profile">
        <div class="photo portrait" :style="current.photo" role="img" aria-label="Illustrative rider portrait"></div>
        <div>
          <h2>{{ current.name }}</h2>
          <small>{{ current.id }}</small>
          <span class="badge" :class="current.state">{{ current.state }}</span>
          <small v-if="current.state === 'Active'" class="availability" :class="{ online: current.online }">{{ current.online ? 'Online' : 'Offline' }}</small>
        </div>
      </div>
      <dl>
        <dt>Location</dt>
        <dd>{{ current.city }}</dd>
        <dt>Vehicle</dt>
        <dd>{{ current.vehicle }}</dd>
        <dt>Registration</dt>
        <dd>{{ current.registration }}</dd>
        <dt>Contact</dt>
        <dd>{{ current.email }}</dd>
      </dl>
      <h3>Documents</h3>
      <button
        v-for="d in ['Driving licence', 'Identity proof', 'Vehicle registration']"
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
              ? 'Driving licence renewal pending'
              : 'Incomplete registration')
        }}
      </p>
      <div class="actions" v-if="current.state !== 'Rejected'">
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
          <h2 id="dialog-heading">{{ doc || action + ' rider?' }}</h2>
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
          <strong>Sample document · Demo only</strong>
          <p>
            {{ doc }} · {{ doc === 'Driving licence' ? 'DL' : doc === 'Identity proof' ? 'ID' : 'VR' }}-{{
              current.id
            }}
          </p>
          {{ current.name }} · {{ current.city }}
          <p>Sample information for UI testing only</p>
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
          <p v-else>This will mark the rider as active.</p>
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

<style scoped>
.rider-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
}
.rider-toolbar .search { min-width: 0; }
.rider-toolbar select {
  font: inherit;
  color: inherit;
  background: #141418;
  border: 1px solid #56565f;
  border-radius: 10px;
  padding: 8px 10px;
  min-width: 0;
  max-width: 100%;
  cursor: pointer;
}
.rider-toolbar select:focus-visible {
  outline: 2px solid #ed1645;
  outline-offset: 2px;
}
@media (max-width: 520px) {
  .rider-toolbar { grid-template-columns: 1fr; }
  .rider-toolbar select { width: 100%; }
}
.rider-directory .photo {
  background-image: url('../../assets/admin/rider-portraits.webp');
  width: 38px;
  aspect-ratio: 1;
  border-radius: 50%;
}
.rider-profile {
  display: flex;
  align-items: center;
  gap: 18px;
}
.rider-directory .portrait {
  width: clamp(92px, 12vw, 168px);
  border-radius: 12px;
}
.rider-profile .badge {
  margin-top: 8px;
}
.availability.online {
  color: #6df5b4;
}
.availability {
  color: #b8b8c5;
}
@media (max-width: 520px) {
  .rider-directory .title .photo { display: none; }
  .rider-directory .portrait { width: 84px; }
}
</style>
