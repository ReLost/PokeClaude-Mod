// The outfits earned along the way, what earns each, and how Professor Oak tells it, and the
// looks built in as presets: Ash's from the start, and each gym leader's, your rival's, and an
// Ace Trainer's once earned. An outfit is earned by what the save holds now, or for good once
// told, saved under outfitsTold, so one the year's days bring stays after they pass. Cozy mode
// keeps what was earned.

import { DEFAULT_LOOK, TYPE_COLORS } from '../trainer-art.js'
import { KEY_ITEMS } from '../keyitems.js'
import { isWon } from '../story.js'
import { eventOn } from '../events.js'
import { typeMedals } from '../card.js'
import { DEX, isCaught } from '../dex.js'
import { BEST_FRIENDS_AT, bondsOf } from '../friends.js'
import { KANTO_COUNT } from '../routes.js'
import { S } from '../state.js'
import { oakTells } from './guide.js'
import { tabsChanged } from './panes.js'
import { bySurface } from '../surface.js'
import { t } from '../i18n.js'
import { typesNow } from '../types.js'
import { dressedAs } from '../secretnames.js'
import { researchedKeys, researchFrom, researchOn } from '../research.js'
import { LOOK_PANE_ID } from './paneids.js'
import { BONDS_KEY, DEX_KEY, KEYS_TOLD_KEY, OUTFITS_TOLD_KEY, RESEARCH_KEY, TOUR_KEY, TRADES_IN_KEY, TRADES_OUT_KEY } from '../storekeys.js'

// What the store holds that earns an outfit, read now and then into S.outfitFacts: the kinds
// caught and whether a shiny is among them, the gold Type Medals, the places worked at, whether
// a friend is a Best Friend, whether a mon was traded, the kinds researched, and the outfits told
export async function readOutfitFacts($) {
  const saved = await $.store.get(DEX_KEY)
  const dex = saved && typeof saved === 'object' ? saved : {}
  const caught = DEX.filter((key) => isCaught(dex[key]))
  const tour = await $.store.get(TOUR_KEY)
  const traded = [await $.store.get(TRADES_OUT_KEY), await $.store.get(TRADES_IN_KEY)].some((list) => Array.isArray(list) && list.length > 0)
  const told = await $.store.get(OUTFITS_TOLD_KEY)
  const keysTold = await $.store.get(KEYS_TOLD_KEY)
  const medals = typeMedals(dex)
  S.outfitFacts = {
    caught: caught.length,
    shiny: caught.some((key) => dex[key].shiny),
    golds: medals.filter((m) => m.tier === 'gold').map((m) => m.type),
    medals: Object.fromEntries(medals.map((m) => [m.type, [m.caught, m.total]])),
    tour: Array.isArray(tour) ? new Set(tour.filter((i) => Number.isInteger(i) && i >= 0 && i < KANTO_COUNT)).size : 0,
    bond: Math.max(0, ...Object.values(bondsOf(await $.store.get(BONDS_KEY)))),
    traded,
    researched: researchedKeys(researchFrom(await $.store.get(RESEARCH_KEY))).length,
    told: Array.isArray(told) ? told.filter((t) => typeof t === 'string') : null,
    keysTold: Array.isArray(keysTold) ? keysTold : [],
  }
}

const level = () => S.trainerLevel ?? 1
const badges = () => Object.keys(S.gyms ?? {}).length
const facts = () => S.outfitFacts ?? { caught: 0, shiny: false, golds: [], medals: {}, tour: 0, bond: 0, traded: false, researched: 0, told: null }
const eventNow = (name) => S.eventsOn !== false && eventOn(S.nowMs, S.birthday)?.name === name
const beaten = (gym) => Boolean(S.gyms?.[gym])

// What the outfits' goals count
const DAY_MS = 24 * 60 * 60 * 1000
const rivalWins = () => [1, 2, 3, 4, 5, 6].filter((n) => isWon(S.story, 'rival' + n)).length
const firstMet = () => Math.min(...Object.values(S.stats ?? {}).map((record) => record?.met).filter(Number.isFinite))
const daysTogether = () => (Number.isFinite(firstMet()) ? Math.floor((S.nowMs - firstMet()) / DAY_MS) : 0)
const won = (beat) => (isWon(S.story, beat) ? 1 : 0)

