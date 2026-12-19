<script setup lang="ts">
import RestaurantMenuPreview from './RestaurantMenuPreview.vue'
import { useRestaurantSession } from '../../stores/restaurantSession'
import { isRestaurantWithinHours } from '../../utils/menuRules'
import { computed, ref, watch } from 'vue'
import RestaurantMenuItemEditor from './RestaurantMenuItemEditor.vue'
import RestaurantMenuItemActions from './RestaurantMenuItemActions.vue'
import RestaurantMenuCategoryEditor from './RestaurantMenuCategoryEditor.vue'
import RestaurantMenuReorderDialog from './RestaurantMenuReorderDialog.vue'
import RestaurantMenuCustomerPreview from './RestaurantMenuCustomerPreview.vue'
import {
  useRestaurantMenu,
} from '../../stores/restaurantMenu'

import {
  showNotification,
} from '../../utils/notifications'

import type {
    MenuCategory,
  MenuItem,
  MenuViewMode,
  MenuSortMode,
  MenuAvailabilityFilter,
  AvailabilityMode,
} from '../../types/restaurantMenu'

const props = defineProps<{
  now: number
}>()

const store = useRestaurantMenu()
const session = useRestaurantSession()

const restaurantPreviewName = computed(() =>
  session.restaurant?.name || 'Restaurant',
)

const restaurantPreviewOpen = computed(() => {
  const profile = session.restaurant?.profile

  return Boolean(
    profile &&
    session.acceptingOrders &&
    isRestaurantWithinHours(profile, props.now),
  )
})

const viewMode = ref<MenuViewMode>('grid')
const mobileCategoriesExpanded = ref(false)
const selectedCategory = ref('all')
const search = ref('')
const sortMode = ref<MenuSortMode>('custom')

const availabilityFilter =
  ref<MenuAvailabilityFilter>('all')

const selectedIds = ref<string[]>([])

const availableCount = computed(() =>
  store.getAvailableCount(props.now),
)

const unavailableCount = computed(() =>
  store.totalItems - availableCount.value,
)

// Categories

const categoryEditor = ref<MenuCategory | null>(null)
const categoryEditorIsNew = ref(true)
const categoryEditorError = ref('')
const collapsedCategories = ref<string[]>([])
const categoryReorder = ref<{
  parentId: string | null
  title: string
  entries: {
    id: string
    name: string
  }[]
} | null>(null)

const categoryReorderError = ref('')
const itemReorder = ref<{
  categoryId: string
  categoryName: string
  entries: {
    id: string
    name: string
    image: string
    detail: string
  }[]
} | null>(null)

const itemReorderError = ref('')

const directCategoryItems = computed(() =>
  selectedCategory.value === 'all'
    ? []
    : store.items.filter(
        item =>
          item.categoryId === selectedCategory.value,
      ),
)

function openItemReorder() {
  const categoryId = selectedCategory.value

  const category = store.findCategory(categoryId)

  if (!category) {
    notifyResult(
      false,
      'Select a category first.',
    )
    return
  }

  if (directCategoryItems.value.length < 2) {
    notifyResult(
      false,
      'At least two menu items are required.',
    )
    return
  }

  itemReorderError.value = ''

  itemReorder.value = {
    categoryId,
    categoryName: category.name,

    entries: directCategoryItems.value.map(item => ({
      id: item.id,
      name: item.name,
      image: item.image,
      detail: priceLabel(item),
    })),
  }
}

function saveItemOrder(orderedIds: string[]) {
  if (!itemReorder.value) return

  const success = store.reorderItems(
    itemReorder.value.categoryId,
    orderedIds,
  )

  if (!success) {
    itemReorderError.value = store.lastError
    return
  }

  sortMode.value = 'custom'

  itemReorder.value = null

  notifyResult(
    true,
    'Menu item order updated successfully.',
  )
}
function openCategoryReorder(
  parentId: string | null = null,
) {
  const entries = store.categories
    .filter(category => category.parentId === parentId)
    .map(category => ({
      id: category.id,
      name: category.name,
    }))

  if (entries.length < 2) {
    notifyResult(
      false,
      'At least two categories are required.',
    )
    return
  }

  categoryReorderError.value = ''

  categoryReorder.value = {
    parentId,
    title: parentId
      ? 'Reorder subcategories'
      : 'Reorder categories',
    entries,
  }
}

