// The eight gyms of Kanto, beaten in order: each leader's mons from Red and Blue, cut to two
// or three, the level your best mon needs to take the gym on, the badge it gives, the TM it
// gives with it, as in Red and Blue, and what the leader says when beaten, when winning, and
// to a challenger. The badges won are kept in the store under gyms, { leader key: { at, mon,
// tm } }, tm true once the gym's TM was given.

import { dexKey } from './dex.js'
import { matchup, MON_TYPES, TYPES } from './types.js'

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

// A gym's TM as an item for the bag, like "TM34 Bide", every one of them, and the move a TM
// item teaches
export const tmItem = (gym) => 'TM' + String(gym.tm.number).padStart(2, '0') + ' ' + gym.tm.move
export const TM_ITEMS = GYMS.map(tmItem)
export const tmTeaches = (item) => GYMS.find((g) => tmItem(g) === item).tm.move

// The badges won as saved, sound ones only
export const gymsOf = (saved) =>
  saved && typeof saved === 'object' && !Array.isArray(saved) ? Object.fromEntries(GYMS.filter((g) => typeof saved[g.key]?.at === 'number').map((g) => [g.key, saved[g.key]])) : {}

// The first gym not beaten yet, or null once all eight are
export const nextGym = (won) => GYMS.find((g) => !won[g.key]) ?? null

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
export function gymFoe(gym, index, { name, level: fighterLevel, scaled = false }) {
  const [mon, base] = gym.team[index]
  const level = scaled ? Math.max(base, fighterLevel - SCALED_GAP) : base
  return { mon, variant: 'default', key: mon, tier: 'common', level, hits: foeHits(mon, level, name, fighterLevel), gym: { key: gym.key, index } }
}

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
export const matchupWords = (times) => (times === 0 ? "It doesn't affect" : times >= 2 ? "It's super effective on" : times < 1 ? "It's not very effective on" : null)

// Which types hit a gym's team hard and which softly, by how each does on average against
// the leader's mons, their own types and not the gym's alone: up to three of each
const STRONG = 1.5
const WEAK = 0.6
export function typeAdvice(gym) {
  const scored = TYPES.map((type) => ({ type, score: gym.team.reduce((sum, [mon]) => sum + matchup([type], MON_TYPES[mon]), 0) / gym.team.length }))
  return {
    strong: scored.filter((t) => t.score >= STRONG).sort((a, b) => b.score - a.score).slice(0, 3).map((t) => t.type),
    weak: scored.filter((t) => t.score <= WEAK).sort((a, b) => a.score - b.score).slice(0, 3).map((t) => t.type),
  }
}

// How a mon at level would fare in a gym: the hits its work needs to wear out the whole team,
// and that in a word against an even match's, Infinity and "can't hurt" when a leader's mon
// is beyond its types
export function gymMatch(gym, name, level) {
  const hits = gym.team.reduce((sum, _, i) => sum + gymFoe(gym, i, { name, level }).hits, 0)
  const even = GYM_HITS * gym.team.length
  const word = hits === Infinity ? "can't hurt them all" : hits <= even * 0.6 ? 'strong' : hits <= even * 1.1 ? 'even' : 'weak'
  return { hits, word }
}
