import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

type Handle = (req: Request) => Promise<Response>

/**
 * The website's API (server/app.ts) inside the local dev and preview servers, so /api/* works locally exactly
 * as the Vercel Function (api/index.ts) does in production. Dev reloads the server code on every change.
 */
function api(): Plugin {
  const mount = (middlewares: Connect.Server, load: () => Promise<{ handle: Handle }>) =>
    middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
      if (!req.url?.startsWith('/api/')) return next()
      const chunks: Buffer[] = []
      for await (const c of req) chunks.push(c as Buffer)
      const headers = new Headers()
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
      const request = new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks) })
      const response = await (await load()).handle(request)
      res.statusCode = response.status
      response.headers.forEach((v, k) => res.setHeader(k, v))
      // Several cookies must stay separate headers (forEach joins them into one, which browsers misread).
      const cookies = response.headers.getSetCookie()
      if (cookies.length) res.setHeader('set-cookie', cookies)
      res.end(Buffer.from(await response.arrayBuffer()))
    })
  return {
    name: 'wde-api',
    configureServer(server) {
      mount(server.middlewares, () => server.ssrLoadModule('/server/app.ts') as Promise<{ handle: Handle }>)
    },
    configurePreviewServer(server) {
      mount(server.middlewares, () => import(pathToFileURL(resolve('server/app.ts')).href))
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Server-side settings (.env.local: storage, admin emails, payment keys) for the local API. Never exposed to
  // the browser: only VITE_* variables are.
  for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ''))) if (!(k in process.env)) process.env[k] = v
  return {
  plugins: [react(), api()],
  optimizeDeps: {
    // Pre-bundle the animation and 3D libraries at dev-server start. Otherwise Vite discovers them
    // on first import and re-optimises mid-session, which can load two copies of React
    // ("Invalid hook call") until the page is reloaded.
    include: [
      'react-router',
      'react-router/dom',
      'motion/react',
      'motion/react-m',
      'gsap',
      'gsap/ScrollTrigger',
      '@gsap/react',
      'three',
      '@react-three/fiber',
    ],
  },
}
})
