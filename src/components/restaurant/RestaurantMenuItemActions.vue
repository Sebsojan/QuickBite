<script setup lang="ts">
import { ref, nextTick, onMounted, onUnmounted } from 'vue'

defineProps<{
  itemName: string
  categoryMode?: boolean
  allowSubcategory?: boolean
}>()

const emit = defineEmits<{
  edit: []
  duplicate: []
  delete: []
  addSubcategory: []
  preview: []
}>()

const isOpen = ref(false)
const confirmingDelete = ref(false)

const trigger = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)

const position = ref({
  top: 0,
  left: 0,
})

function updatePosition() {
  if (!trigger.value || !panel.value) return

  const rect = trigger.value.getBoundingClientRect()
  const width = panel.value.offsetWidth
  const height = panel.value.offsetHeight

  const below = rect.bottom + 6

  const top =
    below + height > window.innerHeight - 8
      ? rect.top - height - 6
      : below

  position.value = {
    top: Math.max(8, top),
    left: Math.max(
      8,
      Math.min(
        rect.right - width,
        window.innerWidth - width - 8,
      ),
    ),
  }
}

function closeMenu(restoreFocus = false) {
  isOpen.value = false
  confirmingDelete.value = false

  if (restoreFocus) {
    trigger.value?.focus({ preventScroll: true })
  }
}

async function toggleMenu() {
  if (isOpen.value) {
    closeMenu()
    return
  }

  confirmingDelete.value = false
  isOpen.value = true

  await nextTick()

  updatePosition()

  panel.value
    ?.querySelector<HTMLButtonElement>('button')
    ?.focus({ preventScroll: true })
}

async function requestDelete() {
  confirmingDelete.value = true

  await nextTick()

  updatePosition()

  panel.value
    ?.querySelector<HTMLButtonElement>('button')
    ?.focus({ preventScroll: true })
}

function editItem() {
  closeMenu(true)
  emit('edit')
}

function duplicateItem() {
  closeMenu(true)
  emit('duplicate')
}

function addSubcategory() {
  closeMenu(true)
  emit('addSubcategory')
}
function previewMenuItem() {
  closeMenu(true)
  emit('preview')
}
function deleteItem() {
  closeMenu(true)
  emit('delete')
}

function handleOutsideClick(event: PointerEvent) {
  if (!isOpen.value) return

  const target = event.target as Node

  if (
    !trigger.value?.contains(target) &&
    !panel.value?.contains(target)
  ) {
    closeMenu()
  }
}

function handleViewportChange(event: Event) {
  if (
    event.target instanceof Node &&
    panel.value?.contains(event.target)
  ) {
    return
  }

  closeMenu()
}

onMounted(() => {
  document.addEventListener(
    'pointerdown',
    handleOutsideClick,
  )

  window.addEventListener(
    'resize',
    handleViewportChange,
  )

  window.addEventListener(
    'scroll',
    handleViewportChange,
    true,
  )
})

onUnmounted(() => {
  document.removeEventListener(
    'pointerdown',
    handleOutsideClick,
  )

  window.removeEventListener(
    'resize',
    handleViewportChange,
  )

  window.removeEventListener(
    'scroll',
    handleViewportChange,
    true,
  )
})
</script>

<template>
  <button
    ref="trigger"
    type="button"
    class="menu-more-button"
    :aria-label="`Actions for ${itemName}`"
    :aria-expanded="isOpen"
    @click.stop="toggleMenu"
  >
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  </button>

  <Teleport to="body">
    <div
      v-if="isOpen"
      ref="panel"
      class="menu-action-popover"
      :style="{
        top: position.top + 'px',
        left: position.left + 'px',
      }"
      @keydown.esc.stop.prevent="closeMenu(true)"
    >
      <template v-if="!confirmingDelete">
  <button type="button" @click="editItem">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path
        d="M16.5 3.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4Z"
      />
    </svg>
    <span>
  {{ categoryMode ? 'Edit category' : 'Edit item' }}
</span>
  </button>

  <button
  v-if="!categoryMode"
  type="button"
  @click="duplicateItem"
>
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </svg>
    <span>Duplicate item</span>
  </button>
<button
  v-if="categoryMode && allowSubcategory"
  type="button"
  @click="addSubcategory"
>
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
      d="M3 7V5a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"
    />
    <path d="M12 11v6M9 14h6" />
  </svg>

  <span>Add subcategory</span>
</button>
<button
  v-if="!categoryMode"
  type="button"
  @click="previewMenuItem"
>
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
      d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"
    />
    <circle cx="12" cy="12" r="3" />
  </svg>

  <span>Customer preview</span>
</button>
  <div class="menu-action-divider"></div>

  <button
    type="button"
    class="menu-action-danger"
    @click="requestDelete"
  >
    <svg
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
    <span>
  {{ categoryMode ? 'Delete category' : 'Delete item' }}
</span>
  </button>
</template>
      <template v-else>
        <div class="menu-delete-confirmation">
          <strong>
  {{ categoryMode ? 'Delete category?' : 'Delete menu item?' }}
</strong>

<p v-if="categoryMode">
  Delete {{ itemName }}?
  Only categories without menu items or
  subcategories can be deleted.
</p>

<p v-else>
  {{ itemName }} will be permanently removed
  from your menu.
</p>

          <div class="menu-delete-buttons">
            <button
              type="button"
              @click="closeMenu(true)"
            >
              Cancel
            </button>

            <button
              type="button"
              class="menu-action-danger"
              @click="deleteItem"
            >
              Delete
            </button>
          </div>
        </div>
      </template>
    </div>
  </Teleport>
</template>
<style scoped>

.menu-more-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 30px;
  height: 36px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #b5b5b5;
  cursor: pointer;
  appearance: none;
}

.menu-more-button:hover,
.menu-more-button[aria-expanded="true"] {
  background: transparent;
  color: #ffffff;
}

.menu-more-button:focus-visible {
  outline: 1px solid #ed8199;
  outline-offset: 2px;
}

.menu-action-popover {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  position: fixed;
  z-index: 14;
  width: 220px;
  max-width: calc(100vw - 16px);
  max-height: calc(100vh - 16px);
  overflow-y: auto;
  box-sizing: border-box;
  padding: 6px;
  background: #202020;
  border: 1px solid #424242;
  border-radius: 10px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  color: #f5f5f5;
}

.menu-action-popover button {
  display: block;
  width: 100%;
  padding: 11px 12px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #e5e5e5;
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.menu-action-popover button:hover,
.menu-action-popover button:focus-visible {
  background: #303030;
}

.menu-action-divider {
  height: 1px;
  background: #393939;
  margin: 5px;
}

.menu-action-popover .menu-action-danger {
  color: #f08ba2;
}

.menu-action-popover .menu-action-danger:hover {
  background: rgba(240, 80, 110, 0.12);
}

.menu-delete-confirmation {
  padding: 8px;
}

.menu-delete-confirmation strong {
  font-size: 14px;
}

.menu-delete-confirmation p {
  font-size: 12px;
  line-height: 1.6;
  color: #b5b5b5;
  overflow-wrap: anywhere;
}

.menu-delete-buttons {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.menu-delete-buttons button {
  text-align: center;
  border: 1px solid #414141;
}
/* Action menu icons */

.menu-action-popover > button {
  display: flex;
  align-items: center;
  gap: 10px;
}

.menu-action-popover > button svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: #b5b5b5;
}

.menu-action-popover > .menu-action-danger svg {
  color: #f08ba2;
}

</style>