<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue'

import { useRestaurantMenu } from '../../stores/restaurantMenu'

import type {
  MenuCategory,
  MenuItem,
} from '../../types/restaurantMenu'

const props = withDefaults(
  defineProps<{
    now: number
    restaurantName: string
    restaurantOpen: boolean
    hidden?: boolean
  }>(),
  {
    hidden: false,
  },
)

const emit = defineEmits<{
  close: []
  preview: [id: string]
}>()

const store = useRestaurantMenu()

const selectedCategory = ref('all')
const hideUnavailable = ref(false)

const dialog = ref<HTMLElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)

let previousFocus: HTMLElement | null = null
let lastItemButton: HTMLElement | null = null

// Category groups

const mainCategories = computed(() =>
  store.categories
    .filter(category => category.parentId === null)
    .sort((a, b) => a.sortOrder - b.sortOrder),
)

function subcategories(parentId: string) {
  return store.categories
    .filter(category => category.parentId === parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

function directItems(categoryId: string) {
  return store.items
    .filter(item => item.categoryId === categoryId)
    .filter(item =>
      !hideUnavailable.value ||
      store.itemIsAvailable(item, props.now),
    )
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

const visibleGroups = computed(() => {
  const groups: {
    category: MenuCategory
    items: MenuItem[]
    children: {
      category: MenuCategory
      items: MenuItem[]
    }[]
  }[] = []

  for (const category of mainCategories.value) {
    if (
      selectedCategory.value !== 'all' &&
      selectedCategory.value !== category.id
    ) {
      continue
    }

    const items = directItems(category.id)

    const children = subcategories(category.id)
      .map(child => ({
        category: child,
        items: directItems(child.id),
      }))
      .filter(child => child.items.length > 0)

    if (items.length || children.length) {
      groups.push({
        category,
        items,
        children,
      })
    }
  }

  return groups
})

// Price display

function currency(price: number) {
  return '₹' + price.toLocaleString('en-IN')
}

function priceLabel(item: MenuItem) {
  if (item.pricingMode === 'single') {
    return item.price === null
      ? 'Price unavailable'
      : currency(item.price)
  }

  const prices = item.variants
    .filter(variant => variant.available)
    .map(variant => variant.price)

  if (!prices.length) {
    return 'Price unavailable'
  }

  const minimum = Math.min(...prices)
  const maximum = Math.max(...prices)

  return minimum === maximum
    ? currency(minimum)
    : 'From ' + currency(minimum)
}

function foodTypeLabel(item: MenuItem) {
  if (item.foodType === 'veg') return 'Veg'
  if (item.foodType === 'egg') return 'Egg'

  return 'Non-veg'
}

function availabilityLabel(item: MenuItem) {
  if (!store.itemIsAvailable(item, props.now)) {
    return 'Currently unavailable'
  }

  if (
    props.restaurantOpen &&
    !store.itemIsOrderable(item, props.now)
  ) {
    return 'Ordering unavailable'
  }

  return ''
}

// Preview navigation

function openItemPreview(id: string, event: MouseEvent) {
  lastItemButton = event.currentTarget as HTMLElement

  emit('preview', id)
}

onMounted(() => {
  previousFocus = document.activeElement as HTMLElement | null

  if (!props.hidden) {
    closeButton.value?.focus()
  }
})

watch(
  () => props.hidden,
  async hidden => {
    if (!hidden) {
      await nextTick()

      if (lastItemButton?.isConnected) {
        lastItemButton.focus()
      } else {
        closeButton.value?.focus()
      }
    }
  },
)

onBeforeUnmount(() => {
  if (
    previousFocus?.isConnected &&
    (
      document.activeElement === document.body ||
      dialog.value?.contains(document.activeElement)
    )
  ) {
    previousFocus.focus()
  }
})

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()

    emit('close')
    return
  }

  if (event.key !== 'Tab' || !dialog.value) return

  const focusable = Array.from(
    dialog.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [tabindex="0"]',
    ),
  ).filter(element => element.getClientRects().length > 0)

  const first = focusable[0]
  const last = focusable[focusable.length - 1]

  if (!first || !last) return

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(mainCategories, categories => {
  if (
    selectedCategory.value !== 'all' &&
    !categories.some(category =>
      category.id === selectedCategory.value,
    )
  ) {
    selectedCategory.value = 'all'
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      v-show="!hidden"
      class="customer-menu-overlay"
      @click.self="emit('close')"
    >
      <section
        ref="dialog"
        class="customer-menu-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-menu-title"
        @keydown="handleKeydown"
      >
        <!-- Management header -->

        <header class="customer-menu-header">
          <div>
            <h2 id="customer-menu-title">
              Customer menu preview
            </h2>

            <p>Preview your restaurant's customer-facing menu</p>
          </div>

          <button
            ref="closeButton"
            type="button"
            class="customer-menu-close"
            aria-label="Close menu preview"
            @click="emit('close')"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <!-- Preview controls -->

        <div class="customer-menu-controls">
          <span class="customer-preview-badge">
            Preview mode
          </span>

          <label class="customer-availability-filter">
            <input
              v-model="hideUnavailable"
              type="checkbox"
            />

            Hide unavailable
          </label>
        </div>

        <!-- Customer-facing menu -->

        <div class="customer-menu-body">
          <div class="customer-restaurant-header">
            <h2>{{ restaurantName }}</h2>

            <span
              class="customer-restaurant-status"
              :class="{ closed: !restaurantOpen }"
            >
              <span class="customer-status-dot"></span>

              {{
                restaurantOpen
                  ? 'Open for orders'
                  : 'Currently closed'
              }}
            </span>
          </div>

          <div
            v-if="!restaurantOpen"
            class="customer-closed-notice"
          >
            This restaurant is not accepting orders right now.
          </div>

          <!-- Category navigation -->

          <nav
            class="customer-menu-categories"
            aria-label="Menu categories"
          >
            <button
              type="button"
              :class="{ active: selectedCategory === 'all' }"
              :aria-pressed="selectedCategory === 'all'"
              @click="selectedCategory = 'all'"
            >
              All items
            </button>

            <button
              v-for="category in mainCategories"
              :key="category.id"
              type="button"
              :class="{
                active: selectedCategory === category.id
              }"
              :aria-pressed="selectedCategory === category.id"
              @click="selectedCategory = category.id"
            >
              {{ category.name }}
            </button>
          </nav>

          <!-- Category sections -->

          <div
            v-if="!visibleGroups.length"
            class="customer-menu-empty"
          >
            No menu items to display.
          </div>

          <section
            v-for="group in visibleGroups"
            :key="group.category.id"
            class="customer-menu-group"
          >
            <h3>{{ group.category.name }}</h3>

            <p
              v-if="group.category.description"
              class="customer-category-description"
            >
              {{ group.category.description }}
            </p>

            <!-- Main category and subcategory items -->

            <div
              v-for="section in [
                {
                  category: group.category,
                  items: group.items
                },
                ...group.children
              ]"
              :key="section.category.id"
              class="customer-menu-section"
            >
              <h4
                v-if="
                  section.category.id !== group.category.id
                "
              >
                {{ section.category.name }}
              </h4>

              <p
                v-if="
                  section.category.id !== group.category.id &&
                  section.category.description
                "
                class="customer-category-description"
              >
                {{ section.category.description }}
              </p>

              <div class="customer-menu-grid">
                <article
                  v-for="item in section.items"
                  :key="item.id"
                  class="customer-food-card"
                >
                  <div class="customer-food-content">
                    <!-- Food type -->

                    <div
                      class="customer-food-type"
                      :class="item.foodType"
                    >
                      <span class="customer-food-marker">
                        <span></span>
                      </span>

                      {{ foodTypeLabel(item) }}
                    </div>

                    <h4>{{ item.name }}</h4>

                    <strong class="customer-food-price">
                      {{ priceLabel(item) }}
                    </strong>

                    <p v-if="item.description">
                      {{ item.description }}
                    </p>

                    <!-- Tags and customization -->

                    <div
                      v-if="
                        item.tags.length ||
                        item.variants.length ||
                        item.modifierGroups.length
                      "
                      class="customer-food-tags"
                    >
                      <span
                        v-for="tag in item.tags"
                        :key="tag"
                      >
                        {{ tag }}
                      </span>

                      <span
                        v-if="item.pricingMode === 'variants'"
                      >
                        {{ item.variants.length }} variants
                      </span>

                      <span v-if="item.modifierGroups.length">
                        Customizable
                      </span>
                    </div>

                    <span
                      v-if="availabilityLabel(item)"
                      class="customer-food-unavailable"
                    >
                      {{ availabilityLabel(item) }}
                    </span>

                    <button
                      type="button"
                      class="customer-food-details"
                      :aria-label="'View details for ' + item.name"
                      @click="openItemPreview(item.id, $event)"
                    >
                      View details

                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M5 12h14m-6-6 6 6-6 6" />
                      </svg>
                    </button>
                  </div>

                  <!-- Existing menu image -->

                  <div class="customer-food-image">
                    <img
                      v-if="item.image"
                      :src="item.image"
                      :alt="item.name"
                      loading="lazy"
                    />

                    <span v-else>
                      No image
                    </span>
                  </div>
                </article>
              </div>
            </div>
          </section>
        </div>

        <!-- Preview footer -->

        <footer class="customer-menu-footer">
          <p>Preview only. No orders will be placed.</p>

          <button
            type="button"
            @click="emit('close')"
          >
            Close preview
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.customer-menu-overlay {
  position: fixed;
  inset: 0;
  z-index: 15;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
}

.customer-menu-dialog {
  --preview-brand: #cf003f;

  font-family: system-ui, -apple-system,
    BlinkMacSystemFont, "Segoe UI", sans-serif;

  display: flex;
  flex-direction: column;
  width: min(1120px, 100%);
  max-height: calc(100dvh - 40px);
  overflow: hidden;
  border: 1px solid #414141;
  border-radius: 16px;
  background: #181818;
  color: #f5f5f5;
  box-shadow: 0 20px 70px #0006;
}

.customer-menu-dialog,
.customer-menu-dialog * {
  box-sizing: border-box;
}

.customer-menu-dialog button {
  font: inherit;
  cursor: pointer;
}

.customer-menu-dialog button:focus-visible,
.customer-menu-dialog input:focus-visible {
  outline: 2px solid #ed8199;
  outline-offset: 3px;
}

/* Management header */

.customer-menu-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 22px 24px;
  border-bottom: 1px solid #343434;
}

.customer-menu-header h2 {
  margin: 0;
  font-size: 22px;
}

.customer-menu-header p {
  margin: 6px 0 0;
  font-size: 12px;
  color: #a5a5a5;
}

.customer-menu-close {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border: 1px solid #414141;
  border-radius: 8px;
  background: #252525;
  color: #eee;
}

.customer-menu-close:hover {
  background: #353535;
}

/* Preview controls */

.customer-menu-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 24px;
}