// Each outfit: its name, its goal and how far along it is, have of need, as the creator's Next
// to earn shows it, and what Oak says of it once earned. An outfit is earned once it has its
// need, or by earned where the goal can't count it: a day of the year, or a key item's own
// rule; aside, those Cozy mode can't earn.
// What follows an outfit earned: try it on, in the creator on the desktop, or in a terminal by
// rolling a look, which may come out wearing it
const TRY = "Try it on in your trainer's look."
const TRY_TERM = '/pokemon look roll may bring the new look, and on the desktop /pokemon look lets you try it.'
const atLevel = (need, name, says) => ({ name, goal: () => t('Trainer Lv. {level}', { level: need }), have: level, need, says })
const leader = (gym, name, says) => ({ name: () => t("{name}'s look", { name }), goal: () => t('Beat {name}', { name }), have: () => (beaten(gym) ? 1 : 0), need: 1, aside: true, says })
const story = (beat, name, goal, says) => ({ name, goal, have: () => won(beat), need: 1, aside: true, says })
const OUTFIT_GOALS = {
  hairstyles: atLevel(2, 'Messy and braided hair', 'New hairstyles for a new Trainer level: messy, and braided.'),
  brights: atLevel(4, 'Pink, teal, and grey', 'Pink, teal, and grey for your clothes, with your Trainer level.'),
  glasses: atLevel(6, 'Sunglasses', 'A Trainer of your level spends whole days out in the sun. Here, sunglasses!'),
  scarf: atLevel(8, 'A scarf', "A scarf for the road, in your cap's color."),
  metals: atLevel(10, 'Gold and silver', 'Trainer Lv. 10! Gold and silver for your clothes.'),
  neon: { ...atLevel(13, 'Lime, magenta, and cyan', 'Lime, magenta, and cyan for your clothes, with your Trainer level.'), byLevel: true },
  masterpin: { ...atLevel(16, 'A Master Ball pin', 'A Master Ball pin, for a Trainer of your level.'), byLevel: true },
  pastels: { ...atLevel(19, 'Mint, lavender, and peach', 'Mint, lavender, and peach for your clothes, with your Trainer level.'), byLevel: true },
  brock: leader('brock', 'Brock', "Brock's look is yours: his steady squint, and his style as a preset."),
  misty: leader('misty', 'Misty', "Misty's look is yours: her side ponytail, suspenders, and her style as a preset."),
  surge: leader('surge', 'Lt. Surge', "Lt. Surge's look is yours: his camo, and his style as a preset."),
  erika: leader('erika', 'Erika', "Erika's look is yours: a kimono, a headband, and her style as a preset."),
  koga: leader('koga', 'Koga', "Koga's look is yours: a ninja's mask, and his style as a preset."),
  sabrina: leader('sabrina', 'Sabrina', "Sabrina's look is yours: long straight hair, and her style as a preset."),
  blaine: leader('blaine', 'Blaine', "Blaine's look is yours, hah! Bald, a moustache, and his style as a preset."),
  giovanni: leader('giovanni', 'Giovanni', "Giovanni's look is yours: a sharp suit, and his style as a preset."),
  goggles: story('rocket1', 'Goggles', 'Beat Team Rocket at Mt. Moon', 'You stood up to Team Rocket at Mt. Moon! Take these goggles, for the caves ahead.'),
  hideout: story('hideout', 'A Team Rocket uniform', 'Clear the Rocket Hideout', 'A Team Rocket uniform from their hideout, red R and all. Wear it as a joke!'),
  tower: story('tower', "A medium's robe", 'Free the Pokémon Tower', "The Channelers of the Pokémon Tower gave you a medium's robe."),
  silph: story('silph', 'A lab coat', 'Free Silph Co.', "Silph Co.'s thanks: a lab coat like mine!"),
  rival: { name: "Blue's look", goal: 'Beat your rival at each stop', have: rivalWins, need: 6, aside: true, says: "You beat your rival for good! His sweater, and his style as a preset." },
  champion: { name: "The Champion's cap and cape", goal: 'Enter the Hall of Fame', have: () => (S.league?.fame?.length ? 1 : 0), need: 1, aside: true, says: "A Champion should look the part! The Champion's cap, gold to the brim, and a cape." },
  safari: { name: 'A Safari outfit', goal: 'Five badges', have: badges, need: 5, aside: true, earned: () => KEY_ITEMS.safari.earned(), says: 'The Safari Pass comes with a Safari outfit: a khaki helmet, and khaki for your clothes.' },
  dex50: { name: 'A bronze Pokédex patch', goal: 'Catch 50 kinds', have: () => facts().caught, need: 50, says: '50 kinds caught! A bronze Pokédex patch for your backpack.' },
  dex100: { name: 'A silver Pokédex patch', goal: 'Catch 100 kinds', have: () => facts().caught, need: 100, says: '100 kinds caught! A silver Pokédex patch for your backpack.' },
  dex151: { name: 'The gold Pokédex patch', goal: 'Catch all 151', have: () => facts().caught, need: 151, says: 'Every one of the 151! The gold Pokédex patch is yours.' },
  research: { name: "A researcher's field coat", goal: 'Research 25 kinds', have: () => facts().researched, need: 25, aside: true, shows: researchOn, earned: () => researchOn() && facts().researched >= 25, says: "25 kinds researched! A field coat like my aides wear, pockets for your notes and all." },
  research50: { name: "A researcher's round glasses", goal: 'Research 50 kinds', have: () => facts().researched, need: 50, aside: true, shows: researchOn, earned: () => researchOn() && facts().researched >= 50, says: '50 kinds researched! Round glasses for the small print of the Pokédex, as my own once were.' },
  research100: { name: 'A magnifying glass', goal: 'Research 100 kinds', have: () => facts().researched, need: 100, aside: true, shows: researchOn, earned: () => researchOn() && facts().researched >= 100, says: '100 kinds researched! A magnifying glass, for the things no Pokédex tells.' },
  research151: { name: "Professor Oak's lab coat", goal: 'Research all 151 kinds', have: () => facts().researched, need: 151, aside: true, shows: researchOn, earned: () => researchOn() && facts().researched >= 151, says: 'Every one of the 151 researched! Here, my own lab coat: you have earned it more than I ever did.' },
  shiny: { name: 'A shiny cap', goal: 'Catch a shiny', have: () => (facts().shiny ? 1 : 0), need: 1, says: 'Your first shiny! A cap that shines in its colors.' },
  bicycle: { name: 'A bike helmet', goal: 'A 15-day streak', have: () => S.streakBest ?? 0, need: 15, earned: () => KEY_ITEMS.bicycle.earned() && (facts().keysTold ?? []).includes('Bicycle'), says: 'A Bicycle needs a helmet!' },
  fisher: { name: "A fisher's hat", goal: 'Six badges, for the Super Rod', have: badges, need: 6, aside: true, says: "With the Super Rod comes a fisher's bucket hat." },
  tour: { name: "An explorer's hat and a map", goal: 'Work a day at each place in Kanto', have: () => facts().tour, need: KANTO_COUNT, aside: true, says: "You've worked a day at every place in Kanto! An explorer's hat, and a map for your backpack." },
  ace: { name: "An Ace Trainer's look", goal: 'A 30-day streak', have: () => S.streakBest ?? 0, need: 30, says: 'A 30-day streak! You train like an Ace Trainer: their uniform, and their style as a preset.' },
  halloween: { name: "A witch's hat", goal: 'Play during Halloween, Oct 24 to Nov 1', have: () => 0, need: 1, earned: () => eventNow('Halloween'), says: "Happy Halloween! A witch's hat, yours for good." },
  winter: { name: 'A bobble hat and mittens', goal: 'Play in winter, Dec 20 to 31', have: () => 0, need: 1, earned: () => eventNow('Winter'), says: 'Winter is here! A bobble hat and mittens, yours for good.' },
  birthday: { name: 'A party hat', goal: () => t(S.birthday ? 'Play on your birthday' : 'Save your birthday, then play on it'), have: () => 0, need: 1, earned: () => eventNow('Birthday'), says: 'Happy birthday! A party hat, yours for good.' },
  // A year since you met your first mon, or any mon's anniversary celebrated
  anniversary: {
    name: 'A Poké Ball pin',
    goal: 'A year with a mon',
    have: daysTogether,
    need: 365,
    earned: () => daysTogether() >= 365 || Object.values(S.stats ?? {}).some((record) => Number.isInteger(record?.celebrated)),
    says: 'A year together! A Poké Ball pin to wear for it.',
  },
  friendship: { name: 'A heart pin', goal: 'Become Best Friends with a friend', have: () => facts().bond, need: BEST_FRIENDS_AT, says: 'Best Friends with another trainer! A heart pin for the two of you.' },
  trade: { name: 'A Link Cable', goal: 'Trade a mon', have: () => (facts().traded ? 1 : 0), need: 1, aside: true, says: 'Your first trade! A Link Cable to wear over your shoulder.' },
  ...Object.fromEntries(
    Object.keys(TYPE_COLORS).map((type) => [
      'medal' + type,
      {
        name: () => t('The {type} color', { type }),
        goal: () => t('A gold {type} Medal: every {type} kind caught', { type }),
        have: () => facts().medals[type]?.[0] ?? 0,
        need: () => facts().medals[type]?.[1] ?? 1,
        shows: () => typesNow().includes(type),
        earned: () => facts().golds.includes(type),
        says: () => t("A gold {type} Medal! The {type} type's color for your clothes.", { type }),
      },
    ]),
  ),
}
const valueOf = (part) => (typeof part === 'function' ? part() : part)
// An outfit's words as they read now, in the language picked: a function's, which puts its own
// in it, or the text's
const wordsOf = (part) => (typeof part === 'function' ? part() : t(part))

