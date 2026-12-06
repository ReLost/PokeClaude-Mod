// The trainer you play as: made in the welcome after your name, or later in a tab of its own,
// opened from the Trainer Card's 🎨 button, Professor Oak's word, or /pokemon look, ✔ Done
// closing it. Each part picked is saved at once, under trainerLook, and up to PRESETS_MOST
// looks are kept as presets, under lookPresets, to wear again with a press.

import { choicesOpen, isOutfitChoice, LOOK_PARTS, lookOf, partValue, randomLook } from '../trainer-art.js'
import { builtInPresets, namedLook, outfitsEarned, tellOutfits } from './outfits.js'
import { S } from '../state.js'
import { oakExplains } from './lore.js'
import { openLookPane, tabsChanged } from './panes.js'
import { replyToast } from './toasts.js'
import { ask, drop, yesCounts } from './asks.js'
import { onDesktop } from '../surface.js'
import { t } from '../i18n.js'
import { LOOK_PANE_ID } from './paneids.js'
import { LOOKS_TRIED_KEY, LOOK_BY_NAME_KEY, LOOK_PRESETS_KEY, TRAINER_LOOK_KEY } from '../storekeys.js'

export const PRESETS_MOST = 6

// The saved presets, each a look as lookOf makes it sound, the rest left out
const presetsOf = (saved) => (Array.isArray(saved) ? saved.map(lookOf).filter(Boolean).slice(0, PRESETS_MOST) : [])

const triedOf = (saved) => (Array.isArray(saved) ? saved.filter((choice) => typeof choice === 'string') : [])

export async function loadLook($) {
  S.look = lookOf(await $.store.get(TRAINER_LOOK_KEY))
  S.looksTried = triedOf(await $.store.get(LOOKS_TRIED_KEY))
  S.lookPresets = presetsOf(await $.store.get(LOOK_PRESETS_KEY))
  // The facts another save earned its outfits by are none of this one's
  S.outfitFacts = null
  // A save made before the trainer had a look hears of it from Oak, once, and of the outfits it
  // has earned
  if (!S.choosing && !S.look) await oakExplains($, 'look')
  await tellOutfits($)
}

// The look being made, one at random to start from when there's none yet
export function lookMade() {
  S.look ??= randomLook(Math.random, outfitsEarned())
  return S.look
}

// The look's reads and writes one at a time, as this session's presses and its ticks make them,
// so a press never reads the look before the one ahead of it has saved its own
let lookWrites = Promise.resolve()
export function lookInTurn(change) {
  const run = lookWrites.then(change)
  lookWrites = run.catch(() => null)
  return run
}

// The look, its presets, and the choices tried read again as saved, so what another session
// changed since is neither drawn stale nor written over; tried choices only ever add up. The
// Your Trainer tab draws again when the look, its presets, or the choices tried changed.
async function readLook($) {
  const shown = JSON.stringify([S.look, S.lookPresets, S.looksTried.length])
  S.look = lookOf(await $.store.get(TRAINER_LOOK_KEY)) ?? S.look
  S.lookPresets = presetsOf(await $.store.get(LOOK_PRESETS_KEY))
  S.looksTried = [...new Set([...triedOf(await $.store.get(LOOKS_TRIED_KEY)), ...S.looksTried])]
  if (JSON.stringify([S.look, S.lookPresets, S.looksTried.length]) !== shown) tabsChanged([LOOK_PANE_ID])
}
export function refreshLook($) {
  return lookInTurn(() => readLook($))
}

// The look saved, and the earned outfits' choices it wears counted as tried, so they're new no
// more. One worn before its outfit is earned, as a name in the welcome can dress you, is not, so
// it still shines as new once earned; nor one of a part that doesn't show, as the glasses' color
// without them.
export async function saveLook($) {
  const look = lookMade()
  const earned = outfitsEarned()
  const worn = LOOK_PARTS.filter(([part]) => partShows(part, look) && isOutfitChoice(part, look[part]) && choicesOpen(part, [[look[part]]], earned).length > 0).map(([part]) => part + ':' + look[part])
  if (worn.some((choice) => !S.looksTried.includes(choice))) {
    S.looksTried = [...new Set([...triedOf(await $.store.get(LOOKS_TRIED_KEY)), ...S.looksTried, ...worn])]
    await $.store.set(LOOKS_TRIED_KEY, S.looksTried)
  }
  await $.store.set(TRAINER_LOOK_KEY, look)
}

