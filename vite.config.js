import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve, join, extname } from 'path'
import { existsSync, readFileSync, statSync } from 'fs'
import { onRequestPost } from './functions/api/send-email.js'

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
        const path = decodeURIComponent((req.url || '').split('?')[0])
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
  // Real emails need both Brevo and Supabase (the server checks admins in the database)
  const emailOn = command === 'serve' && !!devVars.BREVO_API_KEY && !!devVars.SUPABASE_URL
  // Vite exposes VITE_* variables from process.env to the app
  if (emailOn) process.env.VITE_EMAIL_ENDPOINT ||= '/api/send-email'

  return {
    // One project: the calculators are static pages in site/, and the Bhishi
    // section is a React app in src/bhishi/, built into site/bhishi/.
    root: resolve(__dirname, 'src/bhishi'),
    envDir: __dirname,           // .env at the repo root
    base: '/bhishi/',            // served at numnesthub.com/bhishi/
    server: { open: '/' }, // open on the NumNestHub home page
    plugins: [react(), hubSite(), ...(emailOn ? [localEmailApi(devVars)] : [])],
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
