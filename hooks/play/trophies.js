// A trainer battle won or lost goes into the Trainer Card's trophy case, as trophies.js counts
// it. The writes go one at a time, each reading the case anew, so two battles ending together
// never drop one another's win.

import { trophiesOf, withBattle } from '../trophies.js'
import { tabsChanged } from './panes.js'
import { dayKey } from '../dates.js'
import { CARD_PANE_ID } from './paneids.js'
import { TROPHIES_KEY } from '../storekeys.js'

let writes = Promise.resolve()
export function recordBattle($, battle, won) {
  const run = writes.then(() => writeBattle($, battle, won))
  writes = run.catch(() => null)
  return run
}

async function writeBattle($, battle, won) {
  const day = dayKey(await $.clock.now())
  const saved = trophiesOf(await $.store.get(TROPHIES_KEY))
  await $.store.set(TROPHIES_KEY, withBattle(saved, battle, won, day))
  tabsChanged([CARD_PANE_ID])
}
