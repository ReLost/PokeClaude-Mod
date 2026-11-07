// The two difficulties, kept in the store as 'difficulty': Pallet Town, the gentle one every
// save starts in unless chosen, and Indigo League. Each sets how hard and how often a wild
// mon hits yours, harder still for a foe of a higher level in Indigo League; how long HP
// takes to come back in full; how long the Pokémon Center takes; and how long a mon left
// hungry and lonely holds out before it faints.

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

export const DIFFICULTIES = {
  pallet: {
    name: 'Pallet Town',
    about: 'A gentle start. Wild mons hit softly and only now and then, HP comes back within half an hour, the Pokémon Center heals in a minute, and a mon left hungry and lonely faints after 3 hours.',
    foeHit: 0.5,
    foeEveryMs: 45 * 1000,
    levelGap: false,
    regenMs: 30 * MINUTE,
    centerMs: MINUTE,
    neglectMs: 3 * HOUR,
  },
  indigo: {
    name: 'Indigo League',
    about: 'The real challenge. Wild mons hit hard and often, harder still when they outlevel yours, HP takes 3 hours to come back, the Pokémon Center takes 10 minutes, and neglect makes a mon faint after 2 hours.',
    foeHit: 1,
    foeEveryMs: 25 * 1000,
    levelGap: true,
    regenMs: 3 * HOUR,
    centerMs: 10 * MINUTE,
    neglectMs: 2 * HOUR,
  },
}

// What the difficulties set, a row each for comparing them side by side: its name, and how
// a difficulty sets it, from the same values the game plays by
const spanOf = (ms) => (ms >= HOUR ? ms / HOUR + ' h' : ms / MINUTE + ' min')
export const DIFFICULTY_ROWS = [
  ['Wild hits', (d) => (d.foeHit < 1 ? 'soft' : 'hard')],
  ['A hit every', (d) => d.foeEveryMs / 1000 + ' s'],
  ['Higher-level foes', (d) => (d.levelGap ? 'hit harder' : 'no extra')],
  ['HP refills in', (d) => spanOf(d.regenMs)],
  ['Pokémon Center', (d) => spanOf(d.centerMs)],
  ['Neglect faints in', (d) => spanOf(d.neglectMs)],
]

export const DEFAULT_DIFFICULTY = 'pallet'
export const difficultyOf = (key) => DIFFICULTIES[key] ?? DIFFICULTIES[DEFAULT_DIFFICULTY]
