// The dig site at the Ruins of Alph as the save keeps it: dug as each turn ends by the turn's work,
// by one session of those ending turns at once; a find given as it comes, quietly into the Bag but
// for the rare ones, the pit going down a layer now and then; the helpers from the Box, tiring and
// resting, rising in rank, taking turns by themselves, picked by hand, or none; the register of the
// kinds that dig, each with its gifts; and the dig in words, as the Ruins' tab and /pokemon dig
// tell it.
import { lettersWanted } from '../alph.js'
import { itemName, t } from '../i18n.js'
import { nameOf } from '../records.js'
import { ruinsOpen } from '../ruins.js'
import { dexKey } from '../dex.js'
import { rnd } from '../effects/draw.js'
import { canDig, DIG_FIND_MS, diggerOf, DIGGERS, digOf, digOn, findAt, FINDS_KEPT, GIFT_MOST, giftsOf, isMosaicWhole, isRareFind, isResting, KNACK_NAMES, LAYERS, layerOf, MOSAIC_LAYER, MOSAIC_PIECES, nextHelper, ORNAMENT_NAMES, ORNAMENTS, ornamentsOf, rankOf, rotated, strengthOf, withPiece } from '../ruinsdig.js'
import { S } from '../state.js'
import { isAway, isFainted, isHealing } from '../status.js'
import { partyList } from '../team.js'
import { isOpen } from '../trainerlevel.js'
import { letterName } from '../unown.js'
import { callUnown } from './alph.js'
import { giveItem, slipIn } from './bag.js'
import { note } from './journaling.js'
import { boxNames } from './labwork.js'
import { setDrawn, tabChangedAlone } from './panes.js'
import { ELM_PANE_ID, ROOM_PANE_ID } from './paneids.js'
import { claimedAsRead, restoreSettled } from './saving.js'
import { toast } from './toasts.js'
import { ALPH_DIG_CLAIM_KEY, ALPH_DIG_KEY, ALPH_DUE_KEY, ALPH_ORNAMENTS_KEY, MON_KEY } from '../storekeys.js'

// The mons that may help: a Ground or Rock one in your Box, out of your party, off the show here
// and in the session that picked last, no buddy, not kept on the Ranch, neither given to an agent
// type nor out working for a subagent, neither fainted nor healing, and neither asked for nor away
// at the Lab
const mayDig = (name, party) => canDig(name) && !party.includes(name) && name !== S.mon && name !== S.shownLast && !S.buddies.some((b) => b.name === name) && name !== S.ranchKept && !Object.values(S.partyAgents).includes(name) && !S.crew.some((m) => m.mon === name) && !isFainted(name) && !isHealing(name) && name !== S.labAsking && !isAway(name)
export function diggers() {
  const party = partyList()
  return boxNames()
    .filter((name) => mayDig(name, party))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)) || a.localeCompare(b))
}
// The helper picked while it may help; one gone to your party or the show helps again once back
const pickedOf = (dig) => (dig.helper && boxNames().includes(dig.helper) && mayDig(dig.helper, partyList()) ? dig.helper : null)
// The one digging now: the helper picked, but while it rests
const helperOf = (dig) => (pickedOf(dig) && !isResting(dig, dig.helper, S.nowMs) ? dig.helper : null)
// How the helpers are picked: taking turns by themselves, by hand, or none at all, as one picked
// by hand that left your Box for good is none
const modeOf = (dig) => (dig.auto ? 'auto' : dig.helper && boxNames().includes(dig.helper) ? 'manual' : 'none')
export const DIG_MODES = ['auto', 'manual', 'none']

// The mon on show in the session that picked last, while another session is open to show it
async function readShownLast($) {
  S.shownLast = S.sessionsOpen.length > 1 ? await $.store.get(MON_KEY) : null
}
// The dig as saved, read with the mon on show in another session, kept as this session last read
// it, the helper digging with it
export async function readDig($) {
  const raw = await $.store.get(ALPH_DIG_KEY)
  await readShownLast($)
  S.ruinsDig = digOf(raw)
  settleDigHelper()
  return raw
}
// The helper digging as what may help changes here, kept on the Ranch, put in the party, or
// shown, from the dig as last read, the Ruins' tab drawn again as it does, or as a helper rests or
// is rested again, for its 😴
export function settleDigHelper() {
  const helper = S.ruinsDig ? helperOf(S.ruinsDig) : null
  const resting = S.ruinsDig ? diggers().filter((name) => isResting(S.ruinsDig, name, S.nowMs)).join() : ''
  if (helper === S.digHelper && resting === S.digResting) return
  S.digHelper = helper
  S.digResting = resting
  tabChangedAlone(ELM_PANE_ID)
}

