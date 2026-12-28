// The eight gyms of Kanto, beaten in order: each leader's mons from Red and Blue, cut to two
// or three, the level your best mon needs to take the gym on, the badge it gives, the TM it
// gives with it, as in Red and Blue, and what the leader says when beaten, when winning, and
// to a challenger. The badges won are kept in the store under gyms, { leader key: { at, mon,
// tm } }, tm true once the gym's TM was given.

import { dexKey } from './dex.js'
import { JOHTO_GYMS, JOHTO_LEAGUE, RED } from './gyms-johto.js'
import { S } from './state.js'
import { trialTimes } from './trials.js'
import { matchup, MON_TYPES, typesNow } from './types.js'
import { t } from './i18n.js'

export const GYMS = [
  { key: 'brock', tm: { number: 34, move: 'Bide' }, leader: 'Brock', type: 'Rock', badge: 'Boulder', opensAt: 12, beaten: "Your Pokémon cracked my defense. The Boulder Badge is yours.", wins: "Rock-hard, just as I said. Train up and come back.", says: 'My rock-hard Pokémon take any hit you throw. Show me what you have!', team: [['geodude', 12], ['onix', 14]] },
  { key: 'misty', tm: { number: 11, move: 'Bubble Beam' }, leader: 'Misty', type: 'Water', badge: 'Cascade', opensAt: 21, beaten: "You swept right past my Pokémon! The Cascade Badge is yours.", wins: "Washed out! Come back when you can swim.", says: 'My water Pokémon will wash you right out of my gym!', team: [['staryu', 18], ['starmie', 21]] },
  { key: 'surge', tm: { number: 24, move: 'Thunderbolt' }, leader: 'Lt. Surge', type: 'Electric', badge: 'Thunder', opensAt: 24, beaten: "Ha! You've got guts, kid. Take the Thunder Badge!", wins: "Shocked, huh? Charge up and try again, kid.", says: 'Electric Pokémon pulled me through the war, kid. Can yours stand the charge?', team: [['voltorb', 21], ['pikachu', 18], ['raichu', 24]] },
  { key: 'erika', tm: { number: 21, move: 'Mega Drain' }, leader: 'Erika', type: 'Grass', badge: 'Rainbow', opensAt: 29, beaten: "How lovely a battle. The Rainbow Badge is yours.", wins: "My garden still blooms. Do come again.", says: 'My grass Pokémon bloom in battle. Shall we begin?', team: [['tangela', 24], ['victreebel', 29], ['vileplume', 29]] },
  { key: 'koga', tm: { number: 6, move: 'Toxic' }, leader: 'Koga', type: 'Poison', badge: 'Soul', opensAt: 37, beaten: "You saw through my poison. The Soul Badge is yours.", wins: "The poison has done its work. Train harder.", says: 'Poison works slowly, but it always works. Face it, if you dare.', team: [['koffing', 37], ['muk', 39], ['weezing', 43]] },
  { key: 'sabrina', tm: { number: 46, move: 'Psywave' }, leader: 'Sabrina', type: 'Psychic', badge: 'Marsh', opensAt: 43, beaten: "This is not what I saw... Take the Marsh Badge.", wins: "Just as I saw it. Return when you are stronger.", says: 'I saw you coming long ago. Your moves will not surprise me.', team: [['mrmime', 37], ['kadabra', 38], ['alakazam', 43]] },
  { key: 'blaine', tm: { number: 38, move: 'Fire Blast' }, leader: 'Blaine', type: 'Fire', badge: 'Volcano', opensAt: 47, beaten: "Hah! My fire's burnt out! The Volcano Badge is yours.", wins: "Hah! Too hot for you! Cool off and come back.", says: 'Hah! My Pokémon burn hot. Let us see if yours can take the heat!', team: [['growlithe', 42], ['rapidash', 42], ['arcanine', 47]] },
  { key: 'giovanni', tm: { number: 27, move: 'Fissure' }, leader: 'Giovanni', type: 'Ground', badge: 'Earth', opensAt: 50, beaten: "Hmph. You have earned it. The Earth Badge is yours.", wins: "That is real power. Come back when you have some.", says: 'So you made it this far. Let me show you what real power is.', team: [['dugtrio', 42], ['nidoking', 45], ['rhydon', 50]] },
]

