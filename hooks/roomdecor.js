// Your room's decorations and how each is earned, all as you play, none bought nor chosen: a plush
// of a mon for each of PLUSH_FAMILIES caught whole; posters for the League and a day's work at each
// of Kanto's places, and a photo of the truck at Vermilion Harbor once Mew is found under it; a rug for a run of days of work; a console for your Trainer
// level; a berry bush with the garden; a cup for a run in the Battle Tower; the walls and floors
// seen at places of Kanto; and bedding in a type's colors for half its kinds caught, as its silver
// Type Medal. Each is told with how far along it is, as { key, kind, words, how, have, need }.

import { DEX, isCaught } from './dex.js'
import { laterForms } from './evolutions.js'
import { andList, displayName } from './names.js'
import { t, typeName } from './i18n.js'
import { typeMedals } from './card.js'
import { S } from './state.js'
import { bySurface } from './surface.js'

// The families a plush comes of, each its first form, the plush its picture
const PLUSH_FAMILIES = ['pikachu', 'bulbasaur', 'charmander', 'squirtle', 'pidgey', 'clefairy', 'jigglypuff', 'gastly', 'eevee', 'dratini', 'magikarp', 'snorlax']
const familyOf = (first) => [first, ...laterForms(first)].filter((key, i, all) => DEX.includes(key) && all.indexOf(key) === i)
// The rugs by the run of days of work they take, the consoles by the Trainer level
const RUGS = [['ball', 7, 'Poké Ball rug'], ['great', 30, 'Great Ball rug'], ['ultra', 100, 'Ultra Ball rug']]
const CONSOLES = [['nes', 3, 'NES'], ['snes', 8, 'SNES'], ['n64', 14, 'Nintendo 64']]
const TOUR_PLACES = 25
const TOWER_RUN = 7
// The walls and floors the room has from the start, and those seen at a place of Kanto, yours once
// you work a day there, with what you see there; the room's own look at first
const WALLS = [['blue', 'Sky blue'], ['mint', 'Mint'], ['peach', 'Peach'], ['lilac', 'Lilac'], ['cream', 'Cream']]
const FLOORS = [['light', 'Light planks'], ['dark', 'Dark planks'], ['sand', 'Sand carpet'], ['navy', 'Blue carpet'], ['pink', 'Pink carpet']]
const PLACE_LOOKS = [
  { kind: 'wall', look: 'dots', words: 'Starry wallpaper', place: 'Mt. Moon', mom: "You said Mt. Moon's cave glitters like a night full of stars, so I found starry wallpaper for your room!" },
  { kind: 'floor', look: 'tatami', words: 'Tatami', place: 'Route 5', mom: "A Karate Master on Route 5 told you of the Saffron Dojo's tatami? I got some for your floor!" },
  { kind: 'wall', look: 'stripes', words: 'Striped wallpaper', place: 'Vermilion Harbor', mom: "The S.S. Anne's cabins are papered in stripes, you said? I found the same wallpaper for you!" },
  { kind: 'floor', look: 'tiles', words: 'Checkered tiles', place: 'Rock Tunnel', mom: 'You liked the checkered floor of the Pokémon Center by Rock Tunnel? I got the same tiles for you!' },
  { kind: 'wall', look: 'balls', words: 'Poké Ball wallpaper', place: 'Celadon City', mom: "I saw Poké Ball wallpaper at Celadon's Department Store and thought of you right away!" },
]
const ROOM_LOOK = { wall: 'blue', floor: 'light' }

