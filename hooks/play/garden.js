// The berry garden in play: tool calls water it, and the waterings counted here are added to
// the garden as last saved by any session every GARDEN_TICKS, the helpers working through them as
// they do, when auto garden also picks the ripe plots and plants the empty ones, so it tends itself
// beside your work, as the season and the weather grow it; the berries picked grow it a bed now and
// then, a Spearow snatching one now and then unless the night watch keeps it off, and at SCARECROW_BEDS Mom sends a scarecrow; and its
// wild visitors, the day's first following you into the wild

import { TICK_MS } from '../constants.js'
import { BEDS_MOST, bedsOf, BERRY_ITEMS, GARDEN_BERRIES, GARDEN_JUICE, JUICE_ITEM, juiceOf, gardenOf, harvestMore, isRipe, pickSeed, savedGarden, SCARECROW_BEDS, stageOf, weatherMore, withWater } from '../garden.js'
import { ROLE_JOBS, ROLES, scaresOff, seedMore, twiceChance, waterMore } from '../gardenwork.js'
import { bagOf, withItem } from '../items.js'
import { S } from '../state.js'
import { bagNow, changeBag, takeItem } from './bag.js'
import { claimed, claimedAsRead, restoreSettled } from './saving.js'
import { isGone } from '../status.js'
import { note } from './journaling.js'
import { changeGardenWork, gardenOn, guestNow, readGardenWork, rolesAtWork, weatherNow, workedThrough } from './gardenwork.js'
import { savedBox, turnsAgain } from './jobs.js'
import { markDex } from './saving.js'
import { guestSlot, spearowRoll, spearowSnatches } from '../gardenguests.js'
import { HERBARIUM_GOLD, herbariumNews, withPicks } from '../herbarium.js'
import { dayKey } from '../dates.js'
import { smallToast, toast } from './toasts.js'
import { panesChanged, tabsChanged } from './panes.js'
import { itemName, t } from '../i18n.js'
import { nameOf, ownsKind } from '../records.js'
import { oakExplains } from './lore.js'
import { GARDEN_PANE_ID, ROOM_PANE_ID } from './paneids.js'
import { BAG_KEY, BERRY_JUICE_CLAIM_KEY, BERRY_JUICE_KEY, GARDEN_CLAIM_KEY, GARDEN_PLOTS_KEY } from '../storekeys.js'
import { seasonOf } from '../weather.js'

// Tended every half minute: a session's work waters it meanwhile, counted here, and its end
// tends it once more, so less often writes the whole store less often for the same garden
export const GARDEN_TICKS = 30000 / TICK_MS