// The dig as the Ruins' tab shows it, each mon that may help with its strength and whether it rests
export async function digView($) {
  await readDig($)
  const dig = S.ruinsDig
  const helping = diggers()
  const helpers = helping.map((name) => ({ name, strength: strengthOf(dig, name, S.nowMs), resting: isResting(dig, name, S.nowMs) }))
  // The one picked by hand that can't dig now, in your party, on show, at the Lab, kept on the
  // Ranch, or down, to dig again once it can
  const away = modeOf(dig) === 'manual' && !pickedOf(dig) ? dig.helper : null
  // The work carried past a find shown as no more than the way to the next
  return { share: Math.min(1, dig.worked / DIG_FIND_MS), mode: modeOf(dig), picked: pickedOf(dig), away, helper: S.digHelper, helpers, register: registerOf(dig, helping), finds: dig.finds, found: dig.found, mosaic: dig.mosaic, ornaments: ornamentsOf(await $.store.get(ALPH_ORNAMENTS_KEY)) }
}

// The register: each kind that digs in your Box, in the Pokédex's order, with its gifts, its rank,
// and whether it digs, rests, or is away from the dig, in your party, on show, or at the Lab
const KINDS = Object.keys(DIGGERS)
function registerOf(dig, helping) {
  return boxNames()
    .filter(canDig)
    .sort((a, b) => KINDS.indexOf(dexKey(a)) - KINDS.indexOf(dexKey(b)) || a.localeCompare(b))
    .map((name) => ({ name, gifts: giftsOf(name), rank: rankOf(dig, name).name, total: dig.helpers[name]?.total ?? 0, digging: name === S.digHelper, resting: isResting(dig, name, S.nowMs), away: !helping.includes(name) }))
}

async function saveDig($, dig) {
  S.ruinsDig = dig
  settleDigHelper()
  await setDrawn($, ALPH_DIG_KEY, dig)
  tabChangedAlone(ELM_PANE_ID)
}
// Of two sessions writing the dig at once, one does; the other tries once more, from the dig as the
// first saved it
const DIG_TRIES = 2
// The dig as change makes it of the dig as saved, saved under the dig's claim while still as read,
// so a find another session saved meanwhile stays; change's null leaves it as it is
async function changeDig($, change) {
  for (let tries = 0; tries < DIG_TRIES; tries++) {
    const raw = await readDig($)
    const next = change(S.ruinsDig)
    if (!next) return
    if (await claimedAsRead($, ALPH_DIG_CLAIM_KEY, ALPH_DIG_KEY, raw)) return saveDig($, next)
  }
}

// A helper evolved digs on as what it became, its hours and its pick with it, unless its new kind
// already dug more on its own
export async function digMoved($, from, into) {
  if (!(await restoreSettled($))) return
  await changeDig($, (dig) => {
    if (dig.helper !== from && !dig.helpers[from]) return null
    const { [from]: moved, ...helpers } = dig.helpers
    const stays = !moved || !canDig(into) || (helpers[into]?.total ?? 0) > moved.total
    return { ...dig, helper: dig.helper === from ? into : dig.helper, helpers: stays ? helpers : { ...helpers, [into]: moved } }
  })
}

// A helper picked by hand, or none at all; one that can't help now, as a button drawn before it
// went, changes nothing
export async function pickHelper($, name) {
  if (!(await restoreSettled($))) return null
  let may = false
  await changeDig($, (dig) => {
    may = !name || diggers().includes(name)
    return may && (dig.helper !== name || dig.auto) ? { ...dig, helper: name, auto: false } : null
  })
  return may ? name : null
}

// How the helpers are picked: taking turns, one stepping in at once; by hand, the one picked kept,
// else the next rested, else the first, resting, while one may help; or none
export async function setMode($, mode) {
  if (mode === 'none') return pickHelper($, null)
  if (!(await restoreSettled($))) return
  await changeDig($, (dig) => {
    const helping = diggers()
    if (mode === 'manual' && helping.length === 0) return null
    const kept = modeOf(dig) === 'manual' ? dig.helper : pickedOf(dig)
    const next = mode === 'auto' ? rotated({ ...dig, auto: true }, helping, S.nowMs) : { ...dig, auto: false, helper: kept ?? nextHelper(dig, helping, S.nowMs) ?? helping[0] ?? null }
    return next.auto !== dig.auto || next.helper !== dig.helper ? next : null
  })
}

