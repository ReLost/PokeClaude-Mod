// The Ranch's own level: points it earns as it's kept, from time by day with its tab open (the band
// alone a quarter as fast), the berries eaten, a pet of each mon now and then, the items found, the
// Eggs, and each kind of mon living there for the first time, and the levels they reach, each of
// which brings the ranch something: more mons out at once, a thing on its meadow, more finds,
// a berry bush, a mon of your choosing kept there, its barn grown. It starts plainer than it grows: fewer mons,
// fewer berries, and fewer finds than the levels bring. Saved under ranchProgress as
// { points, kinds }, kinds the species that have lived there.

import { S } from './state.js'
import { t } from './i18n.js'

export const RANCH_LEVEL_MOST = 10
// Each level costs RANCH_STEP_POINTS more than the one before it: Lv. 2 is RANCH_STEP_POINTS in,
// Lv. 3 twice that past Lv. 2, and so on
export const RANCH_STEP_POINTS = 200
export const pointsFor = (level) => (RANCH_STEP_POINTS * level * (level - 1)) / 2
export function ranchLevelOf(points) {
  let level = 1
  while (level < RANCH_LEVEL_MOST && points >= pointsFor(level + 1)) level++
  return level
}

// What earns points: a minute with the tab open, and one in BAND_MINUTES of the band alone; a
// berry eaten, a mon's first pet of its stay, an item found, an Egg, and a kind new to the ranch
export const RANCH_POINTS = { minute: 1, berry: 1, pet: 2, find: 5, egg: 25, kind: 4 }
export const BAND_MINUTES = 4

// As it starts, and what each level brings, in words for the toast, the Journal, and the tab's
// next line, Cozy mode's without the finds it leaves out: mons out at once, minutes between berries, finds a day and their odds, the
// friendship a berry brings, whether a mon may be kept there, stones among the finds, and the
// things on its meadow
const START = { seats: 4, berryMinutes: 2, finds: 1, findOdds: 1 / 40, berryFriendship: 1, keep: false, stones: false, decor: [] }
const LEVELS = [
  { level: 2, seats: 5, decor: 'flowers', says: () => t('🌷 a flower bed and 5 mons out at once') },
  { level: 3, finds: 2, decor: 'bench', says: () => (S.cozy ? t('🪑 a bench') : t('🪑 a bench and 2 finds a day')) },
  { level: 4, berryMinutes: 1, decor: 'bush', says: () => t('🫐 a berry bush, with a berry every minute, and a bigger barn') },
  { level: 5, keep: true, decor: 'campfire', says: () => t('🏡 a mon of your choosing kept on the Ranch for good, from its card in the Box, and 🔥 a campfire by the barn, where fire mons warm the night') },
  { level: 6, seats: 6, decor: 'well', says: () => t('🪣 a well and 6 mons out at once') },
  { level: 7, finds: 3, findOdds: 1 / 30, decor: 'hive', says: () => (S.cozy ? t('🐝 a beehive and a silo by the barn') : t('🐝 a beehive, a silo by the barn, and 3 finds a day, turning up more often')) },
  { level: 8, berryFriendship: 2, decor: 'bigBush', says: () => t('🫐 a bigger berry bush: a berry brings twice the friendship, a favorite one four times') },
  { level: 9, seats: 7, stones: true, decor: 'scarecrow', says: () => (S.cozy ? t('🎃 a scarecrow and 7 mons out at once') : t('🎃 now and then an evolution stone in the grass, a scarecrow, and 7 mons out at once')) },
  { level: 10, seats: 8, finds: 4, decor: 'windmill', says: () => (S.cozy ? t('🌬 a windmill, a weathervane on the barn, and 8 mons out at once') : t('🌬 a windmill, a weathervane on the barn, 8 mons out at once, and 4 finds a day')) },
]

// The ranch's level now, from its points as this session has them
export const ranchLevel = () => ranchLevelOf(S.ranchPoints)

// What the ranch has at a level, the berry bush grown standing in the young one's place
export function ranchPerks(level = ranchLevel()) {
  const perks = { ...START, decor: [] }
  for (const { level: at, decor, says, ...brings } of LEVELS) {
    if (at > level) break
    Object.assign(perks, brings)
    // The grown bush in the young one's place in the order too, so the things after it stand as they stood
    if (decor) perks.decor = decor === 'bigBush' ? perks.decor.map((d) => (d === 'bush' ? decor : d)) : [...perks.decor, decor]
  }
  return perks
}
// What a level brings, in words, or null past the last
export const levelWords = (level) => LEVELS.find((l) => l.level === level)?.says() ?? null

// The progress as saved, sound or started anew: its points and the kinds that have lived there
export function progressOf(saved) {
  const ok = saved && typeof saved === 'object' && !Array.isArray(saved)
  const points = ok && Number.isFinite(saved.points) && saved.points > 0 ? Math.floor(saved.points) : 0
  const kinds = ok && Array.isArray(saved.kinds) ? [...new Set(saved.kinds.filter((k) => typeof k === 'string'))] : []
  return { points, kinds }
}
