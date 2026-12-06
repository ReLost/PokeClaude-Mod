// A habitat of the Pokédex complete, every mon of it caught, as habitats.js has it: Professor Oak
// says so once, and a Rare Candy comes with it. Cozy mode, which sets items aside, has the candy
// wait for another mode, as one owed until the Bag opens does. Saved under habitatsDone as
// { told, candied, by }, the habitats' keys and the session that last wrote them, read back so
// of two sessions at once only one tells and gives. Looked at once a minute while the count
// caught, the mode, or the Bag being open has moved since, so a save from before it hears of
// every habitat it had complete then.

import { TICK_MS } from '../constants.js'
import { HABITATS, habitatsDone } from '../habitats.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { giveItem } from './bag.js'
import { logOnce } from './errors.js'
import { note } from './journaling.js'
import { restoreSettled } from './saving.js'
import { markId } from './sessions.js'
import { toast } from './toasts.js'
import { t } from '../i18n.js'
import { andList } from '../names.js'
import { DEX_KEY, HABITATS_DONE_KEY } from '../storekeys.js'

const CHECK_TICKS = 60000 / TICK_MS
const HABITAT_GIFT = 'Rare Candy'
const keysOf = (saved) => (Array.isArray(saved) ? saved.filter((key) => HABITATS.some((h) => h.key === key)) : [])
const nameOf = (key) => t(HABITATS.find((h) => h.key === key).name)

let lookedAt = null
export function stepHabitats($) {
  if (S.tick % CHECK_TICKS !== 0 || S.choosing) return
  const now = [S.caughtCount, S.cozy, isOpen('bag')].join(' ')
  if (now === lookedAt) return
  lookedAt = now
  tellHabitats($).catch((err) => logOnce($, err))
}

async function tellHabitats($) {
  const done = habitatsDone(await $.store.get(DEX_KEY))
  const me = await markId($)
  const saved = await $.store.get(HABITATS_DONE_KEY)
  const told = keysOf(saved?.told)
  const candied = keysOf(saved?.candied)
  const fresh = done.filter((key) => !told.includes(key))
  const owed = S.cozy || !isOpen('bag') ? [] : done.filter((key) => !candied.includes(key))
  if (fresh.length === 0 && owed.length === 0) return
  // A restore writing the save back is waited out, looked at again in a minute
  if (!(await restoreSettled($))) {
    lookedAt = null
    return
  }
  await $.store.set(HABITATS_DONE_KEY, { told: [...told, ...fresh], candied: [...candied, ...owed], by: me })
  if ((await $.store.get(HABITATS_DONE_KEY))?.by !== me) return
  if (fresh.length > 0) {
    const habitats = andList(fresh.map((key) => HABITATS.find((h) => h.key === key).icon + ' ' + nameOf(key)))
    toast($, '🧑‍🔬 ' + (fresh.length === 1 ? t('Professor Oak: every mon of the {habitats} habitat is in your Pokédex! Splendid work!', { habitats }) : t('Professor Oak: every mon of the {habitats} habitats is in your Pokédex! Splendid work!', { habitats })))
    for (const key of fresh) note($, 'ribbon', t('Every mon of the {habitat} habitat caught', { habitat: nameOf(key) }))
  }
  for (const key of owed) await giveItem($, HABITAT_GIFT, t('for the {habitat} habitat complete', { habitat: nameOf(key) }))
}