// Whether the garden grows, as play/gardenwork.js has it
export { gardenOn }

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
export function tendGarden($, last = false) {
  const run = tending.then(() => tendNow($, last))
  tending = run.catch(() => null)
  return run
}
async function tendNow($, last) {
  if (!gardenOn()) return
  // The waterings since the last tending, for the plots, and the helpers' share of them, due till
  // they work them through; put back for the next tending if the plots couldn't take them, a
  // restore landing or a hitch along the way, and taken from those due, so the helpers work them
  // through once
  const drops = S.gardenWater
  S.gardenWater = 0
  S.gardenWorkDue += drops
  let spent = false
  // A restore landed meanwhile started the counts anew for the save it brought back
  const seen = S.restoredSeen
  const putBack = () => {
    if (spent || S.restoredSeen !== seen) return
    spent = true
    S.gardenWater += drops
    S.gardenWorkDue -= drops
  }
  try {
    await tendWith($, last, drops, putBack)
    spent = true
  } catch (err) {
    putBack()
    throw err
  }
}
// The plots as written, a restore landing first: none goes in over a save a restore writes back,
// or one it brought back since. Answers whether they were.
async function plotsSaved($, garden) {
  if (!(await restoreSettled($))) return false
  S.garden = garden
  await $.store.set(GARDEN_PLOTS_KEY, garden)
  return true
}
// A plot planted or picked draws every tab, the Today strip and the Bag among them; one grown a
// stage the Garden tab, your room, and the Today strip; water alone the Garden tab
const planted = (garden) => garden.plots.map((p) => p.berry).join()
function gardenRedrawn(was, garden) {
  if (planted(garden) !== planted(was)) panesChanged()
  else if (looks(garden) !== looks(was)) tabsChanged([GARDEN_PANE_ID, ROOM_PANE_ID])
  else tabsChanged([GARDEN_PANE_ID])
}
async function tendWith($, last, drops, putBack) {
  const seen = S.garden
  // Nothing tended while a restore lands, the water waiting for the save it brings back
  if (!(await restoreSettled($))) return putBack()
  const helped = await helpersWorked($, last)
  if (!helped) return putBack()
  const { work: before, workers } = helped
  await sendScarecrow($, before)
  // The garden's beds as its berries picked have grown it, and the water as the one watering, the
  // season and the weather give it
  const read = async () => gardenOf(await savedGarden($), before.picked)
  let saved = await read()
  const more = weatherMore(weatherNow(saved), workers.water ? waterMore(before.roles.water, workers.water) : undefined)
  let watered = drops > 0 ? withWater(saved, drops, more) : saved
  // Ripe plots are picked by one of the open sessions: another picking them now, this one's
  // water waits for its next tending, the garden left as that session writes it; held, it's read
  // again, so a plot another session picked meanwhile isn't picked twice. At the session's last
  // tending its water goes in still, nothing picked, as no later one comes to take it.
  let picking = S.autoGarden
  if (picking && watered.plots.some(isRipe)) {
    if (await claimed($, GARDEN_CLAIM_KEY)) {
      saved = await read()
      watered = drops > 0 ? withWater(saved, drops, more) : saved
    } else if (last) picking = false
    else return putBack()
  }
  let garden = watered
  let picks = []
  if (picking) {
    ;({ garden, picks } = picked(garden, before, workers, seasonOf(S.nowMs)))
    const seeds = workers.grass ? seedMore(before.roles.grass, workers.grass) : undefined
    garden = { ...garden, plots: garden.plots.map((p) => (p.berry === null ? { berry: pickSeed(Math.random(), seeds), water: 0 } : p)) }
  }
  if (JSON.stringify(garden) === JSON.stringify(saved)) {
    S.garden = garden
    await grown($, [])
    if (seen && looks(garden) !== looks(seen)) gardenRedrawn(seen, garden)
    return
  }
  // Onto the garden as saved by now: the plots auto garden picked or planted where they're still as
  // it found them, the others taking only the water; one another session picked, planted, or grew
  // meanwhile stays as it wrote it, its berries not picked here too
  const fresh = await read()
  const now = withWater(fresh, drops, more)
  const tended = (i) => picking && i < watered.plots.length && (isRipe(watered.plots[i]) || watered.plots[i].berry === null) && asFound(now.plots[i], watered.plots[i])
  garden = { ...now, plots: now.plots.map((p, i) => (tended(i) ? garden.plots[i] : p)) }
  picks = picks.filter((pick) => tended(pick.plot))
  // Written over by another session meanwhile, as its picks were, it waits for the next tending, so
  // the plots it picked aren't written back ripe
  if (JSON.stringify(await read()) !== JSON.stringify(fresh) || !(await plotsSaved($, garden))) return putBack()
  // A restore landing since the plots went in takes the bag back too, so the berries stay out of it
  if (picks.length > 0 && !(await restoreSettled($))) return
  await bagPicks($, picks)
  await grown($, picks)
  // The drops counted as they come show with the Garden tab's draw
  gardenRedrawn(seen ?? saved, garden)
}
const asFound = (now, found) => Boolean(now) && now.berry === found.berry && isRipe(now) === isRipe(found)

// Mom's scarecrow sent once the garden has SCARECROW_BEDS beds, told by the session that sends it
async function sendScarecrow($, work) {
  if (work.scarecrow || bedsOf(work.picked) < SCARECROW_BEDS) return
  let sent = false
  await changeGardenWork($, (latest) => {
    sent = !latest.scarecrow
    return sent ? { ...latest, scarecrow: 'sent' } : null
  })
  if (!sent || S.gardenWork?.scarecrow !== 'sent') return
  const words = t('Mom sent a scarecrow for your garden! It stands by the plots now.')
  toast($, '🧺 ' + words)
  note($, 'garden', words)
  panesChanged()
}