// Every decoration as far as facts, { dex, champion, bestRun, trainerLevel, toured, visited, garden,
// towerBest }, have it, visited the names of the places worked a day at, in the order the tab lists
// them
export function roomDecor(facts) {
  const caught = (key) => isCaught(facts.dex?.[key])
  return [
    ...PLUSH_FAMILIES.map((first) => {
      const family = familyOf(first)
      return { key: 'plush-' + first, kind: 'plush', mon: first, words: t('{name} plush', { name: displayName(first) }), how: t('Catch every one of its family'), have: family.filter(caught).length, need: family.length }
    }),
    // Kept secret till it's earned, as what's under the truck is, and first on the wall
    ...(facts.truckPhoto ? [{ key: 'poster-truck', kind: 'poster', poster: 'truck', words: t('Photo of the truck at Vermilion Harbor'), how: t('Look under the truck at Vermilion Harbor'), have: 1, need: 1 }] : []),
    { key: 'poster-league', kind: 'poster', poster: 'league', words: t('League poster'), how: t('Become Champion'), have: facts.champion ? 1 : 0, need: 1 },
    { key: 'poster-tour', kind: 'poster', poster: 'tour', words: t('Map of Kanto'), how: t("Work a day at each of Kanto's 25 places"), have: Math.min(TOUR_PLACES, facts.toured), need: TOUR_PLACES },
    ...RUGS.map(([rug, days, words]) => ({ key: 'rug-' + rug, kind: 'rug', rug, words: t(words), how: t('Work {n} days in a row', { n: days }), have: Math.min(days, facts.bestRun), need: days })),
    ...CONSOLES.map(([console, level, words]) => ({ key: 'console-' + console, kind: 'console', console, words, how: t('Reach Trainer Lv. {n}', { n: level }), have: Math.min(level, facts.trainerLevel), need: level })),
    { key: 'plant', kind: 'plant', words: t('Berry bush'), how: t('Open the garden'), have: facts.garden ? 1 : 0, need: 1 },
    { key: 'cup', kind: 'cup', words: t('Battle Tower cup'), how: t('Win {n} battles in a row in the Battle Tower', { n: TOWER_RUN }), have: Math.min(TOWER_RUN, facts.towerBest), need: TOWER_RUN },
    ...PLACE_LOOKS.map(({ kind, look, words, place }) => ({ key: kind + '-' + look, kind, look, words: t(words), how: t('Work a day at {place}', { place }), have: facts.visited.includes(place) ? 1 : 0, need: 1 })),
    ...typeMedals(facts.dex ?? {}).map(({ type, caught, goals }) => ({ key: 'bedding-' + type.toLowerCase(), kind: 'bedding', type, words: t('{type} bedding', { type: typeName(type, 'of') }), how: t('Catch half of all {type} kinds', { type: typeName(type, 'of') }), have: Math.min(goals[1], caught), need: goals[1] })),
  ]
}
export const isEarned = (one) => one.have >= one.need
// The walls or the floors the room may have, kind 'wall' or 'floor': those from the start and those
// earned, as [look, words]
export const roomLooks = (decor, kind) => [...(kind === 'wall' ? WALLS : FLOORS).map(([look, words]) => [look, t(words, { part: kind })]), ...decor.filter((one) => one.kind === kind && isEarned(one)).map((one) => [one.look, one.words])]
// The beddings the bed may have: red as it comes, and those of the types earned, as [type, words]
export const beddings = (decor) => [['red', t('Red bedding')], ...decor.filter((one) => one.kind === 'bedding' && isEarned(one)).map((one) => [one.type, one.words])]

// What the room shows of them, as you set it up, earned ones alone, and by itself for what you
// left to it: the plushes earned, the one of your favorite mon's family first, PLUSHES_SHOWN of them,
// the posters, POSTERS_SHOWN of them, the best rug and console, the bush, the cup, and the room's own
// walls and floor
export const PLUSHES_SHOWN = 4
export const POSTERS_SHOWN = 2
export function roomShows(decor, { favorite, setup = {} }) {
  const earned = decor.filter(isEarned)
  const of = (kind) => earned.filter((one) => one.kind === kind)
  const mine = (one) => [one.mon, ...laterForms(one.mon)].includes(favorite)
  const plushes = of('plush').map((one) => one.mon)
  const posters = of('poster').map((one) => one.poster)
  const rugs = ['plain', ...of('rug').map((one) => one.rug)]
  const consoles = of('console').map((one) => one.console)
  const chosen = (list, earnedOnes) => (Array.isArray(list) ? list.filter((one) => earnedOnes.includes(one)) : null)
  const look = (kind) => (roomLooks(decor, kind).some(([one]) => one === setup[kind]) ? setup[kind] : ROOM_LOOK[kind])
  return {
    plushes: (chosen(setup.plushes, plushes) ?? of('plush').toSorted((a, b) => mine(b) - mine(a)).map((one) => one.mon)).slice(0, PLUSHES_SHOWN),
    posters: (chosen(setup.posters, posters) ?? posters).slice(0, POSTERS_SHOWN),
    rug: rugs.includes(setup.rug) ? setup.rug : rugs.at(-1),
    console: setup.console === 'none' ? null : consoles.includes(setup.console) ? setup.console : (consoles.at(-1) ?? null),
    plant: of('plant').length > 0 && setup.plant !== false,
    cup: of('cup').length > 0 && setup.cup !== false,
    wall: look('wall'),
    floor: look('floor'),
    bedding: beddings(decor).some(([one]) => one === setup.bedding) ? setup.bedding : 'red',
  }
}
// The room's setup as saved: for each part, what you chose, a part not set left to the room
export function roomSetupOf(saved) {
  const s = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  const names = (list) => (Array.isArray(list) ? list.filter((one) => typeof one === 'string') : undefined)
  return {
    ...(typeof s.rug === 'string' ? { rug: s.rug } : {}),
    ...(typeof s.console === 'string' ? { console: s.console } : {}),
    ...(names(s.posters) ? { posters: names(s.posters) } : {}),
    ...(names(s.plushes) ? { plushes: names(s.plushes) } : {}),
    ...(typeof s.plant === 'boolean' ? { plant: s.plant } : {}),
    ...(typeof s.cup === 'boolean' ? { cup: s.cup } : {}),
    ...(typeof s.wall === 'string' ? { wall: s.wall } : {}),
    ...(typeof s.floor === 'string' ? { floor: s.floor } : {}),
    ...(typeof s.bedding === 'string' ? { bedding: s.bedding } : {}),
  }
}