function saveCategoryOrder(orderedIds: string[]) {
  if (!categoryReorder.value) return

  const success = store.reorderCategories(
    categoryReorder.value.parentId,
    orderedIds,
  )

  if (!success) {
    categoryReorderError.value = store.lastError
    return
  }

  categoryReorder.value = null

  notifyResult(
    true,
    'Category order updated successfully.',
  )
}

function toggleCategoryExpansion(id: string) {
  if (collapsedCategories.value.includes(id)) {
    collapsedCategories.value =
      collapsedCategories.value.filter(
        categoryId => categoryId !== id,
      )
  } else {
    collapsedCategories.value.push(id)

    const selected = store.findCategory(
      selectedCategory.value,
    )

    if (selected?.parentId === id) {
      selectCategory(id)
    }
  }
}

function openEditCategory(id: string) {
  const category = store.findCategory(id)

  if (!category) return

  categoryEditorError.value = ''
  categoryEditorIsNew.value = false

  categoryEditor.value =
    JSON.parse(JSON.stringify(category))
}

function deleteMenuCategory(id: string) {
  const category = store.findCategory(id)

  if (!category) return

  const success = store.deleteCategory(id)

  if (!success) {
    notifyResult(false, store.lastError)
    return
  }

  if (selectedCategory.value === id) {
    selectCategory('all')
  }

  collapsedCategories.value =
    collapsedCategories.value.filter(
      categoryId => categoryId !== id,
    )

  notifyResult(
    true,
    `${category.name} deleted successfully.`,
  )
}

function openAddCategory(
  parentId: string | null = null,
) {
  categoryEditorError.value = ''
  categoryEditorIsNew.value = true

  categoryEditor.value =
    store.createCategoryDraft(parentId)
}

function saveEditorCategory(category: MenuCategory) {
  const success = store.saveCategory(category)

  if (!success) {
    categoryEditorError.value = store.lastError
    return
  }

  notifyResult(
    true,
    categoryEditorIsNew.value
      ? `${category.name} added successfully.`
      : `${category.name} updated successfully.`,
  )

 if (categoryEditorIsNew.value) {
  if (category.parentId) {
    collapsedCategories.value =
      collapsedCategories.value.filter(
        id => id !== category.parentId,
      )
  }

  selectCategory(category.id)
}

  categoryEditor.value = null
}

const mainCategories = computed(() =>
  store.categories.filter(
    category => category.parentId === null,
  ),
)

function subcategories(parentId: string) {
  return store.categories.filter(
    category =>
      category.parentId === parentId,
  )
}

function categoryIds(id: string) {
  return [
    id,
    ...subcategories(id).map(
      category => category.id,
    ),
  ]
}

function categoryCount(id: string) {
  const ids = categoryIds(id)

  return store.items.filter(
    item => ids.includes(item.categoryId),
  ).length
}

function selectCategory(id: string) {
  selectedCategory.value = id
  selectedIds.value = []
}

const categoryTitle = computed(() =>
  selectedCategory.value === 'all'
    ? 'All menu items'
    : store.findCategory(
        selectedCategory.value,
      )?.name ?? 'Menu items',
)

// Price helpers

function currency(price: number) {
  return '₹' + price.toLocaleString('en-IN')
}

function minimumPrice(item: MenuItem) {
  if (item.pricingMode === 'single') {
    return item.price ?? 0
  }

  const prices = item.variants.map(
    variant => variant.price,
  )

  return prices.length
    ? Math.min(...prices)
    : 0
}

function priceLabel(item: MenuItem) {
  if (item.pricingMode === 'single') {
    return currency(item.price ?? 0)
  }

  const prices = item.variants.map(
    variant => variant.price,
  )

  if (!prices.length) return 'Price unavailable'

  const minimum = Math.min(...prices)
  const maximum = Math.max(...prices)

  return minimum === maximum
    ? currency(minimum)
    : `${currency(minimum)} – ${currency(maximum)}`
}

// Filter and sort items

