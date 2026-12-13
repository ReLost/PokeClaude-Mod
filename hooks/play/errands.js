// The errands in play: met on their place's day, moved on by what happens in any session,
// and done, giving what they give, or waiting for you to pick it. play/errandpane.js draws
// the person.

import { displayName } from '../names.js'
import { ERRANDS, errandsAfter, errandsHelped, errandsOf, errandToHelp, errandToMeet, FOSSILS, fossilsIn, isClaim, isFinished, isPicking, pickHint, pickLabel, rewardsOf, rewardWords, pickNamed, pickShort, picksWords, runningErrands, taskLine, tradeHas } from '../errands.js'
import { bagOf, ITEMS } from '../items.js'
import { storyPlaces } from '../gates.js'
import { tellKeyItems } from './keynews.js'
import { ROUTES } from '../routes.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { backUp } from '../backups.js'
import { levelOf, nameOf, ownsKind } from '../records.js'
import { inBox, isGone } from '../status.js'
import { bagNow, giveBundle, giveItem, takeItem, withArticle } from './bag.js'
import { keepCaught } from './battling.js'
import { logOnce } from './errors.js'
import { note } from './journaling.js'
import { panesChanged } from './panes.js'
import { ask, drop } from './asks.js'
import { replyToast, toast } from './toasts.js'
import { leaveBlock, leaveBox } from './trading.js'
import { claimedAsRead, claimOnce, freshen, restoreSettled } from './saving.js'
import { tip } from './tips.js'
import { bySurface } from '../surface.js'
import { itemName, t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { PANE_ID } from './paneids.js'
import { BAG_KEY, DEBUG_KEY, ERRANDS_HIDDEN_KEY, ERRANDS_KEY, LAB_TAKE_CLAIM_KEY, TRUCK_CLAIM_KEY, TRUCK_KEY, TURNS_TOTAL_KEY } from '../storekeys.js'
import { TRUCK_PLACE, truckHere, truckOf } from '../truck.js'

// How long the person stays under the scene after a word, while nothing waits on you, and
// after their thanks for what they gave
const SAID_MS = 10 * 60 * 1000
const THANKS_MS = 2 * 60 * 1000

const placeOf = (errand) => ROUTES.find((p) => p.name === errand.at)
export const whoAt = (errand) => t('{who} at {place}', { who: t(errand.who), place: placeOf(errand).icon + ' ' + errand.at })
const said = (key, words, ms = SAID_MS) => {
  S.npcSaid = { key, words, until: S.nowMs + ms, ready: words === t(READY) }
}

// The people sent off till tomorrow by their ✕, in every session, under the store's
// errandsHidden as { [key]: day }
const hiddenOf = (saved) => Object.fromEntries(Object.entries(saved && typeof saved === 'object' ? saved : {}).filter(([key, day]) => Object.hasOwn(ERRANDS, key) && typeof day === 'string'))
export const isHidden = (key) => S.errandsHidden[key] === dayKey(S.nowMs)

// The people sent off as saved, as a session starts and as another session sends one off
export async function loadHidden($) {
  const hidden = hiddenOf(await $.store.get(ERRANDS_HIDDEN_KEY))
  if (JSON.stringify(hidden) === JSON.stringify(S.errandsHidden)) return
  S.errandsHidden = hidden
  panesChanged()
  $.ui.invalidate('ui.render')
}

// The person under the scene sent off till tomorrow, as their ✕ asks, their words gone with
// them; a reward they hold waits, the Bag's button bringing it back.
export async function sendOff($, key) {
  drop(PANE_ID, 'close')
  if (S.npcSaid?.key === key) S.npcSaid = null
  await setHidden($, key, true)
}

// One sent off today called back under the scene, as the Bag's button asks
export function callBack($, key) {
  return setHidden($, key, false)
}

// A person hidden till tomorrow or shown again, as saved, the days past let go as it's written
async function setHidden($, key, hidden) {
  const today = dayKey(S.nowMs)
  const kept = Object.entries(hiddenOf(await $.store.get(ERRANDS_HIDDEN_KEY))).filter(([other, day]) => day === today && other !== key)
  S.errandsHidden = { ...Object.fromEntries(kept), ...(hidden ? { [key]: today } : {}) }
  await $.store.set(ERRANDS_HIDDEN_KEY, S.errandsHidden)
  panesChanged()
  $.ui.invalidate('ui.render')
}

// What happened moves the errands on: turn, with the turn's ms of work, after which today's
// place's errand may be met; caught, with the mon; care; cleanWin; or courier, a courier's step of
// one, answering the errand it stepped. A pick too. One at a
// time, as the store is read and written for each.
let errandWrites = Promise.resolve()
export function errandEvent($, event, detail = null) {
  errandWrites = errandWrites.then(() => moveErrands($, event, detail)).catch((err) => logOnce($, err))
  return errandWrites
}

// The errands as saved, written again with only reads between, so another session's write in
// the meantime is lost as rarely as can be
async function moveErrands($, event, detail) {
  if (S.cozy) return
  const meeting = event === 'turn' ? await meetErrand($) : null
  const saved = errandsOf(await $.store.get(ERRANDS_KEY))
  const helped = event === 'courier' ? errandToHelp(saved) : null
  let errands = event === 'turn' ? errandsAfter(errandsAfter(saved, 'turn'), 'work', detail) : event === 'courier' ? errandsHelped(saved) : errandsAfter(saved, event, detail)
  // Met by another session meanwhile, the fossils the Lab took here go back
  const meets = meeting && !errands[meeting.key]
  if (meeting && !meets) for (const fossil of meeting.record.took ?? []) await giveItem($, fossil, t('back from the Cinnabar Lab'), true)
  if (meets) errands = { ...errands, [meeting.key]: meeting.record }
  // Gifts given as they are met are marked given before they give, so no other session gives
  // them twice; one of the Bag's waits for the Bag to open. A task's reward waits for your Take.
  // One with no task met but not given yet, as debug's /pokemon errand leaves it, is given too.
  const giving = runningErrands(errands).filter((key) => isFinished(key, errands[key]) && !ERRANDS[key].picks && !ERRANDS[key].trade && !isClaim(key) && (ERRANDS[key].opens !== 'bag' || isOpen('bag')))
  if (JSON.stringify(errands) === JSON.stringify(saved) && giving.length === 0) return
  for (const key of giving) errands = withGiven(errands, key)
  const wanted = errands
  errands = await saveChanges($, saved, errands)
  if (meets) meetSaid($, meeting.key)
  for (const key of runningErrands(errands).filter((k) => isPicking(k, errands[k]) && !isPicking(k, saved[k]) && !ERRANDS[k].trade)) {
    const words = isClaim(key) ? t(READY) : t(ERRANDS[key].thanks, ERRANDS[key].vars)
    said(key, words)
    toast($, t('💬 {who}: “{words}” {after}', { who: whoAt(ERRANDS[key]), words, after: pickHint(key) }))
  }
  // Each gift given here only as marked given here, not by another session meanwhile
  for (const key of giving.filter((k) => errands[k]?.given === wanted[k]?.given)) await giveFor($, key, saved[key] ?? errands[key], errands)
  // The errand a courier helped, only as its step was saved, not left as another session left it
  return helped && JSON.stringify(errands[helped]) === JSON.stringify(wanted[helped]) ? helped : null
}

// What a person says as your task is done, its reward waiting for your Take
export const READY = "It's ready for you!"

async function saveErrands($, errands) {
  await $.store.set(ERRANDS_KEY, errands)
  S.errands = errands
  panesChanged()
  $.ui.invalidate('ui.render')
}

// The errands this session changed from base, written over what any session saved since: only
// its own changes go in, an errand another session ended or gave meanwhile staying so, so no
// reward comes twice and none is lost; the errands as written
async function saveChanges($, base, ours) {
  const latest = errandsOf(await $.store.get(ERRANDS_KEY))
  const merged = { ...latest }
  for (const key of new Set([...Object.keys(base), ...Object.keys(ours)])) {
    if (JSON.stringify(ours[key]) === JSON.stringify(base[key])) continue
    // Given by another session meanwhile, as its own stamp says, it stays as that session left it
    if ((key in base && !(key in latest)) || (latest[key]?.given && latest[key].given !== ours[key]?.given)) continue
    if (key in ours) merged[key] = ours[key]
    else delete merged[key]
  }
  await saveErrands($, merged)
  return merged
}

// The errand to meet at today's places, the journey's or a trip's, if any, as { key, record }:
// the Lab takes the fossils in the bag as last saved, and is met only with some it took
async function meetErrand($) {
  // Today's, and those a gym's gate waited on too long brings to you
  const places = storyPlaces()
  if (places.length === 0) return null
  const bag = bagOf(await $.store.get(BAG_KEY))
  const errands = errandsOf(await $.store.get(ERRANDS_KEY))
  const key = places.map((place) => errandToMeet(errands, place, isOpen, bag)).find(Boolean)
  if (!key) return null
  if (!ERRANDS[key].again) return { key, record: { met: S.nowMs, done: 0 } }
  const took = []
  for (const fossil of fossilsIn(bag)) if (await takeItem($, fossil)) took.push(fossil)
  return took.length > 0 ? { key, record: { met: S.nowMs, done: 0, took } } : null
}

// What the person met says, with their task; a Trader whose mon you have, that you're set
function meetSaid($, key) {
  const errand = ERRANDS[key]
  const meet = t(errand.trade && tradeHas(key) ? errand.owned : errand.meet, errand.vars)
  said(key, meet)
  const task = errand.goal > 0 ? ' ' + taskLine(key, 0) + '.' : ''
  toast($, t('💬 {who}: “{words}”{task}', { who: whoAt(errand), words: meet, task }))
  const lists = bySurface("Someone along the way asked you for a hand. Their task moves on as you work, and the Today strip's ▾ lists it.", 'Someone along the way asked you for a hand. Their task moves on as you work, and /pokemon today lists it.')
  if (errand.goal > 0) tip($, 'errand', t(lists)).catch((err) => logOnce($, err))
  note($, 'errand', t('Met {who}', { who: whoAt(errand) }) + (task ? ':' + task : ''))
}

// An errand marked given, the Lab's put aside, its fossils counted revived, so it can be met again
function withGiven(errands, key) {
  if (!ERRANDS[key].again) return { ...errands, [key]: { ...errands[key], given: S.nowMs } }
  const { [key]: done, ...rest } = errands
  return { ...rest, revived: [...(errands.revived ?? []), ...(done.took ?? [])] }
}

// What a done errand gives: an item, a mon, or the Lab's fossils brought back; gives what came,
// a line each
async function giveFor($, key, record, errands) {
  const errand = ERRANDS[key]
  // One with no task gives as you meet, so the bubble keeps what they said first, else their
  // thanks would come with nothing before them
  const thanks = t(errand.thanks, errand.vars)
  said(key, errand.goal === 0 && !errand.again ? t(errand.meet, errand.vars) + ' ' + thanks : thanks, THANKS_MS)
  // Every fossil the Lab brought back given at once, told in one toast, so none is missed under
  // the next
  if (errand.again) {
    const came = []
    for (const fossil of record.took ?? []) came.push(await keepGift($, errand, FOSSILS[fossil], t('Revived from the {fossil} at the Cinnabar Lab', { fossil: itemName(fossil) })))
    toast($, t('💬 {who}: “{words}” {after}', { who: whoAt(errand), words: thanks, after: came.map((gift) => gift.joined).join(' ') }))
    for (const gift of came) await gift.candy()
    return came.map((gift) => gift.joined)
  }
  // A key item, as Bill's ticket, held once given, told as it comes
  if (errand.key) {
    toast($, t('💬 {who}: “{words}”', { who: whoAt(errand), words: thanks }))
    await tellKeyItems($)
    return [thanks]
  }
  const gift = errand.gives(errands)
  if (!ITEMS.includes(gift)) return [await giveMon($, errand, gift)]
  toast($, t('💬 {who}: “{words}”', { who: whoAt(errand), words: t(errand.thanks, errand.vars) }))
  await giveItem($, gift, t('from {who}', { who: t(errand.who) }), true)
  return [t('You took the {item}.', { item: itemName(gift) })]
}

// A mon given by someone, giver as { who, at, level, thanks }, an errand's or the story's,
// joins at the giver's level, its story a gift unless another is told; one of a kind already in
// the box comes as a Rare Candy instead, while the Bag is open, and one that ran away comes back
export async function giveMon($, giver, mon, story = t('A gift from the {who} at {at}', { who: t(giver.who), at: giver.at })) {
  const { joined, candy } = await keepGift($, giver, mon, story)
  toast($, t('💬 {who}: “{words}” {after}', { who: whoAt(giver), words: t(giver.thanks, giver.vars), after: joined }))
  await candy()
  return joined
}
// The mon given kept, with its Journal line, answering what became of it, for its giver's toast,
// and what gives the Rare Candy for one already in the box, after that toast
async function keepGift($, giver, mon, story) {
  const kept = await keepCaught($, { mon, key: mon, variant: 'default', story, level: giver.level })
  const name = displayName(mon)
  const candy = kept === 'known' && isOpen('bag')
  const joined = {
    back: t('{name} came back to you!', { name }),
    known: candy ? t('You have {a} already? Then take this Rare Candy instead!', { a: withArticle(name), name }) : t('{name} is already in your box, so it is marked in your Pokédex.', { name }),
    joined: t('{name} (Lv. {level}) joined your box!', { name, level: giver.level }),
  }[kept]
  note($, 'gift', story + ': ' + name, mon)
  return { joined, candy: () => (candy ? giveItem($, 'Rare Candy', t('from {who}', { who: t(giver.who) }), true) : null) }
}

// /pokemon pick <what>: the pick of an errand waiting on one, given, in turn with the events
export function pickCommand($, typed) {
  const reply = errandWrites.then(() => pickNow($, typed.trim()))
  errandWrites = reply.catch((err) => logOnce($, err))
  return reply
}

async function pickNow($, typed) {
  if (S.cozy) return { text: t('Errands wait while Cozy mode is on.') }
  const errands = errandsOf(await $.store.get(ERRANDS_KEY))
  const [wants, confirm] = typed.toLowerCase().split(/\s+/)
  if (S.tradeTried && ERRANDS[S.tradeTried].trade.wants === wants) return tradeTryPress($, confirm === 'confirm')
  const trading = runningErrands(errands).find((k) => ERRANDS[k].trade?.wants === wants && isPicking(k, errands[k]))
  if (trading) return tradeNow($, errands, trading, confirm === 'confirm')
  const waiting = runningErrands(errands).filter((k) => isPicking(k, errands[k]) && !ERRANDS[k].trade)
  if (waiting.length === 0) return { text: typed.toLowerCase().startsWith(TAKE_WORD + ' ') ? t("That's been taken already.") : t('Nobody is waiting on a pick of yours.') }
  const key = waitingFor(waiting, errands, typed)
  if (!key) return { text: typed.toLowerCase().startsWith(TAKE_WORD + ' ') ? t("That's been taken already.") : t('Nothing waiting goes by that name. {hint}', { hint: pickHint(waiting[0]) }) }
  if (isClaim(key)) return claimNow($, errands, key)
  const errand = ERRANDS[key]
  const pick = typed ? pickNamed(key, typed) : null
  if (!pick) return { text: t('Pick {picks}, like /pokemon pick {first}.', { picks: picksWords(key), first: pickShort(errand.picks[0]).toLowerCase() }) }
  if (FOSSILS[pick] && !isOpen('bag')) return { text: t('The {item} waits for your Bag to open.', { item: itemName(pick) }) }
  const picked = { ...errands[key], pick, given: S.nowMs }
  if ((await saveChanges($, errands, { ...errands, [key]: picked }))[key]?.given !== picked.given) return { text: t("That's been taken already.") }
  said(key, t('Good choice!'), THANKS_MS)
  if (FOSSILS[pick]) {
    await giveItem($, pick, t('from {who}', { who: t(errand.who) }), true)
    return { text: t('You took the {item}. The Cinnabar Lab can bring it back to life.', { item: itemName(pick) }) }
  }
  await giveMon($, errand, pick)
  return { text: t('You picked {name}.', { name: displayName(pick) }), told: true }
}

// Of the errands waiting, the one a pick names, by one of its picks or what it gives, a Take
// the errand it names, a bare pick the first task done, or else the first with picks to name,
// to say what they are; null for a Take of one no longer waiting, or a word naming none
function waitingFor(waiting, errands, typed) {
  const [word, named] = typed.toLowerCase().split(/\s+/)
  if (word === TAKE_WORD && named) return waiting.find((k) => k.toLowerCase() === named) ?? null
  const names = (k) => (ERRANDS[k].picks ? Boolean(pickNamed(k, typed)) : rewardsOf(k, errands).some((r) => pickLabel(r).toLowerCase().includes(word)))
  const bare = word === '' || word === TAKE_WORD
  return (bare ? null : waiting.find(names)) ?? (bare ? (takeableFirst(waiting).find(isClaim) ?? null) : null) ?? waiting.find((k) => !isClaim(k)) ?? null
}
// The errands waiting, those you can take now first: one of the Bag's waits for the Bag
export const heldBack = (key) => ERRANDS[key].opens === 'bag' && !isOpen('bag')
export const takeableFirst = (waiting) => [...waiting.filter((k) => !heldBack(k)), ...waiting.filter(heldBack)]
// What the Take button picks, with the errand's key after it
export const TAKE_WORD = 'take'

// A done task's reward taken, as its Take or /pokemon pick asks: marked given before it gives,
// so no other session gives it twice; one of the Bag's waits for the Bag to open. Says what
// came, a mon of a kind you have as the Rare Candy or Pokédex mark it gave instead.
async function claimNow($, errands, key) {
  const words = rewardWords(key, errands)
  if (heldBack(key)) return { text: t(rewardsOf(key, errands).length > 1 ? '{rewards} wait for your Bag to open.' : '{rewards} waits for your Bag to open.', { rewards: words[0].toUpperCase() + words.slice(1) }) }
  const record = errands[key]
  // The Lab's record leaves the errands as it gives, so no given stamp tells two sessions apart:
  // the visit's own met is claimed once, and one gone from them as saved now was taken already
  if (ERRANDS[key].again && !(await claimOnce($, LAB_TAKE_CLAIM_KEY, (held) => held?.value === record.met, record.met))) return { text: t("That's been taken already.") }
  if (ERRANDS[key].again && !(key in errandsOf(await $.store.get(ERRANDS_KEY)))) return { text: t("That's been taken already.") }
  const wanted = withGiven(errands, key)
  if ((await saveChanges($, errands, wanted))[key]?.given !== wanted[key]?.given) return { text: t("That's been taken already.") }
  // Told already in the giver's toasts, so a button says it no more
  return { text: (await giveFor($, key, record, errands)).join(' '), told: true }
}

// A trade with a Trader: asked first, then on confirm theirs joins at your mon's level, the save
// backed up first, and yours leaves the box, in that order, so a failure between never loses
// both. Never for a mon you can't send now, nor for one of a kind you have already, one that
// ran away included, as the box is saved by any session.
async function tradeNow($, errands, key, confirmed) {
  const errand = ERRANDS[key]
  const { wants, gives } = errand.trade
  await freshen($, [wants, gives])
  if (!S.stats[wants] || isGone(wants)) return { text: t("{wants} isn't in your box. Bring one to trade for {gives}.", { wants: displayName(wants), gives: displayName(gives) }) }
  if (ownsKind(gives)) return { text: t('You have {a} already, so the trade waits.', { a: withArticle(displayName(gives)), name: displayName(gives) }) }
  const blocked = leaveBlock(wants)
  if (blocked) return blocked
  if (!confirmed) {
    ask(PANE_ID, 'trade', await $.clock.now(), key)
    panesChanged()
    // Its Yes stands only where the person does: one sent off today is out of sight, so the
    // command it is
    const words = isHidden(key) ? 'Trading {name} away for {gives} takes it out of your box for good. /pokemon pick {wants} confirm trades it.' : bySurface('Trading {name} away for {gives} takes it out of your box for good. Its Yes button trades it.', 'Trading {name} away for {gives} takes it out of your box for good. /pokemon pick {wants} confirm trades it.')
    return { text: t(words, { name: nameOf(wants), gives: displayName(gives), wants }) }
  }
  drop(PANE_ID, 'trade')
  await backUp($).catch((err) => logOnce($, err))
  const label = nameOf(wants)
  const level = levelOf(wants)
  said(key, t(errand.thanks, errand.vars), THANKS_MS)
  await giveMon($, { ...errand, level }, gives, t('Traded for {a} at {at}', { a: withArticle(displayName(wants)), mon: displayName(wants), at: errand.at }))
  await saveErrands($, { ...errandsOf(await $.store.get(ERRANDS_KEY)), [key]: { ...errands[key], given: S.nowMs } })
  await leaveBox($, wants, t('Traded {name} to the Trader at {at} for {gives}', { name: label, at: errand.at, gives: displayName(gives) }))
  return { text: t('You traded {name} for {gives}.', { name: label, gives: displayName(gives) }), told: true }
}

// An errand by its key however typed, as commands come in lower case, like giftcharmander
const errandNamed = (typed) => Object.keys(ERRANDS).find((key) => key.toLowerCase() === typed.toLowerCase()) ?? null

// /pokemon errand <key>, with debug on: meets that errand now, wherever you are, a turn or a
// minute short of its goal, so the next one of its kind finishes it; the Lab takes the
// fossils in the bag as it does on its day
export async function errandCommand($, typed) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (S.cozy) return { text: 'Errands wait while Cozy mode is on.' }
  if (typed.startsWith('off')) return errandOff($, typed.slice('off'.length).trim())
  if (typed === 'try' || typed.startsWith('try ')) return tradeTry(typed.slice('try'.length).trim())
  const key = errandNamed(typed)
  if (!key) return { text: 'Errands: ' + Object.keys(ERRANDS).join(', ') + '.' }
  const errand = ERRANDS[key]
  if (errand.again && errandsOf(await $.store.get(ERRANDS_KEY))[key]) return { text: 'The Lab is at work already. /pokemon errand off lab sets it aside, its fossils back in the bag.' }
  const bag = await bagNow($)
  const took = errand.again ? fossilsIn(bag) : null
  if (took?.length === 0) return { text: 'The Lab needs a fossil in the bag.' }
  if (took) for (const fossil of took) await takeItem($, fossil)
  const step = errand.on === 'work' ? 60 * 1000 : 1
  const done = Math.max(0, errand.goal - step)
  said(key, t(errand.meet, errand.vars))
  await saveErrands($, { ...errandsOf(await $.store.get(ERRANDS_KEY)), [key]: { met: S.nowMs, done, ...(took ? { took } : {}) } })
  return { text: 'Met ' + whoAt(errand) + '. ' + (errand.goal > 0 ? taskLine(key, done) + '.' : '') }
}

