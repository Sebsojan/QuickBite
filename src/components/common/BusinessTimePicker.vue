<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    opensAt: string
    closesAt: string
    disabled?: boolean
  }>(),
  {
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:opensAt': [value: string]
  'update:closesAt': [value: string]
}>()

function toMinutes(value: string): number | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return null
  }

  const hours = Number(value.slice(0, 2))
  const minutes = Number(value.slice(3, 5))

  return hours * 60 + minutes
}

function fromMinutes(value: number) {
  const hours = Math.floor(value / 60)
  const minutes = value % 60

  return (
    String(hours).padStart(2, '0') +
    ':' +
    String(minutes).padStart(2, '0')
  )
}

function formatTime(value: string) {
  const total = toMinutes(value)

  if (total === null) return 'Not set'

  const hours = Math.floor(total / 60)
  const minutes = total % 60

  return `${hours % 12 || 12}:${String(minutes).padStart(
    2,
    '0',
  )} ${hours >= 12 ? 'PM' : 'AM'}`
}

const openingMinutes = computed(() =>
  toMinutes(props.opensAt),
)

const closingMinutes = computed(() =>
  toMinutes(props.closesAt),
)

const overnight = computed(() => {
  return (
    openingMinutes.value !== null &&
    closingMinutes.value !== null &&
    closingMinutes.value < openingMinutes.value
  )
})

const equalTimes = computed(() => {
  return (
    openingMinutes.value !== null &&
    closingMinutes.value !== null &&
    openingMinutes.value === closingMinutes.value
  )
})

const segments = computed(() => {
  const opening = openingMinutes.value
  const closing = closingMinutes.value

  if (
    opening === null ||
    closing === null ||
    opening === closing
  ) {
    return []
  }

  if (closing > opening) {
    return [
      {
        start: opening,
        end: closing,
      },
    ]
  }

  return [
    {
      start: opening,
      end: 1440,
    },
    {
      start: 0,
      end: closing,
    },
  ]
})

function updateOpening(event: Event) {
  const input = event.target as HTMLInputElement
  emit('update:opensAt', input.value)
}

function updateClosing(event: Event) {
  const input = event.target as HTMLInputElement
  emit('update:closesAt', input.value)
}

function slideOpening(event: Event) {
  const input = event.target as HTMLInputElement

  emit(
    'update:opensAt',
    fromMinutes(Number(input.value)),
  )
}

function slideClosing(event: Event) {
  const input = event.target as HTMLInputElement

  emit(
    'update:closesAt',
    fromMinutes(Number(input.value)),
  )
}
</script>

<template>
  <div class="business-time-picker">
    <div class="time-cards">
      <!-- Opening time -->
      <div class="time-card">
        <div class="time-card-heading">
          <div class="time-icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M3 18h18M4 22h16" />
              <path d="M6 16a6 6 0 0 1 12 0" />
              <path d="M12 2v3M4 8l2 2M18 10l2-2" />
            </svg>
          </div>

          <div>
            <span class="time-label">
              Opening time
              <span v-if="!disabled" class="required">*</span>
            </span>
          </div>
        </div>

        <input
          v-if="!disabled"
          type="time"
          class="time-value"
          :value="opensAt"
          aria-label="Opening time"
          @input="updateOpening"
        />

        <div v-else class="saved-time">
          {{ formatTime(opensAt) }}
        </div>
      </div>

      <!-- Closing time -->
      <div class="time-card">
        <div class="time-card-heading">
          <div class="time-icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path
                d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"
              />
            </svg>
          </div>

          <div>
            <span class="time-label">
              Closing time
              <span v-if="!disabled" class="required">*</span>
            </span>
          </div>
        </div>

        <input
          v-if="!disabled"
          type="time"
          class="time-value"
          :value="closesAt"
          aria-label="Closing time"
          @input="updateClosing"
        />

        <div v-else class="saved-time">
          {{ formatTime(closesAt) }}
        </div>
      </div>
    </div>

    <!-- Visual timeline -->
    <div class="timeline-panel">
      <div class="timeline-heading">
        <h4>Daily operating hours</h4>

        <div class="timeline-legend">
          <span>
            <i class="open-indicator"></i>
            Open
          </span>

          <span>
            <i class="closed-indicator"></i>
            Closed
          </span>
        </div>
      </div>

      <div class="timeline-track" aria-hidden="true">
        <div
          v-for="segment in segments"
          :key="segment.start"
          class="open-segment"
          :style="{
            left: `${(segment.start / 1440) * 100}%`,
            width: `${
              ((segment.end - segment.start) / 1440) * 100
            }%`,
          }"
        />
      </div>

      <div class="timeline-labels" aria-hidden="true">
        <span>12 AM</span>
        <span>6 AM</span>
        <span>12 PM</span>
        <span>6 PM</span>
        <span>12 AM</span>
      </div>

      <!-- Interactive sliders -->
      <div v-if="!disabled" class="slider-controls">
        <label class="slider-row">
          <span>Adjust opening time</span>

          <input
  type="range"
  min="0"
  max="1439"
  step="1"
  :value="openingMinutes ?? 600"
  :class="{ 'unset-range': openingMinutes === null }"
  :aria-valuetext="
    openingMinutes === null
      ? 'Not set'
      : formatTime(opensAt)
  "
  @input="slideOpening"
/>
        </label>

        <label class="slider-row">
          <span>Adjust closing time</span>

          <input
  type="range"
  min="0"
  max="1439"
  step="1"
  :value="closingMinutes ?? 1320"
  :class="{ 'unset-range': closingMinutes === null }"
  :aria-valuetext="
    closingMinutes === null
      ? 'Not set'
      : formatTime(closesAt)
  "
  @input="slideClosing"
