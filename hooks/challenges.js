// The challenges Trainer Lv. 10 opens, once the trainers met along the way are beaten: rematches
// with the gym leaders and the Indigo Plateau's, their mons fully evolved at your best mon's
// level and REMATCH_GAP more, once a day each, and the Battle Tower, battle after battle till one
// is lost, the trainers' levels rising with each win. Its first TOWER_STAGE battles are the faces
// you know, the next ones trainers of the Tower's own, and the rest anyone of them.

import { DEX, LEGENDARY } from './dex.js'
import { rnd } from './effects/draw.js'
import { evolutionsOf } from './evolutions.js'
import { gymsIn } from './gyms.js'
import { MON_TYPES } from './types.js'

const MAX_LEVEL = 100

// A mon as far as it evolves, the first way where there are several
export function finalForm(mon) {
  let form = mon
  for (let step = 0; step < 3; step++) {
    const next = evolutionsOf(form).map((e) => e.into).find((into) => DEX.includes(into))
    if (!next) break
    form = next
  }
  return form
}

// A rematch: the trainer's team fully evolved at level, under a key of its own, drawn as them
export const REMATCH_GAP = 5
export const rematchLevel = (top) => Math.min(MAX_LEVEL, top + REMATCH_GAP)
export const rematchKey = (key) => 'rematch-' + key
// No badge to win, and words of their own after it, the gym's and the Plateau's being of the
// first battle, and before it too for the Orange Crew, whose first ones tell of their trial
const REMATCH_WORDS = { beaten: "You've grown even stronger. Well fought!", wins: 'Not this time. Come back for another rematch.' }
export const rematchOf = (trainer, level) => ({
  ...trainer,
  ...REMATCH_WORDS,
  says: trainer.again ?? trainer.says,
  key: rematchKey(trainer.key),
  rematch: trainer.key,
  badge: undefined,
  trophy: undefined,
  portraits: trainer.portraits ?? [trainer.key],
  team: trainer.team.map(([mon]) => [finalForm(mon), level]),
})
// The trainers of a region a rematch is had with: its gyms' leaders whose badge is won, and once
// its Hall of Fame is reached its Plateau's, by key
export const rematchable = (won, league, champion, region = 'kanto') => [...gymsIn(region).filter((g) => won[g.key]), ...(champion ? league : [])]

// The rematches as saved under rematches, { key: { day, wins } }, sound ones only
export const rematchesOf = (saved) =>
  saved && typeof saved === 'object' && !Array.isArray(saved)
    ? Object.fromEntries(Object.entries(saved).filter(([, r]) => typeof r?.day === 'string' && Number.isInteger(r.wins)))
    : {}

// The Battle Tower's own trainers, each with a type they favor, drawn in gym-art.js
export const TOWER_TRAINERS = [
  { key: 'camper', title: 'Camper', leader: 'Lily', type: 'Grass', says: 'Fresh air makes strong Pokémon! Let me show you.', beaten: 'Back to the trail for me. Nice battle!', wins: 'The great outdoors wins again!' },
  { key: 'scientist', title: 'Scientist', leader: 'Ted', type: 'Electric', says: 'My research says I win. Shall we test it?', beaten: 'Fascinating. My numbers were off.', wins: 'Just as the data predicted.' },
  { key: 'blackbelt', title: 'Black Belt', leader: 'Ken', type: 'Fighting', says: 'Hiyah! My fists and my Pokémon are one!', beaten: 'Oof! You hit harder than you look.', wins: 'Train every day, as I do!' },
  { key: 'sailor', title: 'Sailor', leader: 'Duncan', type: 'Water', says: 'Ahoy! The sea made my Pokémon tough!', beaten: "Blow me down! You've got sea legs.", wins: 'Back to port with you, landlubber!' },
  { key: 'witch', title: 'Witch', leader: 'Morgana', type: 'Ghost', says: 'Hee hee... my Pokémon come out at night.', beaten: 'The spell is broken...', wins: 'Spooked, are we?' },
  { key: 'veteran', title: 'Veteran', leader: 'Gus', type: null, says: "I've battled for fifty years. Show me something new.", beaten: 'Ha! Fifty years, and still learning.', wins: 'Experience wins out, youngster.' },
]
// The faces you know in the Tower: the trainers you beat, the gyms' leaders whose badge is won
// and, once Champion, the Plateau's, with words of the Tower's after the battle; the Tower's own
// in their place while none is beaten
const TOWER_WORDS = { beaten: 'Well fought. The Tower has more for you.', wins: 'The Tower ends here for you. Come back stronger.' }
const knownFaces = (beaten) => (beaten.length > 0 ? beaten.map((face) => ({ ...face, ...TOWER_WORDS, badge: undefined })) : TOWER_TRAINERS)

