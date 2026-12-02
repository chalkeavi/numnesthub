import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve, join, extname } from 'path'
import { existsSync, readFileSync, statSync } from 'fs'
import { onRequestPost as sendEmail } from './functions/api/send-email.js'
import { onRequestPost as loginCode } from './functions/api/login-code.js'
import { onRequestPost as adminCode } from './functions/api/admin-code.js'

// Read KEY=VALUE lines from .dev.vars (the same file `wrangler pages dev` uses)
function loadDevVars() {
  const file = resolve(__dirname, '.dev.vars')
  if (!existsSync(file)) return {}
  const vars = {}
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (m) vars[m[1]] = m[2]
  }
  return vars
}

// `npm run dev`: serve /api/* with the real Cloudflare functions, using .dev.vars
function localApi(env) {
  const routes = { '/api/send-email': sendEmail, '/api/login-code': loginCode, '/api/admin-code': adminCode }
  return {
    name: 'local-api',
    configureServer(server) {
      for (const [path, handler] of Object.entries(routes)) {
        server.middlewares.use(path, async (req, res) => {
          const chunks = []
          for await (const c of req) chunks.push(c)
          const request = new Request(`http://${req.headers.host}${path}`, {
            method: req.method,
            headers: req.headers,
            body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
          })
          const out = req.method === 'POST'
            ? await handler({ request, env }).catch(() => new Response('{"error":"Server error"}', { status: 500 }))
            : new Response('{"error":"Method not allowed"}', { status: 405 })
          res.statusCode = out.status
          res.setHeader('Content-Type', 'application/json')
          res.end(await out.text())
        })
      }
    },
  }
}

// `npm run dev`: serve the whole NumNestHub site from site/, so the dev server
// opens on the NumNestHub home page and Bhishi (/bhishi/, live-reloading) is one
// of its sections, exactly as on numnesthub.com.
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json' }
function hubSite() {
  const hub = resolve(__dirname, 'site')
  return {
    name: 'hub-site',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const [rawPath, query] = (req.url || '').split('?')
        const path = decodeURIComponent(rawPath)
        // /bhishi without the slash: redirect like Cloudflare does, instead of Vite's "base URL" notice
        if (path === '/bhishi') {
          res.writeHead(302, { Location: '/bhishi/' + (query ? `?${query}` : '') })
          return res.end()
        }
        // Hidden site-owner page (the Worker does the same on numnesthub.com)
        if (path === '/admin/bhishi' || path === '/admin/bhishi/') {
          req.url = '/bhishi/admin.html'
          return next()
        }
        if (path.startsWith('/bhishi') || path.startsWith('/api/') || path.startsWith('/@')) return next()
        let file = resolve(hub, '.' + path)
        if (file !== hub && !file.startsWith(hub + '/')) return next()
        if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
        if (!existsSync(file)) return next()
        res.setHeader('Content-Type', TYPES[extname(file)] || 'application/octet-stream')
        res.end(readFileSync(file))
      })
    },
  }
}

export default defineConfig(({ command }) => {
  const devVars = loadDevVars()
  // The server functions need Supabase (they check members and admins in the database)
  const apiOn = command === 'serve' && !!devVars.SUPABASE_URL && !!devVars.SUPABASE_SERVICE_ROLE_KEY
  // Vite exposes VITE_* variables from process.env to the app
  if (apiOn && devVars.BREVO_API_KEY) process.env.VITE_EMAIL_ENDPOINT ||= '/api/send-email'

  return {
    // One project: the calculators are static pages in site/, and the Bhishi
    // section is a React app in src/bhishi/, built into site/bhishi/.
    root: resolve(__dirname, 'src/bhishi'),
    envDir: __dirname,           // .env at the repo root
    base: '/bhishi/',            // served at numnesthub.com/bhishi/
    server: { open: '/' }, // open on the NumNestHub home page
    plugins: [react(), hubSite(), ...(apiOn ? [localApi(devVars)] : [])],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src/bhishi'),
      },
    },
    build: {
      outDir: resolve(__dirname, 'site/bhishi'),
      emptyOutDir: true,
      sourcemap: false,
      rollupOptions: {
        // Two pages: the Bhishi app, and the hidden site-owner page (/admin/bhishi)
        input: {
          main:  resolve(__dirname, 'src/bhishi/index.html'),
          admin: resolve(__dirname, 'src/bhishi/admin.html'),
        },
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            supabase: ['@supabase/supabase-js'],
            store: ['zustand'],
          },
        },
      },
    },
  }
})