// The outfits still to earn nearest their goals, most of the way first, those under way ahead
// of those not begun, as many as given, one whose goal doesn't show yet left out: each { name,
// goal, have, need }
export function nextToEarn(most) {
  return Object.keys(OUTFIT_GOALS)
    .filter((outfit) => !isEarned(outfit) && !(S.cozy && OUTFIT_GOALS[outfit].aside) && (OUTFIT_GOALS[outfit].shows?.() ?? true))
    .map((outfit, order) => {
      const { name, goal, have, need } = OUTFIT_GOALS[outfit]
      const needed = valueOf(need)
      const had = Math.min(valueOf(have), needed)
      return { name: wordsOf(name), goal: wordsOf(goal), have: had, need: needed, order }
    })
    .toSorted((a, b) => b.have / b.need - a.have / a.need || a.order - b.order)
    .slice(0, most)
}

// Earned by its goal reached, its own rule, or for good once told
const reached = ({ have, need, earned }) => (earned ? earned() : valueOf(have) >= valueOf(need))
export const isEarned = (outfit) => reached(OUTFIT_GOALS[outfit]) || Boolean(facts().told?.includes(outfit))
export const outfitsEarned = () => Object.keys(OUTFIT_GOALS).filter(isEarned)

// What Oak says of an outfit, as lore.js tells it, or null for one there's none of; for a save
// meeting the outfits with some earned already, one word for them all
const CATCH_UP = "Your journey so far has earned you new looks for your trainer! Each one shines with a ✨ in your trainer's look."
export function outfitNewsOf(outfit) {
  const says = outfit === 'catchup' ? CATCH_UP : Object.hasOwn(OUTFIT_GOALS, outfit) ? OUTFIT_GOALS[outfit].says : null
  return says ? { cozy: true, show: { key: 'look-edit', label: '🎨 Try it on' }, says: wordsOf(says) + ' ' + t(bySurface(TRY, TRY_TERM)) } : null
}

