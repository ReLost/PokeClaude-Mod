// Setting off for Johto, and Professor Elm's starter once there. Once Champion, out of Cozy mode,
// the Johto tab the banner atop the Gyms tab opens, or /pokemon johto go, sets off: Gold and
// Silver's rules start at once, and the S.S. Aqua sails with the next day, the journey going on
// at New Bark Town then and Kanto's waiting where it was. Once it has sailed, Professor Oak passes on Elm's word, three to
// pick from, the Gyms tab's banner holding them too, and your rival takes the one strong against
// yours. Cozy mode, with no journey there, has Elm send one as gen 2 comes, of your first
// partner's type, or any of the three for a partner of none. Elm gives one starter a save: his
// Cozy gift is the one he has for you when you set off, and once you have set off, none comes in
// Cozy mode.

import { TICK_MS } from '../constants.js'
import { firstStarter } from '../gyms.js'
import { departed, ELM_NEWS, ELM_STARTERS, goldSilver, JOHTO_WAITS_NEWS, johtoOf, johtoWaits, RIVAL_TAKES } from '../johto.js'
import { journeyRegion, sailed } from '../routes.js'
import { cozyAside } from '../modes.js'
import { hasKey } from '../keyitems.js'
import { sailing } from '../orange.js'
import { displayName } from '../names.js'
import { listJohto } from '../sprites.js'
import { S } from '../state.js'
import { bySurface } from '../surface.js'
import { keepCaught } from './battling.js'
import { logOnce } from './errors.js'
import { oakTells } from './guide.js'
import { oakExplains } from './lore.js'
import { dropNews } from './quiz.js'
import { note } from './journaling.js'
import { isChampion, loadRoster } from './league.js'
import { panesChanged } from './panes.js'
import { claimedAsRead, claimOnce, restoreSettled } from './saving.js'
import { toast } from './toasts.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { DEX_KEY, ELM_CALL_KEY, ELM_STARTER_KEY, JOHTO_KEY, JOHTO_PICK_KEY, JOHTO_TOLD_KEY, REGION_KEY } from '../storekeys.js'

const STARTER_LEVEL = 5
const CHECK_TICKS = 60000 / TICK_MS
// Your first partner's kind, and Elm's of its type
const MATCHES = { bulbasaur: 'chikorita', charmander: 'cyndaquil', squirtle: 'totodile' }

// Setting off takes the S.S. Aqua Ticket, from 1.5.0 Drake's to give, and never while you sail the
// Orange Islands
export const canDepart = () => !S.cozy && isChampion() && !departed() && hasKey('aqua') && !sailing()
// Elm's three waiting for your pick, from the day the ship sails
export const starterWaits = () => !S.cozy && sailed() && !S.johto.starter

// The day after ms, in local time
function dayAfter(ms) {
  const at = new Date(ms)
  return dayKey(new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1).getTime())
}

// /pokemon johto [go|<starter>]: where Johto stands with no word, go to set off, a starter's name
// to pick it
export function johtoCommand($, typed) {
  if (typed === 'go') return depart($)
  if (typed !== '') return pickElmStarter($, typed)
  if (S.cozy) return cozyAside('The journey to Johto', 'is')
  if (canDepart()) return { text: t('⛵ Johto waits! Your S.S. Aqua Ticket takes you there: /pokemon johto go sets off, and the ship sails with the next day.') }
  if (starterWaits()) return { text: elmWords() }
  if (departed() && !sailed()) return { text: t('⛵ The S.S. Aqua sails for Johto with the next day: your journey goes on at New Bark Town.') }
  if (departed() && journeyRegion() === 'kanto') return { text: t('Your journey is back in Kanto: /pokemon travel <place> takes you to Johto for a day, and /pokemon travel stay <place> for good, to New Bark Town or a place you worked a day at there.') }
  if (departed()) return { text: t("You've set off for Johto: /pokemon map lists its places, and /pokemon travel takes you back to Kanto for a day or for good.") }
  return { text: departShut() }
}

