<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useRiderStore } from '../../stores/rider'
import { blank, docs, today } from './dispatch'
import { message, preview, requireRiderClient, unavailable } from '../../services/riderClient'
import AadhaarField from './AadhaarField.vue'
import EmailCheck from './EmailCheck.vue'
import Brand from './RiderBrand.vue'
import Icon from './RiderIcon.vue'
import './rider.css'
const store = useRiderStore(),
  router = useRouter(),
  route = useRoute()
const checking = ref(true),
  step = ref(0),
  edit = ref(false),
  consent = ref(false),
  busy = ref(false),
  error = ref('')
const files = ref<(File | null)[]>(docs.map(() => null))
const form = reactive(blank())
const photo = ref('')
const aadhaarLast4 = ref('')
watch(aadhaarLast4, (value, previous) => {
  if (previous && value !== previous) {
    files.value[1] = null
    consent.value = false
  }
})

async function loadExamples() {
  if (!import.meta.env.DEV || !preview) return
  const { examples } = await import('./previewDocuments')
  const documents = await examples(aadhaarLast4.value, form.name)
  files.value = [...documents, null]
  photo.value = await read(documents[0]!)
}
if (import.meta.env.DEV && preview)
  Object.assign(form, {
    name: 'Alex Thomas',
    phone: '9000000000',
    dob: '1998-03-18',
    address: 'Test Street 1',
    district: 'Ernakulam',
    city: 'Kochi',
    pin: '682001',
    vehicle: 'Scooter',
    plate: 'KL TEST 01',
    licence: 'TEST LICENCE',
    expiry: '2035-01-30',
  })
