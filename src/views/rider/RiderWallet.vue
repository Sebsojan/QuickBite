<script setup lang="ts">
import { preview } from '../../services/riderClient'
import { computed, ref } from 'vue'
import {
  today,
  money,
  display,
  interval,
  sum,
  type Period,
  type Job,
  type Payout,
} from './dispatch'
import Icon from './RiderIcon.vue'
import { useRiderStore } from '../../stores/rider'
const props = defineProps<{ busy: boolean; payoutsOnly?: boolean }>()
const emit = defineEmits<{ perform: [action: string, body: { week: string }] }>()
const store = useRiderStore()
const periods: Period[] = ['Daily', 'Weekly', 'Monthly']
const mode = ref<Period>('Daily')
const offset = ref(0)
const now = computed(() => today(store.board?.serverTime))
const range = computed(() => interval(mode.value, now.value, offset.value))
const jobs = computed(() => store.board?.history ?? [])
const rows = computed(() =>
  jobs.value.filter(
    (j) => today(j.finished) >= range.value.start && today(j.finished) <= range.value.end,
  ),
)
const daily = computed(() => {
  const map = new Map<string, Job[]>()
  for (const j of rows.value) {
    const day = today(j.finished)
    if (!map.has(day)) map.set(day, [])
    map.get(day)!.push(j)
  }
  return Array.from(map)
})
const current = computed(() => interval('Weekly', now.value))
const thisWeek = computed(() => sum(jobs.value.filter((j) => j.week === current.value.start)))