const filteredItems = computed(() => {
  const query = search.value
    .trim()
    .toLowerCase()

  const ids =
    selectedCategory.value === 'all'
      ? null
      : categoryIds(selectedCategory.value)

  const result = store.items.filter(item => {
    if (
      ids &&
      !ids.includes(item.categoryId)
    ) {
      return false
    }

    const categoryName =
      store.findCategory(item.categoryId)
        ?.name ?? ''

    const searchableText = [
      item.name,
      item.description,
      categoryName,
      ...item.tags,
    ].join(' ').toLowerCase()

    if (
      query &&
      !searchableText.includes(query)
    ) {
      return false
    }

    const available = store.itemIsAvailable(
      item,
      props.now,
    )

    if (
      availabilityFilter.value ===
        'available' &&
      !available
    ) {
      return false
    }

    if (
      availabilityFilter.value ===
        'unavailable' &&
      available
    ) {
      return false
    }

    return true
  })

  switch (sortMode.value) {
    case 'name-asc':
      return result.sort(
        (a, b) => a.name.localeCompare(b.name),
      )

    case 'name-desc':
      return result.sort(
        (a, b) => b.name.localeCompare(a.name),
      )

    case 'price-asc':
      return result.sort(
        (a, b) =>
          minimumPrice(a) - minimumPrice(b),
      )

    case 'price-desc':
      return result.sort(
        (a, b) =>
          minimumPrice(b) - minimumPrice(a),
      )

    case 'newest':
      return result.sort(
        (a, b) => b.createdAt - a.createdAt,
      )

    default:
      return result
  }
})

// Notifications

function notifyResult(
  success: boolean,
  message: string,
) {
  showNotification({
    type: success ? 'success' : 'error',

    title: success
      ? 'Menu updated'
      : 'Unable to update menu',

    message: success
      ? message
      : store.lastError,
  })
}

// Availability

function toggleAvailability(item: MenuItem) {
  const enabled = store.itemIsEnabled(
    item,
    props.now,
  )

  const success =
    store.setItemsAvailability(
      [item.id],
      enabled ? 'indefinite' : 'available',
    )

  notifyResult(
    success,
    enabled
      ? `${item.name} marked unavailable.`
      : `${item.name} enabled.`,
  )
}

function availabilityLabel(item: MenuItem) {
  if (
    store.itemIsAvailable(item, props.now)
  ) {
    return 'Available'
  }

  if (
    !store.itemIsEnabled(item, props.now)
  ) {
    switch (item.availability.mode) {
      case 'today':
        return 'Sold out today'

      case 'temporary':
        return 'Temporarily unavailable'

      default:
        return 'Unavailable'
    }
  }

  return 'Currently unavailable'
}

// Bulk selection

function toggleSelection(id: string) {
  if (selectedIds.value.includes(id)) {
    selectedIds.value =
      selectedIds.value.filter(
        itemId => itemId !== id,
      )
  } else {
    selectedIds.value = [
      ...selectedIds.value,
      id,
    ]
  }
}

const allSelected = computed(() =>
  filteredItems.value.length > 0 &&
  filteredItems.value.every(item =>
    selectedIds.value.includes(item.id),
  ),
)

function toggleAll() {
  selectedIds.value = allSelected.value
    ? []
    : filteredItems.value.map(item => item.id)
}

const bulkAction = ref<
  'availability' | 'move' | null
>(null)

const bulkUnavailableMode =
  ref<AvailabilityMode>('today')

const bulkDuration = ref(60)

const bulkDestination = ref('')

function closeBulkAction() {
  bulkAction.value = null
}

function clearBulkSelection() {
  selectedIds.value = []
  closeBulkAction()
}

function openBulkAvailability() {
  bulkUnavailableMode.value = 'today'
  bulkDuration.value = 60

  bulkAction.value =
    bulkAction.value === 'availability'
      ? null
      : 'availability'
}

function openBulkMove() {
  bulkDestination.value = ''

  bulkAction.value =
    bulkAction.value === 'move'
      ? null
      : 'move'
}

function bulkAvailability(
  mode: AvailabilityMode,
  durationMinutes = 60,
) {
  const count = selectedIds.value.length

  if (!count) return

  const success = store.setItemsAvailability(
    selectedIds.value,
    mode,
    durationMinutes,
  )

  if (!success) {
    notifyResult(false, store.lastError)
    return
  }

  notifyResult(
    true,
    `${count} menu items updated.`,
  )

  clearBulkSelection()
}

function applyBulkAvailability() {
  bulkAvailability(
    bulkUnavailableMode.value,
    bulkDuration.value,
  )
}