const sections = ['Account', 'Personal', 'Vehicle', 'Documents', 'Review']
const titles = [
  'Your details',
  'Where you live',
  'Your vehicle',
  'Upload documents',
  'Final review',
]
const cityFields = ['state', 'district', 'city', 'pin'] as const
const cutoffDate = new Date(today())
cutoffDate.setUTCFullYear(cutoffDate.getUTCFullYear() - 18)
const cutoff = today(+cutoffDate)
const signup = computed(() => route.name === 'RiderRegister')
async function openTab(register: boolean) {
  await router.replace({ name: register ? 'RiderRegister' : 'RiderLogin' })
}
async function run(fn: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await fn()
  } catch (e) {
    error.value = message(e)
  } finally {
    busy.value = false
  }
}
async function enter() {
  checking.value = true
  try {
    await store.restore()
    if (store.isAuthenticated) {
      await router.replace({ name: 'RiderDashboard' })
      return
    }
    // A verified email without a rider record is not consent to start registration.
    if (store.board && !store.rider) form.email = store.board.email
  } finally {
    checking.value = false
  }
}
onMounted(() => run(enter))
function revise() {
  if (store.rider) {
    const rider = store.rider
    for (const key of Object.keys(blank()) as Array<keyof typeof form>) form[key] = rider[key]
  }
  aadhaarLast4.value = ''
  edit.value = true
  step.value = 0
}
async function leave() {
  await store.logout()
  edit.value = false
  Object.assign(form, blank())
  aadhaarLast4.value = ''
  step.value = 0
  photo.value = ''
  consent.value = false
  files.value = docs.map(() => null)
  await openTab(false)
}
function stepTo(n: number) {
  step.value = n
  error.value = ''
  window.scrollTo(0, 0)
}
function read(f: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(Error('Cannot read this file.'))
    reader.readAsDataURL(f)
  })
}
async function pickFile(event: Event, i: number) {
  const input = event.target as HTMLInputElement
  const f = input.files?.[0]
  if (!f) return
  error.value = ''
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type) || f.size > 2097152) {
    files.value[i] = null
    input.value = ''
    if (!i) photo.value = ''
    error.value = 'Use a JPG, PNG or WebP image up to 2 MB.'
    return
  }
  files.value[i] = f
  if (!i) photo.value = await read(f)
}
function submit() {
  return run(async () => {
    if (!/^[0-9]{4}$/.test(aadhaarLast4.value)) {
      stepTo(0)
      throw Error('Enter your Aadhaar number to continue.')
    }
    if (preview && aadhaarLast4.value !== '1234') {
      stepTo(0)
      throw Error('Use the fictional number 0000 0000 1234.')
    }
    if (step.value >= 3 && files.value.slice(0, 4).some((f) => !f))
      throw Error('Add your profile photo, identity proof, licence and vehicle RC.')
    if (step.value < 4) {
      stepTo(step.value + 1)
      return
    }
    const uploads = await Promise.all(files.value.map((f) => (f ? read(f) : null)))
    await (
      await requireRiderClient()
    ).register({
      form,
      aadhaarLast4: aadhaarLast4.value,
      docs: uploads,
      consent: consent.value,
    })
    aadhaarLast4.value = ''
    edit.value = false
    files.value = docs.map(() => null)
    photo.value = ''
    consent.value = false
    await enter()
  })
}
</script>
<template>
  <main class="qb-rider access">
    <aside class="scene">
      <img
        src="../../assets/rider/handoff.webp"
        alt="A smiling QuickBite rider in a red shirt handing a takeaway bag to a customer at her door"
        fetchpriority="high"
      />
      <Brand />
      <div class="slogan">
        <div class="city"><Icon name="map-pin" :size="16" />Kochi, Kerala</div>
        <p>Every delivery<br />starts with you<span>.</span></p>
      </div>
    </aside>
    <section class="auth-body">
      <div class="sheet" :class="{ wide: !!store.board }">
        <p v-if="preview" class="local-note">
          <b>Local preview</b> · Fictional data only. Refreshing clears this tab’s test session.
        </p>
        <p v-if="checking" class="muted" role="status">Checking your rider account…</p>
        <template v-else-if="!store.board">
          <nav class="tabs" aria-label="Rider account">
            <button :aria-pressed="!signup" @click="openTab(false)">Login</button>
            <button :aria-pressed="signup" @click="openTab(true)">Register</button>
          </nav>
          <div class="flow">
            <header>
              <h1>{{ signup ? 'Ride with us' : 'Welcome back' }}<span>.</span></h1>
              <p class="muted">
                {{
                  !preview
                    ? unavailable
                    : signup
                      ? 'Try the application form with the sample applicant and fictional documents.'
                      : 'Use the approved sample rider below. No email will be sent.'
                }}
              </p>
            </header>
            <EmailCheck :key="String(signup)" :signup="signup" @verified="run(enter)" />
          </div>
        </template>
        <div v-else-if="!store.rider && !signup" class="flow status-card">
          <header>
            <h1>No rider account found<span>.</span></h1>
            <p class="muted" role="status">
              We verified <strong>{{ store.board.email }}</strong>, but there’s no rider account for
              this email. Try the address you registered with or choose Register to create an
              account.
            </p>
          </header>
          <button class="btn" :disabled="busy" @click="run(leave)">Use another email</button>
          <button class="btn secondary" :disabled="busy" @click="openTab(true)">Register</button>
        </div>
        <div class="flow status-card" v-else-if="store.rider && !edit">
          <img v-if="store.avatar" :src="store.avatar" class="portrait" alt="Profile photo" />
          <h1>{{ store.rider.status === 'Pending' ? 'Under review' : store.rider.status }}</h1>
          <p class="muted">
            {{
              store.rider.status === 'Pending'
                ? 'Your email is verified. An admin must approve your application before you can take deliveries.'
                : store.rider.reason
            }}
          </p>
          <button v-if="store.rider.status === 'Rejected'" class="btn" @click="revise">
            Edit and resubmit
          </button>
          <RouterLink
            v-if="preview && store.rider.status === 'Pending'"
            class="link"
            to="/admin/login"
            >Open admin review in this tab →</RouterLink
          >
          <button class="btn secondary" @click="run(enter)">Check status</button>
          <button class="link" @click="run(leave)">Log out</button>
        </div>
        <form
          v-else-if="(signup && !store.rider) || (edit && store.rider?.status === 'Rejected')"
          class="flow"
          @submit.prevent="submit"
        >
          <div class="progress">
            <span>Step {{ step + 1 }} of 5</span><strong>{{ sections[step] }}</strong>
            <div class="bars">
              <i v-for="(_, i) in sections" :key="i" :class="{ filled: i <= step }"></i>
            </div>
          </div>
          <header>
            <h1>{{ titles[step] }}<span>.</span></h1>
          </header>
          <template v-if="step === 0">
            <p class="green"><Icon name="circle-check" /> Verified · {{ form.email }}</p>
            <label class="field"
              >Full name
              <div class="ctrl">
                <input v-model.trim="form.name" autocomplete="name" required maxlength="80" /></div
            ></label>
            <label class="field"
              >Mobile number
              <div class="ctrl">
                <span class="country-code">+91</span
                ><input
                  v-model.trim="form.phone"
                  pattern="[6-9][0-9]{9}"
                  maxlength="10"
                  inputmode="numeric"
                  required
                /></div
            ></label>
            <AadhaarField v-model="aadhaarLast4" />
          </template>
          <template v-else-if="step === 1">
            <label class="field"
              >Date of birth
              <div class="ctrl"><input type="date" v-model="form.dob" :max="cutoff" required /></div
            ></label>
            <label class="field"
              >Residential address
              <div class="ctrl">
                <input
                  v-model.trim="form.address"
                  required
                  placeholder="House number, street"
                  maxlength="160"
                /></div
            ></label>
            <div class="pair">
              <label class="field" v-for="k in cityFields" :key="k"
                >{{ k === 'pin' ? 'PIN code' : k[0]!.toUpperCase() + k.slice(1) }}
                <div class="ctrl">
                  <input
                    v-model.trim="form[k]"
                    required
                    :pattern="k === 'pin' ? '[1-9][0-9]{5}' : undefined"
                    :maxlength="k === 'pin' ? 6 : 50"
                    :inputmode="k === 'pin' ? 'numeric' : 'text'"
                  /></div
              ></label>
            </div>
          </template>
          <template v-else-if="step === 2">
            <label class="field"
              >Vehicle type
              <div class="ctrl">
                <select v-model="form.vehicle" required>
                  <option disabled value="">Select your vehicle</option>
                  <option>Motorcycle</option>
                  <option>Scooter</option>
                  <option>Electric scooter</option>
                </select>
              </div></label
            >
            <label class="field"
              >Registration number
              <div class="ctrl">
                <input
                  required
                  v-model.trim="form.plate"
                  maxlength="18"
                  placeholder="KL 07 AB 1234"
                /></div
            ></label>
            <label class="field"
              >Driving licence number
              <div class="ctrl">
                <input
                  required
                  v-model.trim="form.licence"
                  maxlength="24"
                  placeholder="Licence number"
                /></div
            ></label>
            <label class="field"
              >Licence expiry date
              <div class="ctrl">
                <input required type="date" v-model="form.expiry" :min="today()" /></div
            ></label>
          </template>

          <template v-else-if="step === 3">
            <button
              v-if="preview"
              type="button"
              class="btn secondary"
              @click="run(loadExamples)"
              :disabled="busy"
            >
              Use fictional test images
            </button>
            <p class="notice" v-else>
              Use clear JPG, PNG or WebP images, at least 128 × 128 and up to 2 MB each. All items
              marked * are required. For identity proof, use a masked Aadhaar image. Never upload an
              unmasked copy.
            </p>
            <img v-if="photo" class="portrait" :src="photo" alt="Your photo preview" />
            <label v-for="(doc, i) in docs" :key="doc" class="filebox">
              <Icon :name="files[i] ? 'circle-check' : 'upload'" :class="{ green: files[i] }" />
              <div>
                {{ i === 1 ? 'Masked Aadhaar' : doc }}{{ i < 4 ? ' *' : ''
                }}<small>{{ files[i]?.name || 'Choose image' }}</small>
              </div>
              <input
                type="file"
                :aria-label="i === 1 ? 'Masked Aadhaar' : doc"
                :disabled="preview"
                :aria-required="i < 4"
                :required="i < 4 && !files[i]"
                accept="image/png,image/jpeg,image/webp"
                @change="pickFile($event, i)"
              />
            </label>
          </template>
          <template v-else>
            <div v-for="(s, i) in sections.slice(0, 4)" :key="s" class="review-block">
              <div class="row between">
                <b>{{ s }}</b><button class="link" type="button" @click="stepTo(i)">Edit</button>
              </div>
              <p v-if="i === 0">{{ form.name }} · {{ form.email }} · +91 {{ form.phone }}</p>
              <p v-if="i === 0">Aadhaar · XXXX XXXX {{ aadhaarLast4 }} · Awaiting manual review</p>
              <p v-if="i === 1">
                {{ form.dob }} · {{ form.address }}, {{ form.city }}, {{ form.district }},
                {{ form.state }} {{ form.pin }}
              </p>
              <p v-if="i === 2">
                {{ form.vehicle }} · {{ form.plate }} · {{ form.licence }} · Expires
                {{ form.expiry }}
              </p>
              <p v-if="i === 3">
                {{
                  files
                    .filter(Boolean)
                    .map((f) => f!.name)
                    .join(', ')
                }}
              </p>
            </div>

            <label class="tick"
              ><input required type="checkbox" v-model="consent" />I confirm these are fictional
              details and test images for this local review.</label
            >
          </template>
          <div class="row actions">
            <button v-if="step" type="button" class="btn secondary" @click="stepTo(step - 1)">
              Back
            </button>
            <button class="btn grow" type="submit" :disabled="busy">
              {{ busy ? 'Please wait…' : step === 4 ? 'Submit application' : 'Continue'
              }}<Icon name="arrow-right" />
            </button>
          </div>
          <button class="link" type="button" @click="run(leave)" :disabled="busy">Log out</button>
        </form>
        <p v-if="error" role="alert" class="error">{{ error }}</p>
      </div>
    </section>
  </main>