// Mom's news of a decoration come to your room, as room:<its key>, or of the looks of the places of
// your journey a save had before the room, as room:looks:<their keys>: her words, how it came, and
// a button to the room; none in Cozy mode, which sets the room aside
export const ROOM_NEWS = 'room:'
const LOOKS_NEWS = ROOM_NEWS + 'looks:'
// Past MANY_AT things new at once, as an update bringing more to earn brings, they're told together
const MANY_NEWS = ROOM_NEWS + 'many:'
const MANY_AT = 3
const MOM_TELLS = {
  plush: 'You caught the whole {name} family! I sewed you a {name} plush for your room.',
  'poster-league': "Champion of the League! I framed a League poster for your wall. I'm so proud of you!",
  'poster-tour': "You've worked a day at every place of Kanto! I hung a map of it in your room.",
  'poster-truck': 'A photo of an old truck? With a pink glimmer under it... I framed it for your wall anyway!',
  rug: '{n} days of work in a row! I found you a {rug}, nice and soft.',
  console: "Trainer Lv. {n}! I got you a {console}, it's by the TV. Not all night, all right?",
  plant: "Your garden's open! I potted a little berry bush for your room.",
  cup: '{n} wins in a row at the Battle Tower! I put a cup for it on your shelf.',
  bedding: 'Half of all {type} kinds caught! I sewed you bedding in their colors.',
}
const NO_FACTS = { dex: {}, champion: false, bestRun: 0, trainerLevel: 1, toured: 0, visited: [], garden: false, towerBest: 0, truckPhoto: true }
// Every decoration as none is earned, for their words, kept once worked out for the language; the
// truck's photo, listed only once earned, there too for its words in Mom's news
let blank = null
const blankDecor = () => {
  if (blank?.language !== S.language) blank = { language: S.language, decor: roomDecor(NO_FACTS) }
  return blank.decor
}
// Things told by their kinds: one by its words, several of a kind as how many new
const SEVERAL = { plush: '{n} new plushes', poster: '{n} new posters', rug: '{n} new rugs', console: '{n} new consoles', wall: '{n} new wallpapers', floor: '{n} new floors', bedding: '{n} new beddings' }
const byKind = (things) =>
  [...new Set(things.map((one) => one.kind))].map((kind) => {
    const of = things.filter((one) => one.kind === kind)
    return of.length > 1 && SEVERAL[kind] ? t(SEVERAL[kind], { n: of.length }) : of.map((one) => one.words).join(', ')
  })
// Where to pick what is picked by hand, the walls, the floors and the bedding: Set up your room,
// on the desktop alone
const setUpHint = (words) => bySurface(' ' + t(words), '')
const momWords = (one) => {
  if (one.look) return t(PLACE_LOOKS.find((place) => place.look === one.look).mom) + setUpHint('Pick it in Set up your room.')
  const says = t(MOM_TELLS[one.key] ?? MOM_TELLS[one.kind], { name: displayName(one.mon ?? ''), n: one.need, rug: one.words, console: one.words, type: one.type ? typeName(one.type, 'of') : '' })
  return says + (one.kind === 'bedding' ? setUpHint('Pick it in Set up your room.') : '')
}
export function roomNewsOf(news) {
  const show = { key: 'open-room', label: '🏠 See your room' }
  if (news.startsWith(LOOKS_NEWS) || news.startsWith(MANY_NEWS)) {
    const many = news.startsWith(MANY_NEWS)
    const things = blankDecor().filter((one) => news.slice((many ? MANY_NEWS : LOOKS_NEWS).length).split(',').includes(one.key))
    if (things.length === 0) return null
    const looks = andList(many ? byKind(things) : things.map((one) => one.words))
    if (many) return { cozy: false, from: 'mom', show, says: t('So much has come to your room! {looks}.', { looks }) + setUpHint('Have a look, and set it up as you like.') }
    const one = things.length === 1
    const says = t(one ? "You've told me so much about your journey that your room has a new look: {looks}." : "You've told me so much about your journey that your room has new looks: {looks}.", { looks }) + setUpHint(one ? 'Pick it in Set up your room!' : 'Pick them in Set up your room!')
    return { cozy: false, from: 'mom', show, says }
  }
  const one = blankDecor().find((item) => item.key === news.slice(ROOM_NEWS.length))
  return one ? { cozy: false, from: 'mom', show, says: momWords(one) } : null
}
// What a save earned since Mom last told it, as saved under roomTold, as her news: each by itself,
// or, the first time for a save from before the room, its looks of the journey's places together
// and the rest untold
export function roomNewsFor(earned, told) {
  const fresh = earned.filter((key) => !told?.includes(key))
  if (told) return fresh.length > MANY_AT ? [MANY_NEWS + fresh.join(',')] : fresh.map((key) => ROOM_NEWS + key)
  const looks = fresh.filter((key) => key.startsWith('wall-') || key.startsWith('floor-'))
  return looks.length > 0 ? [LOOKS_NEWS + looks.join(',')] : []
}

// The decorations not earned yet nearest to it, most of the way first, up to most
export const nextDecor = (decor, most) =>
  decor
    .filter((one) => !isEarned(one))
    .toSorted((a, b) => b.have / b.need - a.have / a.need)
    .slice(0, most)
