<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

import type {
  MenuCategory,
  WeekDay,
} from '../../types/restaurantMenu'

const props = defineProps<{
  category: MenuCategory
  isNew: boolean
  parentName?: string
  error?: string
}>()

const emit = defineEmits<{
  save: [category: MenuCategory]
  close: []
}>()

const draft = ref<MenuCategory>(
  JSON.parse(JSON.stringify(props.category)),
)

const nameInput = ref<HTMLInputElement | null>(null)
const dialog = ref<HTMLElement | null>(null)

let previousFocus: HTMLElement | null = null
const weekdays: {
  label: string
  value: WeekDay
}[] = [
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
  { label: 'Sun', value: 0 },
]

function addSchedule() {
  draft.value.schedules.push({
    days: [1, 2, 3, 4, 5, 6, 0],
    startTime: '09:00',
    endTime: '17:00',
  })
}

function removeSchedule(index: number) {
  draft.value.schedules.splice(index, 1)
}

function saveCategory() {
  emit('save', {
    ...draft.value,
    name: draft.value.name.trim(),
    description: draft.value.description?.trim() ?? '',
  })
}

onMounted(() => {
  previousFocus = document.activeElement as HTMLElement

  nameInput.value?.focus({
    preventScroll: true,
  })
})

onUnmounted(() => {
  const active = document.activeElement

  if (
    previousFocus?.isConnected &&
    (
      active === document.body ||
      dialog.value?.contains(active)
    )
  ) {
    previousFocus.focus({
      preventScroll: true,
    })
  }
})
</script>

<template>
  <Teleport to="body">
    <div class="category-editor-overlay">
      <section
        ref="dialog"
        class="category-editor-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-editor-title"
        @keydown.esc.stop.prevent="emit('close')"
      >
        <header class="category-editor-header">
          <h2 id="category-editor-title">
            {{
              isNew
                ? category.parentId
                  ? 'Add subcategory'
                  : 'Add category'
                : category.parentId
                  ? 'Edit subcategory'
                  : 'Edit category'
            }}
          </h2>

          <button
            type="button"
            class="category-editor-close"
            aria-label="Close category editor"
            @click="emit('close')"
          >
            ×
          </button>
        </header>

        <form @submit.prevent="saveCategory">
          <div class="category-editor-body">
            <div
              v-if="parentName"
              class="category-parent-info"
            >
              Parent category:
              <strong>{{ parentName }}</strong>
            </div>

            <label class="category-editor-field">
              <span>Category name *</span>

              <input
                ref="nameInput"
                v-model.trim="draft.name"
                type="text"
                placeholder="e.g. Combos"
                maxlength="60"
                required
              />
            </label>

            <label class="category-editor-field">
              <span>Description</span>

              <textarea
                v-model="draft.description"
                placeholder="Enter a category description..."
                rows="4"
                maxlength="300"
              ></textarea>
            </label>

            <div class="category-editor-section">
  <label class="category-availability-control">
    <div>
      <strong>Category availability</strong>

      <p>
        Enable or disable all items in this category.
      </p>
    </div>

    <input
      v-model="draft.enabled"
      type="checkbox"
      role="switch"
      class="category-availability-switch"
    />
  </label>
</div>

<div class="category-editor-section">
  <h3>Availability schedule</h3>

  <p class="category-schedule-help">
    Without a schedule, this category is available
    throughout the restaurant's operating hours.
  </p>

  <div
    v-for="(schedule, index) in draft.schedules"
    :key="index"
    class="category-schedule-card"
  >
    <div class="category-schedule-header">
      <strong>
        Schedule {{ index + 1 }}
      </strong>

      <button
        type="button"
        class="category-remove-schedule"
        :aria-label="'Remove schedule ' + (index + 1)"
        @click="removeSchedule(index)"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3 6h18" />
          <path d="M8 6V4h8v2" />
          <path d="M5 6l1 14h12l1-14" />
          <path d="M10 10v6M14 10v6" />
        </svg>
      </button>
    </div>

    <span class="category-schedule-label">
      Available days
    </span>

    <div class="category-weekdays">
      <label
        v-for="day in weekdays"
        :key="day.value"
        class="category-day-option"
        :class="{
          selected: schedule.days.includes(day.value)
        }"
      >
        <input
          v-model="schedule.days"
          type="checkbox"
          :value="day.value"
        />

        <span>{{ day.label }}</span>
      </label>
    </div>

    <div class="category-schedule-times">
      <label class="category-editor-field">
        <span>Start time</span>

        <input
          v-model="schedule.startTime"
          type="time"
          required
        />
      </label>

      <label class="category-editor-field">
        <span>End time</span>

        <input
          v-model="schedule.endTime"
          type="time"
          required
        />
      </label>
    </div>

    <p
      v-if="
        schedule.endTime < schedule.startTime
      "
      class="category-schedule-help"
    >
      This schedule continues into the next day.
    </p>
  </div>

  <button
    type="button"
    class="category-add-schedule"
    @click="addSchedule"
  >
    + Add schedule
  </button>
</div>

            <p
              v-if="error"
              class="category-editor-error"
              role="alert"
            >
              {{ error }}
            </p>
          </div>

          <footer class="category-editor-footer">
            <button
              type="button"
              class="category-editor-cancel"
              @click="emit('close')"
            >
              Cancel
            </button>

            <button
              type="submit"
              class="category-editor-save"
            >
              {{
                isNew
                  ? category.parentId
                    ? 'Add subcategory'
                    : 'Add category'
                  : 'Save changes'
              }}
            </button>
          </footer>
        </form>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.category-editor-overlay {
  position: fixed;
  inset: 0;
  z-index: 15;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(4px);
  font-family: system-ui, -apple-system,
    BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.category-editor-dialog {
  width: 100%;
  max-width: 480px;
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  background: #181818;
  color: #f5f5f5;
  border: 1px solid #424242;
  border-radius: 16px;
  box-sizing: border-box;
}

.category-editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 24px;
  border-bottom: 1px solid #333;
}

