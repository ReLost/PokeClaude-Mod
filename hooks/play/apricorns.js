// Apricorns in play, out of Cozy mode, once Kurt gave you his box on your first visit to Azalea
// Town: your mon picking them from the trees of the Johto places you are at today, once a day a
// tree; Kurt making a ball a day of them, ready the next day; one of his balls thrown at a wild
// mon it suits spent; the second ball his forge's helper has him make; the garden's Apricorn trees,
// planted, grown by your work and bearing an Apricorn a day; his workshop in the Bag tab; and
// /pokemon kurt.
import { APRICORN_COLORS, apricornDay, apricornItem, apricornsOf, ballOfApricorn, forgedBall, heldApricorns, KURT_BALL_NAMES, KURT_BALLS, kurtOpen, nextColor, orchardDay, suitedColor, treeAt, WORKSHOP_FOLD } from '../apricorns.js'
import { DESKTOP_CELL_PX } from '../constants.js'
import { KURT_DAYS, studyDay } from '../celebi.js'
import { metLevel } from '../dex.js'
import { caughtAnew, kurtWild } from '../encounter.js'
import { dayKey } from '../dates.js'
import { t, itemName } from '../i18n.js'
import { withItem } from '../items.js'
import { touredJohto } from '../johto.js'
import { ballNow } from '../keyitems.js'
import { ballRegistry } from '../labwork.js'
import { dayNumber } from '../mystery.js'
import { basketOf, WORKSHOP_SIZE, workshopSvg } from '../kurt-art.js'
import { nameOf } from '../records.js'
import { variantOf } from '../ranch.js'
import { journeyRegion, placeAfter, placesToday, realPlaceIndex, regionOfPlace, regionPlaces, wildOf } from '../routes.js'
import { pinkAt } from '../orange.js'
import { S } from '../state.js'
import { boxNames } from '../status.js'
import { shownBall } from '../texts.js'
import { MON_TYPES } from '../types.js'
import { isWon } from '../story.js'
import { seasonOf, skyOf } from '../weather.js'
import { dayStill } from '../workdays.js'
import { APRICORNS_CLAIM_KEY, APRICORNS_KEY, DEBUG_KEY, TABS_OPEN_KEY } from '../storekeys.js'
import { buttonsClient, radioButtons } from '../clients.js'
import { forgeSection } from './forgework.js'
import { bedMore, gardenOn, workedThrough } from './gardenwork.js'
import { note } from './journaling.js'
import { tabFold, unfold } from './folds.js'
import { openBagPane, panesChanged, roomColumns } from './panes.js'
import { changeApart } from './saving.js'
import { smallToast } from './toasts.js'

// The record as saved, changed as play/saving.js changes a record kept apart, this session's copy
// kept as written, less the balls thrown and not spent yet, as the throw reads it at once
const APRICORNS_APART = { key: APRICORNS_KEY, claimKey: APRICORNS_CLAIM_KEY, of: apricornsOf }
async function changeApricorns($, change) {
  const next = await changeApart($, APRICORNS_APART, change)
  if (next) S.apricorns = heldApricorns(next)
  return next
}

// The balls thrown since spent from the save, each once, then the record read again, as another
// session may have changed it. One spend at a time, so two never take the same throw; a throw the
// save holds no ball for any more is let go, one whose write didn't happen, as a restore under way,
// waits for the next time.
let spending = Promise.resolve()
export function readApricorns($) {
  spending = spending.then(() => spendThrown($)).catch(() => null)
  return spending
}
async function spendThrown($) {
  while (S.kurtThrown.length > 0) {
    const [ball] = S.kurtThrown
    let none = false
    const spent = await changeApart($, APRICORNS_APART, (saved) => {
      none = !(saved.balls[ball] > 0)
      return none ? null : { ...saved, balls: withItem(saved.balls, ball, -1) }
    })
    if (!spent && !none) break
    S.kurtThrown = S.kurtThrown.slice(1)
  }
  S.apricorns = heldApricorns(await $.store.get(APRICORNS_KEY))
}

