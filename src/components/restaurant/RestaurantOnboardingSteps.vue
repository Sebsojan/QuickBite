
<script setup lang="ts">
defineProps<{
  step: number
}>()

const steps = [
  { label: 'Account', icon: 'M20 21v-2a7 7 0 0 0-14 0v2 M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8' },
  { label: 'Restaurant details', icon: 'M4 3v7a3 3 0 0 0 6 0V3 M7 3v18 M19 3v18 M19 3c-4 2-4 7-4 9h4' },
  { label: 'Documents', icon: 'M5 3h9l5 5v13H5z M14 3v6h5' },
  { label: 'Admin approval', icon: 'M9 4H5v17h14V4h-4 M9 2h6v5H9z M8 13l3 3 5-6' },
  { label: 'Dashboard', icon: 'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4' },
]
</script>

<template>
  <nav class="onboarding-progress" aria-label="Onboarding progress">
    <ol>
      <li
        v-for="(item, index) in steps"
        :key="item.label"
        :class="{
          completed: index + 1 < step,
          active: index + 1 === step,
          upcoming: index + 1 > step,
          'next-active': index + 2 === step
        }"
        :aria-current="index + 1 === step ? 'step' : undefined"
      >
        <div class="step-icon">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path
              :d="index + 1 < step
                ? 'M5 12l4 4L19 6'
                : item.icon"
            />
          </svg>
        </div>

        <span class="step-label">{{ item.label }}</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.onboarding-progress {
  width: 100%;
  padding: 28px 0;
  font-family: Inter, system-ui, sans-serif;
}

ol {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
}

li:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 26px;
  left: 50%;
  width: 100%;
  height: 2px;
  background: #555;
}

.step-icon {
  display: grid;
  place-items: center;
  position: relative;
  z-index: 1;
  width: 54px;
  height: 54px;
  border: 1px solid #666;
  border-radius: 50%;
  background: #222;
  color: #bbb;
}

.step-label {
  padding: 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: #aaa;
}

.completed .step-icon {
  background: #173e24;
  border-color: #4bd36b;
  color: #baf7c8;
}

.completed:not(:last-child)::after {
  background: #4bd36b;
}

.active .step-icon {
  background: #e4003c;
  color: white;
  border-color: #e4003c;
  box-shadow: 0 0 0 4px #e4003c30;
}

.next-active:not(:last-child)::after {
  background: #e4003c;
}

.completed .step-label,
.active .step-label {
  color: #f5f5f5;
}

@media (max-width: 600px) {
  .onboarding-progress {
    padding: 22px 0;
  }

  .step-icon {
    width: 36px;
    height: 36px;
  }

  .step-icon svg {
    width: 18px;
    height: 18px;
  }

  li:not(:last-child)::after {
    top: 18px;
  }

  .step-label {
    font-size: 10px;
    line-height: 1.3;
  }
}
</style>