function applyBulkMove() {
  const count = selectedIds.value.length

  if (!count || !bulkDestination.value) return

  const destination = store.findCategory(
    bulkDestination.value,
  )

  if (!destination) {
    notifyResult(false, 'Select a valid category.')
    return
  }

  const success = store.moveItemsToCategory(
    selectedIds.value,
    destination.id,
  )

  if (!success) {
    notifyResult(false, store.lastError)
    return
  }

  notifyResult(
    true,
    `${count} menu items moved to ${destination.name}.`,
  )

  clearBulkSelection()
}

watch(filteredItems, visibleItems => {
  const visibleIds = new Set(
    visibleItems.map(item => item.id),
  )

  const next = selectedIds.value.filter(
    id => visibleIds.has(id),
  )

  if (next.length !== selectedIds.value.length) {
    selectedIds.value = next
  }
})

watch(
  () => selectedIds.value.length,
  count => {
    if (!count) {
      closeBulkAction()
    }
  },
)

function clearFilters() {
  search.value = ''
  availabilityFilter.value = 'all'
  sortMode.value = 'custom'
  selectedIds.value = []
}

function foodTypeLabel(item: MenuItem) {
  if (item.foodType === 'non-veg') {
    return 'Non-veg'
  }

  if (item.foodType === 'egg') {
    return 'Egg'
  }

  return 'Veg'
}
const editorItem = ref<MenuItem | null>(null)
const editorIsNew = ref(false)
const editorError = ref('')
const previewItemId = ref<string | null>(null)
const fullMenuPreviewOpen = ref(false)

function openFullMenuPreview() {
  previewItemId.value = null
  fullMenuPreviewOpen.value = true
}

function closeFullMenuPreview() {
  fullMenuPreviewOpen.value = false
  previewItemId.value = null
}

const previewItem = computed(() =>
  previewItemId.value
    ? store.findItem(previewItemId.value) ?? null
    : null,
)

function openCustomerPreview(id: string) {
  if (!store.findItem(id)) return

  previewItemId.value = id
}

function openAddItem() {
  editorError.value = ''
  editorIsNew.value = true

  editorItem.value = store.createItemDraft(
    selectedCategory.value === 'all'
      ? ''
      : selectedCategory.value,
  )
}

function openEditItem(id: string) {
  const item = store.editItemDraft(id)

  if (!item) return

  editorError.value = ''
  editorIsNew.value = false
  editorItem.value = item
}
function openDuplicateItem(id: string) {
  const item = store.duplicateItem(id)

  if (!item) {
    notifyResult(false, 'Menu item not found.')
    return
  }

  editorError.value = ''
  editorIsNew.value = true
  editorItem.value = item
}

function deleteMenuItem(id: string) {
  const item = store.findItem(id)

  if (!item) return

  const success = store.deleteItem(id)

  if (!success) {
    notifyResult(false, store.lastError)
    return
  }

  selectedIds.value = selectedIds.value.filter(
    selectedId => selectedId !== id,
  )

  notifyResult(
    true,
    `${item.name} deleted successfully.`,
  )
}
function saveEditorItem(item: MenuItem) {
  const success = store.saveItem(item)

  if (!success) {
    editorError.value = store.lastError
    return
  }

  notifyResult(
    true,
    editorIsNew.value
      ? `${item.name} added successfully.`
      : `${item.name} updated successfully.`,
  )

  editorItem.value = null
  editorError.value = ''
}
</script>

<template>
  <section class="menu-workspace">

    <!-- Summary cards -->

    <div class="menu-summary">
      <button
        class="menu-stat"
        @click="
          selectCategory('all');
          availabilityFilter = 'all'
        "
      >
        <span>Total items</span>
        <strong>{{ store.totalItems }}</strong>
      </button>

      <button
        class="menu-stat available"
        @click="
          selectCategory('all');
          availabilityFilter = 'available'
        "
      >
        <span>Available</span>
        <strong>{{ availableCount }}</strong>
      </button>

      <button
        class="menu-stat unavailable"
        @click="
          selectCategory('all');
          availabilityFilter = 'unavailable'
        "
      >
        <span>Unavailable</span>
        <strong>{{ unavailableCount }}</strong>
      </button>
    </div>

    <!-- Main workspace -->

    <div class="menu-layout">

      <!-- Categories -->

      <aside
  class="category-panel"
  :class="{
    'mobile-categories-expanded': mobileCategoriesExpanded
  }"
