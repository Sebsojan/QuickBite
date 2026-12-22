<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useOrdersStore } from '../../stores/orders'
import { useAuthStore } from '../../stores/auth'

const orders = useOrdersStore()
const auth = useAuthStore()

const notification = ref<{
  id: string
  status: string
} | null>(null)

let timer: number | undefined

function dismiss() {
  notification.value = null

  if (timer !== undefined) {
    window.clearTimeout(timer)
  }
}

watch(
  () => ({
    customerId: auth.currentUser?.id,
    statuses: orders.orders.map((order) => ({
      id: order.id,
      status: order.status,
    })),
  }),
  (current, previous) => {
    if (current.customerId !== previous.customerId) {
      dismiss()
      return
    }

    const changedOrder = current.statuses.find((order) => {
      const previousOrder = previous.statuses.find(
        (item) => item.id === order.id,
      )

      return previousOrder &&
        previousOrder.status !== order.status
    })

    if (!changedOrder) return

    dismiss()

    notification.value = changedOrder

    timer = window.setTimeout(dismiss, 5000)
  },
)

onUnmounted(dismiss)
</script>

<template>
  <Transition name="notification">
    <aside
      v-if="notification"
      class="order-notification"
      role="status"
    >
      <div class="notification-header">
        <strong>Order update</strong>

        <button
          aria-label="Dismiss notification"
          @click="dismiss"
        >
          ×
        </button>
      </div>

      <p>
        Your order status is now
        <strong>{{ notification.status }}</strong>.
      </p>

      <RouterLink
        :to="{
          name: 'customer-order-tracking',
          params: { id: notification.id },
        }"
        @click="dismiss"
      >
        View order →
      </RouterLink>
    </aside>
  </Transition>
</template>

<style scoped>
.order-notification {
  position: fixed;
  top: 95px;
  right: 24px;
  width: 340px;
  max-width: calc(100vw - 32px);
  box-sizing: border-box;
  background: white;
  border: 1px solid #e7e7e7;
  border-left: 4px solid #c90035;
  border-radius: 12px;
  padding: 18px;
  box-shadow: 0 10px 35px #00000018;
  z-index: 500;
}

.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.notification-header button {
  border: 0;
  background: transparent;
  color: #777;
  font-size: 22px;
  cursor: pointer;
}

.order-notification p {
  color: #555;
  font-size: 14px;
  line-height: 1.5;
}

.order-notification a {
  color: #c90035;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}

.notification-enter-active,
.notification-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}

.notification-enter-from,
.notification-leave-to {
  opacity: 0;
  transform: translateY(-12px);
}

@media (max-width: 600px) {
  .order-notification {
    left: 16px;
    right: 16px;
    width: auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .notification-enter-active,
  .notification-leave-active {
    transition: none;
  }
}
</style>