// The helpers' work and the one working in each role: the waterings due worked through and saved
// once WORK_BATCH have come, or any have and WORK_WAIT_MS passed since they last were, so a busy
// session doesn't write it at every tending; else the work as this session last read it, the
// helpers taking turns as it stands, with those due still to come; at the session's last tending,
// every one due. A helper risen in rank is told in the Journal. Null with neither to go by, or the
// work's save refused.
const WORK_BATCH = 10
const WORK_WAIT_MS = 5 * 60 * 1000
async function helpersWorked($, last) {
  const due = S.gardenWorkDue
  if (due >= WORK_BATCH || (due > 0 && (last || S.nowMs - S.gardenWorkSavedAt >= WORK_WAIT_MS))) {
    let workers = {}
    let rose = []
    const inSave = await savedBox($)
    const work = await changeGardenWork($, (latest) => {
      // This version's roles alone, a later one's kept as saved
      const roles = { ...latest.roles, ...Object.fromEntries(ROLES.map((role) => [role, turnsAgain(latest.roles[role], inSave)])) }
      const worked = workedThrough({ ...latest, roles }, due, S.nowMs)
      workers = worked.workers
      rose = risen(latest, worked.work)
      return worked.work
    })
    // Refused, a restore landing or the claim lost, the tending waits for the next
    if (!work) return null
    S.gardenWorkDue -= due
    S.gardenWorkSavedAt = S.nowMs
    for (const { name, rank } of rose) note($, 'garden', '🌱 ' + t('{name} rises to {rank} in the garden!', { name: nameOf(name), rank: t(rank) }))
    return { work, workers }
  }
  // As this session last read it, the sync reading it again every few seconds
  if (!S.gardenWork) await readGardenWork($)
  return S.gardenWork ? { work: S.gardenWork, workers: workedThrough(S.gardenWork, 0, S.nowMs).workers } : null
}
// The helpers whose work raised them a rank, each with the rank it reached
const risen = (before, after) =>
  rolesAtWork().flatMap((role) =>
    Object.keys(after.roles[role].helpers)
      .map((name) => ({ name, rank: ROLE_JOBS[role].rankOf(after.roles[role], name).name }))
      .filter(({ name, rank }) => ROLE_JOBS[role].rankOf(before.roles[role], name).name !== rank),
  )

// The ripe plots' berries, counted, as many as each berry gives, one more in autumn, twice as many
// now and then with a helper pollinating, one fewer now and then as a Spearow snatches it, each by
// its plot, none with the night watch at its post, and one more now and then as one it scared off
// drops a berry, and the garden with those plots left empty: saved before the berries go in the bag, so
// a session claiming the garden after finds nothing ripe
function picked(garden, work, workers, season) {
  const picks = []
  const plots = garden.plots.map((p, plot) => {
    if (!isRipe(p)) return p
    const [least, most] = GARDEN_BERRIES[p.berry].harvest
    const count = least + Math.floor(Math.random() * (most - least + 1)) + harvestMore(season)
    const twice = Boolean(workers.bug) && Math.random() < twiceChance(work.roles.bug, workers.bug, p.berry)
    // A Spearow coming for the plot snatches a berry, unless the night watch scares it off
    const spearow = spearowSnatches(spearowRoll(S.nowMs, plot), work.scarecrow !== null)
    const snatched = spearow && !workers.night
    const dropped = spearow && Boolean(workers.night) && scaresOff(workers.night)
    picks.push({ plot, at: S.nowMs, berry: p.berry, item: GARDEN_BERRIES[p.berry].item, count: (twice ? count * 2 : count) - (snatched ? 1 : 0) + (dropped ? 1 : 0), twice, snatched, ...(dropped ? { scaredBy: workers.night } : {}) })
    return { berry: null, water: 0 }
  })
  return { garden: { ...garden, plots }, picks }
}
// The berries picked counted toward the garden's next bed and into the herbarium, with any that
// couldn't be saved before, kept to count at the next; what they brought the herbarium told, and a
// bed they grew, by the session whose pick grew it, the garden saved with the bed, empty, once
// it's there
async function grown($, picks) {
  const all = [...S.gardenPicksHeld, ...picks]
  const count = all.reduce((sum, pick) => sum + pick.count, 0)
  if (count === 0) return
  S.gardenPicksHeld = []
  let before = null
  const work = await changeGardenWork($, (latest) => {
    before = latest
    return { ...latest, picked: latest.picked + count, herbarium: withPicks(latest.herbarium, all, S.nowMs) }
  })
  if (!work || before === null) {
    S.gardenPicksHeld = all
    return
  }
  if (bedsOf(work.picked) > bedsOf(before.picked)) await grewBed($, work)
  await herbariumTold($, herbariumNews(before.herbarium, work.herbarium))
}
async function grewBed($, work) {
  const beds = bedsOf(work.picked)
  if (!(await plotsSaved($, gardenOf(await savedGarden($), work.picked)))) return
  const words = t('Your garden grew a new plot: {n} of {all} now!', { n: beds, all: BEDS_MOST })
  toast($, '🌱 ' + words)
  note($, 'garden', words)
  panesChanged()
}
// What a pick brought the herbarium: a berry's first card stamped in the Journal, one gone gold
// with a small toast too, unless the herbarium is complete with it, told with a toast and
// Professor Oak's word, there on your bookcase from then on
async function herbariumTold($, { stamped, gold, complete }) {
  for (const berry of stamped) note($, 'garden', t('Pressed the first {berry} in your herbarium', { berry: itemName(GARDEN_BERRIES[berry].item) }))
  for (const berry of gold) {
    const words = t('{berry} went gold in your herbarium: {n} picked!', { berry: itemName(GARDEN_BERRIES[berry].item), n: HERBARIUM_GOLD })
    if (!complete) smallToast($, '🌿 ' + words)
    note($, 'garden', words)
  }
  if (!complete) return
  const words = t('Your herbarium is complete, every card gold! It stands on your bookcase now.')
  toast($, '📗 ' + words)
  note($, 'garden', words)
  panesChanged()
  await oakExplains($, 'herbarium')
}

