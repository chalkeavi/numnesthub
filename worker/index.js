/**
 * worker/index.js – the Cloudflare Worker that serves numnesthub.com
 *
 * Static files (calculators, Bhishi app) come from site/ through the ASSETS
 * binding, with site/_headers applied. This script only handles:
 *   POST /api/send-email   → functions/api/send-email.js
 *   POST /api/login-code   → functions/api/login-code.js
 *   /bhishi/dashboard/*    → the Bhishi app shell (site/bhishi/index.html)
 * The same functions also work unchanged on Cloudflare Pages (functions/ folder).
 */
import { onRequestPost as sendEmail } from '../functions/api/send-email.js'
import { onRequestPost as loginCode } from '../functions/api/login-code.js'

const API = { '/api/send-email': sendEmail, '/api/login-code': loginCode }

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    const handler = API[url.pathname]
    if (handler) {
      const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
      if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
      // Our requests are tiny JSON; refuse anything large before reading it
      if (Number(request.headers.get('Content-Length') || 0) > 4096) return json({ error: 'Request too large' }, 413)
      const body = await request.text()
      if (body.length > 4096) return json({ error: 'Request too large' }, 413)
      return handler({ request: new Request(request, { body }), env, ctx })
    }

    // Every Bhishi group page loads the single-page app
    if (url.pathname.startsWith('/bhishi/dashboard/')) {
      return env.ASSETS.fetch(new Request(new URL('/bhishi/', url), request))
    }

    return env.ASSETS.fetch(request)
  },
}