// A turn's end, its work's time given: the dig goes on by it, faster with a helper, which tires,
// and once it's dug far enough, it finds something. What it may find is read first, so nothing
// waits between the claim and the save.
export async function digTurn($, workMs) {
  if (!(workMs > 0) || !ruinsOpen() || !isOpen('bag') || !(await restoreSettled($))) return
  await readShownLast($)
  const still = await missing($)
  for (let tries = 0; tries < DIG_TRIES; tries++) {
    const raw = await $.store.get(ALPH_DIG_KEY)
    if (await claimedAsRead($, ALPH_DIG_CLAIM_KEY, ALPH_DIG_KEY, raw)) return dugOn($, digOf(raw), workMs, still)
  }
}
async function dugOn($, before, workMs, still) {
  const helping = diggers()
  const digger = diggerOf(before, helping, S.nowMs)
  const dig = digOn(before, workMs, { diggers: helping, now: S.nowMs })
  if (dig.worked < DIG_FIND_MS) {
    await saveDig($, dig)
    return risen($, before, dig, digger)
  }
  // Saved as found before it's given, so a session ending meanwhile never finds it twice, the
  // helper digging turning up its knack twice as often, and the layer dug what it favours
  const layer = LAYERS[layerOf(dig.found)]
  const find = { ...findAt(S.nowMs, still, digger && giftsOf(digger).knack, layer), at: S.nowMs }
  const mosaic = layerOf(dig.found) === MOSAIC_LAYER ? withPiece(dig.mosaic, S.nowMs, rnd(S.nowMs, 2, 43)) : dig.mosaic
  await saveDig($, { ...dig, worked: dig.worked - DIG_FIND_MS, finds: [...dig.finds, find].slice(-FINDS_KEPT), found: dig.found + 1, mosaic })
  risen($, before, dig, digger)
  deeper($, dig.found)
  await found($, find)
}
// A new layer the pit reached with a find told in the journal, and what it turns up more often
function deeper($, before) {
  const layer = LAYERS[layerOf(before + 1)]
  if (layerOf(before + 1) !== layerOf(before)) note($, 'quest', '⛏️ ' + t('The dig at the Ruins of Alph reached a new layer: {layer}!', { layer: t(layer.name) }) + ' ' + t(layer.favours))
}
// A rank its hours reached told in the journal, once they're saved
function risen($, before, dig, digger) {
  if (digger && rankOf(dig, digger) !== rankOf(before, digger)) note($, 'quest', '⛏️ ' + t('{name} rises to {rank} at the dig of the Ruins of Alph!', { name: nameOf(digger), rank: t(rankOf(dig, digger).name) }))
}

// What it may still find: the ornaments missing, and the letters the panels awake still miss, but
// those an Unown is already on its way with
async function missing($) {
  const have = ornamentsOf(await $.store.get(ALPH_ORNAMENTS_KEY))
  const due = await $.store.get(ALPH_DUE_KEY)
  return { ornaments: ORNAMENTS.filter((key) => !have[key]), letters: lettersWanted(S.unown).filter((letter) => !(Array.isArray(due) && due.includes(letter))) }
}

const AT_THE_DIG = 'at the dig site of the Ruins of Alph'
async function found($, find) {
  if (find.item) return isRareFind(find) ? giveItem($, find.item, t(AT_THE_DIG), true) : slipIn($, { [find.item]: 1 })
  if (find.ornament) {
    const have = ornamentsOf(await $.store.get(ALPH_ORNAMENTS_KEY))
    await setDrawn($, ALPH_ORNAMENTS_KEY, { ...have, [find.ornament]: find.at })
    tabChangedAlone(ROOM_PANE_ID)
    tabChangedAlone(ELM_PANE_ID)
    const words = t('The dig at the Ruins of Alph turned up an ancient ornament: {ornament}! It stands in the case in your room now.', { ornament: t(ORNAMENT_NAMES[find.ornament]) })
    toast($, '🏺 ' + words)
    return note($, 'item', words)
  }
  await callUnown($, find.letter)
  const words = t('A stone carved with the letter {letter} came up at the dig at the Ruins of Alph... and a wild {unown} is on its way!', { letter: find.letter.toUpperCase(), unown: letterName(find.letter) })
  toast($, '🗿 ' + words)
  note($, 'quest', words, 'unown')
}

