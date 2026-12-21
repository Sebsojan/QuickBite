<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'

import type {
  MenuItem,
} from '../../types/restaurantMenu'

const props = defineProps<{
  item: MenuItem
  categoryName: string
  menuAvailable: boolean
  orderable: boolean
  backToMenu?: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

type ModifierGroup =
  MenuItem['modifierGroups'][number]

const selectedVariantId = ref('')

const selectedOptions = ref<
  Record<string, string[]>
>({})

const closeButton = ref<HTMLButtonElement | null>(null)
const dialog = ref<HTMLElement | null>(null)

let previousFocus: HTMLElement | null = null

const foodTypeLabel = computed(() => {
  if (props.item.foodType === 'non-veg') {
    return 'Non-veg'
  }

  if (props.item.foodType === 'egg') {
    return 'Egg'
  }

  return 'Veg'
})

const basePrice = computed<number | null>(() => {
  if (props.item.pricingMode === 'single') {
    return props.item.price
  }

  const variant = props.item.variants.find(
    variant =>
      variant.id === selectedVariantId.value &&
      variant.available,
  )

  return variant?.price ?? null
})

function groupSelection(groupId: string) {
  return selectedOptions.value[groupId] ?? []
}

function optionSelected(
  groupId: string,
  optionId: string,
) {
  return groupSelection(groupId).includes(optionId)
}

function optionDisabled(
  group: ModifierGroup,
  optionId: string,
) {
  const option = group.options.find(
    option => option.id === optionId,
  )

  if (!option?.available) return true

  if (optionSelected(group.id, optionId)) {
    return false
  }

  if (group.maxSelections === 1) {
    return false
  }

  return groupSelection(group.id).length >=
    group.maxSelections
}

function toggleOption(
  group: ModifierGroup,
  optionId: string,
) {
  if (optionDisabled(group, optionId)) return

  const current = groupSelection(group.id)

  if (current.includes(optionId)) {
    selectedOptions.value[group.id] =
      current.filter(id => id !== optionId)
    return
  }

  if (group.maxSelections === 1) {
    selectedOptions.value[group.id] = [optionId]
    return
  }

  if (current.length < group.maxSelections) {
    selectedOptions.value[group.id] = [
      ...current,
      optionId,
    ]
  }
}

const extraPrice = computed(() => {
  return props.item.modifierGroups.reduce(
    (total, group) => {
      const selected = groupSelection(group.id)

      return total + group.options.reduce(
        (subtotal, option) =>
          subtotal +
          (
            option.available &&
            selected.includes(option.id)
              ? option.price
              : 0
          ),
        0,
      )
    },
    0,
  )
})

const totalPrice = computed(() => {
  if (basePrice.value === null) return null

  return basePrice.value + extraPrice.value
})

const validSelections = computed(() => {
  if (basePrice.value === null) return false

  return props.item.modifierGroups.every(group => {
    const selected = groupSelection(group.id)

    const count = group.options.filter(
      option =>
        option.available &&
        selected.includes(option.id),
    ).length

    return (
      count >= group.minSelections &&
      count <= group.maxSelections
    )
  })
})

function currency(amount: number) {
  return '₹' + amount.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })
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
    <div class="customer-preview-overlay">
      <section
        ref="dialog"
        class="customer-preview-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-preview-title"
        @keydown.esc.stop.prevent="emit('close')"
      >
        <header class="customer-preview-header">
          <div>
            <h2 id="customer-preview-title">
              Customer preview
            </h2>

            <p>
              Preview only · No actual order is placed.
            </p>
          </div>

          <button
            ref="closeButton"
            type="button"
            class="customer-preview-close"
            aria-label="Close customer preview"
            @click="emit('close')"
          >
            ×
          </button>
        </header>

        <div class="customer-preview-scroll">
          <article class="customer-preview-card">

            <img
              v-if="item.image"
              :src="item.image"
              :alt="item.name"
              class="customer-preview-image"
            />

            <div
              v-else
              class="customer-preview-empty-image"
            >
              No image available
            </div>

            <div class="customer-preview-content">
              <div class="customer-preview-category">
                {{ categoryName }}
              </div>

              <div class="customer-preview-tags">
                <span
                  class="customer-preview-food-type"
                  :class="item.foodType"
                >
                  ● {{ foodTypeLabel }}
                </span>

                <span
                  v-for="tag in item.tags"
                  :key="tag"
                  class="customer-preview-tag"
                >
                  {{ tag }}
                </span>
              </div>

              <h3>{{ item.name }}</h3>

              <p
                v-if="item.description"
                class="customer-preview-description"
              >
                {{ item.description }}
              </p>

              <strong
                v-if="
                  item.pricingMode === 'single' &&
                  item.price !== null
                "
                class="customer-preview-price"
              >
                {{ currency(item.price) }}
              </strong>

              <div
                v-if="!menuAvailable"
                class="customer-preview-warning"
              >
                This item is currently unavailable.
                You can still test its customization options.
              </div>

              <div
                v-else-if="!orderable"
                class="customer-preview-warning"
              >
                This restaurant is not currently
                accepting orders.
              </div>

              <!-- Pricing variants -->

              <section
                v-if="item.pricingMode === 'variants'"
                class="customer-preview-section"
              >
                <h4>Choose your size or portion</h4>

                <p>Required · Select one</p>

                <label
                  v-for="variant in item.variants"
                  :key="variant.id"
                  class="customer-preview-option"
                  :class="{
                    unavailable: !variant.available
                  }"
                >
                  <input
                    v-model="selectedVariantId"
                    type="radio"
                    name="preview-variant"
                    :value="variant.id"
                    :disabled="!variant.available"
                  />

                  <span>
                    {{ variant.name }}

                    <small v-if="!variant.available">
                      Unavailable
                    </small>
                  </span>

                  <strong>
                    {{ currency(variant.price) }}
                  </strong>
                </label>
              </section>

              <!-- Customization groups -->

              <section
                v-for="group in item.modifierGroups"
                :key="group.id"
                class="customer-preview-section"
              >
                <h4>{{ group.name }}</h4>

                <p>
                  {{
                    group.minSelections > 0
                      ? 'Required'
                      : 'Optional'
                  }}
                  ·
                  {{
                    group.minSelections ===
                    group.maxSelections
                      ? `Select ${group.maxSelections}`
                      : `Select ${group.minSelections}–${group.maxSelections}`
                  }}
                </p>

                <label
                  v-for="option in group.options"
                  :key="option.id"
                  class="customer-preview-option"
                  :class="{
                    unavailable: !option.available
                  }"
                >
                  <input
                    type="checkbox"
                    :checked="
                      optionSelected(group.id, option.id)
                    "
                    :disabled="
                      optionDisabled(group, option.id)
                    "
                    @change="toggleOption(group, option.id)"
                  />

                  <span>
                    {{ option.name }}

                    <small v-if="!option.available">
                      Unavailable
                    </small>
                  </span>

                  <strong>
                    {{
                      option.price === 0
                        ? 'Free'
                        : '+' + currency(option.price)
                    }}
                  </strong>
                </label>
              </section>

              <!-- Allergen information -->

              <section class="customer-preview-section">
                <h4>Allergen information</h4>

                <p v-if="item.allergens.length">
                  Declared allergens:
                  {{ item.allergens.join(', ') }}
                </p>

                <p v-else>
                  Allergen information has not been provided.
                </p>
              </section>

              <div
                v-if="!validSelections"
                class="customer-preview-selection-note"
              >
                Complete the required selections
                to configure this item.
              </div>

            </div>
          </article>
        </div>

        <footer class="customer-preview-footer">
          <div>
            <small>Preview total</small>

            <strong>
              {{
                totalPrice === null
                  ? 'Select a variant'
                  : currency(totalPrice)
              }}
            </strong>
          </div>

          <button
            type="button"
            @click="emit('close')"
          >
            {{ props.backToMenu ? 'Back to menu preview' : 'Close preview' }}
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.customer-preview-overlay {
  position: fixed;
  inset: 0;
  z-index: 15;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(4px);
  font-family: system-ui, -apple-system,
    BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.customer-preview-dialog {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 520px;
  max-height: calc(100dvh - 32px);
  overflow: hidden;
  background: #181818;
  color: #f5f5f5;
  border: 1px solid #414141;
  border-radius: 16px;
  box-sizing: border-box;
}

.customer-preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 20px;
  border-bottom: 1px solid #333;
  flex-shrink: 0;
}

