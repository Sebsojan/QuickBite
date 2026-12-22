<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
} from 'vue'

import {
  menuTags,
  menuAllergens,
} from '../../types/restaurantMenu'

import type {
  MenuItem,
  MenuCategory,
  AvailabilityMode,
} from '../../types/restaurantMenu'

import {
  validateMenuItem,
  createAvailability,
  isManuallyAvailable,
} from '../../utils/menuRules'

const props = defineProps<{
  item: MenuItem
  categories: MenuCategory[]
  isNew: boolean
  error?: string
}>()

const emit = defineEmits<{
  save: [item: MenuItem]
  close: []
}>()

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

const draft = ref<MenuItem>(
  clone(props.item),
)

const sections = [
  {
    id: 'basic',
    label: 'Basic details',
  },
  {
    id: 'pricing',
    label: 'Pricing & variants',
  },
  {
    id: 'customizations',
    label: 'Customizations',
  },
  {
    id: 'availability',
    label: 'Availability',
  },
  {
    id: 'additional',
    label: 'Additional details',
  },
] as const

type Section = typeof sections[number]['id']

const activeSection = ref<Section>('basic')
const errorMessage = ref('')
const imageLoading = ref(false)

const closeButton =
  ref<HTMLButtonElement | null>(null)

let previousFocus: HTMLElement | null = null

// Availability

const initialMode: AvailabilityMode =
  isManuallyAvailable(draft.value.availability)
    ? 'available'
    : draft.value.availability.mode

const availabilityMode =
  ref<AvailabilityMode>(initialMode)

const unavailableDuration = ref(60)
const resetAvailabilityTimer = ref(false)

const originalSnapshot = JSON.stringify(
  draft.value,
)

const hasChanges = computed(() =>
  JSON.stringify(draft.value) !== originalSnapshot ||
  availabilityMode.value !== initialMode ||
  resetAvailabilityTimer.value,
)

// Image upload

async function uploadImage(event: Event) {
  const input =
    event.target as HTMLInputElement

  const file = input.files?.[0]

  if (!file) return

  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
  ]

  errorMessage.value = ''

  if (!allowedTypes.includes(file.type)) {
    errorMessage.value =
      'Choose a JPG, PNG or WebP image.'

    return
  }

  if (file.size > 1024 * 1024) {
    errorMessage.value =
      'Image size must be below 1 MB.'

    return
  }

  imageLoading.value = true

  try {
    const dataUrl = await new Promise<string>(
      (resolve, reject) => {
        const reader = new FileReader()

        reader.onload = () =>
          resolve(String(reader.result))

        reader.onerror = reject

        reader.readAsDataURL(file)
      },
    )

    draft.value.image = dataUrl
  } catch {
    errorMessage.value =
      'Unable to read the selected image.'
  } finally {
    imageLoading.value = false
    input.value = ''
  }
}

// Variants

function addVariant() {
  draft.value.variants.push({
    id: crypto.randomUUID(),
    name: '',
    price: 0,
    available: true,
    sortOrder: draft.value.variants.length,
  })
}

function removeVariant(id: string) {
  draft.value.variants =
    draft.value.variants.filter(
      variant => variant.id !== id,
    )
}

// Customization groups

function addGroup() {
  draft.value.modifierGroups.push({
    id: crypto.randomUUID(),
    name: '',
    minSelections: 0,
    maxSelections: 1,
    options: [],
    sortOrder:
      draft.value.modifierGroups.length,
  })
}

function removeGroup(id: string) {
  draft.value.modifierGroups =
    draft.value.modifierGroups.filter(
      group => group.id !== id,
    )
}

function addOption(groupId: string) {
  const group =
    draft.value.modifierGroups.find(
      item => item.id === groupId,
    )

  if (!group) return

  group.options.push({
    id: crypto.randomUUID(),
    name: '',
    price: 0,
    available: true,
    sortOrder: group.options.length,
  })
}

function removeOption(
  groupId: string,
  optionId: string,
) {
  const group =
    draft.value.modifierGroups.find(
      item => item.id === groupId,
    )

  if (!group) return

  group.options = group.options.filter(
    option => option.id !== optionId,
  )
}