// The berries picked into the bag, each told, a Spearow that snatched one circling the garden a
// while, and one scared off that dropped one told
const SPEAROW_MS = 2 * 60 * 1000
async function bagPicks($, picks) {
  for (const { item, count, twice, snatched, scaredBy } of picks) {
    await changeBag($, (bag) => withItem(bag, item, count))
    const words = t('{count} {berries}', { count, berries: count === 1 ? item : item.slice(0, -1) + 'ies', item: itemName(item) })
    smallToast($, '🧺 ' + t('You picked {picked} from your garden.', { picked: words }) + (twice ? ' ' + t('Pollinated: twice the berries!') : '') + (snatched ? ' ' + t('A passing Spearow snatched one!') : '') + (scaredBy ? ' ' + t('A Spearow scared off by {name} dropped one more!', { name: nameOf(scaredBy) }) : ''))
    note($, 'garden', t('Picked {picked} from the garden', { picked: words }) + (snatched ? ' ' + t('A passing Spearow snatched one!') : ''))
    if (!snatched) continue
    S.gardenSpearowUntil = S.nowMs + SPEAROW_MS
  }
}

// The garden's wild visitor now noted as the day's to follow you into the wild once, if none was
// yet today, and seen while the Garden tab is open, each once a visit
export async function stepGardenGuest($) {
  const guest = guestNow()
  if (!guest) return
  const visit = guestSlot(S.nowMs) + guest.mon
  if (S.gardenGuestNoted !== visit) {
    S.gardenGuestNoted = visit
    const day = dayKey(S.nowMs)
    await changeGardenWork($, (work) => (work.guest?.day === day ? null : { ...work, guest: { day, mon: guest.mon, came: false } }))
  }
  if (S.openTabs.has(GARDEN_PANE_ID)) await seeGuest($, guest)
}
// The visitor marked seen in the Pokédex, once a visit
export async function seeGuest($, guest) {
  const visit = guestSlot(S.nowMs) + guest.mon
  if (S.gardenGuestSeen === visit) return
  S.gardenGuestSeen = visit
  // Seen in your garden, no place of the journey's for it
  await markDex($, guest.mon, { seen: S.nowMs, at: undefined })
}
// The day's visitor marked come to you in the wild, so no session brings it again today: whether
// this session marked it, one another marked first, or a claim lost, coming here none. With came
// false, the mark undone, as one marked that couldn't show after all.
export async function guestFollowed($, mon, day, came = true) {
  let marked = false
  const work = await changeGardenWork($, (saved) => {
    marked = saved.guest?.mon === mon && saved.guest.day === day && saved.guest.came !== came
    return marked ? { ...saved, guest: { ...saved.guest, came } } : null
  })
  return marked && work !== null
}

// Shuckle's juice as saved, changed by change, given it sound and answering it changed or null for
// no change: one change at a time in this session, claimed among the sessions, none while a
// restore is landing. Answers the juice written, or null.
const JUICE_TRIES = 3
let juiceWrites = Promise.resolve()
function changeJuice($, change) {
  const run = juiceWrites.then(async () => {
    for (let tries = 0; tries < JUICE_TRIES; tries++) {
      if (!(await restoreSettled($))) return null
      const raw = await $.store.get(BERRY_JUICE_KEY)
      const next = change(juiceOf(raw))
      if (!next) return null
      if (await claimedAsRead($, BERRY_JUICE_CLAIM_KEY, BERRY_JUICE_KEY, raw)) {
        // Fields a later version keeps in it stay as they were
        await $.store.set(BERRY_JUICE_KEY, { ...(raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}), ...next })
        panesChanged()
        return next
      }
    }
    return null
  })
  juiceWrites = run.catch(() => null)
  return run
}