.category-editor-header h2 {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
}

.category-editor-close {
  width: 34px;
  height: 34px;
  border: 1px solid #404040;
  border-radius: 8px;
  background: #242424;
  color: #ddd;
  cursor: pointer;
  font-size: 23px;
}

.category-editor-body {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px;
}

.category-editor-field {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.category-editor-field span {
  font-size: 13px;
  font-weight: 600;
}

.category-editor-field input,
.category-editor-field textarea {
  width: 100%;
  padding: 12px;
  background: #242424;
  border: 1px solid #414141;
  border-radius: 7px;
  color: #f5f5f5;
  box-sizing: border-box;
  font: inherit;
  font-size: 13px;
  outline: none;
}

.category-editor-field input:focus,
.category-editor-field textarea:focus {
  border-color: #bb6480;
  box-shadow: 0 0 0 2px rgba(187, 100, 128, 0.15);
}

.category-editor-field textarea {
  resize: vertical;
  min-height: 100px;
}

.category-editor-field input::placeholder,
.category-editor-field textarea::placeholder {
  color: #777;
}

.category-parent-info {
  padding: 12px;
  border: 1px solid #3d3d3d;
  border-radius: 8px;
  background: #242424;
  font-size: 13px;
  color: #b5b5b5;
}

.category-parent-info strong {
  color: #f5f5f5;
}

.category-editor-error {
  margin: 0;
  padding: 12px;
  border: 1px solid #784252;
  border-radius: 7px;
  background: rgba(190, 60, 90, 0.1);
  color: #f08ba2;
  font-size: 13px;
}

.category-editor-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 18px 24px;
  border-top: 1px solid #333;
}

.category-editor-footer button {
  min-height: 42px;
  padding: 10px 18px;
  border-radius: 7px;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.category-editor-cancel {
  background: #242424;
  border: 1px solid #414141;
  color: #eee;
}

.category-editor-save {
  background: #f5f5f5;
  border: 1px solid #f5f5f5;
  color: #111;
  font-weight: 600 !important;
}

.category-editor-save:hover {
  background: #ddd;
}

@media (max-width: 480px) {
  .category-editor-header,
  .category-editor-body,
  .category-editor-footer {
    padding: 16px;
  }
}
/* Category availability and scheduling */

.category-editor-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 20px;
  border-top: 1px solid #333;
}

.category-editor-section h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.category-availability-control {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
}

.category-availability-control strong {
  font-size: 14px;
}

.category-availability-control p,
.category-schedule-help {
  margin: 6px 0 0;
  color: #a5a5a5;
  font-size: 12px;
  line-height: 1.6;
}

.category-availability-switch {
  appearance: none;
  position: relative;
  width: 40px;
  height: 22px;
  margin: 0;
  flex-shrink: 0;
  border: none;
  border-radius: 20px;
  background: #555;
  cursor: pointer;
  transition: background 0.2s ease;
}

.category-availability-switch::before {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.2s ease;
}

.category-availability-switch:checked {
  background: #32834d;
}

.category-availability-switch:checked::before {
  transform: translateX(18px);
}

.category-availability-switch:focus-visible {
  outline: 2px solid #ed8199;
  outline-offset: 3px;
}

.category-schedule-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 15px;
  background: #202020;
  border: 1px solid #3d3d3d;
  border-radius: 10px;
}

.category-schedule-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.category-schedule-header strong {
  font-size: 13px;
}

.category-remove-schedule {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 5px;
  border: none;
  background: transparent;
  color: #ed8199;
  cursor: pointer;
}

.category-remove-schedule:hover {
  color: #ffc0d0;
}

.category-schedule-label {
  font-size: 12px;
  font-weight: 500;
}

.category-weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 5px;
}

.category-day-option {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 36px;
  background: #282828;
  border: 1px solid #414141;
  border-radius: 6px;
  font-size: 11px;
  color: #b5b5b5;
  cursor: pointer;
  user-select: none;
}

.category-day-option input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.category-day-option.selected {
  background: #432831;
  border-color: #875064;
  color: #f2a2b6;
}

.category-day-option:focus-within {
  outline: 2px solid #ed8199;
}

.category-schedule-times {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.category-schedule-times input {
  color-scheme: dark;
  min-width: 0;
}

.category-add-schedule {
  width: 100%;
  min-height: 40px;
  padding: 10px;
  border: 1px solid #414141;
  border-radius: 7px;
  background: #242424;
  color: #eee;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.category-add-schedule:hover {
  background: #303030;
}

@media (max-width: 420px) {
  .category-weekdays {
    grid-template-columns: repeat(4, 1fr);
  }
}
/* Category editor scrolling improvements */

.category-editor-dialog {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.category-editor-header,
.category-editor-footer {
  flex-shrink: 0;
}

.category-editor-dialog form {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.category-editor-body {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #555 #181818;
}

.category-editor-body::-webkit-scrollbar {
  width: 6px;
}

.category-editor-body::-webkit-scrollbar-track {
  background: #181818;
}

.category-editor-body::-webkit-scrollbar-thumb {
  background: #555;
  border-radius: 6px;
}
</style>