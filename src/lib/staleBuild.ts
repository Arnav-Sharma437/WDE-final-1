/**
 * Recovery when the site has been rebuilt or redeployed while a tab was open.
 *
 * Every build gives each page's code file a new name. A tab loaded before the build still asks for the old names,
 * which no longer exist, so moving to another page fails to load that page's code. The fix is to load the page
 * afresh from the server (it then gets the current files). A short time guard prevents a reload loop if the server
 * itself is failing: within 20 seconds of a recovery reload for the same address, the error is shown instead.
 */
const KEY = 'wde.recovery'
const WINDOW_MS = 20_000

/** A page's code could not be fetched or evaluated (Chrome, Firefox, Safari and Vite preload wording). */
export const isStaleBuildError = (e: unknown) =>
  e instanceof Error && /dynamically imported module|importing a module script failed|failed to fetch|unable to preload|error loading dynamically/i.test(e.message)

/** Reloads the current address once per recovery window. Returns false if it already tried just now. */
export function recoverFromStaleBuild(): boolean {
  try {
    const last = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { path: string; at: number } | null
    if (last && last.path === location.pathname + location.search && Date.now() - last.at < WINDOW_MS) return false
    sessionStorage.setItem(KEY, JSON.stringify({ path: location.pathname + location.search, at: Date.now() }))
  } catch {
    // Storage blocked: reload anyway (the browser's own reload is the recovery).
  }
  location.reload()
  return true
}
