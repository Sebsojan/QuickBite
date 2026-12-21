
<script setup lang="ts">
import {
  notifications,
  dismissNotification,
} from '../../utils/notifications'

import type {
  AppNotification,
} from '../../utils/notifications'

function runAction(notification: AppNotification) {
  notification.action?.run()
  dismissNotification(notification.id)
}
</script>

<template>
  <Teleport to="body">
    <TransitionGroup
      name="notification"
      tag="div"
      class="qb-notifications"
      aria-label="Notifications"
    >
      <article
        v-for="notification in notifications"
        :key="notification.id"
        class="qb-notification"
        :class="notification.type"
      >
        <div class="notification-content">
          <div class="notification-icon">
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <template v-if="notification.type === 'success'">
                <circle cx="12" cy="12" r="9" />
                <path d="m8 12 3 3 5-6" />
              </template>

              <template v-else-if="notification.type === 'error'">
                <circle cx="12" cy="12" r="9" />
                <path d="m9 9 6 6m0-6-6 6" />
              </template>

              <template v-else-if="notification.type === 'warning'">
                <path d="M10.3 4.7 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.7a2 2 0 0 0-3.4 0Z" />
                <path d="M12 9v4m0 4h.01" />
              </template>

              <template v-else-if="notification.type === 'printing'">
                <path d="M6 8V3h12v5" />
                <rect x="2" y="8" width="20" height="10" rx="3" />
                <path d="M6 14h12v8H6z" />
                <path d="M17 11h2" />
              </template>

              <template v-else>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5m0-8h.01" />
              </template>
            </svg>
          </div>

          <div class="notification-copy">
            <div
              :role="notification.type === 'error'
                ? 'alert'
                : 'status'"
            >
              <h3>{{ notification.title }}</h3>

              <p v-if="notification.message">
                {{ notification.message }}
              </p>
            </div>

            <div
              v-if="notification.type === 'printing'"
              class="printing-status"
            >
              <span class="printing-spinner"></span>
              Generating KOT
            </div>

            <button
              v-if="notification.action"
              type="button"
              class="notification-action"
              @click="runAction(notification)"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                aria-hidden="true"
              >
                <path d="M5 3h14v18l-4-2-3 2-3-2-4 2V3Z" />
                <path d="M8 7h8M8 11h8M8 15h5" />
              </svg>

              {{ notification.action.label }}

              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>

          <button
            type="button"
            class="notification-close"
            aria-label="Dismiss notification"
            @click="dismissNotification(notification.id)"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div
          v-if="notification.type === 'printing'"
          class="notification-track printing-track"
        >
          <span></span>
        </div>

        <div v-else class="notification-track">
          <span
            class="notification-progress"
            :style="{
              animationDuration:
                `${notification.duration}ms`,
            }"
            @animationend="
              dismissNotification(notification.id)
            "
          ></span>
        </div>
      </article>
    </TransitionGroup>
  </Teleport>
</template>

<style scoped>
.qb-notifications {
  position: fixed;
  top: 92px;
  right: 24px;
  width: 380px;
  max-width: calc(100vw - 32px);
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 9999;
  pointer-events: none;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
line-height: 1.45;
}

.qb-notification {
  --accent: #91b8ed;
  --icon-bg: #25354b;

  position: relative;
  overflow: hidden;
  color: #f5f5f5;
  background: #1b1b1b;
  border: 1px solid #3b3b3b;
  border-radius: 12px;
  box-shadow: 0 10px 32px #0005;
  pointer-events: auto;
}

.qb-notification.success {
  --accent: #81ca95;
  --icon-bg: #223b2a;
}

.qb-notification.error {
  --accent: #f07890;
  --icon-bg: #42212b;
}

.qb-notification.warning,
.qb-notification.printing {
  --accent: #edc36f;
  --icon-bg: #403523;
}

.notification-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
}

.notification-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  border-radius: 11px;
  background: var(--icon-bg);
  color: var(--accent);
}

.notification-copy {
  flex: 1;
  min-width: 0;
}

.notification-copy h3 {
  margin: 0 0 5px;
  font-size: 15px;
  font-weight: 650;
  line-height: 1.4;
}

.notification-copy p {
  margin: 0;
  color: #b8b8b8;
  font-size: 13px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.notification-close {
  display: grid;
  place-items: center;
  width: 25px;
  height: 25px;
  flex-shrink: 0;
  padding: 0;
  border: 0;
  border-radius: 6px;
  color: #999;
  background: transparent;
  cursor: pointer;
}

.notification-close:hover {
  color: white;
  background: #333;
}

.notification-action {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 12px;
  width: 100%;
  min-height: 36px;
  color: #f5f5f5;
  background: #292929;
  border: 1px solid #424242;
  border-radius: 7px;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.notification-action:hover {
  background: #383838;
}

.notification-action:focus-visible,
.notification-close:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.notification-track {
  height: 3px;
  background: #303030;
  overflow: hidden;
}

.notification-progress {
  display: block;
  height: 100%;
  width: 100%;
  background: var(--accent);
  transform-origin: left;
  animation-name: notification-countdown;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}

.qb-notification:hover .notification-progress,
.qb-notification:focus-within .notification-progress {
  animation-play-state: paused;
}

.printing-track span {
  display: block;
  height: 100%;
  width: 35%;
  background: var(--accent);
  animation: printing-progress 1s ease-in-out infinite;
}

.printing-status {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 9px;
  color: var(--accent);
  font-size: 11px;
}

.printing-spinner {
  width: 12px;
  height: 12px;
  border: 2px solid #edc36440;
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: notification-spin 0.7s linear infinite;
}

.notification-enter-active,
.notification-leave-active,
.notification-move {
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}

.notification-enter-from,
.notification-leave-to {
  opacity: 0;
  transform: translateX(25px);
}

@keyframes notification-countdown {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}

@keyframes notification-spin {
  to { transform: rotate(360deg); }
}

@keyframes printing-progress {
  from { transform: translateX(-100%); }
  to { transform: translateX(300%); }
}

@media (max-width: 640px) {
  .qb-notifications {
    top: 16px;
    left: 12px;
    right: 12px;
    width: auto;
    max-width: none;
  }

  .notification-content {
    padding: 13px;
    gap: 10px;
  }

  .notification-icon {
    width: 37px;
    height: 37px;
  }

  .notification-close {
    width: 32px;
    height: 32px;
  }

  .notification-enter-from,
  .notification-leave-to {
    transform: translateY(-15px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .notification-enter-active,
  .notification-leave-active,
  .notification-move {
    transition: none;
  }

  .printing-spinner,
  .printing-track span {
    animation: none;
  }
}
</style>