>
       <div class="menu-category-heading">
  <h2>Categories</h2>

  <button
    type="button"
    class="menu-add-category"
    @click="openAddCategory()"
  >
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>

    Add
  </button>
</div>
<button
  type="button"
  class="menu-mobile-category-toggle"
  :aria-expanded="mobileCategoriesExpanded"
  @click="mobileCategoriesExpanded = !mobileCategoriesExpanded"
>
  <span class="menu-mobile-category-label">
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>

    <span>
      {{ selectedCategory === 'all' ? 'All items' : categoryTitle }}
    </span>
  </span>

  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    :class="{ rotated: mobileCategoriesExpanded }"
    aria-hidden="true"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
</button>

<button
  v-if="mainCategories.length > 1"
  
  type="button"
  class="menu-reorder-categories"
  @click="openCategoryReorder()"
>
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M4 6h16M4 12h16M4 18h16" />
    <path d="M8 3v6M16 15v6" />
  </svg>

  Reorder categories
</button>
        <button
          class="category-button"
          :class="{
            active: selectedCategory === 'all'
          }"
          @click="selectCategory('all'); mobileCategoriesExpanded = false"
        >
          All items
          <span>{{ store.totalItems }}</span>
        </button>

       <div
  v-for="category in mainCategories"
  :key="category.id"
  class="menu-category-node"
>
  <div class="menu-category-row">
    <button
      v-if="subcategories(category.id).length"
      type="button"
      class="menu-category-expand"
      :aria-label="
        collapsedCategories.includes(category.id)
          ? 'Expand ' + category.name
          : 'Collapse ' + category.name
      "
      :aria-expanded="
        !collapsedCategories.includes(category.id)
      "
      @click="toggleCategoryExpansion(category.id)"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        :class="{
          rotated:
            !collapsedCategories.includes(category.id)
        }"
        aria-hidden="true"
      >
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>

    <button
      class="category-button"
      :class="{
        active: selectedCategory === category.id
      }"
      @click="selectCategory(category.id); mobileCategoriesExpanded = false"
    >
      <span class="menu-category-name">
        {{ category.name }}
      </span>

      <span>
        {{ categoryCount(category.id) }}
      </span>
    </button>

    <RestaurantMenuItemActions
      :item-name="category.name"
      category-mode
      allow-subcategory
      @edit="openEditCategory(category.id)"
      @add-subcategory="openAddCategory(category.id)"
      @delete="deleteMenuCategory(category.id)"
    />
  </div>

  <div
    v-if="
      subcategories(category.id).length &&
      !collapsedCategories.includes(category.id)
    "
    class="menu-subcategory-list"
  >
    <div
      v-for="child in subcategories(category.id)"
      :key="child.id"
      class="menu-category-row"
    >
      <button
        class="category-button subcategory"
        :class="{
          active: selectedCategory === child.id
        }"
        @click="selectCategory(child.id); mobileCategoriesExpanded = false" 
      >
        <span class="menu-category-name">
          {{ child.name }}
        </span>

        <span>
          {{ categoryCount(child.id) }}
        </span>
      </button>

      <RestaurantMenuItemActions
        :item-name="child.name"
        category-mode
        @edit="openEditCategory(child.id)"
        @delete="deleteMenuCategory(child.id)"
      />
    </div>

    <button
      type="button"
      class="menu-add-subcategory"
      @click="openAddCategory(category.id)"
    >
      + Add subcategory
    </button>
    <button
  v-if="subcategories(category.id).length > 1"
  type="button"
  class="menu-reorder-subcategories"
  @click="openCategoryReorder(category.id)"
>
  Reorder subcategories
</button>
  </div>
</div>
      </aside>

      <!-- Menu items -->

      <!-- Menu items -->

<section class="menu-content">

  <header class="menu-content-header">
    <div>
      <h2>{{ categoryTitle }}</h2>
      <small>{{ filteredItems.length }} items</small>
    </div>

    <div class="menu-header-actions">
        <button
  type="button"
  class="menu-reorder-items menu-preview-button"
  @click="openFullMenuPreview"
>
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path
      d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"
    />
    <circle cx="12" cy="12" r="3" />
  </svg>

  Preview menu