const previous = computed(() => interval('Weekly', now.value, -1))
const weeks = computed(() =>
  [...new Set(jobs.value.map((j) => j.week))]
    .filter((week) => week < current.value.start)
    .sort()
    .reverse()
    .map((week) => {
      const list = jobs.value.filter((j) => j.week === week)
      return {
        week,
        total: sum(list),
        ready: list.every((j) => j.settled != null),
        payment: store.board?.payouts?.find((p) => p.week === week),
      }
    }),
)
const provider = computed(() => store.board?.provider || '')
const test = computed(() => provider.value.endsWith('test'))
const linked = computed(() => Boolean(provider.value && store.rider?.linked && store.rider.last4))
const eligible = computed(() => weeks.value.filter((w) => !w.payment && w.ready && w.total > 0))
const totalReady = computed(() => eligible.value.reduce((total, w) => total + w.total, 0))
const setup = computed(() => {
  if (preview) return 'Local preview only. Bank transfers are off.'
  if (!provider.value) return 'Bank transfers are off. Ask the admin to set up payouts.'
  if (!linked.value) return 'Ask the admin to link your verified bank account.'
  return provider.value + ' · Bank account ending in ' + store.rider?.last4
})
function select(m: Period) {
  mode.value = m
  offset.value = 0
}
const modal = ref<HTMLDialogElement>()
const selection = ref<{
  sample: boolean
  week: string
  amount: number
  account: string
  provider: string
  rider: string
}>()
const finished = ref(false)
function review(week: string, sample = false) {
  if (props.busy || modal.value?.open) return
  const item = eligible.value.find((w) => w.week === week)
  if (sample ? !preview : !item || !linked.value || preview) return
  finished.value = false
  selection.value = {
    sample,
    week,
    amount: sample ? 500 : item!.total,
    account: sample ? '0000' : store.rider!.last4!,
    provider: provider.value,
    rider: store.rider!.id,
  }
  modal.value?.showModal()
}
const stillEligible = computed(() => {
  const entry = selection.value
  if (!entry || entry.rider !== store.rider?.id) return false
  if (entry.sample) return preview
  return (
    !preview &&
    linked.value &&
    entry.provider === provider.value &&
    entry.account === store.rider?.last4 &&
    eligible.value.some((w) => w.week === entry.week && w.total === entry.amount)
  )
})
function confirmWithdrawal() {
  const entry = selection.value
  if (!entry || props.busy || !stillEligible.value || finished.value) return
  if (entry.sample) {
    finished.value = true
    return
  }
  modal.value?.close()
  selection.value = undefined
  emit('perform', 'withdraw', { week: entry.week })
}
function status(p: Payout) {
  if (p.status === 'Paid')
    return p.provider.endsWith('test')
      ? 'Test completed. No money moved.'
      : money(p.amount) + ' credited to your bank account.'
  if (p.status === 'Processing' || p.status === 'Submitting')
    return p.provider.endsWith('test')
      ? 'Test in progress.'
      : 'Processing. ' + money(p.amount) + ' will be credited once your bank confirms the transfer.'
  return p.status + ' · Contact support with your reference.'
}
</script>
<template>
  <section v-if="!payoutsOnly" class="statement">
    <div class="switcher" aria-label="Earnings period">
      <button v-for="m in periods" :key="m" :aria-pressed="m === mode" @click="select(m)">
        {{ m }}
      </button>
    </div>
    <div class="row between dates">
      <button aria-label="Previous period" @click="offset--">‹</button>
      <div>
        {{ display(range.start) }}<span v-if="mode !== 'Daily'"> – {{ display(range.end) }}</span>
      </div>
      <button aria-label="Next period" :disabled="offset === 0" @click="offset++">›</button>
    </div>
    <div class="row between">
      <div>
        <span class="muted">{{ mode }} earnings</span>
        <h2 class="green">{{ money(sum(rows)) }}</h2>
      </div>
      <div class="right">
        {{ rows.length }} {{ rows.length === 1 ? 'delivery' : 'deliveries' }}<br /><button
          class="link"
          v-if="offset < 0"
          @click="offset = 0"
        >
          Current period
        </button>
      </div>
    </div>
    <div v-for="[d, group] in daily" :key="d" class="row between ledger">
      <span
        >{{ display(d) }} <small class="muted">· {{ group.length }} completed</small></span
      ><b>{{ money(sum(group)) }}</b>
    </div>
    <p v-if="!rows.length" class="ledger muted">No completed deliveries in this period.</p>
  </section>
  <section class="statement payout" aria-labelledby="payout-heading">
    <div class="row between">
      <h2 id="payout-heading">Weekly withdrawals</h2>
      <span class="schedule"><Icon name="clock-3" :size="15" /> Mon – Sun · IST</span>
    </div>
    <div class="balances">
      <div>
        <span>Available to withdraw</span>
        <strong class="green">{{ money(linked && !preview ? totalReady : 0) }}</strong>
      </div>
      <div>
        <span>This week’s earnings</span>
        <strong>{{ money(thisWeek) }}</strong>
      </div>
    </div>
    <p class="timing">
      Each week closes on Sunday night. You can withdraw from Monday after the admin confirms the
      cash receipts.
    </p>
    <p class="bank-note"><Icon name="wallet" :size="17" /> {{ setup }}</p>
    <p v-if="test" class="notice">Test mode · No money will be transferred.</p>
    <div v-if="!eligible.length" class="ledger empty-wallet">
      <div>
        <b v-if="!weeks.length">No completed weeks with earnings yet.</b>
        <b v-else-if="weeks.some((w) => !w.payment && !w.ready)">Waiting for cash confirmation.</b>
        <b v-else>No new withdrawals available.</b>
        <p class="muted">This week ends on {{ display(current.end) }}.</p>
      </div>
      <button type="button" class="btn" disabled>Withdraw</button>
    </div>
    <div v-if="preview" class="practice">
      <div>
        <b>Try a sample payout</b>
        <span>Fictional earnings only. Your balance stays unchanged.</span>
      </div>
      <button class="btn secondary" :disabled="busy" @click="review(previous.start, true)">
        Preview ₹500 withdrawal
      </button>
    </div>
    <div v-for="w in weeks" :key="w.week" class="ledger">
      <div class="row between">
        <b>{{ display(w.week) }} – {{ display(interval('Weekly', w.week).end) }}</b
        ><b class="green">{{ money(w.total) }}</b>
      </div>
      <template v-if="w.payment">
        <p aria-live="polite">{{ status(w.payment) }}</p>
        <small class="muted">Reference · {{ w.payment.remote || w.payment.id }}</small
        ><br />
        <button
          class="link"
          v-if="w.payment.remote"
          :disabled="busy"
          @click="emit('perform', 'refresh', { week: w.week })"
        >
          Refresh payment status
        </button>
      </template>
      <p v-else-if="!w.ready" class="muted">Waiting for cash confirmation</p>
      <template v-else>
        <p v-if="linked && !test && !preview">
          {{ money(w.total) }} will be credited to your linked account after successful processing.
        </p>
        <button
          class="btn"
          :disabled="busy || !linked || preview || w.total <= 0"
          @click="review(w.week)"
        >
          {{ test ? 'Test withdrawal' : 'Withdraw' }} {{ money(w.total) }}
        </button>
      </template>
    </div>
    <dialog
      ref="modal"
      class="withdrawal"
      aria-labelledby="review-title"
      @close="selection = undefined"
    >
      <template v-if="selection">
        <span class="schedule" v-if="selection.sample || test">Test only · No money will move</span>
        <h2 id="review-title">{{ finished ? 'Preview complete' : 'Review withdrawal' }}</h2>
        <strong class="amount">{{ money(selection.amount) }}</strong>
        <p>{{ display(selection.week) }} – {{ display(interval('Weekly', selection.week).end) }}</p>
        <p>
          {{ selection.sample ? 'Fictional account' : 'Linked account' }} · ••••
          {{ selection.account }}
        </p>
        <p v-if="finished" role="status">No payout was sent. Your balance is unchanged.</p>
        <p v-else-if="!stillEligible" role="alert">
          Details changed. Close this window and review the latest balance.
        </p>
        <p v-else-if="selection.sample || test" class="muted">
          This shows the full amount for one completed week. No bank account will be credited.
        </p>
        <p v-else>
          {{ money(selection.amount) }} will be credited after the transfer is confirmed.
        </p>
        <div class="actions">
          <button class="btn secondary" type="button" @click="modal?.close()">
            {{ finished ? 'Done' : 'Cancel' }}
          </button>
          <button
            v-if="!finished"
            class="btn"
            :disabled="busy || !stillEligible"
            @click="confirmWithdrawal"
          >
            {{
              selection.sample ? 'Confirm preview' : test ? 'Confirm test' : 'Confirm withdrawal'
            }}
          </button>
        </div>
      </template>
    </dialog>
  </section>