// Shuckle with you, not run away, makes Berry Juice from an Oran Berry in the bag once a day while
// the garden is open: the day claimed first, so the sessions that lose it never touch the bag,
// then the berry taken, the day given back if none was left. Tried again a minute after a claim
// lost or a restore landing. The first juice is told with a toast and Professor Oak's word, each
// in the Journal.
const JUICE_RETRY_MS = 60 * 1000
export async function stepShuckleJuice($) {
  const day = dayKey(S.nowMs)
  if (!gardenOn() || S.juiceDay === day || S.nowMs - S.juiceTriedAt < JUICE_RETRY_MS) return
  // Looked at once a minute, an Oran Berry in the bag or not
  S.juiceTriedAt = S.nowMs
  if (!ownsKind('shuckle') || isGone('shuckle') || !((await bagNow($))['Oran Berry'] > 0)) return
  let found = null
  const juice = await changeJuice($, (saved) => {
    found = saved
    return saved.day === day ? null : { count: saved.count + 1, day, made: saved.made + 1 }
  })
  if (found?.day === day) S.juiceDay = day
  if (!juice) return
  S.juiceDay = day
  const before = found
  // A restore landing since took the juice back with the bag, so the berry stays where it is
  if (!(await restoreSettled($))) return
  if (!(await changeBag($, (bag) => (bag['Oran Berry'] > 0 ? withItem(bag, 'Oran Berry', -1) : null)))) {
    await changeJuice($, (saved) => (saved.day === day ? { count: Math.max(0, saved.count - 1), day: before.day, made: Math.max(0, saved.made - 1) } : null))
    S.juiceDay = null
    return
  }
  panesChanged()
  const words = t('{name} made Berry Juice from an Oran Berry', { name: nameOf('shuckle') })
  note($, 'garden', words)
  if (juice.made > 1) return
  toast($, '🧃 ' + words + '! ' + t('The next feed reaches for it first.'))
  await oakExplains($, 'berryJuice')
}

// The Garden tab's presses: plant a berry in the first empty plot, or pick every ripe one, each
// waiting its turn after a tending under way, so neither writes over the other
export function plantBerry($, berry) {
  const run = tending.then(() => plantNow($, berry))
  tending = run.catch(() => null)
  return run
}
async function plantNow($, berry) {
  const work = await changeGardenWork($, () => null)
  if (!work) return { text: t('Another session is tending your garden now.') }
  const garden = gardenOf(await savedGarden($), work.picked)
  const empty = garden.plots.findIndex((p) => p.berry === null)
  if (!GARDEN_BERRIES[berry] || empty === -1) return { text: t('Every plot is planted.') }
  if (!(await plotsSaved($, { ...garden, plots: garden.plots.map((p, i) => (i === empty ? { berry, water: 0 } : p)) }))) return { text: t('Another session is tending your garden now.') }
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
  if (!gardenOf(await savedGarden($)).plots.some(isRipe)) return { text: t('Nothing is ripe yet.') }
  if (!(await claimed($, GARDEN_CLAIM_KEY))) return { text: t('Another session is picking your berries now.') }
  const work = await changeGardenWork($, () => null)
  if (!work) return { text: t('Another session is picking your berries now.') }
  const ripe = gardenOf(await savedGarden($), work.picked)
  if (!ripe.plots.some(isRipe)) return { text: t('Nothing is ripe yet.') }
  const { garden, picks } = picked(ripe, work, workedThrough(work, 0, S.nowMs).workers, seasonOf(S.nowMs))
  if (!(await plotsSaved($, garden)) || !(await restoreSettled($))) return { text: t('Another session is picking your berries now.') }
  await bagPicks($, picks)
  await grown($, picks)
  panesChanged()
  return { text: t('Your berries are in the bag. The next feeds use them.') }
}

// A berry from the garden for a feed: Shuckle's juice first, else one from the bag, the rarest
// first, or null with none or in Cozy mode
export async function takeGardenBerry($) {
  if (S.cozy) return null
  // The juice's save looked at only with some in the bag as last read
  if ((await bagNow($))[JUICE_ITEM] > 0 && (await changeJuice($, (juice) => (juice.count > 0 ? { ...juice, count: juice.count - 1 } : null)))) return GARDEN_JUICE
  const berry = gardenBerryIn(bagOf(await $.store.get(BAG_KEY)))
  if (!berry || !(await takeItem($, berry.item))) return null
  return berry
}

// The garden berry the next feed takes from bag, Shuckle's juice first, else the best one there,
// or null with none or in Cozy mode, which sets the bag aside
export function gardenBerryIn(bag) {
  if (S.cozy || !bag) return null
  if (bag[JUICE_ITEM]) return GARDEN_JUICE
  const item = [...BERRY_ITEMS].reverse().find((i) => bag[i])
  return item ? Object.values(GARDEN_BERRIES).find((b) => b.item === item) : null
}
