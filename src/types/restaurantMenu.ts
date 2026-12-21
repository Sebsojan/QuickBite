// Food classification

export type FoodType =
  | 'veg'
  | 'non-veg'
  | 'egg'

// Availability

export type AvailabilityMode =
  | 'available'
  | 'today'
  | 'temporary'
  | 'indefinite'

export interface MenuAvailability {
  mode: AvailabilityMode
  unavailableUntil?: number
}

// Weekly category schedules

export type WeekDay =
  | 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface MenuSchedule {
  days: WeekDay[]
  startTime: string
  endTime: string
}

// Categories and subcategories

export interface MenuCategory {
  id: string
  name: string
  description?: string
  parentId: string | null
  sortOrder: number
  enabled: boolean
  schedules: MenuSchedule[]
}

// Item sizes and portions

export interface MenuVariant {
  id: string
  name: string
  price: number
  available: boolean
  sortOrder: number
}

// Customization options

export interface MenuModifierOption {
  id: string
  name: string
  price: number
  available: boolean
  sortOrder: number
}

// Customization groups

export interface MenuModifierGroup {
  id: string
  name: string
  minSelections: number
  maxSelections: number
  options: MenuModifierOption[]
  sortOrder: number
}

// Pricing mode

export type PricingMode =
  | 'single'
  | 'variants'

// Menu tags

export const menuTags = [
  'Bestseller',
  "Chef's special",
  'New',
  'Spicy',
  'Gluten-free',
  'Vegan',
] as const

export type MenuTag =
  typeof menuTags[number]

// Allergen information

export const menuAllergens = [
  'Milk',
  'Eggs',
  'Peanuts',
  'Tree nuts',
  'Wheat',
  'Soy',
  'Fish',
  'Shellfish',
  'Sesame',
] as const

export type MenuAllergen =
  typeof menuAllergens[number]

// Main menu item

export interface MenuItem {
  id: string
  categoryId: string

  name: string
  description: string
  image: string

  foodType: FoodType

  pricingMode: PricingMode
  price: number | null

  variants: MenuVariant[]
  modifierGroups: MenuModifierGroup[]

  availability: MenuAvailability

  tags: MenuTag[]
  allergens: MenuAllergen[]

  sortOrder: number

  createdAt: number
  updatedAt: number
}

// Restaurant-specific menu data

export interface RestaurantMenu {
  categories: MenuCategory[]
  items: MenuItem[]
}

// Menu display preferences

export type MenuViewMode =
  | 'grid'
  | 'table'

export type MenuSortMode =
  | 'custom'
  | 'name-asc'
  | 'name-desc'
  | 'price-asc'
  | 'price-desc'
  | 'newest'

export type MenuAvailabilityFilter =
  | 'all'
  | 'available'
  | 'unavailable'