.customer-preview-header h2 {
  margin: 0;
  font-size: 20px;
}

.customer-preview-header p {
  margin: 6px 0 0;
  font-size: 11px;
  color: #aaa;
}

.customer-preview-close {
  width: 34px;
  height: 34px;
  border: 1px solid #414141;
  border-radius: 7px;
  background: #242424;
  color: #eee;
  font-size: 23px;
  cursor: pointer;
}

.customer-preview-scroll {
  padding: 18px;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #555 #181818;
}

.customer-preview-card {
  overflow: hidden;
  border-radius: 12px;
  background: #fff;
  color: #252525;
  color-scheme: light;
}

.customer-preview-image,
.customer-preview-empty-image {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}

.customer-preview-empty-image {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f2f2f2;
  color: #999;
  font-size: 13px;
}

.customer-preview-content {
  padding: 20px;
}

.customer-preview-category {
  color: #cf003f;
  font-size: 12px;
  font-weight: 600;
}

.customer-preview-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin: 10px 0;
}

.customer-preview-food-type {
  font-size: 12px;
  font-weight: 600;
  color: #32834d;
}

.customer-preview-food-type.non-veg {
  color: #bd3545;
}

.customer-preview-food-type.egg {
  color: #a8751f;
}

.customer-preview-tag {
  padding: 4px 8px;
  border-radius: 4px;
  background: #fff0f4;
  color: #a91c47;
  font-size: 10px;
}