</template>
<style scoped>
.statement {
  background: #1d1e21;
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: clamp(15px, 3vw, 28px);
  margin-bottom: 18px;
  overflow-wrap: anywhere;
}
.switcher {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  padding: 5px;
  border-radius: 13px;
  background: #111214;
}
.switcher button {
  padding: 11px 6px;
  border-radius: 10px;
  font-weight: 650;
  color: #c1c2c7;
}
.switcher button[aria-pressed='true'] {
  background: #e82335;
  color: white;
}
.dates {
  margin: 20px 0;
  font-weight: 600;
  flex-wrap: nowrap;
  text-align: center;
  font-size: clamp(12px, 2.2vw, 16px);
}
.dates button {
  border: 1px solid #46464b;
  border-radius: 12px;
  height: 38px;
  width: 38px;
  font-size: 25px;
}
.statement h2.green {
  font-size: 38px;
  letter-spacing: -1px;
}
.statement p,
.statement .btn {
  margin-top: 12px;
}
.right {
  text-align: right;
}
.statement .ledger {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
}
.notice {
  color: var(--gold);
}
.payout h2 {
  font-size: 22px;
  letter-spacing: -0.5px;
}
.payout .schedule,
.payout .bank-note {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 550;
  color: var(--soft);
  font-size: 14px;
}
.payout .schedule {
  font-size: 13px;
}
.balances {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin: 22px 0 16px;
}
.balances > div + div {
  border-left: 1px solid #424349;
  padding-left: clamp(14px, 3vw, 32px);
}
.balances span,
.practice span {
  color: #bcbcc4;
  font-size: 14px;
}
.balances strong,
.withdrawal .amount {
  display: block;
  font-size: clamp(28px, 4vw, 38px);
  font-variant-numeric: tabular-nums;
  line-height: 1.3;
  margin-top: 4px;
}
.payout .timing {
  font-size: 15px;
  color: #e4e4e8;
}
.payout .bank-note {
  color: var(--gold);
}
.empty-wallet,
.practice,
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.payout .empty-wallet p {
  margin-top: 3px;
  font-size: 14px;
}
.payout :is(.empty-wallet, .practice, .actions) .btn {
  margin-top: 0;
}
.practice {
  margin-top: 22px;
  padding: 18px;
  border-radius: 12px;
  background: #161719;
  border: 1px dashed #4b4b52;
}
.practice span {
  display: block;
  margin-top: 3px;
}
.payout .withdrawal {
  color: var(--ink);
  background: #1d1e21;
  width: min(460px, 92vw);
  max-height: 90dvh;
  margin: auto;
  padding: clamp(18px, 4vw, 28px);
  border: 1px solid #46474b;
  border-radius: 20px;
}
.withdrawal::backdrop {
  background: #000a;
}
.withdrawal .schedule {
  color: var(--gold);
  margin-bottom: 10px;
}
.withdrawal .amount {
  color: var(--green);
  margin-top: 18px;
}
.actions {
  margin-top: 24px;
  justify-content: flex-end;
  gap: 10px;
}
@media (max-width: 550px) {
  .payout .row {
    gap: 8px;
  }
  .payout .btn {
    width: 100%;
  }
  .balances {
    gap: 8px;
  }
  .balances span {
    display: block;
    font-size: 13px;
  }
  .practice {
    padding: 14px;
  }
  .actions {
    flex-direction: column-reverse;
  }
}
</style>