.customer-preview-badge {
  padding: 6px 10px;
  border-radius: 6px;
  background: #352128;
  color: #ed8199;
  font-size: 12px;
  font-weight: 600;
}

.customer-availability-filter {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  cursor: pointer;
}

.customer-availability-filter input {
  accent-color: var(--preview-brand);
}

/* Customer-facing menu */

.customer-menu-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  margin: 0 16px;
  padding: 26px;
  border-radius: 12px;
  background: #fafafa;
  color: #252525;
  color-scheme: light;
  scrollbar-color: #c9c9c9 #fafafa;
}

.customer-restaurant-header {
  padding-bottom: 20px;
  border-bottom: 1px solid #e5e5e5;
}

.customer-restaurant-header h2 {
  margin: 0 0 10px;
  font-size: 28px;
  overflow-wrap: anywhere;
}

.customer-restaurant-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #32834d;
  font-size: 13px;
  font-weight: 600;
}

.customer-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
}

.customer-restaurant-status.closed {
  color: #94601b;
}

.customer-closed-notice {
  margin-top: 16px;
  padding: 12px;
  border: 1px solid #eddbba;
  border-radius: 8px;
  background: #fff4e5;
  color: #94601b;
  font-size: 13px;
}

/* Category navigation */

.customer-menu-categories {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 20px 0 26px;
}

