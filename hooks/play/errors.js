// Errors the hooks hit, each logged once to the debug log, so a part that breaks never
// stops the rest of the band.

// A broken frame goes to the debug log, each distinct message once
const logged = new Set()
const LOGGED_MAX = 200
export function logOnce($, err) {
  const message = String(err?.message ?? err)
  if (logged.has(message)) return
  if (logged.size >= LOGGED_MAX) logged.clear()
  logged.add(message)
  // Logging is best effort: a log that fails must not break the hook that hit the error
  try {
    Promise.resolve($.ui.log('pokemon: ' + message, { to: 'debug' })).catch(() => {})
  } catch {}
}
