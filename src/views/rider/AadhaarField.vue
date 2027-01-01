<script setup lang="ts">
import { preview } from '../../services/riderClient'
import { computed, nextTick, ref } from 'vue'
import Icon from './RiderIcon.vue'

// The parent form receives only a four-digit suffix. Never put the full entry in
// Pinia, the registration payload, a URL, browser storage or an analytics event.
const suffix = defineModel<string>({ required: true })
const input = ref<HTMLInputElement>()
const digits = ref('')
const touched = ref(false)
const valid = computed(() =>
  preview ? digits.value === '000000001234' : /^[0-9]{12}$/.test(digits.value),
)
const invalidMessage = preview ? 'Use only the fictional test number.' : 'Enter exactly 12 digits.'

function update(event: Event) {
  const el = event.target as HTMLInputElement
  const previous = el.value
  const pos = el.selectionStart ?? previous.length
  const cleaned = previous.replace(/[ -]/g, '')
  const index = previous.slice(0, pos).replace(/[ -]/g, '').length
  el.value = cleaned
  if (previous !== cleaned) el.setSelectionRange(index, index)
  digits.value = cleaned
  el.setCustomValidity(valid.value ? '' : invalidMessage)
}
function finish() {
  touched.value = true
  if (!valid.value) return
  suffix.value = digits.value.slice(-4)
  digits.value = ''
}
async function change() {
  touched.value = false
  digits.value = ''
  suffix.value = ''
  await nextTick()
  input.value?.focus()
}
</script>
<template>
  <div class="field identity">
    <div class="row between">
      <label for="rider-aadhaar">Aadhaar number <span aria-hidden="true">*</span></label>
      <small>Manual review</small>
    </div>
    <div class="ctrl number-box" v-if="suffix">
      <Icon name="shield-check" />
      <output id="rider-aadhaar" aria-live="polite">XXXX XXXX {{ suffix }}</output>
      <button type="button" class="link" @click="change">Change</button>
    </div>
    <div class="ctrl number-box" v-else>
      <Icon name="shield-check" />
      <input
        ref="input"
        id="rider-aadhaar"
        :value="digits"
        inputmode="numeric"
        autocomplete="off"
        autocapitalize="off"
        :spellcheck="false"
        required
        pattern="[0-9]{12}"
        title="Enter exactly 12 digits"
        aria-describedby="aadhaar-help"
        :aria-invalid="touched && !valid"
        placeholder="12 digits"
        @input="update"
        @blur="finish"
        @invalid="touched = true"
        @keydown.enter="valid && finish()"
      />
      <span class="counter" aria-hidden="true">{{ digits.length }}/12</span>
    </div>
    <div id="aadhaar-help" class="help">
      <div v-if="!suffix && touched && !valid" class="warning" role="alert">
        {{ invalidMessage }}
      </div>
      <div v-if="preview && !suffix" class="test-hint">Use 0000 0000 1234 for this local test.</div>
      Only the last four digits appear in the review. Use fictional details.
    </div>
  </div>
</template>
<style scoped>
.identity .row span,
.warning {
  color: #ff818c;
}
.identity small {
  font-size: 12px;
  font-weight: 600;
  color: var(--gold);
}
.number-box output,
.number-box input {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.12em;
  font-size: 16px;
}
.number-box output {
  color: #fff;
  flex: 1;
}
.number-box button.link {
  color: #ff7c87;
  font-size: 13px;
  font-weight: 700;
}
.number-box .counter {
  font-size: 12px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.help {
  font-size: 13px;
  color: var(--soft);
  line-height: 1.45;
  font-weight: 400;
}
.test-hint {
  color: var(--gold);
  font-weight: 600;
  margin-bottom: 3px;
}
@media (max-width: 395px) {
  .number-box output {
    font-size: 14px;
    letter-spacing: 0.04em;
  }
  .identity .number-box {
    gap: 7px;
    padding-inline: 10px;
  }
}
</style>