// A region's gyms, Kanto's for one not given
export const gymsIn = (region = 'kanto') => (region === 'johto' ? JOHTO_GYMS : GYMS)
// A trainer's region, Kanto's for one not marked, and a region's badges won and League run as
// this session holds them
export const regionOf = (trainer) => trainer?.region ?? 'kanto'
export const wonIn = (region) => (region === 'johto' ? S.johtoGyms : S.gyms)
export const leagueIn = (region) => (region === 'johto' ? S.johtoLeague : S.league)

// A gym's TM as an item for the bag, like "TM34 Bide", every one of them, Johto's too, and the
// move a TM item teaches
// TMs given along the way rather than by a leader: Mr. Psychic's on Route 5, at Saffron's gate
export const OTHER_TMS = [{ number: 29, move: 'Psychic', type: 'Psychic', from: 'Mr. Psychic' }]
const tmName = (tm) => 'TM' + String(tm.number).padStart(2, '0') + ' ' + tm.move
export const tmItem = (gym) => tmName(gym.tm)
export const TM_ITEMS = [...GYMS.map(tmItem), ...JOHTO_GYMS.map(tmItem), ...OTHER_TMS.map(tmName)]
export const tmTeaches = (item) => [...GYMS, ...JOHTO_GYMS].map((g) => g.tm).concat(OTHER_TMS).find((tm) => tmName(tm) === item).move
// A TM given along the way, as an item, by its giver
export const otherTmItems = () => OTHER_TMS.map((tm) => ({ item: tmName(tm), from: tm.from, type: tm.type }))

// The Indigo Plateau, once all eight badges are won and a mon reaches LEAGUE_OPENS_AT: the
// Elite Four, then the Champion, your rival Blue, faced one after another in a run, their
// mons from Red and Blue cut to three, the Champion's four. Blue's last mon is the starter
// that beats yours, as in the games: yours being the starter family you caught first. A
// trainer's title goes before their name, Leader for the gyms'.
export const LEAGUE_OPENS_AT = 55
const ELITE_FOUR = [
  { key: 'lorelei', title: 'Elite Four', leader: 'Lorelei', type: 'Ice', beaten: "You froze me out. Go on, Bruno is waiting.", wins: "Frozen solid. The Plateau starts over for you.", says: 'No one gets past my Ice Pokémon. Ready to freeze?', team: [['dewgong', 54], ['cloyster', 53], ['lapras', 56]] },
  { key: 'bruno', title: 'Elite Four', leader: 'Bruno', type: 'Fighting', beaten: "My muscles gave out! Agatha is next.", wins: "Hoo hah! Train your body and come back.", says: 'I trained with my Pokémon every day. Let us see whose strength is real!', team: [['onix', 56], ['hitmonchan', 55], ['machamp', 58]] },
  { key: 'agatha', title: 'Elite Four', leader: 'Agatha', type: 'Ghost', beaten: "Oh my, you are good. Lance is waiting for you.", wins: "Hee hee. Not today, child.", says: "Pokémon are for fighting! I'll show you how a real trainer battles.", team: [['golbat', 56], ['haunter', 55], ['gengar', 60]] },
  { key: 'lance', title: 'Elite Four', leader: 'Lance', type: 'Dragon', beaten: "My dragons fell... Go. The Champion waits.", wins: "Dragons are nearly beyond reach. So are you, today.", says: 'Dragons are mythical Pokémon, hard to catch and raise. Can you stand against them?', team: [['gyarados', 58], ['dragonair', 56], ['dragonite', 62]] },
]
const STARTER_FAMILIES = { bulbasaur: ['bulbasaur', 'ivysaur', 'venusaur'], charmander: ['charmander', 'charmeleon', 'charizard'], squirtle: ['squirtle', 'wartortle', 'blastoise'] }
const RIVAL_STARTER = { bulbasaur: 'charizard', charmander: 'blastoise', squirtle: 'venusaur' }

