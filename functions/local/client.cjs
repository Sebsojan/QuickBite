const { HttpRequest } = require('@azure/functions')
const { health, demoRoutes } = require('../dist/shared/routes.js')
const root = 'http://127.0.0.1:7071/api/v1/'

// The same requests can run in memory or against the local Azure Functions host.
function buildClient(useHost = false) {
  const routes = useHost ? [] : [health, ...demoRoutes()]
  return async function call(method, path, actor, data, key) {
    const headers = { 'content-type': 'application/json' }
    if (actor) headers['x-demo-actor'] = actor
    if (key) headers['idempotency-key'] = key
    const body = data === undefined ? undefined : JSON.stringify(data)
    if (useHost) {
      const response = await fetch(root + path, {
        method, headers, body, redirect: 'error', signal: AbortSignal.timeout(12000)
      })
      const raw = await response.text()
      try { return { status: response.status, data: JSON.parse(raw) } }
      catch { throw new Error(method + ' ' + path + ' returned HTTP ' + response.status + '. Check local.settings.json and restart func.') }
    }
    const parts = path.split('/')
    const id = parts.at(-1)
    const template = parts.slice(0, -1).concat('{id}').join('/')
    const endpoint = routes.find(r => r.method === method &&
      (r.route === 'v1/' + path || r.route === 'v1/' + template))
    if (!endpoint) throw new Error('Unknown local route ' + method + ' ' + path)
    const request = new HttpRequest({
      url: root + path, method, headers, params: { id }, body: body && { string: body }
    })
    const result = await endpoint.handler(request)
    return { status: result.status, data: structuredClone(result.jsonBody) }
  }
}
module.exports = { buildClient }