// /pokemon errand try <trade>, with debug on: that Trader under the scene in this session alone,
// as if you had the mon they want and not theirs, to see their trade; its buttons trade
// nothing, and the save is left as it is. /pokemon errand try off, or debug off, ends it.
function tradeTry(typed) {
  const trades = Object.keys(ERRANDS).filter((key) => ERRANDS[key].trade)
  if (typed === 'off') {
    endTradeTry()
    return { text: 'The Trader tried is gone.' }
  }
  const key = trades.find((k) => k.toLowerCase() === typed.toLowerCase())
  if (!key) return { text: 'Traders: ' + trades.join(', ') + '. /pokemon errand try <name> shows one as if you could trade.' }
  S.tradeTried = key
  panesChanged()
  return { text: 'Showing ' + whoAt(ERRANDS[key]) + ' as if you had ' + displayName(ERRANDS[key].trade.wants) + ' to trade, in this session alone; nothing is traded. /pokemon errand try off ends it.' }
}

// The try over, by its command or the Trader's ✕
export function endTradeTry() {
  S.tradeTried = null
  drop(PANE_ID, 'trade')
  drop(PANE_ID, 'close')
  panesChanged()
}

// What the Trader tried says to a press of their buttons: their Yes asked first, as a trade is,
// then that it was a try
async function tradeTryPress($, confirmed) {
  if (!confirmed) {
    ask(PANE_ID, 'trade', await $.clock.now(), S.tradeTried)
    panesChanged()
    return { text: 'A try: its Yes trades nothing.' }
  }
  drop(PANE_ID, 'trade')
  panesChanged()
  return { text: 'A try: nothing was traded. /pokemon errand try off ends it.' }
}

