/**
 * Vercel Function: the website's API (server/app.ts). vercel.json rewrites every /api/* request here; the
 * handler routes on the original path. Locally the same handler runs inside the Vite dev/preview servers.
 */
import { handle } from '../server/app.ts'

export default { fetch: handle }
