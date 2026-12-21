import { shallowRef } from 'vue'

export type NotificationType =
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
  | 'printing'

export interface NotificationOptions {
  type: NotificationType
  title: string
  message?: string
  duration?: number
  action?: {
    label: string
    run: () => void
  }
}

export interface AppNotification
  extends NotificationOptions {
  id: number
  duration: number
}

export const notifications =
  shallowRef<AppNotification[]>([])

let nextId = 0

const printingTimers = new Map<number, number>()

export function dismissNotification(id: number) {
  const timer = printingTimers.get(id)

  if (timer !== undefined) {
    window.clearTimeout(timer)
    printingTimers.delete(id)
  }

  notifications.value = notifications.value.filter(
    (notification) => notification.id !== id,
  )
}

export function clearNotifications() {
  for (const notification of notifications.value) {
    dismissNotification(notification.id)
  }
}

export function showNotification(
  options: NotificationOptions,
) {
  const notification: AppNotification = {
    ...options,
    id: ++nextId,
    duration: options.duration ??
      (options.action ? 8000 : 4500),
  }

  if (notifications.value.length >= 4) {
  const oldest =
    notifications.value[notifications.value.length - 1]

  if (oldest) {
    dismissNotification(oldest.id)
  }
}

  notifications.value = [
    notification,
    ...notifications.value,
  ]

  return notification.id
}

export function showKitchenNotification(
  orderId: number,
  viewTicket?: () => void,
) {
  const id = showNotification({
    type: 'printing',
    title: `Order #QB${orderId} accepted`,
    message: 'Printing kitchen ticket (demo)...',
  })

  const timer = window.setTimeout(() => {
    printingTimers.delete(id)

    notifications.value = notifications.value.map(
      (notification) =>
        notification.id === id
          ? {
              ...notification,
              type: 'success',
              message:
                'Kitchen ticket generated. Order moved to Preparing.',
              duration: 8000,
              action: viewTicket
                ? {
                    label: 'View KOT',
                    run: viewTicket,
                  }
                : undefined,
            }
          : notification,
    )
  }, 1200)

  printingTimers.set(id, timer)
}