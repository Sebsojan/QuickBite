// Local preview only. Test records survive restarts. Sign-in codes and sessions do not.
import { openPreview } from './preview-store.mjs'
import { fileURLToPath } from 'node:url'
import { once } from 'node:events'
import vue from '@vitejs/plugin-vue'
import { createServer } from 'vite'
import { ensure } from './core.mjs'
import { server } from './http.mjs'

const host = '127.0.0.1'
const root = fileURLToPath(new URL('../', import.meta.url))
let app
const api = server(
  {
    request(...args) {
      ensure(app, 'Starting the local preview.', 503)
      return app.request(...args)
    },
  },
  false,
  true,
)
api.listen(0, host)
await once(api, 'listening')
const ui = await createServer({
  root,
  configFile: false,
  envDir: false,
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  define: { 'import.meta.env.VITE_QB_RIDER_PREVIEW': JSON.stringify('yes') },
  server: {
    host,
    port: 5174,
    strictPort: true,
    cors: false,
    proxy: {
      '/api/dispatch': { target: 'http://' + host + ':' + api.address().port, changeOrigin: false },
    },
  },
})
try {
  // Acquire the preview port before touching the saved state.
  await ui.listen()
  app = openPreview(async (email, code, role) => {
    console.log('\n[Local preview]', role, email, 'verification code', code, '(5 minutes)\n')
  })
  console.log('\nQuickBite local review · fictional data only')
  console.log('Login     http://127.0.0.1:5174/rider/login       rider@example.test')
  console.log('Register  http://127.0.0.1:5174/rider/register    new riders only')
  console.log('Admin     http://127.0.0.1:5174/admin/login       admin@example.test')
  console.log('Test Aadhaar 0000 0000 1234 · Use fictional test images in Documents.')
  console.log(
    'Codes appear here. Email and bank transfers are disabled. Approvals are saved locally. Sign in again after a restart.\n',
  )
} catch (e) {
  await ui.close()
  api.close()
  app?.close()
  throw e
}