// Save item

function saveItem() {
  errorMessage.value = ''

  const item = clone(draft.value)

  if (item.pricingMode === 'single') {
    item.variants = []
  } else {
    item.price = null
  }

  if (
    availabilityMode.value !== initialMode ||
    resetAvailabilityTimer.value ||
    props.isNew
  ) {
    item.availability = createAvailability(
      availabilityMode.value,
      unavailableDuration.value,
    )
  } else if (
    isManuallyAvailable(item.availability)
  ) {
    item.availability = {
      mode: 'available',
    }
  }

  const validationError =
    validateMenuItem(item)

  if (validationError) {
    errorMessage.value = validationError
    return
  }

  emit('save', item)
}

// Cancel with confirmation

function requestClose() {
  if (
    hasChanges.value &&
    !window.confirm(
      'Discard unsaved menu item changes?',
    )
  ) {
    return
  }

  emit('close')
}

function categoryLabel(category: MenuCategory) {
  const parent = props.categories.find(
    item => item.id === category.parentId,
  )

  return parent
    ? `${parent.name} / ${category.name}`
    : category.name
}

onMounted(async () => {
  previousFocus =
    document.activeElement as HTMLElement

  await nextTick()

  closeButton.value?.focus()
})

onUnmounted(() => {
  if (
    !document.querySelector('.order-overlay')
  ) {
    previousFocus?.focus()
  }
})


</script>