// /pokemon errand off <key>, with debug on: that errand as if never met, the Lab's fossils
// back in the bag; what it gave already stays
async function errandOff($, typed) {
  const key = errandNamed(typed)
  const errands = errandsOf(await $.store.get(ERRANDS_KEY))
  if (!ERRANDS[key] || !errands[key]) return { text: 'Errands met: ' + (runningErrands(errands).join(', ') || 'none') + '. /pokemon errand off <name> sets one aside.' }
  const { [key]: record, ...rest } = errands
  for (const fossil of record.took ?? []) await giveItem($, fossil, 'back from the Cinnabar Lab', true)
  if (S.npcSaid?.key === key) S.npcSaid = null
  await saveErrands($, rest)
  return { text: ERRANDS[key].who + ' is gone, as if never met.' }
}

// The answered turns as the save counts them, other sessions' too, for the truck: ahead of this
// session's own count, as in one idle or yet to answer a turn, so Mew isn't kept waiting there,
// and behind it after a backup put back, so Mew doesn't come early
async function savedTurns($) {
  const total = Number(await $.store.get(TURNS_TOTAL_KEY)) || 0
  S.truckTurns = total
  return total
}

// The truck as saved, for a look another session took: its count of turns begun again when it
// began past the save's own, as a backup restored leaves it, or when a look has none, as a
// broken save may, written under the look's claim so a look taken meanwhile stands
const rebased = (truck, total) => truck.found === null && ((truck.from !== null && truck.from > total) || (truck.looked !== null && truck.from === null))
export async function readTruck($) {
  const raw = await $.store.get(TRUCK_KEY)
  const saved = truckOf(raw)
  const total = await savedTurns($)
  const truck = rebased(saved, total) ? { ...saved, from: total } : saved
  if (truck !== saved && !(await claimedAsRead($, TRUCK_CLAIM_KEY, TRUCK_KEY, raw))) return
  if (truck !== saved) await $.store.set(TRUCK_KEY, truck)
  if (JSON.stringify(truck) === JSON.stringify(S.truck)) return
  S.truck = truck
  panesChanged()
  $.ui.invalidate('ui.render')
}