// The layer dug in words: which of them, the next and how many finds before it, or the deepest; and
// what it turns up more often
const LAYER_MARKS = ['🟨', '🟫', '⬜', '🟪']
function layerLine(found) {
  const at = layerOf(found)
  const next = LAYERS[at + 1]
  const left = next && next.at - found
  const onward = !next ? t('the deepest') : left === 1 ? t('next, {layer}, after one more find', { layer: t(next.name) }) : t('next, {layer}, after {n} more finds', { layer: t(next.name), n: left })
  return LAYER_MARKS[at] + ' ' + t('Layer {n}/{all}: {layer}', { n: at + 1, all: LAYERS.length, layer: t(LAYERS[at].name) }) + ' · ' + onward
}

// What the Ruins' tab and /pokemon dig say of it: how far, the layer, the latest finds, and the
// ornaments found
const FINDS_SHOWN = 5
const BAR = 10
const barOf = (share) => '█'.repeat(Math.floor(share * BAR)) + '░'.repeat(BAR - Math.floor(share * BAR))
export const findName = (find) => (find.item ? itemName(find.item) : find.ornament ? t(ORNAMENT_NAMES[find.ornament]) : t('Stone carved with {letter}', { letter: find.letter.toUpperCase() }))
export const digLines = (dig) => [
  '⛏️ ' + barOf(dig.share) + ' ' + t('{n}% of the way to the next find', { n: Math.floor(dig.share * 100) }),
  layerLine(dig.found),
  t(LAYERS[layerOf(dig.found)].favours),
  dig.finds.length > 0 ? t('Latest finds: {finds}', { finds: dig.finds.slice(-FINDS_SHOWN).reverse().map(findName).join(', ') }) : t('Nothing found yet: something turns up about every three days of work.'),
  '🏺 ' + t('Ancient ornaments {n}/{all}', { n: Object.keys(dig.ornaments).length, all: ORNAMENTS.length }) + (Object.keys(dig.ornaments).length > 0 ? ': ' + ORNAMENTS.filter((key) => dig.ornaments[key]).map((key) => t(ORNAMENT_NAMES[key])).join(', ') : ''),
]

// The helper digging with its strength as a short bar, the one picked resting or away, one to step
// in, or every one resting
const STRENGTH_BAR = 5
const strengthBar = (share) => {
  const full = Math.max(1, Math.ceil(share * STRENGTH_BAR))
  return '▰'.repeat(full) + '▱'.repeat(STRENGTH_BAR - full)
}
export function helperLine(dig) {
  const helper = dig.helpers.find((h) => h.name === dig.picked)
  if (dig.away) return '🚶 ' + t('{name} is away from the dig; it helps again once it can.', { name: nameOf(dig.away) })
  if (!helper && (dig.mode !== 'auto' || dig.helpers.length === 0)) return null
  const rested = dig.helpers.some((h) => !h.resting)
  if (!helper || (helper.resting && dig.mode === 'auto' && rested)) return rested ? '⛏️ ' + t('A helper steps in as your next turn ends.') : '😴 ' + t('Every helper is resting; the first one rested steps in as a turn ends.')
  if (helper.resting) return '😴 ' + t('{name} is resting; the dig goes at its own pace meanwhile.', { name: nameOf(helper.name) })
  return '⛏️ ' + t('Digging now: {name} {bar}', { name: nameOf(helper.name), bar: strengthBar(helper.strength) })
}
// The register in words: its head, what its marks mean, and each kind with its rank, what it
// does now, and its gifts as dots; and how many kinds are still to find
const dots = (n) => '▰'.repeat(n) + '▱'.repeat(GIFT_MOST - n)
const kindsFound = (dig) => new Set(dig.register.map((entry) => dexKey(entry.name))).size
export const registerFull = (dig) => kindsFound(dig) === KINDS.length
export const registerHead = (dig) => t("📒 Diggers' register {n}/{all}", { n: kindsFound(dig), all: KINDS.length }) + (registerFull(dig) ? ' ✓' : '')
const doing = (entry) => (entry.digging ? ' ⛏️' : entry.resting ? ' 😴' : entry.away ? ' · ' + t('away from the dig') : '')
// The register sorted by a gift, best first, by knack, each knack's kinds together, or by hours
// dug, most first; kinds alike, and the register unsorted, in the Pokédex's order
const KNACK_ORDER = Object.keys(KNACK_NAMES)
const SORTS = { power: (entry) => -entry.gifts.power, stamina: (entry) => -entry.gifts.stamina, rest: (entry) => -entry.gifts.rest, knack: (entry) => KNACK_ORDER.indexOf(entry.gifts.knack), rank: (entry) => -entry.total }
export const REGISTER_SORTS = ['dex', ...Object.keys(SORTS)]
const sortedBy = (register, by) => (SORTS[by] ? [...register].sort((a, b) => SORTS[by](a) - SORTS[by](b)) : register)
export function registerLines(dig, by = 'dex') {
  const missing = KINDS.length - kindsFound(dig)
  return [
    t('⛏️ power · 💪 stamina · 😴 rest · 🎯 knack'),
    ...sortedBy(dig.register, by).flatMap((entry) => [
      nameOf(entry.name) + ' · ' + t(entry.rank) + doing(entry),
      '   ⛏️ ' + dots(entry.gifts.power) + '  💪 ' + dots(entry.gifts.stamina) + '  😴 ' + dots(entry.gifts.rest) + '  🎯 ' + t(KNACK_NAMES[entry.gifts.knack]),
    ]),
    ...(missing > 1 ? ['❔ ' + t('{n} more Ground or Rock kinds still to find for the register.', { n: missing })] : missing === 1 ? ['❔ ' + t('One more Ground or Rock kind still to find for the register.')] : []),
  ]
}

