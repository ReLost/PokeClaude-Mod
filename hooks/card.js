import { rematchesOf, towerOf } from './challenges.js'
import { BIRDS, BUGS, catchesOf, DEX, dexKey, isCaught, JOHTO_DEX, LEGENDARY } from './dex.js'
import { emblemSvg } from './emblem.js'
import { lookOf, trainerSvg } from './trainer-art.js'
import { badgeSvg } from './gym-art.js'
import { GYMS, gymsOf, leagueStateOf } from './gyms.js'
import { JOHTO_GYMS } from './gyms-johto.js'
import { johtoOf } from './johto.js'
import { preEvolutionOf, startLevel } from './evolutions.js'
import { eventOn } from './events.js'
import { BEST_FRIENDS_AT, bondsOf } from './friends.js'
import { ITEMS, itemUse, shownBagOf } from './items.js'
import { apricornsOf, ballsMade, KURT_BALLS } from './apricorns.js'
import { GARDEN_BERRIES } from './garden.js'
import { goldCount, herbariumOf } from './herbarium.js'
import { levelAt } from './levels.js'
import { displayName } from './names.js'
import { stillSvg } from './paint.js'
import { FRIENDSHIP_MAX, recordFriendship, recordXp } from './records.js'
import { MONS } from './sprites.js'
import { KANTO_COUNT, KANTO_ROUTES, ROUTES, tourPlaces } from './routes.js'
import { MON_TYPES, TYPES, typesNow } from './types.js'
import { caughtWild, levelEarned, opensAt, TOP_LEVEL } from './trainerlevel.js'
import { runOn } from './workdays.js'
import { yearGroups, yearTitle, yearView } from './yearly.js'
import { isWon, storyBeats, storyOf } from './story.js'
import { bondLines } from './bond.js'
import { archiveOf } from './archive.js'
import { historyLines, monthsSince } from './history.js'
import { countedSince, trophiesOf, trophyLines } from './trophies.js'
import { itemName, t, typeName } from './i18n.js'
import { rankOf, researchedKeys, researchFrom, researchOn, researchXp } from './research.js'
import { modeOf } from './modes.js'
import { isFull, lettersCaught, reportGlyphs, reportOf } from './unown.js'
import { dayKey, fullDate } from './dates.js'
import { APRICORNS_KEY, ARCHIVE_KEY, BONDS_KEY, BUGS_FIXED_KEY, CALLS_KEY, CARD_SEEN_KEY, CARD_TAPPED_KEY, CARD_THEME_KEY, DAY_KEY, DEX_KEY, FAVORITE_KEY, FEEDS_KEY, GARDEN_WORK_KEY, GIFT_CODE_KEY, GIFT_OPENED_KEY, GRAVEYARD_KEY, GYMS_KEY, HATCHED_KEY, JOHTO_GYMS_KEY, JOHTO_KEY, JOHTO_LEAGUE_KEY, JOHTO_TOUR_KEY, JOURNEY_START_KEY, KEEPSAKES_KEY, LAST_YEAR_KEY, LEAGUE_KEY, MODE_KEY, MONTH_KEY, PETS_KEY, REDEEMED_KEY, RED_KEY, REMATCHES_KEY, RESEARCH_KEY, STATS_KEY, STORY_KEY, STREAK_KEY, TOOL_TOTALS_KEY, TOUR_KEY, TOWER_KEY, TRADES_IN_KEY, TRADES_OUT_KEY, TRAINER_KEY, TRAINER_LEVEL_KEY, TRAINER_LOOK_KEY, TROPHIES_KEY, TURNS_TOTAL_KEY, UNOWN_KEY, WILD_CAUGHT_KEY, YEAR_KEY } from './storekeys.js'

// The Trainer Card, /pokemon card's page: the save as a whole, laid out like the card in
// the gen 1 games, with the favorite mon and how close it is, the records, the eight gym
// badges, the ribbons, a Type Medal for each type, longer achievements, the items in the bag, the box's top six,
// the shinies caught, the Pokédex as a strip, and the mons lost in a nuzlocke. A page for an Artifact, so it has no
// <html> or <body>. /pokemon card theme picks the frame's color.

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const count = (n) => Number(n ?? 0).toLocaleString('en-US')

// The mons in the box, highest level first: every record but one lost or run away
export function boxOf(save) {
  const stats = save.stats && typeof save.stats === 'object' ? save.stats : {}
  return Object.entries(stats)
    .filter(([name, r]) => MONS.includes(name) && r && typeof r === 'object' && !r.dead && !r.ranAway && !r.guest)
    .map(([name, r]) => ({ name, nickname: r.nickname, xp: recordXp(name, r), level: levelAt(recordXp(name, r)), friendship: recordFriendship(name, r), joined: Number.isInteger(r.joined) ? r.joined : null }))
    .sort((a, b) => b.level - a.level || b.xp - a.xp || a.name.localeCompare(b.name))
}

const KANTO_PLACES = KANTO_COUNT
const JOHTO_PLACES = tourPlaces('johto').length
// The story's beats, your rival's starter aside, and his stops among them
const STORY_BEATS = storyBeats(null)
const RIVAL_STOPS = STORY_BEATS.filter((beat) => beat.kind === 'rival').length

