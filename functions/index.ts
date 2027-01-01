import { app } from '@azure/functions'
import { demoRoutes, health, localEnabled } from './shared/routes'

const routes = [health]
if (localEnabled(process.env)) routes.push(...demoRoutes())
for (const { name, method, route, handler } of routes) {
  app.http(name, { methods: [method], route, authLevel: 'function', handler })
}