// What the Your Trainer tab shows of the outfits, as last read, the tab drawn again as it
// changes: an outfit earned, or a goal come closer
let goalsShown = null
function goalsRead() {
  const now = JSON.stringify([outfitsEarned(), nextToEarn(Infinity)])
  if (goalsShown !== null && now !== goalsShown) tabsChanged([LOOK_PANE_ID])
  goalsShown = now
}

// The outfits earned and not told yet told by Oak, each once, and saved as told. A save meeting
// the outfits for the first time has those it earned already told at once, in one word.
// Cozy mode, which sets the trainer aside, hears of none: those earned meanwhile are told once it
// ends, more than one in a single word
export async function tellOutfits($) {
  if (S.choosing || S.cozy) return
  await readOutfitFacts($)
  goalsRead()
  const told = facts().told
  const earned = outfitsEarned()
  const fresh = told ? earned.filter((o) => !told.includes(o)) : earned
  if (fresh.length === 0 && told) return
  // Merged with what another session saved as told meanwhile, so neither's is lost
  const latest = await $.store.get(OUTFITS_TOLD_KEY)
  const all = [...new Set([...(Array.isArray(latest) ? latest.filter((t) => typeof t === 'string') : []), ...(told ?? []), ...fresh])]
  await $.store.set(OUTFITS_TOLD_KEY, all)
  S.outfitFacts = { ...facts(), told: all }
  if (!told) {
    if (fresh.length > 0) await oakTells($, 'lore:outfit:catchup')
    return
  }
  // One a Trainer level brings is told with the level
  const own = fresh.filter((o) => !OUTFIT_GOALS[o].byLevel)
  if (own.length > 1) return oakTells($, 'lore:outfit:catchup')
  for (const outfit of own) await oakTells($, 'lore:outfit:' + outfit)
}