.customer-menu-categories button {
  max-width: 100%;
  padding: 9px 16px;
  border: 1px solid #dedede;
  border-radius: 24px;
  background: #fff;
  color: #454545;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.customer-menu-categories button:hover {
  border-color: var(--preview-brand);
}

.customer-menu-categories button.active {
  border-color: var(--preview-brand);
  background: var(--preview-brand);
  color: #fff;
}

/* Category groups */

.customer-menu-group {
  margin-bottom: 28px;
}

.customer-menu-group > h3 {
  margin: 0 0 14px;
  font-size: 21px;
}

.customer-category-description {
  margin: 0 0 14px;
  color: #666;
  font-size: 13px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.customer-menu-section > h4 {
  margin: 18px 0 10px;
  font-size: 16px;
}

.customer-menu-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

/* Item cards */

.customer-food-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 112px;
  align-items: start;
  gap: 16px;
  min-width: 0;
  padding: 16px;
  border: 1px solid #e2e2e2;
  border-radius: 12px;
  background: #fff;
}

.customer-food-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.customer-food-content h4 {
  margin: 0;
  color: #252525;
  font-size: 16px;
  overflow-wrap: anywhere;
}

.customer-food-price {
  font-size: 17px;
  color: #252525;
}

.customer-food-content p {
  margin: 0;
  color: #666;
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.customer-food-image {
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 9px;
  background: #f0f0f0;
  color: #888;
  font-size: 11px;
}

.customer-food-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Food classification */

.customer-food-type {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #32834d;
}

.customer-food-type.non-veg {
  color: #bd3545;
}

.customer-food-type.egg {
  color: #a8751f;
}

.customer-food-marker {
  display: grid;
  place-items: center;
  width: 14px;
  height: 14px;
  border: 1px solid currentColor;
  border-radius: 2px;
}

.customer-food-marker span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

/* Tags and availability */

.customer-food-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.customer-food-tags span {
  padding: 4px 7px;
  border-radius: 4px;
  background: #f2f2f2;
  color: #555;
  font-size: 10px;
  text-transform: capitalize;
}

.customer-food-unavailable {
  padding: 5px 8px;
  border-radius: 5px;
  background: #fff4e5;
  color: #94601b;
  font-size: 11px;
}

.customer-food-details {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 0;
  border: none;
  background: transparent;
  color: var(--preview-brand);
  font-size: 12px !important;
  font-weight: 600 !important;
}

.customer-food-details:hover {
  text-decoration: underline;
}

.customer-menu-empty {
  padding: 45px 20px;
  text-align: center;
  color: #777;
  font-size: 14px;
}

/* Footer */

.customer-menu-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 16px 24px;
}