// A turn's end: Kurt's box given the first time, the trees of today's Johto places picked, the
// ball Kurt made yesterday or before put among yours, and his next one started from the box, as
// apricorns.js works the day out, and the garden's trees planted, grown and picked first; each told
// in the Journal once written, the box's coming with a small toast too. At the session's last, the
// trees' waterings go in however few.
export async function apricornTurn($, last = false) {
  await readApricorns($)
  if (!kurtOpen()) return
  const day = dayKey(S.nowMs)
  const trees = placesToday().map((place) => place.name).filter((name) => regionOfPlace(name) === 'johto' && treeAt(name))
  let told = []
  const ahead = kurtAhead()
  // The trees' waterings taken once ORCHARD_BATCH have gathered, so a turn's end writes no more
  // often for them, and kept for the next while not written; none of them going into a save a
  // restore brought back meanwhile, which they weren't counted for
  const drops = last || S.orchardWater >= ORCHARD_BATCH ? S.orchardWater : 0
  const water = gardenOn() ? drops * orchardPace() : null
  const seen = S.restoredSeen
  const written = await changeApricorns($, (saved) => {
    const grown = water === null || S.restoredSeen !== seen ? null : orchardDay(saved, { day, water })
    const worked = apricornDay(grown?.record ?? saved, { trees, day, random: Math.random, ahead })
    told = [...(grown?.told ?? []), ...(worked?.told ?? [])]
    return worked?.record ?? grown?.record ?? null
  })
  if (!written) return
  S.orchardWater = Math.max(0, S.orchardWater - drops)
  for (const one of told) {
    if (one.planted) note($, 'garden', '🌱 ' + t('{name} plants a {item} in your garden: your work grows it into a tree.', { name: nameOf(S.mon), item: itemName(apricornItem(one.planted)) }))
    else if (one.ripe) note($, 'garden', '🌳 ' + t('The {item} tree in your garden bears fruit: an Apricorn a day from now on.', { item: itemName(apricornItem(one.ripe)) }))
    else if (one.fruit) note($, 'garden', '🍑 ' + t('{name} picks in your garden: {items}', { name: nameOf(S.mon), items: one.fruit.map((color) => itemName(apricornItem(color))).join(', ') }))
    else if (one.met) {
      const words = t('Kurt in Azalea Town gives you a box for Apricorns: your mon picks them from the trees of Johto, and he makes a ball a day of them.')
      note($, 'gift', '🍑 ' + words)
      smallToast($, '🍑 ' + words)
    } else if (one.place) {
      note($, 'gift', '🍑 ' + t('{name} picks {n} × {item} at {place}', { name: nameOf(S.mon), n: one.n, item: itemName(apricornItem(one.color)), place: one.place }))
    } else note($, 'gift', '⚾ ' + t('Kurt has a {ball} ready for you', { ball: itemName(one.ball) }))
  }
}
// The waterings gathered before a turn's end takes them for the garden's trees
const ORCHARD_BATCH = 100
// The times a watering of your work takes on the garden's trees, as the season, the weather and the
// garden's waterer at work give a bed's
function orchardPace() {
  if (!S.garden) return 1
  return bedMore(S.garden, S.gardenWork, S.gardenWork ? workedThrough(S.gardenWork, 0, S.nowMs).workers : {})(null)
}

// The wild mons of the journey's next AHEAD_PLACES places, today's first, that a catch would make new
// in your Box, as a ball of Kurt's would meet them (encounter.js), one each, a Water mon where a rod
// fishes as hooked, at the middle of the levels they are met at, Pinkan Island's left out as
// protected; with the badges' ball's hold, for
// nextColor. Null before the journey's first place and in Cozy mode.
const AHEAD_PLACES = 3
export function kurtAhead() {
  const region = journeyRegion()
  let at = realPlaceIndex()
  if (at === -1) return null
  const places = []
  for (let k = 0; k < AHEAD_PLACES; k++, at = placeAfter(at, region)) places.push(regionPlaces(region)[at])
  const wants = new Map()
  for (const place of places.filter((one) => !pinkAt(one))) {
    for (const mon of wildOf(place).filter((key) => caughtAnew(key) && !wants.has(key))) {
      wants.set(mon, kurtWild(mon, { fished: Boolean(place.fishing) && MON_TYPES[mon].includes('Water'), foeLevel: metLevel(mon, S.trainerLevel ?? 1, () => 0.5) }))
    }
  }
  return { wants: [...wants.values()], badgeBoost: ballNow().boost }
}

