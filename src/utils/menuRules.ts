import type {
  MenuItem,
  MenuCategory,
  MenuSchedule,
  MenuAvailability,
  AvailabilityMode,
  WeekDay,
} from '../types/restaurantMenu'

import type {
  RestaurantProfile,
} from '../stores/restaurantSession'

// Price validation

function validPrice(
  price: number,
  allowZero = false,
) {
  return (
    Number.isFinite(price) &&
    (allowZero ? price >= 0 : price > 0) &&
    Math.abs(
      price * 100 - Math.round(price * 100),
    ) < 0.000001
  )
}

// Validate menu item

export function validateMenuItem(
  item: MenuItem,
): string | null {
  if (!item.name.trim()) {
    return 'Item name is required.'
  }

  if (!item.categoryId) {
    return 'Select a category.'
  }

  // Single price

  if (item.pricingMode === 'single') {
    if (
      item.price === null ||
      !validPrice(item.price)
    ) {
      return 'Enter a valid item price.'
    }
  }

  // Multiple variants

  if (item.pricingMode === 'variants') {
    if (!item.variants.length) {
      return 'Add at least one variant.'
    }

    const names = new Set<string>()

    for (const variant of item.variants) {
      const name =
        variant.name.trim().toLowerCase()

      if (!name) {
        return 'Variant name is required.'
      }

      if (names.has(name)) {
        return 'Variant names must be unique.'
      }

      if (!validPrice(variant.price)) {
        return 'Enter a valid variant price.'
      }

      names.add(name)
    }
  }

  // Customization groups

  const groupNames = new Set<string>()

  for (const group of item.modifierGroups) {
    const groupName =
      group.name.trim().toLowerCase()

    if (!groupName) {
      return 'Customization group name is required.'
    }

    if (groupNames.has(groupName)) {
      return 'Customization group names must be unique.'
    }

    groupNames.add(groupName)

    if (!group.options.length) {
      return `Add options to ${group.name}.`
    }

    if (
      !Number.isInteger(group.minSelections) ||
      !Number.isInteger(group.maxSelections) ||
      group.minSelections < 0 ||
      group.maxSelections < 1 ||
      group.maxSelections < group.minSelections ||
      group.maxSelections > group.options.length
    ) {
      return `Invalid selection rules for ${group.name}.`
    }

    const optionNames = new Set<string>()

    for (const option of group.options) {
      const name =
        option.name.trim().toLowerCase()

      if (!name) {
        return 'Customization option name is required.'
      }

      if (optionNames.has(name)) {
        return `Duplicate option in ${group.name}.`
      }

      if (!validPrice(option.price, true)) {
        return 'Enter a valid add-on price.'
      }

      optionNames.add(name)
    }
  }

  return null
}

// Schedule validation

function validTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(
    value,
  )
}

export function validateCategory(
  category: MenuCategory,
): string | null {
  if (!category.name.trim()) {
    return 'Category name is required.'
  }

  for (const schedule of category.schedules) {
    if (!schedule.days.length) {
      return 'Select at least one working day.'
    }

    if (
      !schedule.days.every(
        day =>
          Number.isInteger(day) &&
          day >= 0 &&
          day <= 6,
      )
    ) {
      return 'Invalid schedule day.'
    }

    if (
      !validTime(schedule.startTime) ||
      !validTime(schedule.endTime)
    ) {
      return 'Enter valid opening and closing times.'
    }

    if (
      schedule.startTime === schedule.endTime
    ) {
      return 'Start and end times must be different.'
    }
  }

  return null
}

// Availability calculation

export function createAvailability(
  mode: AvailabilityMode,
  durationMinutes = 60,
  now = Date.now(),
): MenuAvailability {
  if (mode === 'today') {
    const end = new Date(now)

    end.setHours(24, 0, 0, 0)

    return {
      mode,
      unavailableUntil: end.getTime(),
    }
  }

  if (mode === 'temporary') {
    if (
      !Number.isFinite(durationMinutes) ||
      durationMinutes <= 0
    ) {
      throw new Error(
        'Select a valid unavailable duration.',
      )
    }

    return {
      mode,
      unavailableUntil:
        now + durationMinutes * 60_000,
    }
  }

  return { mode }
}

export function isManuallyAvailable(
  availability: MenuAvailability,
  now = Date.now(),
) {
  if (availability.mode === 'available') {
    return true
  }

  if (availability.mode === 'indefinite') {
    return false
  }

  return (
    availability.unavailableUntil !==
      undefined &&
    now >= availability.unavailableUntil
  )
}

// Schedule checking

function timeToMinutes(value: string) {
  const parts = value.split(':')

  return (
    Number(parts[0]) * 60 +
    Number(parts[1])
  )
}

export function isScheduleActive(
  schedule: MenuSchedule,
  now = Date.now(),
) {
  if (
    !validTime(schedule.startTime) ||
    !validTime(schedule.endTime)
  ) {
    return false
  }

  const date = new Date(now)

  const day = date.getDay() as WeekDay

  const previousDay =
    ((day + 6) % 7) as WeekDay

  const currentMinutes =
    date.getHours() * 60 +
    date.getMinutes()

  const start =
    timeToMinutes(schedule.startTime)

  const end =
    timeToMinutes(schedule.endTime)

  if (start === end) return false

  // Normal schedule

  if (start < end) {
    return (
      schedule.days.includes(day) &&
      currentMinutes >= start &&
      currentMinutes < end
    )
  }

  // Overnight schedule

  return (
    (
      schedule.days.includes(day) &&
      currentMinutes >= start
    ) ||
    (
      schedule.days.includes(previousDay) &&
      currentMinutes < end
    )
  )
}

// Category availability

export function isCategoryAvailable(
  categoryId: string,
  categories: MenuCategory[],
  now = Date.now(),
) {
  const visited = new Set<string>()

  let currentId: string | null = categoryId

  while (currentId) {
    if (visited.has(currentId)) {
      return false
    }

    visited.add(currentId)

    const category =
      categories.find(c => c.id === currentId)

    if (!category || !category.enabled) {
      return false
    }

    if (
      category.schedules.length &&
      !category.schedules.some(
        schedule =>
          isScheduleActive(schedule, now),
      )
    ) {
      return false
    }

    currentId = category.parentId
  }

  return true
}

// Item availability

export function isMenuItemAvailable(
  item: MenuItem,
  categories: MenuCategory[],
  now = Date.now(),
) {
  if (
    !isManuallyAvailable(
      item.availability,
      now,
    )
  ) {
    return false
  }

  if (
    !isCategoryAvailable(
      item.categoryId,
      categories,
      now,
    )
  ) {
    return false
  }

  if (
    item.pricingMode === 'variants' &&
    !item.variants.some(v => v.available)
  ) {
    return false
  }

  // Required customizations must be selectable

  for (const group of item.modifierGroups) {
    const availableOptions =
      group.options.filter(
        option => option.available,
      ).length

    if (
      availableOptions < group.minSelections
    ) {
      return false
    }
  }

  return true
}

// Restaurant operating hours

export function isRestaurantWithinHours(
  profile: RestaurantProfile,
  now = Date.now(),
) {
  const weekdays = [
    'Sun',
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
  ]

  const days = weekdays
    .map((day, index) => ({
      day,
      index,
    }))
    .filter(entry =>
      profile.workingDays.includes(entry.day),
    )
    .map(entry => entry.index as WeekDay)

  return isScheduleActive(
    {
      days,
      startTime: profile.opensAt,
      endTime: profile.closesAt,
    },
    now,
  )
}