</button>
      <button
        v-if="directCategoryItems.length > 1"
        type="button"
        class="menu-reorder-items"
        @click="openItemReorder"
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
          <path d="M4 6h16M4 12h16M4 18h16" />
          <path d="M8 3v6M16 15v6" />
        </svg>

        Reorder items
      </button>

      <button
        type="button"
        class="menu-primary"
        @click="openAddItem"
      >
        + Add item
      </button>
    </div>
  </header>

        <!-- Search and filters -->

        <div class="menu-toolbar">
          <input
            v-model="search"
            type="search"
            placeholder="Search menu items..."
            aria-label="Search menu items"
          />

          <select
            v-model="availabilityFilter"
            aria-label="Filter availability"
          >
            <option value="all">
              All statuses
            </option>

            <option value="available">
              Available
            </option>

            <option value="unavailable">
              Unavailable
            </option>
          </select>

          <select
            v-model="sortMode"
            aria-label="Sort menu items"
          >
            <option value="custom">
              Default order
            </option>

            <option value="name-asc">
              Name A–Z
            </option>

            <option value="name-desc">
              Name Z–A
            </option>

            <option value="price-asc">
              Price: Low to high
            </option>

            <option value="price-desc">
              Price: High to low
            </option>

            <option value="newest">
              Newest first
            </option>
          </select>

          <div class="view-toggle">
            <button
              :class="{ active: viewMode === 'grid' }"
              :aria-pressed="viewMode === 'grid'"
              @click="viewMode = 'grid'"
            >
              Grid
            </button>

            <button
              :class="{ active: viewMode === 'table' }"
              :aria-pressed="viewMode === 'table'"
              @click="viewMode = 'table'"
            >
              Table
            </button>
          </div>
        </div>

        <!-- Bulk actions -->

        <div class="bulk-toolbar">
  <label>
    <input
      type="checkbox"
      :checked="allSelected"
      @change="toggleAll"
    />

    Select all
  </label>

  <span
    v-if="selectedIds.length"
    class="bulk-selected-count"
  >
    {{ selectedIds.length }} selected
  </span>

  <template v-if="selectedIds.length">
    <button
      type="button"
      class="bulk-make-available"
      @click="bulkAvailability('available')"
    >
      Make available
    </button>

    <button
      type="button"
      class="bulk-make-unavailable"
      :aria-expanded="bulkAction === 'availability'"
      @click="openBulkAvailability"
    >
      Set unavailable
    </button>

    <button
      type="button"
      class="bulk-move-category"
      :aria-expanded="bulkAction === 'move'"
      @click="openBulkMove"
    >
      <svg
        width="15"
        height="15"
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
        <path d="M8 13h8m-3-3 3 3-3 3" />
      </svg>

      Move to category
    </button>

    <button
      type="button"
      @click="clearBulkSelection"
    >
      Clear selection
    </button>
  </template>

  <button
    type="button"
    class="clear-filters"
    @click="clearFilters"
  >
    Clear filters
  </button>
</div>

<!-- Bulk availability panel -->

<div
  v-if="
    selectedIds.length &&
    bulkAction === 'availability'
  "
  class="menu-bulk-panel"
>
  <h3>
    Set availability for
    {{ selectedIds.length }} selected items
  </h3>

  <div class="bulk-availability-options">
    <label>
      <input
        v-model="bulkUnavailableMode"
        type="radio"
        value="today"
      />

      Sold out for today
    </label>

    <label>
      <input
        v-model="bulkUnavailableMode"
        type="radio"
        value="temporary"
      />

      Temporarily unavailable
    </label>

    <label>
      <input
        v-model="bulkUnavailableMode"
        type="radio"
        value="indefinite"
      />

      Unavailable until manually enabled
    </label>
  </div>

  <label
    v-if="bulkUnavailableMode === 'temporary'"
    class="menu-bulk-field"
  >
    <span>Duration</span>

    <select v-model.number="bulkDuration">
      <option :value="15">15 minutes</option>
      <option :value="30">30 minutes</option>
      <option :value="60">1 hour</option>
      <option :value="120">2 hours</option>
      <option :value="240">4 hours</option>
    </select>
  </label>

  <div class="menu-bulk-footer">
    <button
      type="button"
      @click="closeBulkAction"
    >
      Cancel
    </button>

    <button
      type="button"
      class="menu-bulk-primary"
      @click="applyBulkAvailability"
    >
      Apply availability
    </button>
  </div>
</div>

<!-- Bulk move panel -->