// The second ball of a day the forge's helper had Kurt make, of the Apricorn he would make his next
// of, kept when spared; told in the Journal, the forge's first ever with a small toast too. Whether
// it was made.
export async function kurtForged($, { name, spared, first }) {
  let ball = null
  const ahead = kurtAhead()
  const written = await changeApricorns($, (saved) => {
    const forged = forgedBall(saved, spared, ahead)
    ball = forged?.ball ?? null
    return forged?.record ?? null
  })
  if (!ball || !written) return false
  const words = t('{name} helps Kurt make an extra {ball} today', { name: nameOf(name), ball: itemName(ball) }) + (spared ? ' · ' + t('its Apricorn spared') : '')
  note($, 'gift', '⚒️ ' + words)
  if (first) smallToast($, '⚒️ ' + words + '!')
  return true
}

// The color Kurt's next ball is picked from by hand, or null to have him make one of the color you
// hold most
export async function pickKurtColor($, color) {
  // A preview's pick changes the preview alone; a preview left once another session turned debug off
  // ends, the press saving nothing
  if (S.kurtPreview && (await $.store.get(DEBUG_KEY)) !== true) {
    S.kurtPreview = null
    return panesChanged()
  }
  if (S.kurtPreview) {
    const { apricorns } = S.kurtPreview
    S.kurtPreview = { ...S.kurtPreview, apricorns: { ...apricorns, kurt: { ...apricorns.kurt, next: color } } }
    return panesChanged()
  }
  await changeApricorns($, (saved) => (saved.kurt.next === color ? null : { ...saved, kurt: { ...saved.kurt, next: color } }))
}

