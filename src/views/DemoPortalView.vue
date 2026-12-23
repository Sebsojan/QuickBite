<script setup lang="ts">
import { RouterLink } from 'vue-router'
import QuickBiteLogo from '../components/common/QuickBiteLogo.vue'

const modules = [
  {
    name: 'Customer',
    description: 'Discover restaurants, explore menus and order your favourite food.',
    route: '/',
    action: 'Order food',
    theme: 'customer',
  },
  {
    name: 'Restaurant',
    description: 'Manage your restaurant, menu items and incoming orders.',
    route: '/restaurant',
    action: 'Manage restaurant',
    theme: 'restaurant',
  },
  {
    name: 'Rider',
    description: 'Accept delivery assignments and manage active deliveries.',
    route: '/rider/login',
    action: 'Manage deliveries',
    theme: 'rider',
  },
  {
    name: 'Admin',
    description: 'Oversee platform operations, users and restaurant approvals.',
    route: '/admin',
    action: 'Open administration',
    theme: 'admin',
  },
]
</script>

<template>
  <main class="demo-page">
    <header class="demo-header">
      <QuickBiteLogo />
    </header>

    <section class="demo-content">
      <div class="intro">
        <h1>Welcome to <span>QuickBite.</span></h1>
        <p>
          One platform. Four experiences.
          Choose how you want to continue.
        </p>
      </div>

      <div class="module-grid">
        <RouterLink
          v-for="module in modules"
          :key="module.name"
          :to="module.route"
          class="module-card"
          :class="module.theme"
        >
          <div class="module-content">
            <h2>{{ module.name }}</h2>
            <p>{{ module.description }}</p>
          </div>

          <div class="module-action">
            {{ module.action }}
            <span aria-hidden="true">→</span>
          </div>
        </RouterLink>
      </div>
    </section>

    <footer class="demo-footer">
      QuickBite · Food Ordering & Delivery Platform
    </footer>
  </main>
</template>

<style scoped>
.demo-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: #fffaf6;
  color: #202020;
  font-family: Arial, sans-serif;
}

.demo-header {
  width: min(1120px, 100%);
  box-sizing: border-box;
  margin: 0 auto;
  padding: 24px 32px;
}

.demo-content {
  width: min(1000px, 100%);
  box-sizing: border-box;
  margin: auto;
  padding: 40px 24px;
}

.intro {
  text-align: center;
  margin-bottom: 48px;
}

.intro h1 {
  font-size: clamp(34px, 5vw, 58px);
  letter-spacing: -2px;
  margin: 0 0 16px;
}

.intro h1 span {
  color: #ea580c;
}

.intro p {
  color: #666;
  font-size: 17px;
  line-height: 1.7;
}

.module-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.module-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 190px;
  padding: 28px;
  border: 1px solid #e8e3df;
  border-radius: 22px;
  background: white;
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s, box-shadow 0.2s;
}

.module-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 16px 38px #0000000d;
}

.module-card:focus-visible {
  outline: 3px solid #ea580c;
  outline-offset: 4px;
}

.module-card h2 {
  font-size: 26px;
  margin: 0 0 12px;
}

.module-card p {
  color: #666;
  line-height: 1.7;
  margin: 0;
}

.module-action {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 24px;
  padding: 14px 18px;
  border-radius: 12px;
  font-weight: 600;
  background: #fff1e7;
  color: #c2410c;
}

.restaurant .module-action {
  background: #ecfdf5;
  color: #047857;
}

.rider .module-action {
  background: #eff6ff;
  color: #1d4ed8;
}

.admin .module-action {
  background: #f3f0ff;
  color: #6d28d9;
}

.demo-footer {
  text-align: center;
  color: #666;
  padding: 24px;
  font-size: 13px;
}

@media (max-width: 640px) {
  .module-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .module-card {
    min-height: 150px;
    padding: 22px;
  }

  .intro {
    margin-bottom: 28px;
  }

  .demo-content {
    padding: 24px 16px;
  }
}
</style>