// An outfit's choice earned and never worn yet, marked new in the creator
export const isNewChoice = (part, value) => isOutfitChoice(part, value) && !S.looksTried.includes(part + ':' + value)
// Whether the cap's color shows, as the creator offers it: worn on a cap, a scarf, or mittens
export const capColorWorn = (look) => look.cap !== 'none' || look.extra === 'scarf' || look.extra === 'mittens'
// Whether the creator offers a part with the look: the cap's color as it shows, the glasses' with
// the researcher's round glasses on, any other always
export const partShows = (part, look) => (part === 'capColor' ? capColorWorn(look) : part === 'specsColor' ? look.extra === 'specs' : true)
// Every one of them the creator shows, like "cap:shiny"
export const newChoices = () =>
  LOOK_PARTS.filter(([part]) => partShows(part, lookMade()))
    .flatMap(([part, , choices]) => choicesOpen(part, choices, outfitsEarned()).filter(([value]) => isNewChoice(part, value)).map(([value]) => part + ':' + value))

// Every new choice counted as tried, so none is marked new any more, worn or not
async function seeAllChoices($) {
  const fresh = newChoices()
  if (fresh.length === 0) return
  S.looksTried = [...new Set([...S.looksTried, ...fresh])]
  await $.store.set(LOOKS_TRIED_KEY, S.looksTried)
  tabsChanged([LOOK_PANE_ID])
}

// The creator opened in its tab, in front; a look rolled to start from is saved at once, so
// closing it untouched keeps it
async function editLook($) {
  await readLook($)
  if (!S.look) {
    lookMade()
    await saveLook($)
  }
  await openLookPane($)
}

// Two looks the same as they show, a part neither shows, as the cap's color with no cap, aside
export const sameLook = (a, b) => LOOK_PARTS.every(([part]) => a[part] === b[part] || (!partShows(part, a) && !partShows(part, b)))

// The look worn kept as a preset, unless it's kept already or the presets are full
async function keepPreset($) {
  const look = lookMade()
  if ([...builtInPresets().map((p) => p.look), ...S.lookPresets].some((p) => sameLook(p, look))) return replyToast($, t('That look is a preset already.'))
  if (S.lookPresets.length >= PRESETS_MOST) return replyToast($, t('{n} presets are kept already: ✕ one to make room.', { n: PRESETS_MOST }))
  S.lookPresets = [...S.lookPresets, look]
  await $.store.set(LOOK_PRESETS_KEY, S.lookPresets)
}
// A short mark of a look, for a button to name the preset it was drawn for
export const lookMark = (look) => [...JSON.stringify(look)].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 1000003, 7).toString(36)
// The preset shown at index dropped: found by its look among the presets as saved now, so one
// another session moved is still the one dropped. A press drawn for another look than the one
// there now, as a second click lands once the first has dropped its preset, drops nothing.
async function forgetPreset($, index, mark) {
  const shown = S.lookPresets[index]
  if (!shown || lookMark(shown) !== mark) return
  await readLook($)
  S.lookPresets = S.lookPresets.filter((p) => !sameLook(p, shown))
  await $.store.set(LOOK_PRESETS_KEY, S.lookPresets)
}

// A press in the creator, in its turn: look-done closes it, look-random rolls a new look,
// look-keep keeps it as a preset, look-wear-<n> wears a preset, look-ask-<n> asks to drop one
// and look-forget-<n> drops it,
// look-wear-<id> wears a preset built in, look-seen marks every new choice seen, and
// look-<part>-<value> picks a part
export function pressLook($, key) {
  return lookInTurn(() => pressNow($, key))
}
async function pressNow($, key) {
  if (key === 'look-edit') return editLook($)
  if (key === 'look-done') {
    // A look rolled to start from as the tab drew, never saved, as a tab the desktop opened again
    // with the session draws it, is kept as the creator closes
    if (S.look && !lookOf(await $.store.get(TRAINER_LOOK_KEY))) await saveLook($)
    return $.ui.close({ id: LOOK_PANE_ID })
  }
  const [part, ...value] = key.slice('look-'.length).split('-')
  if (part === 'ask' && value[0] === 'none') drop(LOOK_PANE_ID)
  else if (part === 'ask') ask(LOOK_PANE_ID, 'forget', await $.clock.now(), value.join('-'))
  else if (part === 'forget') {
    if (await yesCounts($, LOOK_PANE_ID, 'forget', value.join('-'))) await forgetPreset($, Number(value[0]), value[1])
  }
  else if (part === 'seen') {
    await readLook($)
    await seeAllChoices($)
  } else if (part === 'keep') {
    await readLook($)
    await keepPreset($)
  } else {
    // Picked from the look as saved now, the parts another session changed kept
    const wanted = part === 'wear' ? (builtInPresets().find((p) => p.id === value[0])?.look ?? S.lookPresets[Number(value[0])]) : null
    await readLook($)
    if (part === 'random') S.look = randomLook(Math.random, outfitsEarned())
    else if (part === 'wear') S.look = wanted ?? lookMade()
    else {
      const choices = LOOK_PARTS.find(([p]) => p === part)?.[2] ?? []
      const picked = partValue(part, value.join('-'))
      // An outfit's choice not earned yet stays out of reach
      if (picked === undefined || !choicesOpen(part, choices, outfitsEarned()).some(([v]) => v === picked)) return
      S.look = { ...lookMade(), [part]: picked }
    }
    await saveLook($)
  }
  $.ui.invalidate('ui.render')
}