// Kurt's words on his study of the GS Ball, a line for each of its days and one once it is done
export const STUDY_LINES = [
  'Kurt turns the GS Ball over and over: it has no seam he can open.',
  'Kurt hears something stir inside the GS Ball, like leaves in the wind.',
  'Kurt reads an old scroll about the shrine in Ilex Forest, the GS Ball on the anvil before him.',
  'Kurt is done with the GS Ball and means to call you about it.',
]
// Kurt's words on the Slowpoke dozing in his doorway, one a visit in turn
export const SLOWPOKE_LINES = [
  'A Slowpoke from the well dozes in the doorway; Kurt steps over it with care.',
  'The Slowpoke in the doorway yawns, and Kurt yawns with it.',
  'Kurt says Azalea Town is lively again now the Slowpoke are back, thanks to you.',
  "The Slowpoke in the doorway hasn't moved all day. Kurt lets it be.",
  "Kurt says a Slowpoke's yawn brings rain to Azalea Town, so the town is glad of it.",
]
// Kurt's granddaughter's words, from 1.4.6, one a day in turn: while he dozes, while he studies the
// GS Ball, and once he is done with it till he calls
export const GRANDDAUGHTER_LINES = {
  dozing: [
    "Grandpa fell asleep again. I'll polish the balls before he wakes!",
    'Shh, he fell asleep waiting for Apricorns. I hope your mon finds some soon!',
    'Grandpa says a ball polished with care shines brighter.',
  ],
  studying: [
    "Grandpa hasn't looked up from that golden ball all day. I made him tea.",
    "He says the GS Ball is older than the town. I don't think he slept.",
    'His tea went cold again. That ball must be really special!',
  ],
  studied: ["Grandpa's done with that golden ball! He wants to phone you."],
}
// Her words of pride, from 1.4.8, among the dozing ones once a mon of your Box rests in one of his
// balls: of a mon of them, picked by the day, of how many once more than one, and once all seven of
// his balls hold one, of the rack Professor Oak hung for them
export const PROUD_LINES = {
  mon: ['Grandpa keeps asking how your {mon} likes its {ball}.', 'I polished a {ball} just like the one your {mon} lives in!'],
  many: "{n} of your mons live in Grandpa's balls now. He's so proud!",
  rack: "Grandpa heard Professor Oak hung a rack for all seven of his balls. He hasn't stopped smiling!",
}
// The mons of your Box resting in a ball of Kurt's, by name
const kurtBallMons = () => boxNames().filter((name) => KURT_BALL_NAMES.includes(shownBall(name))).sort()
// Her words of pride today, in words, after the given count of her other lines, none while no mon
// rests in one of his balls; its mon picked by the day over the whole count, so each of them comes
// with each line in turn
function proudLines(day, others) {
  const mons = kurtBallMons()
  if (mons.length === 0) return []
  const { rack } = ballRegistry(mons.map(shownBall))
  const count = others + PROUD_LINES.mon.length + (mons.length > 1 ? 1 : 0) + (rack ? 1 : 0)
  const mon = mons[Math.floor(day / count) % mons.length]
  return [
    ...PROUD_LINES.mon.map((line) => t(line, { mon: nameOf(mon), ball: itemName(shownBall(mon)) })),
    ...(mons.length > 1 ? [t(PROUD_LINES.many, { n: mons.length })] : []),
    ...(rack ? [t(PROUD_LINES.rack)] : []),
  ]
}
// Kurt dozing: no ball made today or waiting, and no Apricorn held to make the next of
const kurtDozes = (apricorns) => !apricorns.kurt.making && nextColor(apricorns) === null
// His granddaughter's line today in words, by his study's day or the Apricorns shown: while he studies
// the GS Ball, or is done with it, or dozes, her pride among the dozing ones, as the workshop draws
// her then, or null while he works and she's away
function granddaughterLine(apricorns, study) {
  const day = dayNumber(S.nowMs)
  const keys = study > KURT_DAYS ? GRANDDAUGHTER_LINES.studied : study !== null ? GRANDDAUGHTER_LINES.studying : kurtDozes(apricorns) ? GRANDDAUGHTER_LINES.dozing : null
  if (!keys) return null
  const lines = [...keys.map((key) => t(key)), ...(keys === GRANDDAUGHTER_LINES.dozing ? proudLines(day, keys.length) : [])]
  return lines[day % lines.length]
}
// The Slowpoke's visit, every other day once Team Rocket is beaten at the Slowpoke Well: its number,
// the calendar day halved, so each visit's line is the next, or null on a day it stays away; in a
// preview, its first visit as asked
function slowpokeVisit() {
  if (S.kurtPreview) return S.kurtPreview.slowpoke ? 0 : null
  const day = dayNumber(S.nowMs)
  return isWon(S.story, 'slowpoke') && day % 2 === 0 ? day / 2 : null
}
// Kurt's work in words: his granddaughter's line while she's by, his study of the GS Ball while it is
// his, the Slowpoke in his doorway on its days, the ball he is making, ready at your next turn once
// its day is over, and the next one's color, the one picked by hand said to wait while none of it is
// held; the mons ahead as kurtAhead gives them, worked out here unless given
function kurtLines(ahead = kurtAhead()) {
  const apricorns = shownApricorns()
  const { kurt, box } = apricorns
  const next = nextColor(apricorns, ahead)
  const suited = ahead && next !== kurt.next ? suitedColor(apricorns, ahead) : null
  const why = suited ? t(suited.n === 1 ? 'for one more kind ahead not yet yours' : 'for {n} more kinds ahead not yet yours', { n: suited.n }) : t('the color you hold most')
  const making = kurt.making
    ? '🔨 ' + t(dayStill(kurt.making.day, dayKey(S.nowMs)) ? 'Kurt is making a {ball}; it is yours tomorrow.' : 'Kurt has made a {ball}; it is yours at your next turn.', { ball: itemName(kurt.making.ball) })
    : '🔨 ' + t('Kurt waits for an Apricorn to make his next ball of.')
  const study = studyShown()
  const visit = slowpokeVisit()
  const granddaughter = granddaughterLine(apricorns, study)
  return [
    granddaughter === null ? '' : '👧 ' + granddaughter,
    study === null ? '' : '🔍 ' + t(STUDY_LINES[study - 1]),
    visit === null ? '' : '💤 ' + t(SLOWPOKE_LINES[visit % SLOWPOKE_LINES.length]),
    making,
    next ? '🍑 ' + t('Next: a {ball}, from a {item}', { ball: itemName(ballOfApricorn(next).name), item: itemName(apricornItem(next)) }) + (next === kurt.next ? '' : ' · ' + why) : '',
    kurt.next && next !== kurt.next ? t('You have no {item} yet: Kurt picks the color himself till you do.', { item: itemName(apricornItem(kurt.next)) }) : '',
    Object.keys(box).length === 0 ? t('Your mon picks Apricorns at the Johto places with a tree, once a day each.') : '',
  ].filter(Boolean)
}