.customer-menu-footer p {
  margin: 0;
  color: #aaa;
  font-size: 12px;
}

.customer-menu-footer button {
  flex-shrink: 0;
  padding: 11px 18px;
  border: 1px solid #f5f5f5;
  border-radius: 7px;
  background: #f5f5f5;
  color: #111;
  font-size: 13px;
  font-weight: 600;
}

/* Tablet */

@media (max-width: 850px) {
  .customer-menu-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* Mobile */

@media (max-width: 640px) {
  .customer-menu-overlay {
    padding: 0;
  }

  .customer-menu-dialog {
    width: 100%;
    height: 100dvh;
    max-height: 100dvh;
    border: none;
    border-radius: 0;
  }

  .customer-menu-header {
    padding: 16px;
  }

  .customer-menu-header h2 {
    font-size: 18px;
  }

  .customer-menu-controls {
    padding: 12px 16px;
  }

  .customer-menu-body {
    margin: 0 8px;
    padding: 16px 12px;
    border-radius: 9px;
  }

  .customer-restaurant-header h2 {
    font-size: 23px;
  }

  .customer-menu-categories button {
    padding: 8px 12px;
    font-size: 12px;
  }

  .customer-food-card {
    grid-template-columns: minmax(0, 1fr) 86px;
    gap: 10px;
    padding: 12px;
  }

  .customer-food-content h4 {
    font-size: 14px;
  }

  .customer-menu-footer {
    flex-wrap: wrap;
    padding: 12px 16px;
  }

  .customer-menu-footer button {
    width: 100%;
  }
}
</style>