// The Tower's run as saved under tower: the best streak, the runs ended, and the run on, with
// its seed, the level its trainers start at, and the battles won in it so far
export function towerOf(saved) {
  const ok = saved && typeof saved === 'object' && !Array.isArray(saved)
  const count = (n) => (Number.isInteger(n) && n >= 0 ? n : 0)
  const run =
    ok && saved.run && Number.isInteger(saved.run.seed) && Number.isInteger(saved.run.start)
      ? {
          seed: saved.run.seed,
          start: Math.max(1, Math.min(MAX_LEVEL, saved.run.start)),
          streak: count(saved.run.streak),
          // The face of the battle at hand, by key, as a run from before this was written down
          // keeps none and has it worked out instead
          ...(typeof saved.run.face === 'string' ? { face: saved.run.face } : {}),
        }
      : null
  return { best: Math.max(count(ok ? saved.best : 0), run?.streak ?? 0), runs: count(ok ? saved.runs : 0), run }
}
export const TOWER_TEAM = 3
export const TOWER_STAGE = 7
// The level a run's trainers start at, a little under your best mon's
const TOWER_START_GAP = 5
export const towerStart = (top) => Math.max(5, Math.min(MAX_LEVEL, top - TOWER_START_GAP))

// The mons of a type a trainer can send out, legends left out; any type's for none
const poolOf = (type) => DEX.filter((key) => !LEGENDARY.includes(key) && (!type || MON_TYPES[key]?.includes(type)))
// The faces a run's battles can bring at n, counting from 0: a known face for the first
// TOWER_STAGE, the Tower's own for the next, then anyone
const facesAt = (n, beaten) => (n < TOWER_STAGE ? knownFaces(beaten) : n < 2 * TOWER_STAGE ? TOWER_TRAINERS : [...knownFaces(beaten), ...TOWER_TRAINERS])
// The face met at battle n, picked by the run's seed, never the one met just before. The chain
// is walked from the run's first battle, as each pick turns on the one before it, so it must be
// worked out once and written down: the pools it draws from grow with the badges you win, and
// a run that worked it out afresh would change who it gives as you won one.
function faceAt(run, n, beaten) {
  let face = null
  for (let i = 0; i <= n; i++) {
    const pool = facesAt(i, beaten)
    let pick = Math.floor(rnd(run.seed, i, 1) * pool.length)
    if (pool[pick].key === face?.key) pick = (pick + 1) % pool.length
    face = pool[pick]
  }
  return face
}

// Every face a run's battle can bring, for looking one up by the key the run kept
const everyFace = (beaten) => [...knownFaces(beaten), ...TOWER_TRAINERS]

// The face of a run's battle n: the one the run wrote down, where it has one and that face is
// still among those it can bring, and else the chain worked out from the seed
export const faceOf = (run, n, beaten) => (run.face ? (everyFace(beaten).find((f) => f.key === run.face) ?? faceAt(run, n, beaten)) : faceAt(run, n, beaten))

// The key of the face a run's battle n brings, picked by the seed from the faces it can bring
// then and never the one just met, which the run wrote down. Worked out once, as the battle
// before it is won, and written down with the run: the pools grow with the badges you win, so a
// run that worked the whole chain out afresh each time would change the battle already at hand.
export function faceKeyAt(run, n, beaten, before = null) {
  const pool = facesAt(n, beaten)
  let pick = Math.floor(rnd(run.seed, n, 1) * pool.length)
  if (pool[pick].key === before) pick = (pick + 1) % pool.length
  return pool[pick].key
}
// The trainer of a run's battle n, the trainers you beat given for the faces you know: its face, at the run's start level and n more, with a team of
// TOWER_TEAM, as evolved as the level allows from 40 on
export function towerTrainer(run, n, beaten) {
  const face = faceOf(run, n, beaten)
  const level = Math.min(MAX_LEVEL, run.start + n)
  // Of their type first, any type's filling the team where theirs has too few kinds
  const team = []
  for (const [salt, mons] of [[2, poolOf(face.type)], [3, poolOf(null)]]) {
    for (let i = 0; team.length < TOWER_TEAM && i < 50; i++) {
      const mon = mons[Math.floor(rnd(run.seed, n * 50 + i, salt) * mons.length)]
      const shown = level >= 40 ? finalForm(mon) : mon
      if (!team.some(([m]) => m === shown)) team.push([shown, level])
    }
  }
  // A key of its own, apart from the story's grunts of the Pokémon Tower, tower-1 and on
  // The run's seed with it, so its result goes to that run alone
  return { ...face, key: 'battle-tower-' + n, tower: n, seed: run.seed, portraits: face.portraits ?? [face.key], team }
}