// /pokemon kurt preview [slowpoke] [study] [night] [doze] [a season] or off, while debug is on:
// Kurt's workshop in the Bag, unfolded, as though his box were yours, a few Apricorns held, a Level
// Ball on the anvil, four balls on the shelf and a Steel helper at the fire, the forge's own while one
// works, the Slowpoke, the GS Ball, the night, Kurt dozing with no Apricorn held and nothing on the
// anvil, or the season outside, as asked, for this session alone; its color picks change it alone,
// and nothing of Kurt's is saved, the workshop's fold opened alone
const PREVIEW_FLAGS = ['slowpoke', 'study', 'night', 'doze']
const PREVIEW_SEASONS = ['spring', 'summer', 'autumn', 'winter']
const PREVIEW_WORDS = [...PREVIEW_FLAGS, ...PREVIEW_SEASONS]
const PREVIEW_HELPER = 'magnemite'
// The GS Ball's study day a preview shows, in the middle of it
const PREVIEW_STUDY_DAY = 2
const shownApricorns = () => S.kurtPreview?.apricorns ?? S.apricorns
// The day of Kurt's study of the GS Ball, or null, a preview's as asked
const studyShown = () => (S.kurtPreview ? (S.kurtPreview.study ? PREVIEW_STUDY_DAY : null) : studyDay(S.celebi, S.nowMs))
async function previewCommand($, rest) {
  // Off ends it with debug off too, as another session may have turned it off
  if (rest !== 'off' && (await $.store.get(DEBUG_KEY)) !== true) return null
  if (rest === 'off') {
    S.kurtPreview = null
    panesChanged()
    return { text: "Kurt's workshop preview is over." }
  }
  const words = rest.split(/\s+/).filter(Boolean)
  if (words.some((word) => !PREVIEW_WORDS.includes(word))) return { text: 'Preview: /pokemon kurt preview [' + PREVIEW_WORDS.join('] [') + '], or off.' }
  const today = dayKey(S.nowMs)
  const box = { Red: 3, Blue: 2, Yellow: 1, Pink: 2, Black: 1 }
  const made = { 'Level Ball': 2, 'Lure Ball': 1, 'Moon Ball': 1, 'Heavy Ball': 1 }
  const dozing = words.includes('doze')
  const apricorns = apricornsOf({ met: today, box: dozing ? {} : box, made, kurt: { next: null, making: dozing ? null : { ball: 'Level Ball', day: today } } })
  S.kurtPreview = { apricorns, ...Object.fromEntries(PREVIEW_FLAGS.map((word) => [word, words.includes(word)])), season: words.findLast((word) => PREVIEW_SEASONS.includes(word)) ?? null }
  await unfold($, TABS_OPEN_KEY, WORKSHOP_FOLD)
  panesChanged()
  if (S.bandSurface === 'desktop') await openBagPane($, true)
  return { text: kurtLines().join('\n') + "\nA preview, nothing of Kurt's saved: the Bag shows his workshop. /pokemon kurt preview off ends it." }
}

// /pokemon kurt tells Kurt's work, and /pokemon kurt <color> or auto picks his next ball's color;
// Cozy mode and a Bag still shut answered before, as pokemon.js answers every command of theirs;
// with debug on, /pokemon kurt preview first
const typedColor = (asked) => APRICORN_COLORS.find((color) => [color, color + ' apricorn', ballOfApricorn(color).name, ballOfApricorn(color).name.replace(' Ball', '')].some((name) => name.toLowerCase() === asked))
export async function kurtCommand($, typed) {
  const preview = /^preview\b/i.test(typed) ? await previewCommand($, typed.slice('preview'.length).trim().toLowerCase()) : null
  if (preview) return preview
  if (!touredJohto('Azalea Town')) return { text: '🔒 ' + t('Kurt makes his balls in Azalea Town, in Johto: once you have been there, your mon picks Apricorns for him.') }
  await readApricorns($)
  const asked = typed.toLowerCase()
  if (asked === 'auto') await pickKurtColor($, null)
  else if (asked) {
    const color = typedColor(asked)
    if (!color) return { text: t('Pick a color, or a ball: {choices}, or auto.', { choices: KURT_BALLS.map((ball) => ball.apricorn.toLowerCase() + ' (' + itemName(ball.name) + ')').join(', ') }) }
    await pickKurtColor($, color)
  }
  return { text: kurtLines().join('\n') }
}