// Why the S.S. Aqua doesn't take you yet: no Champion yet, the Orange Islands still sailed, or the
// ticket not yours
export const departShut = () =>
  !isChampion()
    ? t('The S.S. Aqua takes a Champion to Johto: enter the Hall of Fame first.')
    : sailing()
      ? t('⛵ Johto waits till your journey is home from the Orange Islands.')
      : t("The S.S. Aqua Ticket isn't yours yet.")

// Two presses at once set off once
let departing = null
export function depart($) {
  departing ??= departNow($).finally(() => (departing = null))
  return departing
}
async function departNow($) {
  if (S.cozy) return cozyAside('The journey to Johto', 'is')
  if (departed()) return { text: t("You've set off for Johto already.") }
  if (!canDepart()) return { text: departShut() }
  S.nowMs = await $.clock.now()
  // Elm's gift in Cozy mode before is his starter here too, so he offers no other
  const sent = (await $.store.get(ELM_STARTER_KEY))?.value
  const johto = { departed: dayKey(S.nowMs), ...(ELM_STARTERS.includes(sent) ? { starter: sent } : {}) }
  const move = { name: 'johto', day: dayAfter(S.nowMs), from: 'kanto' }
  await $.store.set(JOHTO_KEY, johto)
  await $.store.set(REGION_KEY, move)
  S.johto = johtoOf(johto)
  S.regionMove = move
  listJohto()
  // Silver's team grows from the one he took, Elm's gift from Cozy mode setting it already
  if (S.johto.starter) await loadRoster($)
  note($, 'event', t('Set off for Johto on the S.S. Aqua'))
  oakExplains($, 'johto-babies').catch((err) => logOnce($, err))
  panesChanged()
  $.ui.invalidate('ui.render')
  return { text: t("⛵ The S.S. Aqua sails for Johto with the next day: your journey goes on at New Bark Town, and Kanto waits where you left it. Gold and Silver's rules start now: Dark and Steel join the types, Magnemite and Magneton are Steel too, and Ghost hits Psychic hard.") }
}

// Elm's word as Oak passes it on, with how to pick
const elmWords = () =>
  t(bySurface('Professor Elm called from his lab in New Bark Town: three Pokémon wait there, and one is yours to keep! Pick one below.', 'Professor Elm called from his lab in New Bark Town: three Pokémon wait there, and one is yours to keep! /pokemon johto <name> picks one: {names}.'), { names: ELM_STARTERS.map(displayName).join(', ') })

// Oak's word of Johto waiting, its button to the Johto tab, where the ship sets off, till you do
export function johtoWaitsNewsOf(news) {
  if (news !== JOHTO_WAITS_NEWS || !canDepart()) return null
  const says = bySurface(
    'Champion, Professor Elm called from New Bark Town, in Johto to the west: a hundred Pokémon never seen in Kanto live there, and eight new gyms wait. Your S.S. Aqua Ticket takes you, from the Johto tab.',
    'Champion, Professor Elm called from New Bark Town, in Johto to the west: a hundred Pokémon never seen in Kanto live there, and eight new gyms wait. Your S.S. Aqua Ticket takes you: /pokemon johto go sets off.',
  )
  return { cozy: false, show: { key: 'johto-go', label: '⛵ Open Johto' }, says: t(says), story: true }
}

// Oak's news of Elm's call, its buttons the three, till one is picked
export function elmNewsOf(news) {
  if (news !== ELM_NEWS || S.johto?.starter) return null
  return { cozy: false, show: null, says: elmWords(), story: true, choices: ELM_STARTERS.map((key) => ({ key: 'oak-elm:' + key, label: displayName(key) })) }
}

