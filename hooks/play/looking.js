// The trainer you play as: made in the welcome after your name, or later in a tab of its own,
// opened from the Trainer Card's 🎨 button, Professor Oak's word, or /pokemon look, ✔ Done
// closing it. Each part picked is saved at once, under trainerLook, and up to PRESETS_MOST
// looks are kept as presets, under lookPresets, to wear again with a press.

import { choicesOpen, isOutfitChoice, LOOK_PARTS, lookOf, partValue, randomLook } from '../trainer-art.js'
import { builtInPresets, outfitsEarned, tellOutfits } from './outfits.js'
import { S } from '../state.js'
import { oakExplains } from './lore.js'
import { LOOK_PANE_ID, openLookPane, tabsChanged } from './panes.js'
import { replyToast } from './toasts.js'
import { t } from '../i18n.js'

export const PRESETS_MOST = 6

// The saved presets, each a look as lookOf makes it sound, the rest left out
const presetsOf = (saved) => (Array.isArray(saved) ? saved.map(lookOf).filter(Boolean).slice(0, PRESETS_MOST) : [])

const triedOf = (saved) => (Array.isArray(saved) ? saved.filter((choice) => typeof choice === 'string') : [])

export async function loadLook($) {
  S.look = lookOf(await $.store.get('trainerLook'))
  S.looksTried = triedOf(await $.store.get('looksTried'))
  S.lookPresets = presetsOf(await $.store.get('lookPresets'))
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
// Your Trainer tab draws again when the look or its presets changed.
async function readLook($) {
  const shown = JSON.stringify([S.look, S.lookPresets])
  S.look = lookOf(await $.store.get('trainerLook')) ?? S.look
  S.lookPresets = presetsOf(await $.store.get('lookPresets'))
  S.looksTried = [...new Set([...triedOf(await $.store.get('looksTried')), ...S.looksTried])]
  if (JSON.stringify([S.look, S.lookPresets]) !== shown) tabsChanged([LOOK_PANE_ID])
}
export function refreshLook($) {
  return lookInTurn(() => readLook($))
}

// The look saved, and the outfits' choices it wears counted as tried, so they're new no more
export async function saveLook($) {
  const look = lookMade()
  const worn = LOOK_PARTS.map(([part]) => part + ':' + look[part]).filter((choice) => isOutfitChoice(...choice.split(':')))
  if (worn.some((choice) => !S.looksTried.includes(choice))) {
    S.looksTried = [...new Set([...triedOf(await $.store.get('looksTried')), ...S.looksTried, ...worn])]
    await $.store.set('looksTried', S.looksTried)
  }
  await $.store.set('trainerLook', look)
}

// An outfit's choice earned and never worn yet, marked new in the creator
export const isNewChoice = (part, value) => isOutfitChoice(part, value) && !S.looksTried.includes(part + ':' + value)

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

export const sameLook = (a, b) => LOOK_PARTS.every(([part]) => a[part] === b[part])

// The look worn kept as a preset, unless it's kept already or the presets are full
async function keepPreset($) {
  const look = lookMade()
  if ([...builtInPresets().map((p) => p.look), ...S.lookPresets].some((p) => sameLook(p, look))) return replyToast($, t('That look is a preset already.'))
  if (S.lookPresets.length >= PRESETS_MOST) return replyToast($, t('{n} presets are kept already: ✕ one to make room.', { n: PRESETS_MOST }))
  S.lookPresets = [...S.lookPresets, look]
  await $.store.set('lookPresets', S.lookPresets)
}
// The preset shown at index dropped: found by its look among the presets as saved now, so one
// another session moved is still the one dropped
async function forgetPreset($, index) {
  const shown = S.lookPresets[index]
  if (!shown) return
  await readLook($)
  S.lookPresets = S.lookPresets.filter((p) => !sameLook(p, shown))
  await $.store.set('lookPresets', S.lookPresets)
}

// A press in the creator, in its turn: look-done closes it, look-random rolls a new look,
// look-keep keeps it as a preset, look-wear-<n> and look-forget-<n> wear or drop a preset,
// look-wear-<id> wears a preset built in, and look-<part>-<value> picks a part
export function pressLook($, key) {
  return lookInTurn(() => pressNow($, key))
}
async function pressNow($, key) {
  if (key === 'look-edit') return editLook($)
  if (key === 'look-done') {
    // A look rolled to start from as the tab drew, never saved, as a tab the desktop opened again
    // with the session draws it, is kept as the creator closes
    if (S.look && !lookOf(await $.store.get('trainerLook'))) await saveLook($)
    return $.ui.close({ id: LOOK_PANE_ID })
  }
  const [part, ...value] = key.slice('look-'.length).split('-')
  if (part === 'forget') await forgetPreset($, Number(value[0]))
  else if (part === 'keep') {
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

// /pokemon look: the creator, on the desktop
export async function lookCommand($) {
  if (S.bandSurface !== 'desktop') return { text: t('Your trainer is made on the desktop: /pokemon look there opens it in a tab.') }
  await lookInTurn(() => editLook($))
  return { text: t('Make your trainer in the Your Trainer tab.') }
}