.customer-preview-content h3 {
  margin: 12px 0 8px;
  font-size: 24px;
  overflow-wrap: anywhere;
}

.customer-preview-description {
  margin: 8px 0 14px;
  color: #666;
  font-size: 13px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.customer-preview-price {
  font-size: 20px;
  color: #252525;
}

.customer-preview-section {
  margin-top: 18px;
  padding-top: 18px;
  border-top: 1px solid #e6e6e6;
}

.customer-preview-section h4 {
  margin: 0;
  font-size: 15px;
}

.customer-preview-section p {
  color: #777;
  font-size: 12px;
  line-height: 1.5;
}

.customer-preview-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 0;
  font-size: 13px;
  cursor: pointer;
}

.customer-preview-option input {
  margin: 0;
  accent-color: #e65b25;
  flex-shrink: 0;
}

.customer-preview-option span {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.customer-preview-option small {
  color: #888;
  font-size: 10px;
}

.customer-preview-option strong {
  font-size: 12px;
  white-space: nowrap;
}

.customer-preview-option.unavailable {
  opacity: 0.5;
}

.customer-preview-warning,
.customer-preview-selection-note {
  padding: 12px;
  margin-top: 14px;
  background: #fff4e5;
  color: #94601b;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.5;
}

.customer-preview-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 18px 20px;
  border-top: 1px solid #333;
  flex-shrink: 0;
}

.customer-preview-footer > div {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.customer-preview-footer small {
  color: #aaa;
  font-size: 11px;
}

.customer-preview-footer strong {
  font-size: 20px;
}

.customer-preview-footer button {
  padding: 12px 16px;
  border: none;
  border-radius: 7px;
  background: #f5f5f5;
  color: #111;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

@media (max-width: 480px) {
  .customer-preview-scroll {
    padding: 12px;
  }

  .customer-preview-content {
    padding: 16px;
  }

  .customer-preview-header,
  .customer-preview-footer {
    padding: 14px;
  }
}
</style>