// The workshop's picture as it stands: the forge's helper at the fire, the night's glow, Kurt
// hammering the ball he is making today, one made a day before waiting to be given, or dozing with
// no Apricorn to make one of, the GS Ball on the anvil in place of either while he studies it, each
// ball he ever made on the shelf, the Slowpoke in the open doorway on its days, and from 1.4.8 the
// Apricorns held in his basket, his next ball half made in the vice, and the season outside, a
// preview's as asked; by the mons ahead as kurtAhead gives them
function workshopScene(ahead) {
  const apricorns = shownApricorns()
  const { kurt, made } = apricorns
  const helper = S.forgeWorking ?? (S.kurtPreview ? PREVIEW_HELPER : null)
  const next = nextColor(apricorns, ahead)
  return {
    helper: helper ? { name: helper, variant: variantOf(helper) } : null,
    night: Boolean(S.kurtPreview?.night) || skyOf(S.nowMs) === 'night',
    making: kurt.making?.day === dayKey(S.nowMs) ? kurt.making.ball : null,
    dozing: kurtDozes(apricorns),
    shelf: KURT_BALL_NAMES.filter((name) => made[name] > 0),
    studying: studyShown() !== null,
    slowpoke: slowpokeVisit() !== null,
    basket: basketOf(apricorns.box),
    vice: next ? ballOfApricorn(next).name : null,
    season: S.kurtPreview?.season ?? seasonOf(S.nowMs),
  }
}

// The workshop in the Bag tab, once Kurt gave you his box, folded till opened: Kurt at his bench and
// his forge's helper at the fire, his granddaughter's line while she's by, his study of the GS Ball
// while it is his, the Slowpoke in his
// doorway on its days, what he is making and next, the next ball's color picked as a radio button,
// auto first, among the colors held, and the forge's helpers
const AUTO_KEY = 'bag-kurt-auto'
const kurtKey = (color) => (color ? 'bag-kurt-' + color.toLowerCase() : AUTO_KEY)
export const colorOfKurtKey = (key) => APRICORN_COLORS.find((color) => kurtKey(color) === key) ?? null
export function kurtSection(elements, columns) {
  const { Box, Svg, Text } = elements
  const { box, kurt } = shownApricorns()
  const held = APRICORN_COLORS.filter((color) => box[color] > 0 || kurt.next === color)
  const choices = [{ key: AUTO_KEY, label: t('Auto: what suits the mons ahead') }, ...held.map((color) => ({ key: kurtKey(color), label: itemName(ballOfApricorn(color).name) }))]
  // Inside the fold's frame, two columns each side narrower
  const width = roomColumns(columns - 4, WORKSHOP_SIZE) * DESKTOP_CELL_PX
  // Its parts made only while it's open, as the Bag draws often
  const open = S.tabsOpen.includes(WORKSHOP_FOLD)
  const ahead = open ? kurtAhead() : null
  return tabFold(elements, { name: WORKSHOP_FOLD, title: t("🔨 KURT'S WORKSHOP"), framed: true }, open ? [
    Box({ alignSelf: 'center', children: [Svg({ source: workshopSvg(workshopScene(ahead)), alt: t("Kurt's workshop in Azalea Town"), width, height: (width * WORKSHOP_SIZE[1]) / WORKSHOP_SIZE[0] })] }),
    ...kurtLines(ahead).map((line) => Text({ children: [line] })),
    ...(held.length > 0 ? [buttonsClient(elements, 'bag-kurt', radioButtons(choices, kurtKey(kurt.next)))] : []),
    ...forgeSection(elements),
  ] : [])
}
