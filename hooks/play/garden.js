// The berry garden in play: tool calls water it, and the waterings counted here are added to
// the garden as last saved by any session every GARDEN_TICKS, when auto garden also picks the
// ripe plots and plants the empty ones, so it tends itself beside your work

import { TICK_MS } from '../constants.js'
import { BERRY_ITEMS, GARDEN_BERRIES, gardenOf, HARVEST, isRipe, pickSeed, stageOf, withWater } from '../garden.js'
import { bagOf, withItem } from '../items.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { changeBag, takeItem } from './bag.js'
import { claimed } from './saving.js'
import { note } from './journaling.js'
import { smallToast } from './toasts.js'
import { panesChanged, tabsChanged } from './panes.js'
import { itemName, t } from '../i18n.js'
import { GARDEN_PANE_ID } from './paneids.js'
import { BAG_KEY, GARDEN_CLAIM_KEY, GARDEN_KEY } from '../storekeys.js'

// Tended every half minute: a session's work waters it meanwhile, counted here, and its end
// tends it once more, so less often writes the whole store less often for the same garden
export const GARDEN_TICKS = 30000 / TICK_MS

// Whether the garden grows: once its level opens it, and not in Cozy mode, which sets it aside
export const gardenOn = () => !S.cozy && isOpen('garden')

// A tool call that worked waters the garden, counted here until the next tending
export function waterGarden() {
  if (gardenOn()) S.gardenWater += 1
}

// The waterings counted here added, and with auto garden on the ripe plots picked and the
// empty ones planted; saved only when it changed, onto the garden as saved by then, so a pick or
// a plant another session wrote meanwhile stands. The tabs draw again only once a plot looks
// different, planted, grown a stage, or picked, here or by another session since the last tending,
// as every draw sends them all anew: the water counted shows with that, or the tabs' next redraw.
const looks = (garden) => garden.plots.map((p) => p.berry + stageOf(p)).join()
let tending = Promise.resolve()
export function tendGarden($) {
  const run = tending.then(() => tendNow($))
  tending = run.catch(() => null)
  return run
}
async function tendNow($) {
  if (!gardenOn()) return
  const seen = S.garden
  const drops = S.gardenWater
  S.gardenWater = 0
  let saved = gardenOf(await $.store.get(GARDEN_KEY))
  let watered = drops > 0 ? withWater(saved, drops) : saved
  // Ripe plots are picked by one of the open sessions: another picking them now, this one's
  // water waits for its next tending, the garden left as that session writes it; held, it's read
  // again, so a plot another session picked meanwhile isn't picked twice
  if (S.autoGarden && watered.plots.some(isRipe)) {
    if (!(await claimed($, GARDEN_CLAIM_KEY))) {
      S.gardenWater += drops
      return
    }
    saved = gardenOf(await $.store.get(GARDEN_KEY))
    watered = drops > 0 ? withWater(saved, drops) : saved
  }
  let garden = watered
  let picks = []
  // The plots auto garden picks or plants, the others taking only the water
  const tended = (i) => S.autoGarden && (isRipe(watered.plots[i]) || watered.plots[i].berry === null)
  if (S.autoGarden) {
    ;({ garden, picks } = picked(garden))
    garden = { plots: garden.plots.map((p) => (p.berry === null ? { berry: pickSeed(Math.random()), water: 0 } : p)) }
  }
  S.garden = garden
  if (JSON.stringify(garden) === JSON.stringify(saved)) {
    if (seen && looks(garden) !== looks(seen)) panesChanged()
    return
  }
  const now = withWater(gardenOf(await $.store.get(GARDEN_KEY)), drops)
  garden = { plots: now.plots.map((p, i) => (tended(i) ? garden.plots[i] : p)) }
  S.garden = garden
  await $.store.set(GARDEN_KEY, garden)
  await bagPicks($, picks)
  // A plot grown to look different draws every tab, the Today strip and the Bag among them;
  // water alone draws the Garden tab, its drops counted as they come
  if (looks(garden) !== looks(seen ?? saved)) panesChanged()
  else tabsChanged([GARDEN_PANE_ID])
}

// The ripe plots' berries, counted, and the garden with those plots left empty: saved before
// the berries go in the bag, so a session claiming the garden after finds nothing ripe
function picked(garden) {
  const picks = []
  const plots = garden.plots.map((p) => {
    if (!isRipe(p)) return p
    picks.push({ item: GARDEN_BERRIES[p.berry].item, count: HARVEST[0] + Math.floor(Math.random() * (HARVEST[1] - HARVEST[0] + 1)) })
    return { berry: null, water: 0 }
  })
  return { garden: { plots }, picks }
}
// The berries picked into the bag, each told
async function bagPicks($, picks) {
  for (const { item, count } of picks) {
    await changeBag($, (bag) => withItem(bag, item, count))
    const words = t('{count} {berries}', { count, berries: item.slice(0, -1) + 'ies', item: itemName(item) })
    smallToast($, '🧺 ' + t('You picked {picked} from your garden.', { picked: words }))
    note($, 'garden', t('Picked {picked} from the garden', { picked: words }))
  }
}

// The Garden tab's presses: plant a berry in the first empty plot, or pick every ripe one
export async function plantBerry($, berry) {
  const garden = gardenOf(await $.store.get(GARDEN_KEY))
  const empty = garden.plots.findIndex((p) => p.berry === null)
  if (!GARDEN_BERRIES[berry] || empty === -1) return { text: t('Every plot is planted.') }
  S.garden = { plots: garden.plots.map((p, i) => (i === empty ? { berry, water: 0 } : p)) }
  await $.store.set(GARDEN_KEY, S.garden)
  panesChanged()
  return { text: t('You plant {berry} seeds. Each tool call that works waters them.', { berry: GARDEN_BERRIES[berry].item }) }
}

// The ripe plots are picked under the claim auto garden takes, read again once it's held, so
// two sessions never pick them both
// A press after another, or the auto's tending under way, waits its turn, so no plot is picked twice
export function harvestGarden($) {
  const run = tending.then(() => pickRipe($))
  tending = run.catch(() => null)
  return run
}
async function pickRipe($) {
  if (!gardenOf(await $.store.get(GARDEN_KEY)).plots.some(isRipe)) return { text: t('Nothing is ripe yet.') }
  if (!(await claimed($, GARDEN_CLAIM_KEY))) return { text: t('Another session is picking your berries now.') }
  const ripe = gardenOf(await $.store.get(GARDEN_KEY))
  if (!ripe.plots.some(isRipe)) return { text: t('Nothing is ripe yet.') }
  const { garden, picks } = picked(ripe)
  S.garden = garden
  await $.store.set(GARDEN_KEY, garden)
  await bagPicks($, picks)
  panesChanged()
  return { text: t('Your berries are in the bag. The next feeds use them.') }
}

// A berry from the garden for a feed, taken from the bag, the rarest first, or null with none
export async function takeGardenBerry($) {
  const berry = gardenBerryIn(bagOf(await $.store.get(BAG_KEY)))
  if (!berry || !(await takeItem($, berry.item))) return null
  return berry
}

// The garden berry the next feed takes from bag, the best one there, or null with none or in
// Cozy mode, which sets the bag aside
export function gardenBerryIn(bag) {
  if (S.cozy || !bag) return null
  const item = [...BERRY_ITEMS].reverse().find((i) => bag[i])
  return item ? Object.values(GARDEN_BERRIES).find((b) => b.item === item) : null
}