// The tool calls each work ribbon counts, as toolTotals keeps them, and how many it takes
const TOOL_RIBBONS = { edits: 1000, reads: 1000, tests: 500 }
const TOOL_GROUPS = { edits: ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'], reads: ['Read', 'Grep', 'Glob'] }
const toolTotalsOf = (saved) => Object.fromEntries(Object.keys(TOOL_RIBBONS).map((key) => [key, Number(saved?.[key]) || 0]))
// The totals with a turn's tool calls, by tool name, and its test runs added
export function withToolTotals(saved, calls, tests) {
  const totals = toolTotalsOf(saved)
  for (const [group, tools] of Object.entries(TOOL_GROUPS)) totals[group] += tools.reduce((sum, tool) => sum + (Number(calls[tool]) || 0), 0)
  totals.tests += tests
  return totals
}

// The Battle Tower's ribbons, by the streak each takes
const TOWER_RIBBONS = [['Tower Ace', 10], ['Tower Master', 25], ['Tower Legend', 50]]
// The phone's calls talked, as play/calling.js counts them
const TALK_RIBBONS = [['Phone Pal', 10], ['Chatterbox', 50], ['Hotline', 100]]
// Every trainer a rematch is had with: the eight gyms' leaders, the Elite Four, and the Champion
const REMATCH_KEYS = [...GYMS.map((g) => g.key), 'lorelei', 'bruno', 'agatha', 'lance', 'blue']

// The ribbons, each earned from the save as it stands. They were the card's badges, named
// after the gyms', until the gyms gave badges of their own; was is the badge each was.
export const RIBBONS = [
  { name: 'First Catch', was: 'Boulder', goal: 'Catch a wild Pokémon', earned: (s) => s.caught >= 1 },
  { name: 'Collector', was: 'Cascade', goal: 'Catch 10 Pokémon', earned: (s) => s.caught >= 10 },
  { name: 'Veteran', was: 'Thunder', goal: 'Raise a Pokémon to Lv. 30', earned: (s) => s.top >= 30 },
  { name: 'Evolution', was: 'Rainbow', goal: 'Have an evolved Pokémon in your box', earned: (s) => s.evolved },
  { name: 'Care', was: 'Soul', goal: 'Pet your Pokémon 100 times', earned: (s) => s.pets >= 100 },
  { name: 'Bug Catcher', was: 'Marsh', goal: 'Catch a Bug-type Pokémon', earned: (s) => s.bug },
  { name: 'Expert', was: 'Volcano', goal: 'Raise a Pokémon to Lv. 50', earned: (s) => s.top >= 50 },
  { name: 'Great Collector', was: 'Earth', goal: 'Catch 50 Pokémon', earned: (s) => s.caught >= 50 },
  // Earned since the gyms came, so it was never a badge
  { name: 'Kanto Tour', was: null, goal: "Work a day at each of Kanto's {n} places", n: KANTO_PLACES, earned: (s) => s.tour >= KANTO_PLACES },
  { name: 'Johto Tour', was: null, goal: "Work a day at each of Johto's {n} places", n: JOHTO_PLACES, earned: (s) => s.johtoTour >= JOHTO_PLACES },
  // And the story's
  { name: 'Rival', was: null, goal: 'Beat your rival Blue at each of his {n} stops', n: RIVAL_STOPS, earned: (s) => s.rivalWins >= RIVAL_STOPS },
  { name: 'Rocket Buster', was: null, goal: 'Drive Team Rocket out of Silph Co.', earned: (s) => s.rocketBusted },
  // And the friends'
  { name: 'Friendship', was: null, goal: 'Become Best Friends with another trainer', earned: (s) => s.bestFriends },
  // The Pokédex complete, its diploma shown in the Pokédex tab and the card framed in gold
  { name: 'Pokédex Master', was: null, goal: 'Catch all {n} kinds of the Pokédex', n: DEX.length, earned: (s) => s.caught >= DEX.length },
  // And the work with Claude, counted from 0.85.0 on, each with its count so far
  { name: 'Builder', was: null, goal: 'Make {n} edits with Claude', n: TOOL_RIBBONS.edits, value: (s) => s.edits, earned: (s) => s.edits >= TOOL_RIBBONS.edits },
  { name: 'Explorer', was: null, goal: 'Read or search {n} times with Claude', n: TOOL_RIBBONS.reads, value: (s) => s.reads, earned: (s) => s.reads >= TOOL_RIBBONS.reads },
  { name: 'Tester', was: null, goal: 'Run the tests {n} times with Claude', n: TOOL_RIBBONS.tests, value: (s) => s.tests, earned: (s) => s.tests >= TOOL_RIBBONS.tests },
  // And the challenges of Trainer Lv. 10
  { name: 'Rematch Master', was: null, goal: 'Win a rematch with every gym leader, the Elite Four, and the Champion', earned: (s) => s.rematchedAll },
  ...TOWER_RIBBONS.map(([name, n]) => ({ name, was: null, goal: 'Win {n} battles in a row in the Battle Tower', n, earned: (s) => s.towerBest >= n })),
  // And the phone's
  ...TALK_RIBBONS.map(([name, n]) => ({ name, was: null, goal: 'Talk on the phone {n} times', n, value: (s) => s.calls, earned: (s) => s.calls >= n })),
  // And the legendary mons'
  { name: 'Legendary Birds', was: null, goal: 'Catch the {n} legendary birds', n: BIRDS.length, value: (s) => s.birds, earned: (s) => s.birds >= BIRDS.length },
  { name: 'Legend Hunter', was: null, goal: 'Catch all {n} legendary mons', n: LEGENDARY.length, value: (s) => s.legends.length, earned: (s) => s.legends.length >= LEGENDARY.length },
]

// The unlocks a save keeps, with a badge the card gave before the ribbons named as its ribbon,
// so a ribbon held already isn't unlocked again
export const renamedUnlocks = (known) => known.map((name) => {
  const ribbon = RIBBONS.find((r) => name === r.was + ' Badge')
  return ribbon ? ribbon.name + ' Ribbon' : name
})

// The Type Medals, one for each gen 1 type: bronze for a species of the type caught, silver
// for half its species, and gold for all of them. A mon of two types counts for both. Gen 1's
// types go by Kanto's 151, and Dark and Steel, which come with Gold and Silver's rules, by all
// 251, as nearly every kind of them is gen 2's.
export const MEDAL_TIERS = ['bronze', 'silver', 'gold']
export function typeMedals(dex) {
  return typesNow().map((type) => {
    const species = (TYPES.includes(type) ? DEX : [...DEX, ...JOHTO_DEX]).filter((key) => MON_TYPES[key].includes(type))
    const caught = species.filter((key) => isCaught(dex[key])).length
    const goals = [1, Math.ceil(species.length / 2), species.length]
    return { type, caught, total: species.length, goals, tier: MEDAL_TIERS.findLast((_, i) => caught >= goals[i]) ?? null }
  })
}

// The achievements: longer goals than the badges, each with how far along it is
export const ACHIEVEMENTS = [
  { name: 'Egg Hatcher', goal: 'Hatch 10 Eggs', target: 10, value: (s) => s.hatched },
  { name: 'Best Friends', goal: 'Reach a friendship of 255', target: FRIENDSHIP_MAX, value: (s) => s.bestFriend?.friendship ?? 0 },
  { name: 'Bug Fixer', goal: 'Fix 25 Bugs', target: 25, value: (s) => s.bugsFixed },
  { name: 'Shiny Hunter', goal: 'Catch 3 shiny Pokémon', target: 3, value: (s) => s.shiny },
  { name: 'Type Master', goal: 'Win a gold Type Medal', target: 1, value: (s) => s.medals.filter((m) => m.tier === 'gold').length },
  { name: 'Researcher', goal: 'See 100 Pokémon', target: 100, value: (s) => s.seen },
  { name: 'Champion', goal: 'Raise a Pokémon to Lv. 100', target: 100, value: (s) => s.top },
  { name: 'Caretaker', goal: 'Pet and feed 500 times', target: 500, value: (s) => s.pets + s.feeds },
  { name: 'Mystery Gift', goal: "Make a Mystery Gift for a friend and open a friend's", target: 2, value: (s) => Number(s.giftMade) + Number(s.giftOpened) },
  { name: 'Trader', goal: 'Trade a Pokémon away and take one in', target: 2, value: (s) => Number(s.tradedOut) + Number(s.tradedIn) },
  { name: 'Botanist', goal: 'Pick 100 of each garden berry', target: Object.keys(GARDEN_BERRIES).length, value: (s) => s.herbariumGold, quiet: true },
  { name: 'Ball Maker', goal: 'Have Kurt make each of his 7 balls', target: KURT_BALLS.length, value: (s) => s.kurtBalls },
]
// Those told already as they're done, the herbarium complete with its own toast, so their unlock
// goes into the Journal alone
export const QUIET_UNLOCKS = ACHIEVEMENTS.filter((a) => a.quiet).map((a) => a.name)

// The store keys the records, badges, medals, and achievements are counted from
export const RECORD_KEYS = [DEX_KEY, STATS_KEY, PETS_KEY, FEEDS_KEY, CALLS_KEY, GRAVEYARD_KEY, HATCHED_KEY, BUGS_FIXED_KEY, TOOL_TOTALS_KEY, REMATCHES_KEY, TOWER_KEY, LEAGUE_KEY, TOUR_KEY, JOHTO_TOUR_KEY, STORY_KEY, GIFT_CODE_KEY, GIFT_OPENED_KEY, REDEEMED_KEY, TRADES_OUT_KEY, TRADES_IN_KEY, BONDS_KEY, GARDEN_WORK_KEY, APRICORNS_KEY]
// What only the card's Bonds and Work rhythm read, kept off RECORD_KEYS: announceUnlocks reads
// those every answered turn, and no ribbon, achievement or medal turns on any of these
export const SECTION_KEYS = [TROPHIES_KEY, KEEPSAKES_KEY, ARCHIVE_KEY, MONTH_KEY, YEAR_KEY, LAST_YEAR_KEY, DAY_KEY, JOURNEY_START_KEY, MODE_KEY]
// The tallies the Work rhythm reads, which move with every batch of work: the card is drawn from
// them but not drawn again for them, as the day's alone changes every few seconds of work and the
// whole card would go to the desktop each time. The tabs draw again as the hour turns anyway.

// The numbers the card shows and the badges are earned by, made once for a save as read: a
// draw asks for them for the card itself and again for what it has newly unlocked
const stats = new WeakMap()
export function trainerStats(save) {
  if (!save || typeof save !== 'object') return madeStats({})
  if (stats.has(save)) return stats.get(save)
  const made = madeStats(save)
  stats.set(save, made)
  return made
}
function madeStats(save) {
  const dex = save.dex && typeof save.dex === 'object' ? save.dex : {}
  const met = DEX.filter((key) => dex[key] && typeof dex[key] === 'object')
  const caught = met.filter((key) => isCaught(dex[key]))
  const box = boxOf(save)
  // The archive and the case, read once here for everything below them
  const cozy = save.mode === 'cozy'
  const archive = cozy ? null : archiveOf(save.archive)
  const trophyCase = trophiesOf(save.trophies)
  return {
    box,
    seen: met.length,
    caught: caught.length,
    shiny: caught.filter((key) => dex[key].shiny).length,
    unownLetters: lettersCaught(reportOf(save.unown)),
    unownOf: reportGlyphs(reportOf(save.unown)).length,
    unownFull: isFull(reportOf(save.unown)),
    bug: caught.some((key) => BUGS.includes(key)),
    evolved: box.some((m) => preEvolutionOf(dexKey(m.name)) !== null),
    top: box[0]?.level ?? 0,
    xp: box.reduce((sum, m) => sum + m.xp, 0),
    pets: Number(save.pets) || 0,
    calls: Number.isInteger(save.calls?.count) && save.calls.count > 0 ? save.calls.count : 0,
    feeds: Number(save.feeds) || 0,
    lost: Array.isArray(save.graveyard) ? save.graveyard.length : 0,
    medals: typeMedals(dex),
    hatched: Number(save.hatched) || 0,
    herbariumGold: goldCount(herbariumOf(save.gardenWork?.herbarium)),
    kurtBalls: ballsMade(apricornsOf(save.apricorns)),
    bugsFixed: Number(save.bugsFixed) || 0,
    tour: Array.isArray(save.tour) ? new Set(save.tour.filter((i) => Number.isInteger(i) && i >= 0 && i < KANTO_PLACES)).size : 0,
    johtoTour: Array.isArray(save.johtoTour) ? new Set(save.johtoTour.filter((i) => Number.isInteger(i) && i >= 0 && i < JOHTO_PLACES)).size : 0,
    bestFriend: box.toSorted((a, b) => b.friendship - a.friendship || b.level - a.level)[0] ?? null,
    shinies: caught.filter((key) => dex[key].shiny),
    rivalWins: storyWon(storyOf(save.story), 'rival'),
    rocketBusted: isWon(storyOf(save.story), 'silph'),
    // A Mystery Gift made, and one opened, as giftOpened keeps it past the codes the store
    // forgets, or a code still kept from before it did
    giftMade: Boolean(save.giftCode),
    giftOpened: save.giftOpened === true || (Array.isArray(save.redeemed) && save.redeemed.length > 0),
    tradedOut: Array.isArray(save.tradesOut) && save.tradesOut.length > 0,
    tradedIn: Array.isArray(save.tradesIn) && save.tradesIn.length > 0,
    bestFriends: Object.values(bondsOf(save.bonds)).some((points) => points >= BEST_FRIENDS_AT),
    ...toolTotalsOf(save.toolTotals),
    towerBest: towerOf(save.tower).best,
    rematchedAll: REMATCH_KEYS.every((key) => rematchesOf(save.rematches)[key]?.wins > 0),
    birds: BIRDS.filter((key) => caught.includes(key)).length,
    legends: LEGENDARY.filter((key) => caught.includes(key)),
    trophies: trophyLines(save, trophyCase),
    bonds: bondLines(save, box),
    // Cozy mode leaves the History out of the card, so none of it is worked out there either.
    // One reading of the rule, kept here for everything that draws the section.
    historyOff: cozy,
    history: archive ? historyLines(save, archive) : [],
    // The days each count began, read off the save with the rest of the numbers. The lines
    // they make need the hour too, so cardSummary puts them in words.
    monthsFrom: archive ? archive.since : null,
    trophiesFrom: trophyCase.since,
  }
}

// The beats of the story won, of the kind given
const storyWon = (story, kind) => STORY_BEATS.filter((beat) => beat.kind === kind && isWon(story, beat.key)).length

// The store keys the trainer XP is counted from
export const TRAINER_KEYS = [DEX_KEY, STATS_KEY, PETS_KEY, FEEDS_KEY, HATCHED_KEY, TURNS_TOTAL_KEY, GYMS_KEY, JOHTO_GYMS_KEY, LEAGUE_KEY, JOHTO_LEAGUE_KEY, STORY_KEY, WILD_CAUGHT_KEY, TRAINER_LEVEL_KEY, RESEARCH_KEY, MODE_KEY, UNOWN_KEY]

// The store keys the Card tab shows, its records, its Trainer level, and its look
export const CARD_KEYS = [...new Set([...RECORD_KEYS, ...SECTION_KEYS, ...TRAINER_KEYS, TRAINER_KEY, TRAINER_LOOK_KEY, TRAINER_LEVEL_KEY, FAVORITE_KEY, CARD_THEME_KEY, STREAK_KEY, CARD_SEEN_KEY, CARD_TAPPED_KEY, RESEARCH_KEY, JOHTO_KEY, JOHTO_GYMS_KEY, JOHTO_LEAGUE_KEY, RED_KEY])]
// Written as work goes, the Card drawn again with them once a minute, by play/panes.js, not with each
const TALLY_KEYS = [DAY_KEY, MONTH_KEY, YEAR_KEY, LAST_YEAR_KEY, ARCHIVE_KEY, TURNS_TOTAL_KEY, TOOL_TOTALS_KEY, GARDEN_WORK_KEY]
export const CARD_WATCH_KEYS = CARD_KEYS.filter((key) => !TALLY_KEYS.includes(key))

// An answered turn 1, a catch 5, a level a mon grew 2, an evolved mon or an Egg hatched 10,
// a gym badge 20, Kanto's and Johto's, a beat of the story won 10, becoming Champion 50, once a
// region, as much for the Unown Report full, every 5 pets and feeds 1, so care counts without
// clicks running it up, and each tier of the research reached 1, once the research is open, but in
// Cozy mode, which sets it aside till another mode comes back to it
const BADGE_XP = 20
const STORY_XP = 10
const CHAMPION_XP = 50
export function trainerXp(save) {
  const s = trainerStats(save)
  const catches = catchesOf(save.dex)
  const levels = s.box.reduce((sum, m) => sum + Math.max(0, m.level - Math.max(startLevel(m.name), m.joined ?? 0)), 0)
  const evolved = s.box.filter((m) => preEvolutionOf(dexKey(m.name)) !== null).length
  const badges = Object.keys(gymsOf(save.gyms)).length + Object.keys(gymsOf(save.johtoGyms, 'johto')).length
  const champion = [save.league, save.johtoLeague].filter((league) => leagueStateOf(league).fame.length > 0).length * CHAMPION_XP
  const report = reportOf(save.unown).fullAt !== null ? CHAMPION_XP : 0
  const beats = s.rivalWins + ['rocket', 'kimono', 'silver'].reduce((sum, kind) => sum + storyWon(storyOf(save.story), kind), 0)
  const research = modeOf(save.mode) === 'cozy' || !(Number(save.trainerLevel) >= opensAt('research')) ? 0 : researchXp(researchFrom(save.research))
  return (Number(save.turnsTotal) || 0) + 5 * catches + 2 * levels + 10 * (evolved + s.hatched) + BADGE_XP * badges + STORY_XP * beats + champion + report + Math.floor((s.pets + s.feeds) / 5) + research
}

// What the save has unlocked on the card, each by its name, by the Card tab's sections: the
// ribbons, the achievements done, and each type's Type Medal at its tier
export const unlocksIn = (s) => ({
  ribbons: RIBBONS.filter((r) => r.earned(s)).map((r) => r.name + ' Ribbon'),
  achievements: ACHIEVEMENTS.filter((a) => a.value(s) >= a.target).map((a) => a.name),
  medals: s.medals.filter((m) => m.tier).map((m) => tierName(m.tier) + ' ' + m.type + ' Medal'),
  legends: s.legends.map((key) => 'legend:' + key),
  trophies: s.trophies.map((line) => line.id),
  bonds: s.bonds.map((line) => line.id),
  history: s.history.map((line) => line.id),
})
export function unlocksOf(save) {
  const { ribbons, achievements, medals } = unlocksIn(trainerStats(save))
  return [...ribbons, ...achievements, ...medals]
}


// An unlock's name as shown, in the language picked. Saved in English, by which the new ones
// are told from those known, it's put in words only as it's drawn.
export function unlockName(name) {
  const ribbon = RIBBONS.find((r) => r.name + ' Ribbon' === name)
  if (ribbon) return t('{ribbon} Ribbon', { ribbon: t(ribbon.name) })
  const [, tier, type] = name.match(/^(\w+) (\w+) Medal$/) ?? []
  if (MEDAL_TIERS.includes(tier?.toLowerCase())) return t('{tier} {type} Medal', { tier, type })
  return t(name)
}

// Friendship as five hearts, like ♥♥♥♡♡
export const hearts = (friendship) => {
  const filled = Math.round((friendship / FRIENDSHIP_MAX) * 5)
  return '♥'.repeat(filled) + '♡'.repeat(5 - filled)
}

// How far along an achievement is: its count up to its target, whether done, and the words of it
export function achievementProgress(a, s) {
  const value = Math.min(a.target, a.value(s))
  const done = value >= a.target
  return { value, done, words: done ? t('Done') : count(value) + ' / ' + count(a.target) }
}

// An achievement's tile: its name, its goal, and a bar of how far along it is
function achievementTile(a, s) {
  const { value, done, words } = achievementProgress(a, s)
  return `<div class="feat${done ? ' on' : ''}"><b>${t(a.name)}</b><span>${t(a.goal)}</span><meter min="0" max="${a.target}" value="${value}"></meter><span>${words}</span></div>`
}

// Each item's color on its tile: a stone its type's, the rest their own
const ITEM_COLORS = {
  'Fire Stone': '#e0623a', 'Water Stone': '#3a8fe0', 'Thunder Stone': '#e8c42a', 'Leaf Stone': '#4caf50', 'Moon Stone': '#9a8fc8', 'Sun Stone': '#e6733a',
  'Link Cable': '#8a8f98', 'Rare Candy': '#e86aa6', 'Lucky Egg': '#f2e3b3', 'Soothe Bell': '#d9a520', Everstone: '#9a8a74', 'Poké Flute': '#5a9ad8',
  "King's Rock": '#e6d65a', 'Metal Coat': '#b5c5c5', 'Dragon Scale': '#9cdeff', 'Up-Grade': '#e69400',
  Potion: '#a35ad8', 'Super Potion': '#e8742a', Revive: '#f2d24a', 'Max Revive': '#f2a83a',
  'Oran Berry': '#4a63d8', 'Pecha Berry': '#f48fb1', 'Razz Berry': '#d81b60', 'Sitrus Berry': '#fdd835', 'Berry Juice': '#f0a030', 'Ice Cream': '#f4a0c0',
}

// A TM's dot, a disc's grey
const TM_COLOR = '#b8b8c8'

// The bag as small chips, one an item with its count, what it does told on hover
function bagTiles(bag) {
  const held = ITEMS.filter((item) => bag[item])
  if (held.length === 0) return '<p class="none">' + t('No items yet. They turn up from catches, fixed Bugs, hatched Eggs, and unlocks.') + '</p>'
  const chip = (item) => `<span class="item" title="${escape(itemUse(item))}"><i style="background:${ITEM_COLORS[item] ?? TM_COLOR}"></i>${itemName(item)} <b>×${bag[item]}</b></span>`
  return `<div class="items">${held.map(chip).join('')}</div>`
}

// Kanto as the card shows it: its places' icons in the order you go, bright once worked a day
// at, and the legendary mons found at them, named once met and bright once caught
function kantoRow(tour, dex) {
  const visited = new Set(Array.isArray(tour) ? tour.filter(Number.isInteger) : [])
  const places = KANTO_ROUTES.map((place, i) => `<span class="${visited.has(i) ? 'on' : ''}" title="${escape(place.name)}">${place.icon}</span>`).join('')
  const met = (mon) => Boolean(dex[mon] && typeof dex[mon] === 'object')
  const legends = ROUTES.filter((place) => place.legend).map((place) => (met(place.legend) ? `<span class="${isCaught(dex[place.legend]) ? 'on' : ''}" title="${escape(t('{mon}, at {place}', { mon: displayName(place.legend), place: place.name }))}">${place.icon} ${displayName(place.legend)}</span>` : '<span>❔ ???</span>')).join('')
  return `<div class="kanto">${places}</div><div class="kanto legends">${legends}</div>`
}

// The Pokédex as one strip, a cell for each mon: caught, seen, or not met yet
function dexStrip(dex) {
  const cells = DEX.map((key, i) => {
    const entry = dex[key] && typeof dex[key] === 'object' ? dex[key] : null
    const state = isCaught(entry) ? 'caught' : entry ? 'seen' : 'none'
    const label = '#' + String(i + 1).padStart(3, '0') + ' ' + (entry ? displayName(key) : '???')
    return `<i class="${state}" title="${label}"></i>`
  })
  return `<div class="strip">${cells.join('')}</div>`
}

// The frame's color by /pokemon card theme, after the gen 1 and 2 versions, on the light and the dark page
export const CARD_THEMES = {
  red: ['#c8322d', '#d9483f'],
  blue: ['#2f5fb8', '#5b86d6'],
  yellow: ['#d8a81c', '#e6be3c'],
  gold: ['#a8842c', '#c9a24a'],
  green: ['#3f9a4a', '#5cb868'],
  silver: ['#7f8594', '#b4b9c6'],
  crystal: ['#2f9cc0', '#6cc8e6'],
}
// The themes a Trainer level brings, and the themes open at a level
const THEME_LEVELS = { green: 11, silver: 14, crystal: 17 }
export const themeLevel = (name) => THEME_LEVELS[name] ?? 1
export const themesOpen = (level) => Object.keys(CARD_THEMES).filter((name) => themeLevel(name) <= level)
const themeStyle = ([light, dark]) =>
  `:root { --frame: ${light} } @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --frame: ${dark} } } :root[data-theme="dark"] { --frame: ${dark} }`

const tierName = (tier) => tier[0].toUpperCase() + tier.slice(1)

// A medal's next tier's goal, or that it's complete
export function medalGoal(m) {
  const next = MEDAL_TIERS.findIndex((_, i) => m.caught < m.goals[i])
  return next === -1 ? t('Complete') : t('{tier} at {n}', { tier: t(tierName(MEDAL_TIERS[next])), n: m.goals[next] })
}

// The Type Medals won, by tier, gold first, like 2 gold, 1 bronze
export const medalsWon = (medals) =>
  MEDAL_TIERS.toReversed()
    .map((tier) => [tier, medals.filter((m) => m.tier === tier).length])
    .filter(([, n]) => n > 0)
    .map(([tier, n]) => t('{n} ' + tier, { n }))

// A medal's tile: the type, the species caught of it, and the next tier's goal
function medalTile(m) {
  return `<div class="medal ${m.tier ?? 'none'}"><i></i><b>${typeName(m.type)}</b><span>${m.caught} / ${m.total} · ${medalGoal(m)}</span></div>`
}

// The favorite set with /pokemon favorite while it's in the box, else the highest level
function favoriteOf(save, box) {
  return box.find((m) => m.name === save.favorite) ?? box[0] ?? null
}

const monName = (m) => (m.nickname ? escape(m.nickname) + ' <small>' + displayName(m.name) + '</small>' : displayName(m.name))

const STYLE = `
/* A trainer card from the gen 1 games: a red frame around an LCD-green card, pixel type for labels */
:root {
  --page: #dfe3d0; --card: #eef2dc; --ink: #1f2a1c; --muted: #5d6852; --rule: #b7c09e;
  --frame: #c8322d; --badge: #d9a520; --locked: #c9cfb4; --bronze: #b0703a; --silver: #9aa4ad;
  --display: "Pixelify Sans", "Courier New", monospace; --body: "Rubik", system-ui, sans-serif;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --page: #10140e; --card: #1b2318; --ink: #e2e9d0; --muted: #9aa58c; --rule: #33402c;
  --frame: #d9483f; --badge: #e8b93a; --locked: #34402e; --bronze: #cd8a50; --silver: #bcc5cc; color-scheme: dark } }
:root[data-theme="dark"] {
  --page: #10140e; --card: #1b2318; --ink: #e2e9d0; --muted: #9aa58c; --rule: #33402c;
  --frame: #d9483f; --badge: #e8b93a; --locked: #34402e; --bronze: #cd8a50; --silver: #bcc5cc; color-scheme: dark }
body { background: var(--page); color: var(--ink); font-family: var(--body); font-size: 15px; line-height: 1.5;
  padding-block: 32px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)) }
.card { max-width: 760px; margin: 0 auto; background: var(--card); border: 10px solid var(--frame); border-radius: 18px; padding: 24px; display: grid; gap: 24px }
.card.master { border: 12px double #c9a24a }
.seal { font-family: 'Pixelify Sans', sans-serif; font-weight: 600; color: #a8842c; letter-spacing: 0.04em }
.label { font-family: var(--display); text-transform: uppercase; letter-spacing: 0.08em; font-size: 13px; color: var(--muted) }
h1 { font-family: var(--display); font-weight: 600; font-size: 30px; margin: 0; text-wrap: balance }
.head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; border-bottom: 2px solid var(--rule); padding-bottom: 12px }
.top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); gap: 24px; align-items: start }
.fav { display: grid; gap: 8px; justify-items: center; text-align: center }
.fav svg { width: 100%; max-width: 220px; height: auto; image-rendering: pixelated }
.who { display: flex; gap: 14px; align-items: center }
.emblem svg { width: 66px; height: auto; image-rendering: pixelated }
.trainer svg { width: 48px; height: auto; image-rendering: pixelated }
.fav h2 { font-family: var(--display); font-size: 22px; margin: 0 }
.fav h2 small { font-family: var(--body); font-size: 14px; color: var(--muted) }
dl { margin: 0; display: grid; grid-template-columns: 1fr auto; gap: 6px 16px; font-variant-numeric: tabular-nums }
dt { color: var(--muted) } dd { margin: 0; text-align: right; font-weight: 500 }
.badges { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px }
.badge, .ribbon { display: grid; justify-items: center; gap: 4px; text-align: center; font-size: 13px }
.badge svg { width: 36px; height: 36px }
.ribbon i { width: 34px; height: 34px; border-radius: 50%; background: var(--locked); display: block }
.ribbon.on i { background: var(--badge); box-shadow: inset -5px -5px 0 rgba(0, 0, 0, 0.18) }
.badge b, .ribbon b { font-family: var(--display); font-weight: 500 }
.badge span, .ribbon span { color: var(--muted); font-size: 12px }
.medals { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px 12px }
.medal { display: grid; justify-items: center; gap: 4px; text-align: center; font-size: 13px; min-width: 0 }
.medal i { width: 30px; height: 30px; border-radius: 50%; display: block; background: var(--locked); border: 3px solid var(--locked); box-shadow: inset 0 0 0 3px var(--card) }
.medal.bronze i { background: var(--bronze); border-color: var(--bronze) }
.medal.silver i { background: var(--silver); border-color: var(--silver) }
.medal.gold i { background: var(--badge); border-color: var(--badge) }
.medal b { font-family: var(--display); font-weight: 500 }
.medal span { color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums }
.party { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px }
.party figure { margin: 0; display: grid; justify-items: center; gap: 2px; text-align: center; font-size: 12px; min-width: 0 }
.party svg { width: 100%; max-width: 64px; height: auto; image-rendering: pixelated }
.party figcaption { overflow-wrap: anywhere }
.hearts { color: var(--frame); letter-spacing: 0.1em }
.feats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px }
.feat { display: grid; gap: 3px; font-size: 12px; padding: 8px; border: 2px solid var(--rule); border-radius: 8px; min-width: 0 }
.feat.on { border-color: var(--badge) }
.feat b { font-family: var(--display); font-weight: 500; font-size: 13px }
.feat span { color: var(--muted); font-variant-numeric: tabular-nums }
.feat meter { width: 100%; height: 8px; accent-color: var(--frame) }
.shinies { display: flex; flex-wrap: wrap; gap: 10px }
.shinies figure { margin: 0; display: grid; justify-items: center; font-size: 12px; width: 64px }
.shinies svg { width: 100%; height: auto; image-rendering: pixelated }
.strip { display: grid; grid-template-columns: repeat(auto-fill, minmax(10px, 1fr)); gap: 2px }
.strip i { aspect-ratio: 1; max-width: 100%; border-radius: 2px; background: var(--locked); display: block }
.strip i.seen { background: var(--silver) }
.strip i.caught { background: var(--frame) }
.memory { margin: 0; padding-left: 18px; color: var(--muted); font-size: 13px }
.items { display: flex; flex-wrap: wrap; gap: 6px }
.item { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; padding: 3px 10px 3px 6px; border: 2px solid var(--rule); border-radius: 999px; cursor: default }
.item i { width: 12px; height: 12px; border-radius: 50%; display: block; flex-shrink: 0; box-shadow: inset -2px -2px 0 rgba(0, 0, 0, 0.2) }
.item b { color: var(--muted); font-weight: 400; font-variant-numeric: tabular-nums }
.kanto { display: flex; flex-wrap: wrap; gap: 4px 6px; font-size: 18px; margin-top: 6px }
.kanto span { opacity: 0.25; filter: grayscale(1) }
.kanto span.on { opacity: 1; filter: none }
.kanto.legends { font-size: 13px; gap: 6px 14px }
.review { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; margin-top: 6px }
.review h3 { font-family: var(--display); font-weight: 500; font-size: 16px; margin: 0 0 6px }
.none { margin: 0; color: var(--muted); font-size: 13px }
footer { color: var(--muted); font-size: 12px; border-top: 2px solid var(--rule); padding-top: 10px }
@media (max-width: 560px) { .review { grid-template-columns: 1fr } .top { grid-template-columns: 1fr } .badges { grid-template-columns: repeat(2, minmax(0, 1fr)) } .medals { grid-template-columns: repeat(3, minmax(0, 1fr)) } .feats { grid-template-columns: repeat(2, minmax(0, 1fr)) } .party { grid-template-columns: repeat(3, minmax(0, 1fr)) } }
`

// The card's page from a save, every store key, as /pokemon backup copies it
// The card's head, as the page and the Trainer Card tab show it: the trainer's name and level,
// the badges won, the partner, the records as label and value, and the Hall of Fame
export function cardSummary(save, at) {
  // Since when each count has been counting: the only two the card works out from the hour
  // rather than from the save, so they stand apart from the stats kept for a save as read
  const made = trainerStats(save)
  const s = {
    ...made,
    trophiesSince: made.trophies.length > 0 ? countedSince(made.trophiesFrom, save.journeyStart, at) : null,
    monthsSince: made.history.length > 0 ? monthsSince(made.monthsFrom, save.journeyStart, at) : null,
  }
  // The Trainer level as saved, or for a save from before levels, its past counted
  const level = Number(save.trainerLevel) || levelEarned(trainerXp(save), caughtWild(save))
  const fav = favoriteOf(save, s.box)
  const trainer = typeof save.trainer === 'string' && save.trainer ? save.trainer : t('Trainer')
  const beaten = gymsOf(save.gyms)
  // Johto's badges once you set off for it, and the times Red was beaten
  const johtoBeaten = johtoOf(save.johto) ? gymsOf(save.johtoGyms, 'johto') : null
  const redWins = Number.isInteger(save.red?.wins) && save.red.wins > 0 ? save.red.wins : 0
  const fame = leagueStateOf(save.league).fame
  const researched = researchedKeys(researchFrom(save.research)).length
  const rows = [
    ['Pokédex seen', s.seen + ' / ' + DEX.length],
    ['Pokédex caught', s.caught + ' / ' + DEX.length],
    ['Shiny caught', s.shiny],
    ...(s.unownLetters > 0 ? [['Unown Report', s.unownLetters + ' / ' + s.unownOf + (s.unownFull ? ' ✓' : '')]] : []),
    ['Researched', researched + ' / ' + DEX.length],
    ['Pokémon raised', s.box.length],
    ['Total XP', count(s.xp)],
    ['Highest level', s.top],
    ['Pets', count(s.pets)],
    ['Berries fed', count(s.feeds)],
    ['Eggs hatched', count(s.hatched)],
    ['Bugs fixed', count(s.bugsFixed)],
    ...(save.streak?.best > 0 ? [['Work streak', t('{n} days, best {best}', { n: runOn(save.streak, dayKey(at)), best: save.streak.best }) + ' · ' + t('a weekend off never breaks it')]] : []),
    ...(s.bestFriend ? [['Best friend', displayName(s.bestFriend.name) + ' · ' + s.bestFriend.friendship]] : []),
    ...(s.lost > 0 ? [['Lost in a nuzlocke', s.lost]] : []),
    ...(s.towerBest > 0 ? [['Battle Tower', t('best streak {n}', { n: s.towerBest })]] : []),
  ]
  return { s, level, fav, trainer, beaten, johtoBeaten, redWins, earned: Object.keys(beaten).length, fame, rows: researchOn() ? rows : rows.filter(([label]) => label !== 'Researched'), rank: researchOn() ? rankOf(researched) : null }
}

// A region's badges as the page shows them: one not won yet grey, its leader still a secret
const badgeTiles = (gyms, beaten) =>
  gyms.map((g) => `<div class="badge${beaten[g.key] ? ' on' : ''}">${badgeSvg(g.key, !beaten[g.key])}<b>${beaten[g.key] ? g.badge : '???'}</b><span>${beaten[g.key] ? g.leader : t('A gym to beat')}</span></div>`).join('')

// The Trainer Card as a page: the full one, or, simple, its head, partner, records, badges,
// achievements, and the top of the box alone
export function cardHtml(save, at, simple = false) {
  const { s, level, fav, trainer, beaten, johtoBeaten, redWins, earned, fame, rows } = cardSummary(save, at)
  const look = lookOf(save.trainerLook)
  const entry = (f) => `<span class="label">${fullDate(new Date(f.at))}</span><div class="shinies">${[...new Set(f.team)].filter((m) => MONS.includes(m)).map((m) => `<figure>${stillSvg(m, 'default')}<figcaption>${displayName(m)}</figcaption></figure>`).join('')}</div>`
  const hall = fame.length > 0 ? `<section><span class="label">${t('Hall of Fame · {n}', { n: fame.length })}</span>${fame.toReversed().slice(0, 5).map(entry).join('')}</section>` : ''
  // The case says from when it counts here too: a page handed to someone else must not read
  // as the whole journey's record when the counting started partway through it
  const since = s.trophiesSince ? `<p class="label">${escape(s.trophiesSince)}</p>` : ''
  const trophies = s.trophies.length > 0 ? `<section><span class="label">${t('Trophies · {n}', { n: s.trophies.length })}</span>${s.trophies.map((line) => `<p>${escape(line.words)}</p>`).join('')}${since}</section>` : ''
  // The bonds go on the page too; the History never does, as it knows the hours you work
  const bonds = s.bonds.length > 0 ? `<section><span class="label">${t('Bonds · {n}', { n: s.bonds.length })}</span>${s.bonds.map((line) => `<p>${escape(line.words)}</p>`).join('')}</section>` : ''
  const best = fav && s.bestFriend?.name === fav.name ? ' · ' + t('Best friend') : ''
  const favorite = fav
    ? `<section class="fav"><span class="label">${t('Partner')}</span>${stillSvg(fav.name, 'default')}<h2>${monName(fav)}</h2><span>Lv. ${fav.level} · ${count(fav.xp)} XP</span><span><span class="hearts">${hearts(fav.friendship)}</span> ${fav.friendship}${best}</span></section>`
    : `<section class="fav"><span class="label">${t('Partner')}</span><p>${t('No Pokémon raised yet.')}</p></section>`
  const stats = `<dl>${rows.map(([k, v]) => `<dt>${t(k)}</dt><dd>${v}</dd>`).join('')}</dl>`
  const badges = badgeTiles(GYMS, beaten)
  const red = redWins > 0 ? ' · ★ ' + t(redWins === 1 ? 'Red beaten on Mt. Silver' : 'Red beaten on Mt. Silver ×{n}', { n: redWins }) : ''
  const johto = johtoBeaten
    ? `<section><span class="label">${t('Johto badges · {n} / {total}', { n: Object.keys(johtoBeaten).length, total: JOHTO_GYMS.length })}${red}</span><div class="badges">${badgeTiles(JOHTO_GYMS, johtoBeaten)}</div></section>`
    : ''
  const ribbons = RIBBONS.map((r) => `<div class="ribbon${r.earned(s) ? ' on' : ''}"><i></i><b>${t(r.name)}</b><span>${t(r.goal, { n: r.n })}</span></div>`).join('')
  const party = s.box
    .slice(0, 6)
    .map((m) => `<figure>${stillSvg(m.name, 'default')}<figcaption>${m.nickname ? escape(m.nickname) : displayName(m.name)}<br>Lv. ${m.level}<br><span class="hearts">${hearts(m.friendship)}</span></figcaption></figure>`)
    .join('')
  const won = medalsWon(s.medals)
  const medals = `<section><span class="label">${t('Type Medals')}${won.length > 0 ? ' · ' + won.join(' · ') : ''}</span><div class="medals">${s.medals.map(medalTile).join('')}</div></section>`
  const done = ACHIEVEMENTS.filter((a) => a.value(s) >= a.target).length
  const feats = `<section><span class="label">${t('Achievements · {done} / {total}', { done, total: ACHIEVEMENTS.length })}</span><div class="feats">${ACHIEVEMENTS.map((a) => achievementTile(a, s)).join('')}</div></section>`
  const shinies = s.shinies.length > 0
    ? `<section><span class="label">${t('Shiny gallery')}</span><div class="shinies">${s.shinies.map((key) => `<figure>${stillSvg(key, 'shiny')}<figcaption>${displayName(key)}</figcaption></figure>`).join('')}</div></section>`
    : ''
  const lost = Array.isArray(save.graveyard) ? save.graveyard.filter((g) => g && MONS.includes(g.mon)) : []
  const memory = lost.length > 0
    ? `<section><span class="label">${t('In memory')}</span><ul class="memory">${lost.map((g) => `<li>${g.nickname ? escape(g.nickname) + ' (' + displayName(g.mon) + ')' : displayName(g.mon)}, Lv. ${Number(g.level) || 1}</li>`).join('')}</ul></section>`
    : ''
  const dex = save.dex && typeof save.dex === 'object' ? save.dex : {}
  const theme = CARD_THEMES[save.cardTheme] ? themeStyle(CARD_THEMES[save.cardTheme]) : ''
  const date = fullDate(new Date(at))
  const review = yearView(save, new Date(at).getFullYear())
  const nicknamed = (name) => save.stats?.[name]?.nickname ?? displayName(name)
  const year = review
    ? `<section><span class="label">${escape(yearTitle(review))}</span><div class="review">${yearGroups(review, save.dex, nicknamed)
        .map(([group, rows]) => `<div><h3>${t(group)}</h3><dl>${rows.map(([k, v]) => `<dt>${t(k)}</dt><dd>${escape(v)}</dd>`).join('')}</dl></div>`)
        .join('')}</div></section>`
    : ''
  const on = save.events !== false ? eventOn(at, Array.isArray(save.birthday) ? save.birthday : null) : null
  const event = on ? ' · ' + on.icon + ' ' + t(on.name) : ''
  return `<title>${t("{trainer}'s Trainer Card", { trainer: escape(trainer) })}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@500;600&family=Rubik:wght@400;500&display=swap">
<style>${STYLE}${theme}</style>
<main class="card${s.caught >= DEX.length ? ' master' : ''}">
${s.caught >= DEX.length ? `<div class="seal">${t('🎓 Pokédex Master')}</div>` : ''}
<header class="head"><div class="who">${look ? `<div class="trainer">${trainerSvg(look)}</div>` : ''}<div class="emblem">${emblemSvg(level, false, earned === GYMS.length, fame.length > 0)}</div><div><span class="label">${t('Trainer Card')}${event}</span><h1>${escape(trainer)}</h1><span class="label">${t('Trainer Lv. {level}', { level })}${level >= TOP_LEVEL ? ' · ' + t('🏆 Pokémon Master') : ''}</span></div></div><span class="label">${t('Badges {n} / {total}', { n: earned, total: GYMS.length })}</span></header>
<div class="top">${favorite}<section><span class="label">${t('Records')}</span>${stats}</section></div>
${simple ? `<section><span class="label">${t('Badges')}</span><div class="badges">${badges}</div></section>
${johto}
${feats}
<section><span class="label">${t('Top of the box')}</span><div class="party">${party}</div></section>` : `${year}
<section><span class="label">${t('Bag')}</span>${bagTiles(shownBagOf(save.bag, save.berryJuice, save.iceCream, save.apricorns))}</section>
<section><span class="label">${t('Badges')}</span><div class="badges">${badges}</div></section>
${johto}
${hall}
<section><span class="label">${t('Ribbons')}</span><div class="badges">${ribbons}</div></section>
${medals}
${feats}
${trophies}
${bonds}
<section><span class="label">${t('Kanto · {tour} / {places} places · {legends} / {allLegends} legends', { tour: s.tour, places: KANTO_PLACES, legends: ROUTES.filter((p) => p.legend && isCaught(dex[p.legend])).length, allLegends: ROUTES.filter((p) => p.legend).length })}</span>${kantoRow(save.tour, dex)}</section>
<section><span class="label">${t('Top of the box')}</span><div class="party">${party}</div></section>
${shinies}
<section><span class="label">${t('Pokédex · {caught} caught, {seen} seen of {total}', { caught: s.caught, seen: s.seen, total: DEX.length })}</span>${dexStrip(dex)}</section>
${memory}`}
<footer>${t('Made with PokéClaude Mod for Claude Code on {date}.', { date })}</footer>
</main>
`
}