// A helper as its radio button names it, 😴 while it rests
export const helperLabel = (helper) => nameOf(helper.name) + (helper.resting ? ' 😴' : '')
export const COULD_HELP = 'A Ground or Rock mon in your Box, out of your party, could help at the dig.'

// The dig in words: how far, its helper and how the helpers are picked, or what could help, and
// what it found
const modeWords = (mode) =>
  mode === 'auto'
    ? t('🔄 Your helpers take turns by themselves; /pokemon dig <mon> picks one by hand, /pokemon dig none digs alone.')
    : mode === 'manual'
      ? t('✋ Your helper is picked by hand; /pokemon dig auto has them take turns, /pokemon dig none digs alone.')
      : t('🚫 No helper: /pokemon dig auto has your Ground or Rock mons take turns at the dig, or /pokemon dig <mon> picks one.')
// The mosaic's head: how many pieces are uncovered, ticked once it's whole
export const mosaicHead = (mosaic) => '🧩 ' + t('Ancient mosaic {n}/{all}', { n: mosaic.length, all: MOSAIC_PIECES }) + (isMosaicWhole(mosaic) ? ' ✓' : '')
export const digText = (dig) =>
  [t('⛏️ The dig site'), ...digLines(dig), ...(layerOf(dig.found) === MOSAIC_LAYER ? [mosaicHead(dig.mosaic)] : []), ...(dig.helpers.length > 0 ? [helperLine(dig), modeWords(dig.mode)] : [helperLine(dig), t(COULD_HELP)]).filter(Boolean)].join('\n')

// /pokemon dig [mon|none|auto|manual|list [sort]]: the dig, a helper picked for it, or none, the
// helpers taking turns or picked by hand, or the register, sorted as asked
export async function digCommand($, typed) {
  if (!ruinsOpen()) return { text: t('The Ruins of Alph open with your first Unown letter caught.') }
  if (typed === 'list' || typed.startsWith('list ')) {
    const by = typed.slice('list'.length).trim().toLowerCase() || 'dex'
    if (!REGISTER_SORTS.includes(by)) return { text: t('The register sorts by {sorts}.', { sorts: REGISTER_SORTS.join(', ') }) }
    const dig = await digView($)
    return { text: [registerHead(dig), ...registerLines(dig, by)].join('\n') }
  }
  if (DIG_MODES.includes(typed)) {
    await setMode($, typed)
    if (typed !== 'none' && diggers().length === 0) return { text: t(COULD_HELP) }
    return { text: typed === 'auto' ? t('Your helpers take turns at the dig now, each resting as it tires.') : typed === 'manual' ? t('The helper you pick keeps to the dig now, resting as it tires.') : t('The dig goes on without a helper.') }
  }
  if (typed) {
    const name = typed.toLowerCase()
    if (!(await pickHelper($, name))) return { text: t("{mon} can't help at the dig now: a Ground or Rock mon in your Box can, while it's out of your party, off the show, and not down.", { mon: typed }) }
    return { text: t('{name} helps at the dig now.', { name: nameOf(name) }) }
  }
  return { text: digText(await digView($)) }
}