// The look a name given in the welcome dresses you in, kept at once, so the look step, or Cozy
// mode and the terminal with none, start from it. It only stands in for no look or the one a
// name gave you, saved under lookByName, still unchanged: a look you picked stays, even a preset a name gives
// too, and a name's look goes when the name does, the look step then starting afresh.
export function wearNamedLook($, name) {
  return lookInTurn(async () => {
    const saved = lookOf(await $.store.get(TRAINER_LOOK_KEY))
    const byName = lookOf(await $.store.get(LOOK_BY_NAME_KEY))
    if (saved && !(byName && sameLook(byName, saved))) return
    const look = namedLook(name)
    if (!look && !saved) return
    S.look = look ? { ...look } : null
    await $.store.set(LOOK_BY_NAME_KEY, look)
    if (look) await saveLook($)
    else await $.store.set(TRAINER_LOOK_KEY, null)
    $.ui.invalidate('ui.render')
  })
}

// A look rolled at random and kept, as a session with no creator to make one in has it, the
// gender of the look before, if any, kept
async function rollLook($, before) {
  const rolled = randomLook(Math.random, outfitsEarned())
  S.look = before ? { ...rolled, build: before.build } : rolled
  await saveLook($)
  $.ui.invalidate('ui.render')
}

// A save with no look saved rolls one, so your trainer walks on: a terminal's session settled,
// as a save from before trainers had one, or a partner chosen in a terminal or in Cozy mode,
// whose welcomes have no look step; read again in its turn, so a look another session saved
// meanwhile stays
export function rollMissingLook($) {
  return lookInTurn(async () => {
    if (S.choosing || lookOf(await $.store.get(TRAINER_LOOK_KEY))) return
    // A boy's build, as nobody picked one, so the Polish words keep one gender
    await rollLook($, { build: 'boy' })
  })
}

// The look worn kept as a preset before a roll replaces it, while there's room: what became of
// it, 'kept', 'preset' as one already, or 'replaced' with the presets full
async function keepBefore($, look) {
  if ([...builtInPresets().map((p) => p.look), ...S.lookPresets].some((p) => sameLook(p, look))) return 'preset'
  if (S.lookPresets.length >= PRESETS_MOST) return 'replaced'
  S.lookPresets = [...S.lookPresets, look]
  await $.store.set(LOOK_PRESETS_KEY, S.lookPresets)
  return 'kept'
}
// /pokemon look roll: the look as saved now kept, then a new one rolled, its gender kept; what
// became of the one before, or 'none' with none
async function rollAgain($) {
  await readLook($)
  const before = lookOf(await $.store.get(TRAINER_LOOK_KEY))
  const kept = before ? await keepBefore($, before) : 'none'
  await rollLook($, before)
  return kept
}

// /pokemon look boy|girl: the gender picked, the rest of the look kept
async function pickBuild($, build) {
  await readLook($)
  S.look = { ...lookMade(), build }
  await saveLook($)
  $.ui.invalidate('ui.render')
}

const ROLLED = {
  none: 'Your trainer has a new look! /pokemon look roll rolls another.',
  kept: 'Your trainer has a new look, the same gender! The look before is kept as a preset, to wear again on the desktop. /pokemon look roll rolls another.',
  preset: 'Your trainer has a new look, the same gender! The look before is one of your presets already. /pokemon look roll rolls another.',
  replaced: 'Your trainer has a new look, the same gender! Your presets are full, so the look before is replaced. /pokemon look roll rolls another.',
}

// /pokemon look: the creator, on the desktop; elsewhere, with no creator, how looks are made
// there, /pokemon look roll rolling a new one, and boy or girl picking the gender anywhere
export async function lookCommand($, typed = '') {
  if (typed === 'boy' || typed === 'girl') {
    await lookInTurn(() => pickBuild($, typed))
    return { text: t(typed === 'boy' ? 'Your trainer is a boy now.' : 'Your trainer is a girl now.') }
  }
  if (onDesktop()) {
    await lookInTurn(() => editLook($))
    return { text: t('Make your trainer in the Your Trainer tab.') }
  }
  if (typed !== 'roll') return { text: t('Your trainer is made on the desktop, where /pokemon look picks each part. Here /pokemon look roll rolls a new look, the same gender, and /pokemon look boy or girl picks the gender.') }
  return { text: t(ROLLED[await lookInTurn(() => rollAgain($))]) }
}
