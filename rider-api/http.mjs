import { createServer } from 'node:http'
import { ensure } from './core.mjs'

export function server(app, secure = false, localPreview = false) {
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    try {
      const match = /^\/api\/dispatch\/(admin|rider|customer)\/([a-z]+)$/.exec(req.url)
      ensure(match && req.method === 'POST', 'Unknown route.', 404)
      ensure(
        req.headers['x-quickbite'] === '1' &&
          req.headers['content-type'] === 'application/json' &&
          (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin'),
        'Use the QuickBite app.',
        403,
      )
      const [, role, action] = match
      const limit = role === 'rider' && action === 'register' ? 14100000 : 65536
      ensure(Number(req.headers['content-length'] || 0) <= limit, 'Request too large.', 413)
      let size = 0
      const parts = []
      for await (const chunk of req) {
        size += chunk.length
        ensure(size <= limit, 'Request too large.', 413)
        parts.push(chunk)
      }
      let data
      try {
        data = JSON.parse(Buffer.concat(parts).toString('utf8'))
      } catch {
        ensure(false)
      }
      const name = (secure ? '__Host-' : '') + (localPreview ? 'qb_preview_' : 'qb_') + role
      const token =
        (req.headers.cookie || '')
          .split(';')
          .map((x) => x.trim())
          .find((x) => x.startsWith(name + '='))
          ?.slice(name.length + 1) || ''
      const result = await app.request(role + '/' + action, data, token, req.socket.remoteAddress)
      if (result.token || action === 'logout') {
        res.setHeader(
          'Set-Cookie',
          name +
            '=' +
            (result.token || '') +
            '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
            (result.token ? 43200 : 0) +
            (secure ? '; Secure' : ''),
        )
        delete result.token
      }
      res.end(JSON.stringify(result))
    } catch (e) {
      res.statusCode = Number.isInteger(e.status) ? e.status : 500
      res.end(
        JSON.stringify({ error: e.status ? e.message : 'Delivery service error. Please try again.' }),
      )
    }
  })
}