// The starter picked, from a button or /pokemon johto <name>; two presses at once are one pick
let choosing = null
export function pickElmStarter($, typed) {
  choosing ??= chooseNow($, String(typed).toLowerCase()).finally(() => (choosing = null))
  return choosing
}
async function chooseNow($, typed) {
  if (S.cozy) return cozyAside('The journey to Johto', 'is')
  const mon = ELM_STARTERS.find((key) => key === typed || displayName(key).toLowerCase() === typed)
  if (!mon) return { text: t('Pick one of Professor Elm\'s three: {names}.', { names: ELM_STARTERS.map(displayName).join(', ') }) }
  S.nowMs = await $.clock.now()
  if (!starterWaits()) return { text: departed() && !S.johto.starter ? t('Professor Elm waits for you in New Bark Town, once the S.S. Aqua has sailed.') : t('Professor Elm has no Pokémon waiting for you now.') }
  const saved = await $.store.get(JOHTO_KEY)
  if (johtoOf(saved)?.starter || !(await claimedAsRead($, JOHTO_PICK_KEY, JOHTO_KEY, saved))) return { text: t('Professor Elm has no Pokémon waiting for you now.') }
  const picked = { ...saved, starter: mon }
  await $.store.set(JOHTO_KEY, picked)
  listJohto()
  let kept
  try {
    kept = await keepCaught($, { mon, key: mon, variant: 'default', story: t("Professor Elm's gift in New Bark Town"), level: STARTER_LEVEL })
  } catch (err) {
    // A starter that didn't reach the box, a restore under way or a write failing, waits to be
    // picked again
    await $.store.set(JOHTO_KEY, saved)
    throw err
  }
  S.johto = johtoOf(picked)
  // Silver's team grows from the one he took
  await loadRoster($)
  await dropNews($, ELM_NEWS)
  note($, 'gift', t("Professor Elm's gift in New Bark Town") + ': ' + displayName(mon), mon)
  panesChanged()
  $.ui.invalidate('ui.render')
  const joined = kept === 'joined' ? t('{name} (Lv. {level}) joined your box!', { name: displayName(mon), level: STARTER_LEVEL }) : t('{name} is already in your box, so it is marked in your Pokédex.', { name: displayName(mon) })
  return { text: joined + ' ' + t('On your way out, a red-haired boy ran from the lab with {rival}, the one strong against yours. Professor Elm is calling the police.', { rival: displayName(RIVAL_TAKES[mon]) }) }
}

// Once a minute, gen 2's mons listed once Johto opens, Oak's word of Johto once you are Champion,
// Elm's call once the ship has sailed, and in
// Cozy mode his gift once gen 2 comes, for a trainer who never set off, whose starter Elm keeps
// for the journey
export function stepJohto($) {
  if (S.tick % CHECK_TICKS !== 0 || S.choosing) return
  if (goldSilver()) listJohto()
  if (canDepart()) tellJohtoWaits($).catch((err) => logOnce($, err))
  if (starterWaits()) callElm($).catch((err) => logOnce($, err))
  if (S.cozy && !departed() && !johtoWaits()) sendCozyStarter($).catch((err) => logOnce($, err))
}

// Each told once a save
async function callElm($) {
  if (await claimOnce($, ELM_CALL_KEY, Boolean, dayKey(S.nowMs))) await oakTells($, ELM_NEWS)
}
async function tellJohtoWaits($) {
  if (await claimOnce($, JOHTO_TOLD_KEY, Boolean, dayKey(S.nowMs))) await oakTells($, JOHTO_WAITS_NEWS)
}

async function sendCozyStarter($) {
  if ((await $.store.get(ELM_STARTER_KEY)) || !(await restoreSettled($))) return
  const dex = await $.store.get(DEX_KEY)
  const mon = MATCHES[firstStarter(dex)] ?? ELM_STARTERS[Math.floor(Math.random() * ELM_STARTERS.length)]
  if (!(await claimOnce($, ELM_STARTER_KEY, Boolean, mon))) return
  listJohto()
  let kept
  try {
    kept = await keepCaught($, { mon, key: mon, variant: 'default', story: t('A gift from Professor Elm'), level: STARTER_LEVEL })
  } catch (err) {
    // A gift that didn't reach the box goes again, the claim let go
    await $.store.delete(ELM_STARTER_KEY)
    throw err
  }
  if (kept !== 'joined') return
  note($, 'gift', t('A gift from Professor Elm') + ': ' + displayName(mon), mon)
  toast($, t('Professor Elm of New Bark Town sent you a {mon}, as the Pokémon of Johto come to Kanto. It joined your box!', { mon: displayName(mon) }))
  $.ui.invalidate('ui.render')
}
