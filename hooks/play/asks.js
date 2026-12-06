import { S } from '../state.js'
import { replyToast } from './toasts.js'
import { t } from '../i18n.js'

// The questions a tab asks before something is done for good, a Release's or a Restore's: one at
// a time a tab, of a kind and what it asks of, standing till answered, taken back, its tab closed,
// or its time gone by, a Restore's half a minute and the rest's five. A Yes counts only for the
// question standing, and never in the second after it was asked, so the second click of a double
// one on the button that asked does nothing.
const ASK_MS = 5 * 60 * 1000
const KIND_MS = { restore: 30 * 1000 }
const SURE_MS = 1000
const lasts = (kind) => KIND_MS[kind] ?? ASK_MS

export function ask(tab, kind, now, of) {
  S.asks = { ...S.asks, [tab]: { kind, of, at: now } }
}

// What the tab's question of that kind asks of, while it stands, or null
export function asked(tab, kind) {
  const standing = S.asks[tab]
  return standing?.kind === kind && S.nowMs <= standing.at + lasts(kind) ? standing.of : null
}

// The tab's question taken back, or only one of that kind
export function drop(tab, kind = S.asks[tab]?.kind) {
  if (S.asks[tab]?.kind !== kind) return
  const rest = { ...S.asks }
  delete rest[tab]
  S.asks = rest
}

// A Yes pressed to the tab's question of that kind, of what it names, or, left out, of whatever
// it asks of: whether it counts, the question then taken back. One pressed once its time has gone
// by takes it back too, and says so; one in the second after it was asked leaves it standing.
export async function yesCounts($, tab, kind, of = S.asks[tab]?.of) {
  const now = await $.clock.now()
  const standing = S.asks[tab]
  if (standing?.kind !== kind || standing.of !== of || now < standing.at + SURE_MS) return false
  drop(tab)
  if (now <= standing.at + lasts(kind)) return true
  replyToast($, kind === 'restore' ? t('That Restore was a while ago. Press it again to be sure.') : t('That was asked a while ago. Press it again to be sure.'))
  return false
}
