import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { existsSync, readFileSync } from 'fs'
import { onRequestPost } from '../functions/api/send-email.js'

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

// `npm run dev`: serve /api/send-email with the real Cloudflare function, so
// emails go out through Brevo locally whenever .dev.vars has a key.
function localEmailApi(env) {
  return {
    name: 'local-email-api',
    configureServer(server) {
      server.middlewares.use('/api/send-email', async (req, res) => {
        const chunks = []
        for await (const c of req) chunks.push(c)
        const request = new Request(`http://${req.headers.host}/api/send-email`, {
          method: req.method,
          headers: req.headers,
          body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
        })
        const out = await onRequestPost({ request, env })
        res.statusCode = out.status
        res.setHeader('Content-Type', 'application/json')
        res.end(await out.text())
      })
    },
  }
}

// `npm run dev`: serve the hub's shared files (/assets/style.css, /favicon.svg)
// from ../numnesthub/site so Bhishi looks the same as on numnesthub.com.
function hubAssets() {
  const hub = resolve(__dirname, '../site')
  return {
    name: 'hub-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url || '').split('?')[0]
        if (!(path.startsWith('/assets/') || path === '/favicon.svg')) return next()
        const file = resolve(hub, '.' + path)
        if (!file.startsWith(hub + '/') || !existsSync(file)) return next()
        res.setHeader('Content-Type', path.endsWith('.css') ? 'text/css' : path.endsWith('.svg') ? 'image/svg+xml' : 'application/javascript')
        res.end(readFileSync(file))
      })
    },
  }
}

export default defineConfig(({ command }) => {
  const devVars = loadDevVars()
  const emailOn = command === 'serve' && !!devVars.BREVO_API_KEY
  // Vite exposes VITE_* variables from process.env to the app
  if (emailOn) process.env.VITE_EMAIL_ENDPOINT ||= '/api/send-email'

  return {
    // Served from numnesthub.com/bhishi/ (override with BHISHI_BASE=/ to run standalone)
    base: process.env.BHISHI_BASE || '/bhishi/',
    plugins: [react(), hubAssets(), ...(emailOn ? [localEmailApi(devVars)] : [])],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      rollupOptions: {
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