<template>
  <Teleport to="body">
    <Transition appear name="menu-editor">

      <div
        class="menu-editor-overlay"
        @click.self="requestClose"
      >
        <section
          class="menu-editor"
          role="dialog"
          aria-modal="true"
          :aria-label="
            isNew ? 'Add menu item' : 'Edit menu item'
          "
          @keydown.esc.stop.prevent="requestClose"
        >

          <!-- Header -->

          <header class="editor-header">
            <div>
              <h2>
                {{
                  isNew
                    ? 'Add menu item'
                    : 'Edit menu item'
                }}
              </h2>

              <small>
                {{ draft.name || 'New menu item' }}
              </small>
            </div>

            <button
              ref="closeButton"
              class="editor-close"
              type="button"
              aria-label="Close item editor"
              @click="requestClose"
            >
              ×
            </button>
          </header>

          <!-- Section navigation -->

          <nav
            class="editor-tabs"
            aria-label="Item editor sections"
          >
            <button
              v-for="section in sections"
              :key="section.id"
              :class="{
                active: activeSection === section.id
              }"
              :aria-pressed="
                activeSection === section.id
              "
              @click="
                activeSection = section.id
              "
            >
              {{ section.label }}
            </button>
          </nav>

          <div class="editor-body">

            <!-- Basic details -->

            <section v-if="activeSection === 'basic'">
              <h3>Basic details</h3>

              <div class="editor-image-area">
                <img
                  v-if="draft.image"
                  :src="draft.image"
                  alt="Menu item preview"
                />

                <div
                  v-else
                  class="editor-image-placeholder"
                >
                  No image selected
                </div>

                <div>
                  <label class="upload-button">
                    {{
                      imageLoading
                        ? 'Loading image...'
                        : 'Upload image'
                    }}

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      :disabled="imageLoading"
                      @change="uploadImage"
                    />
                  </label>

                  <small>
                    JPG, PNG or WebP. Max 1 MB.
                  </small>

                  <button
                    v-if="draft.image"
                    class="editor-text-danger"
                    @click="draft.image = ''"
                  >
                    Remove image
                  </button>
                </div>
              </div>

              <label class="editor-field">
                <span>Item name *</span>

                <input
                  v-model="draft.name"
                  placeholder="Enter item name"
                />
              </label>

              <label class="editor-field">
                <span>Category *</span>

                <select
                  v-model="draft.categoryId"
                >
                  <option value="" disabled>
                    Select category
                  </option>

                  <option
                    v-for="category in categories"
                    :key="category.id"
                    :value="category.id"
                  >
                    {{ categoryLabel(category) }}
                  </option>
                </select>
              </label>

              <div class="editor-field">
                <span>Food type *</span>

                <div class="editor-food-types">
                  <label
                    :class="{
                      selected: draft.foodType === 'veg'
                    }"
                  >
                    <input
                      v-model="draft.foodType"
                      type="radio"
                      value="veg"
                    />
                    <span class="veg-dot"></span>
                    Veg
                  </label>

                  <label
                    :class="{
                      selected:
                        draft.foodType === 'non-veg'
                    }"
                  >
                    <input
                      v-model="draft.foodType"
                      type="radio"
                      value="non-veg"
                    />
                    <span class="nonveg-dot"></span>
                    Non-veg
                  </label>

                  <label
                    :class="{
                      selected: draft.foodType === 'egg'
                    }"
                  >
                    <input
                      v-model="draft.foodType"
                      type="radio"
                      value="egg"
                    />
                    <span class="egg-dot"></span>
                    Egg
                  </label>
                </div>
              </div>

              <label class="editor-field">
                <span>Description</span>

                <textarea
                  v-model="draft.description"
                  rows="4"
                  placeholder="Describe the dish..."
                />
              </label>
            </section>

            <!-- Pricing -->

            <section
              v-else-if="activeSection === 'pricing'"
            >
              <h3>Pricing & variants</h3>

              <div class="editor-choice-list">
                <label>
                  <input
                    v-model="draft.pricingMode"
                    type="radio"
                    value="single"
                  />
                  Single price
                </label>

                <label>
                  <input
                    v-model="draft.pricingMode"
                    type="radio"
                    value="variants"
                  />
                  Multiple sizes or portions
                </label>
              </div>

              <label
                v-if="draft.pricingMode === 'single'"
                class="editor-field"
              >
                <span>Price (₹) *</span>

                <input
                  v-model.number="draft.price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>

              <template v-else>
                <div
                  v-for="variant in draft.variants"
                  :key="variant.id"
                  class="editor-group"
                >
                  <div class="editor-row">
                    <label class="editor-field">
                      <span>Variant name</span>

                      <input
                        v-model="variant.name"
                        placeholder="e.g. Full"
                      />
                    </label>

                    <label class="editor-field">
                      <span>Price (₹)</span>

                      <input
                        v-model.number="variant.price"
                        type="number"
                        min="0.01"
                        step="0.01"
                      />
                    </label>
                  </div>

                  <div class="editor-group-footer">
                    <label>
                      <input
                        v-model="variant.available"
                        type="checkbox"
                      />

                      Available
                    </label>

                    <button
                      class="editor-text-danger"
                      @click="removeVariant(variant.id)"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <button
                  class="editor-secondary editor-full"
                  @click="addVariant"
                >
                  + Add variant
                </button>
              </template>
            </section>

            <!-- Customizations -->

            <section
              v-else-if="
                activeSection === 'customizations'
              "
            >
              <h3>Customizations & add-ons</h3>

              <p class="editor-muted">
                Add choices such as extra sides,
                toppings and spice levels.
              </p>

              <div
                v-for="group in draft.modifierGroups"
                :key="group.id"
                class="editor-group"
              >
                <label class="editor-field">
                  <span>Group name *</span>

                  <input
                    v-model="group.name"
                    placeholder="e.g. Extra sides"
                  />
                </label>

                <div class="editor-row">
                  <label class="editor-field">
                    <span>Minimum selections</span>

                    <input
                      v-model.number="
                        group.minSelections
                      "
                      type="number"
                      min="0"
                    />
                  </label>

                  <label class="editor-field">
                    <span>Maximum selections</span>

                    <input
                      v-model.number="
                        group.maxSelections
                      "
                      type="number"
                      min="1"
                    />
                  </label>
                </div>

                <small>
                  Minimum 0 means the group is optional.
                </small>

                <div
                  v-for="option in group.options"
                  :key="option.id"
                  class="modifier-option"
                >
                  <div class="editor-row">
                    <label class="editor-field">
                      <span>Option name</span>

                      <input
                        v-model="option.name"
                        placeholder="e.g. Extra cheese"
                      />
                    </label>

                    <label class="editor-field">
                      <span>Extra price (₹)</span>

                      <input
                        v-model.number="option.price"
                        type="number"
                        min="0"
                        step="0.01"
                      />
                    </label>
                  </div>

                  <div class="editor-group-footer">
                    <label>
                      <input
                        v-model="option.available"
                        type="checkbox"
                      />

                      Available
                    </label>

                    <button
                      class="editor-text-danger"
                      @click="
                        removeOption(
                          group.id,
                          option.id
                        )
                      "
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <button
                  class="editor-secondary editor-full"
                  @click="addOption(group.id)"
                >
                  + Add option
                </button>

                <button
                  class="editor-text-danger"
                  @click="removeGroup(group.id)"
                >
                  Remove customization group
                </button>
              </div>

              <button
                class="editor-secondary editor-full"
                @click="addGroup"
              >
                + Add customization group
              </button>
            </section>

            <!-- Availability -->

            <section
              v-else-if="
                activeSection === 'availability'
              "
            >
              <h3>Item availability</h3>

              <div class="editor-choice-list">
                <label>
                  <input
                    v-model="availabilityMode"
                    type="radio"
                    value="available"
                  />
                  Available
                </label>

                <label>
                  <input
                    v-model="availabilityMode"
                    type="radio"
                    value="today"
                  />
                  Sold out for today
                </label>

                <label>
                  <input
                    v-model="availabilityMode"
                    type="radio"
                    value="temporary"
                  />
                  Temporarily unavailable
                </label>

                <label>
                  <input
                    v-model="availabilityMode"
                    type="radio"
                    value="indefinite"
                  />
                  Unavailable until manually enabled
                </label>
              </div>

              <label
                v-if="availabilityMode === 'temporary'"
                class="editor-field"
              >
                <span>Unavailable duration</span>

                <select
                  v-model.number="unavailableDuration"
                  @change="
                    resetAvailabilityTimer = true
                  "
                >
                  <option :value="30">
                    30 minutes
                  </option>
                  <option :value="60">
                    1 hour
                  </option>
                  <option :value="120">
                    2 hours
                  </option>
                  <option :value="240">
                    4 hours
                  </option>
                </select>
              </label>

              <div
                v-if="
                  availabilityMode === initialMode &&
                  !resetAvailabilityTimer &&
                  draft.availability.unavailableUntil &&
                  availabilityMode !== 'available'
                "
                class="editor-group"
              >
                <small>
                  Existing availability expiry:
                  {{
                    new Date(
                      draft.availability.unavailableUntil
                    ).toLocaleString('en-IN')
                  }}
                </small>
              </div>

              <div class="editor-group">
                <strong>Category and operating hours</strong>

                <p class="editor-muted">
                  Customer ordering also depends on
                  category availability, restaurant
                  hours and the Open/Closed setting.
                </p>
              </div>
            </section>

            <!-- Additional details -->

            <section v-else>
              <h3>Additional details</h3>

              <h4>Menu tags</h4>

              <div class="editor-check-grid">
                <label
                  v-for="tag in menuTags"
                  :key="tag"
                >
                  <input
                    v-model="draft.tags"
                    type="checkbox"
                    :value="tag"
                  />
                  {{ tag }}
                </label>
              </div>

              <h4>Declared allergens</h4>

              <div class="editor-check-grid">
                <label
                  v-for="allergen in menuAllergens"
                  :key="allergen"
                >
                  <input
                    v-model="draft.allergens"
                    type="checkbox"
                    :value="allergen"
                  />
                  {{ allergen }}
                </label>
              </div>

              <p class="editor-muted">
                Only select allergens and dietary
                attributes verified by the restaurant.
                No selection does not guarantee that a
                dish is allergen-free.
              </p>
            </section>
          </div>

          <!-- Footer -->

          <footer class="editor-footer">
            <p
              v-if="errorMessage || error"
              class="editor-error"
              role="alert"
            >
              {{ errorMessage || error }}
            </p>

            <div class="editor-actions">
              <button
                class="editor-secondary"
                @click="requestClose"
              >
                Cancel
              </button>

              <button
                class="editor-primary"
                :disabled="imageLoading"
                @click="saveItem"
              >
                {{
                  isNew
                    ? 'Add item'
                    : 'Save changes'
                }}
              </button>
            </div>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped src="./restaurant-menu-editor.css"></style>