// The truck at Vermilion Harbor's 🔍, as truck.js has what's under it, read as saved now and
// claimed so a look another session took isn't taken twice: a rusty bolt, or Mew, in your box if
// you have none there, or, with one, at play with your mon a while, leaving Rare Candy
const TRUCK_CANDIES = 3
const TRUCK_MEW = { who: 'Mew', at: TRUCK_PLACE, level: 30, thanks: 'Mew!' }
// The look running in this session, so a double press can't take it twice
let looking = null
// The 🔍 pressed: the look's words as a toast
export async function pressTruck($) {
  const { said } = await lookUnderTruck($)
  if (said) replyToast($, said)
}
// /pokemon truck: the look under it for the terminal, where the pane's 🔍 isn't drawn
export async function truckCommand($) {
  const { under, said } = await lookUnderTruck($)
  if (!under) return { text: t('No truck to look under at Vermilion Harbor today.') }
  return { text: said ?? t('✨ Something pink was under the truck: Mew!') }
}
// Answers what was under it, null with no truck there, and the look's words: what it found,
// that another session's look was just taken, or null where Mew's joining said it already. A
// second look while one runs, as a double press, finds nothing, the first's words told once.
const NO_LOOK = { under: null, said: null }
function lookUnderTruck($) {
  if (looking) return looking.then(() => NO_LOOK)
  looking = lookNow($).finally(() => (looking = null))
  return looking
}
async function lookNow($) {
  const saved = await $.store.get(TRUCK_KEY)
  S.truck = truckOf(saved)
  await savedTurns($)
  const under = truckHere()
  if (!under) return { under, said: null }
  // Not while a backup is written back, whose box the look's Mew would miss
  if (!(await restoreSettled($))) return { under, said: t('Your save is being restored: look again in a moment.') }
  if (!(await claimedAsRead($, TRUCK_CLAIM_KEY, TRUCK_KEY, saved))) return { under, said: t('Someone just looked under the truck.') }
  let said
  if (under === 'bolt') {
    S.truck = { ...S.truck, looked: S.nowMs, from: await savedTurns($) }
    await $.store.set(TRUCK_KEY, S.truck)
    await note($, 'event', t('Looked under the truck at Vermilion Harbor: only a rusty bolt'))
    said = t('🔩 Under the truck: a rusty bolt, and nothing else.')
  } else {
    S.truck = { ...S.truck, found: S.nowMs }
    await $.store.set(TRUCK_KEY, S.truck)
    said = await mewFound($)
  }
  panesChanged()
  $.ui.invalidate('ui.render')
  return { under, said }
}
// Answers its words, or null where Mew joining says it
async function mewFound($) {
  // A Mew only shown as a guest in Free or Cozy mode is none of yours: the one found takes its place
  if (!inBox('mew') || isGone('mew')) {
    await giveMon($, TRUCK_MEW, 'mew', t('Found under the truck at Vermilion Harbor'))
    return null
  }
  const mon = displayName(S.mon)
  await note($, 'event', t('Mew played with {mon} under the truck at Vermilion Harbor', { mon }))
  await giveBundle($, { 'Rare Candy': TRUCK_CANDIES }, t('where Mew played'))
  return t('✨ Something pink zipped out from under the truck: Mew! It played with {mon} a while, then flew off.', { mon })
}
