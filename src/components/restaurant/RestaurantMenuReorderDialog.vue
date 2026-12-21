<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

interface ReorderEntry {
  id: string
  name: string
  image?: string
  detail?: string
}

const props = defineProps<{
  title: string
  description: string
  entries: ReorderEntry[]
  error?: string
}>()

const emit = defineEmits<{
  save: [orderedIds: string[]]
  close: []
}>()

const draft = ref<ReorderEntry[]>(
  [...props.entries],
)

const draggingId = ref<string | null>(null)
const dragTargetId = ref<string | null>(null)

const closeButton = ref<HTMLButtonElement | null>(null)
const dialog = ref<HTMLElement | null>(null)

let previousFocus: HTMLElement | null = null

function moveTo(from: number, to: number) {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= draft.value.length ||
    to >= draft.value.length
  ) {
    return
  }

  const next = [...draft.value]
  const [entry] = next.splice(from, 1)

  if (!entry) return

  next.splice(to, 0, entry)

  draft.value = next
}

function moveUp(index: number) {
  moveTo(index, index - 1)
}

function moveDown(index: number) {
  moveTo(index, index + 1)
}

function startDrag(
  event: DragEvent,
  id: string,
) {
  draggingId.value = id

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', id)
  }
}

function endDrag() {
  draggingId.value = null
  dragTargetId.value = null
}

function dropEntry(targetId: string) {
  const from = draft.value.findIndex(
    entry => entry.id === draggingId.value,
  )

  const to = draft.value.findIndex(
    entry => entry.id === targetId,
  )

  moveTo(from, to)

  endDrag()
}

function saveOrder() {
  emit(
    'save',
    draft.value.map(entry => entry.id),
  )
}

onMounted(() => {
  previousFocus =
    document.activeElement as HTMLElement

  closeButton.value?.focus({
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
    <div class="menu-reorder-overlay">
      <section
        ref="dialog"
        class="menu-reorder-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-reorder-title"
        @keydown.esc.stop.prevent="emit('close')"
      >
        <header class="menu-reorder-header">
          <h2 id="menu-reorder-title">
            {{ title }}
          </h2>

          <button
            ref="closeButton"
            type="button"
            class="menu-reorder-close"
            aria-label="Close reorder dialog"
            @click="emit('close')"
          >
            ×
          </button>
        </header>

        <div class="menu-reorder-body">
          <p>{{ description }}</p>

          <div
            v-for="(entry, index) in draft"
            :key="entry.id"
            class="menu-reorder-entry"
            :class="{
              dragging: draggingId === entry.id,
              'drag-target':
                dragTargetId === entry.id
            }"
            @dragover.prevent="
              dragTargetId = entry.id
            "
            @drop.prevent="dropEntry(entry.id)"
          >
            <span
              class="menu-reorder-handle"
              draggable="true"
              aria-hidden="true"
              @dragstart="startDrag($event, entry.id)"
              @dragend="endDrag"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <circle cx="9" cy="5" r="1.7" />
                <circle cx="15" cy="5" r="1.7" />
                <circle cx="9" cy="12" r="1.7" />
                <circle cx="15" cy="12" r="1.7" />
                <circle cx="9" cy="19" r="1.7" />
                <circle cx="15" cy="19" r="1.7" />
              </svg>
            </span>

            <img
              v-if="entry.image"
              :src="entry.image"
              :alt="entry.name"
              class="menu-reorder-image"
              draggable="false"
            />

            <div class="menu-reorder-info">
              <strong>{{ entry.name }}</strong>

              <small v-if="entry.detail">
                {{ entry.detail }}
              </small>
            </div>

            <div class="menu-reorder-controls">
              <button
                type="button"
                :disabled="index === 0"
                :aria-label="'Move ' + entry.name + ' up'"
                @click="moveUp(index)"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 15 6-6 6 6" />
                </svg>
              </button>

              <button
                type="button"
                :disabled="index === draft.length - 1"
                :aria-label="'Move ' + entry.name + ' down'"
                @click="moveDown(index)"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
            </div>
          </div>

          <p
            v-if="error"
            class="menu-reorder-error"
            role="alert"
          >
            {{ error }}
          </p>
        </div>

        <footer class="menu-reorder-footer">
          <button
            type="button"
            @click="emit('close')"
          >
            Cancel
          </button>

          <button
            type="button"
            class="menu-reorder-save"
            @click="saveOrder"
          >
            Save order
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.menu-reorder-overlay {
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

.menu-reorder-dialog {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  max-height: calc(100dvh - 32px);
  overflow: hidden;
  background: #181818;
  color: #f5f5f5;
  border: 1px solid #414141;
  border-radius: 16px;
  box-sizing: border-box;
}

.menu-reorder-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 20px 24px;
  flex-shrink: 0;
  border-bottom: 1px solid #333;
}

.menu-reorder-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
}

.menu-reorder-close {
  width: 34px;
  height: 34px;
  border: 1px solid #414141;
  border-radius: 7px;
  background: #242424;
  color: #ddd;
  font-size: 23px;
  cursor: pointer;
}

.menu-reorder-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  padding: 20px 24px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #555 #181818;
}

.menu-reorder-body > p {
  margin: 0 0 8px;
  color: #b5b5b5;
  font-size: 12px;
  line-height: 1.6;
}

.menu-reorder-entry {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 10px;
  border: 1px solid #383838;
  border-radius: 8px;
  background: #242424;
}

.menu-reorder-entry.dragging {
  opacity: 0.4;
}

.menu-reorder-entry.drag-target {
  border-color: #bb6480;
  background: #382229;
}

.menu-reorder-handle {
  display: inline-flex;
  align-items: center;
  color: #a5a5a5;
  cursor: grab;
  flex-shrink: 0;
}

.menu-reorder-handle:active {
  cursor: grabbing;
}

.menu-reorder-image {
  width: 44px;
  height: 44px;
  object-fit: cover;
  border-radius: 7px;
  flex-shrink: 0;
}

.menu-reorder-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  gap: 4px;
}

.menu-reorder-info strong {
  font-size: 13px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.menu-reorder-info small {
  color: #aaa;
  font-size: 11px;
}

.menu-reorder-controls {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.menu-reorder-controls button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 32px;
  padding: 0;
  border: 1px solid #414141;
  border-radius: 6px;
  background: #292929;
  color: #eee;
  cursor: pointer;
}

.menu-reorder-controls button:hover:not(:disabled) {
  background: #383838;
}

.menu-reorder-controls button:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.menu-reorder-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 18px 24px;
  border-top: 1px solid #333;
  flex-shrink: 0;
}

.menu-reorder-footer button {
  padding: 11px 18px;
  min-height: 40px;
  background: #242424;
  color: #eee;
  border: 1px solid #414141;
  border-radius: 7px;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.menu-reorder-footer .menu-reorder-save {
  background: #f5f5f5;
  color: #111;
  font-weight: 600;
}

.menu-reorder-body .menu-reorder-error {
  padding: 10px;
  border: 1px solid #784252;
  border-radius: 7px;
  color: #ed8199;
  background: #382229;
}

@media (max-width: 480px) {
  .menu-reorder-header,
  .menu-reorder-body,
  .menu-reorder-footer {
    padding: 16px;
  }
}
</style>