/>
        </label>
      </div>

      <p
        v-if="equalTimes"
        class="time-error"
        role="alert"
      >
        Opening and closing times must be different.
      </p>

      <p v-else-if="overnight" class="overnight-notice">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v6M12 16v1" />
        </svg>

        Restaurant closes the following day.
      </p>

      <p
        v-else-if="
          openingMinutes === null ||
          closingMinutes === null
        "
        class="time-hint"
      >
        Set both times to display your operating hours.
      </p>
    </div>
  </div>
</template>

<style scoped>
.business-time-picker {
  display: grid;
  gap: 16px;
  min-width: 0;
  font-family: inherit;
}

.time-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.time-card {
  display: grid;
  gap: 16px;
  padding: 20px;
  background: #202020;
  border: 1px solid #353535;
  border-radius: 12px;
  transition: border-color 0.2s;
}

.time-card:focus-within {
  border-color: #cf0031;
}

.time-card-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}

.time-icon {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: #391722;
  border-radius: 10px;
  color: #f27d99;
}

.time-icon svg {
  width: 22px;
  height: 22px;
}

.time-label {
  color: #ddd;
  font-size: 13px;
  font-weight: 600;
}

.required {
  color: #f27d99;
}

.time-value,
.saved-time {
  box-sizing: border-box;
  min-width: 0;
  width: 100%;
  color: #f5f5f5;
  font-family: inherit;
  font-size: clamp(20px, 3vw, 30px);
  font-weight: 700;
  letter-spacing: -0.5px;
}

.time-value {
  border: 1px solid #383838;
  border-radius: 9px;
  padding: 10px 12px;
  background: #141414;
  color-scheme: dark;
  cursor: pointer;
}

.time-value:focus-visible {
  outline: 2px solid #cf0031;
  outline-offset: 2px;
}

.timeline-panel {
  padding: 20px;
  background: #141414;
  border: 1px solid #303030;
  border-radius: 12px;
}

.timeline-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 22px;
}

.timeline-heading h4 {
  margin: 0;
  color: #f5f5f5;
  font-size: 14px;
  font-weight: 600;
}

.timeline-legend {
  display: flex;
  align-items: center;
  gap: 14px;
  color: #aaa;
  font-size: 12px;
}

.timeline-legend span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.timeline-legend i {
  display: block;
  width: 9px;
  height: 9px;
  border-radius: 3px;
}

.open-indicator {
  background: #cf0031;
}

.closed-indicator {
  background: #414141;
}

.timeline-track {
  position: relative;
  height: 30px;
  background: #303030;
  border-radius: 7px;
  overflow: hidden;
}

.open-segment {
  position: absolute;
  top: 0;
  bottom: 0;
  background: linear-gradient(
    90deg,
    #cf0031,
    #e81549
  );
  transition:
    left 0.08s linear,
    width 0.08s linear;
}

.timeline-labels {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  font-size: 11px;
  color: #a5a5a5;
}

.slider-controls {
  display: grid;
  gap: 18px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #303030;
}

.slider-row {
  display: grid;
  gap: 10px;
}

.slider-row span {
  color: #b5b5b5;
  font-size: 12px;
  font-weight: 500;
}

.slider-row input[type='range'] {
  appearance: none;
  width: 100%;
  height: 8px;
  margin: 8px 0;
  padding: 0;
  background: #383838;
  border: 0;
  border-radius: 20px;
  cursor: pointer;
  accent-color: #cf0031;
}

.slider-row input[type='range']::-webkit-slider-thumb {
  appearance: none;
  width: 19px;
  height: 19px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: #cf0031;
  box-shadow: 0 0 0 4px #cf003122;
}

.slider-row input[type='range']::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: #cf0031;
}

.slider-row input[type='range']:focus-visible {
  outline: 2px solid #f27d99;
  outline-offset: 8px;
}

.time-error,
.time-hint,
.overnight-notice {
  margin: 18px 0 0;
  font-size: 12px;
  line-height: 1.5;
}

.time-error {
  color: #ff809d;
}

.time-hint {
  color: #aaa;
}

.overnight-notice {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #f2bc75;
}

.overnight-notice svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

@media (max-width: 600px) {
  .time-card {
    padding: 14px;
    gap: 12px;
  }

  .time-cards {
    gap: 10px;
  }

  .time-icon {
    width: 32px;
    height: 32px;
  }

  .time-icon svg {
    width: 18px;
    height: 18px;
  }

  .time-value {
    font-size: 18px;
    padding: 10px 6px;
  }

  .time-card-heading {
    gap: 7px;
  }

  .timeline-panel {
    padding: 14px;
  }
}

@media (max-width: 380px) {
  .time-cards {
    grid-template-columns: 1fr;
  }
}
.slider-row input.unset-range::-webkit-slider-thumb {
  background: #666;
  border-color: #aaa;
  box-shadow: none;
}

.slider-row input.unset-range::-moz-range-thumb {
  background: #666;
  border-color: #aaa;
}

/* Wide desktop operating-hours layout */
@media (min-width: 1200px) {
  .business-time-picker {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    align-items: stretch;
    gap: 18px;
  }

  .time-cards {
    grid-template-columns: 1fr;
    grid-template-rows: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .time-card {
    display: grid;
    align-content: center;
    padding: 18px;
    gap: 12px;
  }

  .time-value {
    font-size: 26px;
  }

  .timeline-panel {
    padding: 18px;
  }

  .timeline-heading {
    margin-bottom: 16px;
  }

  .slider-controls {
    margin-top: 18px;
    padding-top: 16px;
    gap: 12px;
  }

  .slider-row {
    gap: 6px;
  }
}
</style>