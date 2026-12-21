import { describe, expect, it } from 'vitest'
import { createApp, nextTick } from 'vue'
import { createPinia } from 'pinia'

import {
  createRouter,
  createMemoryHistory,
} from 'vue-router'

import App from '../src/App.vue'

describe('QuickBite application foundation', () => {
  it('mounts the root application with Pinia and Vue Router', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/',
          name: 'test-home',
          component: {
            template: '<div>Test route</div>',
          },
        },
      ],
    })

    await router.push('/')
    await router.isReady()

    const container = document.createElement('div')
    document.body.appendChild(container)

    const app = createApp(App)

    app.use(createPinia())
    app.use(router)

    let mounted = false

    try {
      app.mount(container)
      mounted = true

      await nextTick()

      expect(container.innerHTML.trim().length)
        .toBeGreaterThan(0)

      expect(router.currentRoute.value.path)
        .toBe('/')

      expect(container.hasAttribute('data-v-app'))
        .toBe(true)
    } finally {
      if (mounted) {
        app.unmount()
      }

      container.remove()
    }
  })
})