</template>
<style scoped>
.country-code {
  flex: none;
  white-space: nowrap;
}
.sheet .local-note {
  font-size: 13px;
  color: var(--gold);
  margin-bottom: 18px;
  line-height: 1.45;
}

.portrait {
  width: 82px;
  height: 82px;
  object-fit: cover;
  border-radius: 50%;
  border: 2px solid #ff5360;
}
.sheet {
  overflow-wrap: anywhere;
}
.access {
  display: grid;
  grid-template-columns: 51fr 49fr;
}
.scene {
  height: 100dvh;
  position: sticky;
  top: 0;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  min-height: 540px;
  padding: clamp(32px, 4.3vw, 84px);
  padding-top: clamp(28px, 3.4vw, 68px);
}
.scene img,
.scene:after {
  width: 100%;
  height: 100%;
  inset: 0;
  position: absolute;
  object-fit: cover;
  object-position: 50% 26%;
  z-index: -2;
}
.scene:after {
  content: '';
  background: linear-gradient(
    180deg,
    #0406099e,
    transparent 24%,
    transparent 48%,
    rgba(5, 6, 9, 0.19) 59%,
    rgba(6, 7, 10, 0.92) 100%
  );
  z-index: -1;
}
.slogan p {
  font-size: clamp(39px, 4.45vw, 90px);
  line-height: 1.03;
  font-weight: 790;
  letter-spacing: -0.053em;
  text-shadow: 0 1px 20px #0002;
}
.slogan p span,
.flow h1 span {
  color: #ff3545;
}
.city {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-bottom: 16px;
  font-size: 14px;
  font-weight: 600;
  color: #f2eef0;
}
.city svg {
  color: #ff4e52;
}
.auth-body {
  position: relative;
  padding: 46px 8% 80px;
  display: flex;
  justify-content: center;
  align-items: center;
}
.sheet {
  width: min(414px, 100%);
  min-width: 0;
}
.sheet.wide {
  width: min(448px, 100%);
}
.tabs {
  width: 100%;
  display: flex;
  padding: 5px;
  background: #1e1f23;
  gap: 3px;
  border-radius: 13px;
  margin-bottom: 34px;
  border: 1px solid #2f3035;
}
.tabs button {
  flex: 1;
  color: #b7b7bd;
  height: 41px;
  border-radius: 9px;
  font-weight: 660;
}
.tabs button[aria-pressed='true'] {
  color: white;
  background: #38393f;
  box-shadow: 0 2px 6px #0003;
}
.tabs button:hover {
  color: white;
}
.flow {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.flow h1 {
  font-size: clamp(32px, 3.1vw, 46px);
  line-height: 1.14;
  letter-spacing: -0.042em;
  font-weight: 770;
  outline: none;
}
.flow header p {
  font-size: 15px;
  margin-top: 10px;
  line-height: 1.5;
}
.flow header {
  margin-bottom: 7px;
}
.auth-body .ctrl {
  min-height: 53px;
}
.actions {
  margin-top: 5px;
}
.sheet .btn {
  min-height: 51px;
}
.actions .grow {
  font-size: 16px;
}
.divider {
  display: flex;
  align-items: center;
  gap: 15px;
  margin: 20px 0;
  font-size: 14px;
  color: #9a9ca6;
}
.divider:before,
.divider:after {
  content: '';
  background: var(--line);
  height: 1px;
  flex: 1;
}
footer {
  text-align: center;
  color: var(--soft);
  font-size: 14px;
  margin-top: 28px;
}
footer .link {
  margin-left: 3px;
}
.foot-note {
  position: absolute;
  bottom: 24px;
  color: #94969f;
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
}
.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.wide .tabs {
  margin-bottom: 22px;
}
.wide .flow {
  gap: 14px;
}
.wide .ctrl {
  min-height: 44px;
}
.wide .ctrl input {
  padding: 10px 0;
}
.wide .flow h1 {
  font-size: 32px;
}
.wide .flow header p {
  margin-top: 6px;
  font-size: 13px;
}
.progress {
  color: var(--soft);
  font-size: 13px;
}
.progress strong {
  float: right;
  color: #f7f7fa;
}
.bars {
  display: flex;
  gap: 6px;
  margin: 9px 0 6px;
}
.bars i {
  height: 4px;
  border-radius: 3px;
  flex: 1;
  background: #38393f;
}
.bars i.filled {
  background: #f12d3f;
}
.notice,
.review-block p {
  font-size: 13px;
  color: #b8b9c3;
  overflow-wrap: anywhere;
}
.filebox {
  position: relative;
  display: flex;
  align-items: center;
  gap: 13px;
  font-size: 14px;
  font-weight: 650;
  overflow: hidden;
  padding: 11px 16px;
  border: 1px dashed #515259;
  border-radius: 11px;
  background: #1b1c20;
}
.filebox div {
  min-width: 0;
}
.filebox small {
  color: var(--soft);
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.filebox:focus-within,
.filebox:hover {
  border-color: var(--hot);
}
.filebox input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}
.review-block {
  border-bottom: 1px solid var(--line);
  padding-bottom: 14px;
}
.review-block p {
  margin-top: 6px;
}
.status-card > svg {
  color: var(--gold);
}
.status-card p {
  overflow-wrap: anywhere;
}
@media (max-width: 980px) {
  .access {
    grid-template-columns: 45fr 55fr;
  }
  .scene {
    padding: 32px;
  }
  .auth-body {
    padding-inline: 7%;
  }
}
@media (min-width: 791px) and (max-aspect-ratio: 7/5) {
  .scene {
    background: #08090a;
  }
  .scene img {
    height: min(100%, 70vw);
    mask-image: linear-gradient(black 70%, transparent);
  }
}
@media (max-width: 790px) {
  .access {
    display: block;
  }
  .scene {
    position: relative;
    min-height: 0;
    height: clamp(228px, 75vw, 365px);
    padding: 10px 6%;
    align-items: flex-start;
  }
  .scene img {
    object-position: 50% 18%;
  }
  .scene:after {
    background: linear-gradient(#080a0db5, transparent 40%, transparent 63%, #111214 100%);
  }
  .slogan {
    display: none;
  }
  .auth-body {
    padding: 0 6% 62px;
    margin-top: -14px;
  }
  .auth-body .sheet {
    width: min(460px, 100%);
  }
  .foot-note {
    bottom: 19px;
  }
  .tabs {
    margin-bottom: 22px;
  }
  .flow {
    gap: 16px;
  }
  .flow header p {
    margin-top: 6px;
    font-size: 14px;
  }
  .flow h1,
  .wide .flow h1 {
    font-size: 30px;
  }
  .flow header {
    margin-bottom: 2px;
  }
  .divider {
    margin: 14px 0;
  }
  .sheet .btn,
  .auth-body .ctrl {
    min-height: 48px;
  }
  .tabs button {
    height: 37px;
  }
  footer {
    margin-top: 20px;
  }
  .pair {
    gap: 10px;
  }
  .actions .btn {
    padding-inline: 13px;
  }
  .scene:deep(.r-brand) {
    font-size: 20px;
  }
  .scene:deep(.r-brand svg) {
    width: 33px;
  }
}
@media (min-width: 520px) and (max-width: 790px) {
  .scene img {
    object-position: 50% 30%;
  }
}
@media (max-width: 370px) {
  .pair {
    grid-template-columns: 1fr;
  }
  .actions .grow {
    font-size: 14px;
  }
  .auth-body {
    padding-inline: 5%;
  }
}
</style>
