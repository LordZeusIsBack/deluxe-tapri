import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// In dev, serve the Vercel-style /api/*.js functions (Web Request → Response handlers)
// so login and cloud saves work with plain `npm run dev`. On Vercel they run as functions.
function devApi() {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ''))
      server.middlewares.use(async (req, res, next) => {
        const m = req.url.match(/^\/api\/([a-z0-9-]+)(?:\?|$)/)
        if (!m) return next()
        try {
          const mod = await server.ssrLoadModule(`/api/${m[1]}.js`)
          const handler = mod[req.method]
          if (!handler) { res.statusCode = 405; return res.end() }
          const chunks = []
          for await (const c of req) chunks.push(c)
          const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks)
          const request = new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body })
          const response = await handler(request)
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (e) {
          console.error(e)
          res.statusCode = 500
          res.end('API error')
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), devApi()],
})