// The looks built in, each worn with a press and never dropped: Ash's always, and the rest
// once their outfit is earned, each wearing only what's open from the start or its own outfit
// opens, so a preset never hands out another outfit before it's earned
const look = (parts) => ({ ...DEFAULT_LOOK, cap: 'none', ...parts })
const BUILT_IN = [
  { id: 'ash', name: 'Ash', outfit: null, look: look({ cap: 'cap', capColor: 'red', hair: 'spiky', hairColor: 1, jacket: 'blue', legs: 'blue', pack: 'green' }) },
  { id: 'brock', name: 'Brock', outfit: 'brock', look: look({ skin: 2, eyes: 'squint', hair: 'spiky', hairColor: 0, jacket: 'green', legs: 'black', pack: 'orange' }) },
  { id: 'misty', name: 'Misty', outfit: 'misty', look: look({ build: 'girl', skin: 0, hair: 'side', hairColor: 3, top: 'suspenders', jacket: 'red', legs: 'blue', pack: 'yellow' }) },
  { id: 'surge', name: 'Lt. Surge', outfit: 'surge', look: look({ hair: 'spiky', hairColor: 2, top: 'camo', jacket: 'green', legs: 'green', pack: 'green' }) },
  { id: 'erika', name: 'Erika', outfit: 'erika', look: look({ build: 'girl', skin: 0, hair: 'bob', hairColor: 1, top: 'kimono', jacket: 'yellow', legs: 'red', extra: 'headband' }) },
  { id: 'koga', name: 'Koga', outfit: 'koga', look: look({ hair: 'short', hairColor: 1, jacket: 'purple', legs: 'black', pack: 'black', extra: 'mask' }) },
  { id: 'sabrina', name: 'Sabrina', outfit: 'sabrina', look: look({ build: 'girl', skin: 0, hair: 'straight', hairColor: 1, jacket: 'red', legs: 'white', pack: 'black' }) },
  { id: 'blaine', name: 'Blaine', outfit: 'blaine', look: look({ skin: 0, hair: 'bald', hairColor: 6, jacket: 'white', legs: 'black', pack: 'red', extra: 'moustache' }) },
  { id: 'giovanni', name: 'Giovanni', outfit: 'giovanni', look: look({ hair: 'short', hairColor: 1, top: 'suit', jacket: 'orange', legs: 'orange', pack: 'black' }) },
  { id: 'blue', name: 'Blue', outfit: 'rival', look: look({ hair: 'spiky', hairColor: 0, top: 'sweater', jacket: 'purple', legs: 'black', pack: 'yellow' }) },
  { id: 'ace', name: 'Ace Trainer', outfit: 'ace', look: look({ build: 'girl', hair: 'long', hairColor: 0, cap: 'cap', capColor: 'blue', top: 'ace', jacket: 'blue', legs: 'white', pack: 'red' }) },
]
// The built-in look a name given in the welcome dresses you in (secretnames.js), its outfit still
// earned the usual way
export const namedLook = (name) => BUILT_IN.find((preset) => preset.id === dressedAs(name))?.look ?? null
export const builtInPresets = () => BUILT_IN.filter((preset) => preset.outfit === null || isEarned(preset.outfit))