// Your rival's starter's family, the one that beats yours, the Squirtle line for none known
export const rivalFamily = (starter) => Object.values(STARTER_FAMILIES).find((family) => family.includes(RIVAL_STARTER[starter] ?? 'blastoise'))

// Your starter: the family of the three, or Pikachu's, as the welcome's secret gives it, caught
// first, as the Pokédex saved has them, or null. Pikachu's rival keeps the Squirtle line, so a
// starter caught after it never changes your rival's.
const FIRST_FAMILIES = { ...STARTER_FAMILIES, pikachu: ['pikachu', 'raichu'] }
export function firstStarter(dex) {
  const caughtAt = (family) => Math.min(...family.map((mon) => dex?.[mon]?.caught ?? Infinity))
  const [first] = Object.keys(FIRST_FAMILIES).filter((s) => caughtAt(FIRST_FAMILIES[s]) < Infinity).sort((a, b) => caughtAt(FIRST_FAMILIES[a]) - caughtAt(FIRST_FAMILIES[b]))
  return first ?? null
}

// The Elite Four and the Champion, for a trainer whose starter is the one given
export function leagueOf(starter) {
  const champion = {
    key: 'blue', title: 'Champion', leader: 'Blue', type: null,
    beaten: "What? I lost to you? ...Fine. You're the Champion now.",
    wins: "Smell ya later! Come back when you can beat me.",
    says: "I'm the most powerful trainer in the world! You beat the Elite Four? Big deal.",
    team: [['pidgeot', 61], ['alakazam', 59], ['rhydon', 61], [RIVAL_STARTER[starter] ?? 'blastoise', 65]],
  }
  return [...ELITE_FOUR.map((m) => ({ ...m, opensAt: LEAGUE_OPENS_AT })), { ...champion, opensAt: LEAGUE_OPENS_AT }]
}

// A gym's leader or one of the Plateau's trainers by key, from the gyms of both regions, Johto's
// League and Red, and the league given, or null
export const leaderByKey = (key, league = []) => [...GYMS, ...JOHTO_GYMS, ...JOHTO_LEAGUE, RED, ...league].find((g) => g.key === key) ?? null

// A trainer as named in a toast, "Leader Brock" or "Elite Four Lorelei"
export const titled = (gym) => (gym.title === '' ? gym.leader : t('{title} {leader}', { title: t(gym.title ?? 'Leader'), leader: gym.leader, kind: gym.title ?? 'Leader' }))

// A trainer's type in words, the Champion's team being of all kinds
export const typeWords = (gym) => (gym.type ? t('{type} type', { type: gym.type }) : t('all types'))

// The run as saved under league: next, the index of the trainer you face next; run, the mons
// that beat the ones before in this run; and fame, the Hall of Fame, a { at, team } for each
// time you became Champion
export function leagueStateOf(saved) {
  const ok = saved && typeof saved === 'object' && !Array.isArray(saved)
  const next = ok && Number.isInteger(saved.next) && saved.next >= 0 && saved.next <= ELITE_FOUR.length ? saved.next : 0
  const run = ok && Array.isArray(saved.run) ? saved.run.filter((m) => typeof m === 'string').slice(0, next) : []
  const fame = ok && Array.isArray(saved.fame) ? saved.fame.filter((f) => typeof f?.at === 'number' && Array.isArray(f.team)) : []
  return { next: run.length === next ? next : 0, run: run.length === next ? run : [], fame }
}

// The badges of a region won as saved, sound ones only
export const gymsOf = (saved, region = 'kanto') =>
  saved && typeof saved === 'object' && !Array.isArray(saved) ? Object.fromEntries(gymsIn(region).filter((g) => typeof saved[g.key]?.at === 'number').map((g) => [g.key, saved[g.key]])) : {}

// A region's first gym not beaten yet, or null once all eight are
export const nextGym = (won, region = 'kanto') => gymsIn(region).find((g) => !won[g.key]) ?? null