<div
  v-if="
    selectedIds.length &&
    bulkAction === 'move'
  "
  class="menu-bulk-panel"
>
  <h3>
    Move {{ selectedIds.length }} selected items
  </h3>

  <label class="menu-bulk-field">
    <span>Destination category</span>

    <select v-model="bulkDestination">
      <option value="" disabled>
        Select a category
      </option>

      <optgroup
        v-for="category in mainCategories"
        :key="category.id"
        :label="category.name"
      >
        <option :value="category.id">
          {{ category.name }}
        </option>

        <option
          v-for="child in subcategories(category.id)"
          :key="child.id"
          :value="child.id"
        >
          {{ category.name }} / {{ child.name }}
        </option>
      </optgroup>
    </select>
  </label>

  <p class="menu-bulk-help">
    Moving items does not change their prices,
    variants, customizations or availability settings.
    The destination category's availability rules
    will apply.
  </p>

  <div class="menu-bulk-footer">
    <button
      type="button"
      @click="closeBulkAction"
    >
      Cancel
    </button>

    <button
      type="button"
      class="menu-bulk-primary"
      :disabled="!bulkDestination"
      @click="applyBulkMove"
    >
      Move items
    </button>
  </div>
</div>

        <!-- Empty state -->

        <div
          v-if="!filteredItems.length"
          class="menu-empty"
        >
          <h3>No menu items found</h3>

          <p>
            Try changing your category or filters.
          </p>
        </div>

        <!-- Grid view -->

        <div
          v-else-if="viewMode === 'grid'"
          class="menu-grid"
        >
          <article
            v-for="item in filteredItems"
            :key="item.id"
            class="menu-item-card"
            :class="{
              selected: selectedIds.includes(item.id)
            }"
          >
            <div class="menu-item-image">
              <img
                v-if="item.image"
                :src="item.image"
                :alt="item.name"
              />

              <div v-else class="image-placeholder">
                No image
              </div>

              <input
                type="checkbox"
                :checked="
                  selectedIds.includes(item.id)
                "
                :aria-label="'Select ' + item.name"
                @change="toggleSelection(item.id)"
              />
            </div>

            <div class="menu-item-body">
              <div class="item-category">
                <span
                  class="food-type"
                  :class="item.foodType"
                >
                  {{ foodTypeLabel(item) }}
                </span>

                <small>
                  {{
                    store.findCategory(
                      item.categoryId
                    )?.name
                  }}
                </small>
              </div>

              <h3>{{ item.name }}</h3>

              <p>{{ item.description }}</p>

              <strong class="item-price">
                {{ priceLabel(item) }}
              </strong>

              <small
                v-if="item.pricingMode === 'variants'"
              >
                {{ item.variants.length }} variants
              </small>

              <div
                v-if="item.tags.length"
                class="item-tags"
              >
                <span
                  v-for="tag in item.tags"
                  :key="tag"
                >
                  {{ tag }}
                </span>
              </div>

              <div class="item-footer">
                <span
                  class="menu-status"
                  :class="{
                    available:
                      store.itemIsAvailable(
                        item,
                        now
                      )
                  }"
                >
                  {{ availabilityLabel(item) }}
                </span>

                <div class="menu-item-action-group">
  <button
    type="button"
    class="menu-edit-button"
    @click="openEditItem(item.id)"
  >
    Edit item
  </button>

  <RestaurantMenuItemActions
    :item-name="item.name"
    @edit="openEditItem(item.id)"
    @duplicate="openDuplicateItem(item.id)"
    @preview="openCustomerPreview(item.id)"
    @delete="deleteMenuItem(item.id)"
  />
</div>

                <button
                  class="menu-switch"
                  role="switch"
                  :aria-checked="
                    store.itemIsEnabled(item, now)
                  "
                  :aria-label="
                    'Change availability of ' +
                    item.name
                  "
                  :class="{
                    on: store.itemIsEnabled(item, now)
                  }"
                  @click="toggleAvailability(item)"
                >
                  <span></span>
                </button>
              </div>
            </div>
          </article>
        </div>

        <!-- Table view -->

        <div
          v-else
          class="menu-table-scroll"
        >
          <table class="menu-table">
            <thead>
              <tr>
                <th>Select</th>
                <th>Item</th>
                <th>Category</th>
                <th>Price</th>
                <th>Status</th>
                <th>Availability</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="item in filteredItems"
                :key="item.id"
              >
                <td>
                  <input
                    type="checkbox"
                    :checked="
                      selectedIds.includes(item.id)
                    "
                    :aria-label="
                      'Select ' + item.name
                    "
                    @change="
                      toggleSelection(item.id)
                    "
                  />
                </td>

                <td>
                  <div class="table-item">
                    <img
                      v-if="item.image"
                      :src="item.image"
                      :alt="item.name"
                    />

                    <div>
                      <strong>{{ item.name }}</strong>

                      <small
                        class="food-type"
                        :class="item.foodType"
                      >
                        {{ foodTypeLabel(item) }}
                      </small>
                    </div>
                  </div>
                </td>

                <td>
                  {{
                    store.findCategory(
                      item.categoryId
                    )?.name
                  }}
                </td>

                <td>{{ priceLabel(item) }}</td>

                <td>
                  <span
                    class="menu-status"
                    :class="{
                      available:
                        store.itemIsAvailable(
                          item,
                          now
                        )
                    }"
                  >
                    {{ availabilityLabel(item) }}
                  </span>
                </td>

                <td>
  <button
    class="menu-switch"
    role="switch"
    :aria-checked="
      store.itemIsEnabled(item, now)
    "
    :aria-label="
      'Change availability of ' +
      item.name
    "
    :class="{
      on: store.itemIsEnabled(item, now)
    }"
    @click="toggleAvailability(item)"
  >
    <span></span>
  </button>
</td>

<!-- NEW: Edit action -->
<td>
  <div class="menu-item-action-group">
    <button
      type="button"
      class="menu-edit-button"
      @click="openEditItem(item.id)"
    >
      Edit
    </button>

    <RestaurantMenuItemActions
      :item-name="item.name"
      @edit="openEditItem(item.id)"
      @duplicate="openDuplicateItem(item.id)"
      @preview="openCustomerPreview(item.id)"
      @delete="deleteMenuItem(item.id)"
    />
  </div>
</td>
</tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
    <RestaurantMenuPreview
  v-if="fullMenuPreviewOpen"
  :now="now"
  :restaurant-name="restaurantPreviewName"
  :restaurant-open="restaurantPreviewOpen"
  :hidden="previewItem !== null"
  @preview="openCustomerPreview"
  @close="closeFullMenuPreview"
/>
    <RestaurantMenuCustomerPreview
  v-if="previewItem"
  :key="previewItem.id"
  :item="previewItem"
  :category-name="
    store.findCategory(previewItem.categoryId)?.name ?? ''
  "
  :menu-available="
    store.itemIsAvailable(previewItem, now)
  "
  :orderable="
    store.itemIsOrderable(previewItem, now)
  "
  :back-to-menu="fullMenuPreviewOpen"
  @close="previewItemId = null"
/>
    <RestaurantMenuReorderDialog
  v-if="itemReorder"
  title="Reorder menu items"
  :description="
    itemReorder.categoryName +
    ' — Drag the handles or use the arrows to reorder all directly assigned items.'
  "
  :entries="itemReorder.entries"
  :error="itemReorderError"
  @save="saveItemOrder"
  @close="itemReorder = null"
/>
    <RestaurantMenuReorderDialog
  v-if="categoryReorder"
  :title="categoryReorder.title"
  description="Drag using the handle or use the arrows to change the display order."
  :entries="categoryReorder.entries"
  :error="categoryReorderError"
  @save="saveCategoryOrder"
  @close="categoryReorder = null"
/>
    <RestaurantMenuCategoryEditor
  v-if="categoryEditor"
  :key="categoryEditor.id"
  :category="categoryEditor"
  :is-new="categoryEditorIsNew"
  :parent-name="
    categoryEditor.parentId
      ? store.findCategory(categoryEditor.parentId)?.name
      : undefined
  "
  :error="categoryEditorError"
  @save="saveEditorCategory"
  @close="categoryEditor = null"
/>
    <RestaurantMenuItemEditor
  v-if="editorItem"
  :key="editorItem.id"
  :item="editorItem"
  :categories="store.categories"
  :is-new="editorIsNew"
  :error="editorError"
  @save="saveEditorItem"
  @close="editorItem = null"
/>
  </section>
</template>

<style
  scoped
  src="./restaurant-menu.css"
></style>