// The hits a leader's mon takes at par, the most a level gap can make it, and the fewest a
// type's edge can bring it down to
const GYM_HITS = 5
const MOST_HITS = 15
const FEWEST_HITS = 2

// A leader's mon of a gym as a foe, the next in its team, fighting the mon fighter.name at
// fighter.level: as tough as its level is to that mon's, and that mon's types make a hit of
// its hurt more or less. Scaled, as in Indigo League, it comes up to SCALED_GAP levels short of
// that mon's, so a strong mon finds a fight too.
const SCALED_GAP = 2
export function foeFor(trainer, index, { name, level: fighterLevel, scaled = false }) {
  const [mon, base] = trainer.team[index]
  const level = scaled ? Math.max(base, fighterLevel - SCALED_GAP) : base
  return { mon, variant: 'default', key: mon, tier: 'common', level, hits: trainerHits(trainer, mon, level, { name, level: fighterLevel }), trainer: { key: trainer.key, index } }
}
// The hits a trainer's mon takes from the mon fighting it, as their trial has it for the Orange
// Crew
export const trainerHits = (trainer, mon, level, fighter) => foeHits(mon, level, fighter.name, fighter.level) * trialTimes(trainer, fighter.name)

// The hits a leader's mon at level takes from fighter at fighterLevel, Infinity when no
// type of the fighter's can touch it
export function foeHits(mon, level, fighter, fighterLevel) {
  const times = matchup(MON_TYPES[dexKey(fighter)] ?? ['Normal'], MON_TYPES[mon])
  const hits = Math.min(MOST_HITS, GYM_HITS * Math.max(1, level / Math.max(1, fighterLevel)))
  return times > 0 ? Math.max(FEWEST_HITS, hits / times) : Infinity
}

// How hard the leader's mon hits the mon it fights, by their types
export const gymHitTimes = (foe, fighter) => matchup(MON_TYPES[foe] ?? ['Normal'], MON_TYPES[dexKey(fighter)] ?? ['Normal'])

// A word on a matchup, for toasts
// How a mon fares against a foe's mon by their types: the times its best type hits, and in
// words, null for an even match
export function edgeOf(mon, foe) {
  const times = matchup(MON_TYPES[dexKey(mon)] ?? ['Normal'], MON_TYPES[dexKey(foe)] ?? ['Normal'])
  return { times, words: times === 0 ? t("can't hurt it") : times >= 2 ? t('has the edge') : times < 1 ? t('is at a disadvantage') : null }
}

export const matchupWords = (times) => (times === 0 ? t("It doesn't affect") : times >= 2 ? t("It's super effective on") : times < 1 ? t("It's not very effective on") : null)

// Which types hit a gym's team hard and which softly, by how each does on average against
// the leader's mons, their own types and not the gym's alone: up to three of each
const STRONG = 1.5
const WEAK = 0.6
export function typeAdvice(gym) {
  const scored = typesNow().map((type) => ({ type, score: gym.team.reduce((sum, [mon]) => sum + matchup([type], MON_TYPES[mon]), 0) / gym.team.length }))
  return {
    strong: scored.filter((t) => t.score >= STRONG).sort((a, b) => b.score - a.score).slice(0, 3).map((t) => t.type),
    weak: scored.filter((t) => t.score <= WEAK).sort((a, b) => a.score - b.score).slice(0, 3).map((t) => t.type),
  }
}

// How a mon at level would fare in a gym: the hits its work needs to wear out the whole team,
// and that in a word against an even match's, Infinity and "can't hurt" when a leader's mon
// is beyond its types
export function gymMatch(gym, name, level) {
  const hits = gym.team.reduce((sum, _, i) => sum + foeFor(gym, i, { name, level }).hits, 0)
  const even = GYM_HITS * gym.team.length
  const word = hits === Infinity ? t("can't hurt them all") : hits <= even * 0.6 ? t('strong') : hits <= even * 1.1 ? t('even') : t('weak')
  return { hits, word }
}
