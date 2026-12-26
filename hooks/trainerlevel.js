// The trainer's level: one count of what you have done, read from the save, that opens the
// mod's features a few at a time, so a new trainer starts with the mon alone and meets the
// rest as they play. A save from before it counts its whole past at once.

import { S } from './state.js'
import { bySurface } from './surface.js'
import { t } from './i18n.js'

// Each level, the trainer XP it takes, the features it opens, what it says of them, and
// each thing it opens in a word with its icon, as the Settings tab lists them
export const TRAINER_LEVELS = [
  { level: 1, xp: 0, opens: [], text: 'Your mon, petting and feeding, wild mons to catch, levels and evolutions, and the calendar\'s events', unlocks: [['🐣', 'Your mon']] },
  // Lv. 2 comes with the first wild mon caught, its XP none, so it's earned by doing and not by time
  { level: 2, xp: 0, opens: ['collection'], text: '📦 Box, 📕 Pokédex, and 👥 Party', cozy: '📦 Box and 📕 Pokédex', unlocks: [['📦', 'Box'], ['📕', 'Pokédex'], ['👥', 'Party', 'notCozy']] },
  { level: 3, xp: 70, opens: ['card', 'gyms', 'phone'], text: '🪪 Trainer Card, with its ribbons and long goals, 💌 Friends, 🏟 Gyms, the gyms opening as your mons grow strong enough, and 📞 the phone, to call Professor Oak, Mom, and people you meet', cozy: '📞 The phone, to call Professor Oak and Mom', unlocks: [['🪪', 'Card', 'notCozy'], ['💌', 'Friends', 'notCozy'], ['🏟', 'Gyms', 'notCozy'], ['📞', 'Phone']] },
  { level: 4, xp: 150, opens: ['eggs', 'research', 'lab'], text: "🥚 Eggs, the first a gift, 🔬 the Pokédex's research tasks, and 🧪 Professor Oak's Lab", unlocks: [['🥚', 'Eggs', 'notCozy'], ['🔬', 'Research', 'notCozy'], ['🧪', 'Lab', 'notCozy']] },
  { level: 5, xp: 230, opens: ['bag'], text: '🎒 Bag: items from catches, Bugs, unlocks, and presents, and the stone Evolve button', term: '🎒 Bag: items from catches, Bugs, unlocks, and presents, and evolving with a stone by /pokemon evolve', unlocks: [['🎒', 'Bag', 'notCozy']] },
  { level: 6, xp: 320, opens: ['garden', 'specimen'], text: "🌱 Garden, and 🔍 a mon of yours studied at Professor Oak's Lab now and then", unlocks: [['🌱', 'Garden', 'notCozy'], ['🔍', 'Specimen', 'notCozy']] },
  { level: 7, xp: 450, opens: ['journal'], text: '📓 Journal', unlocks: [['📓', 'Journal', 'notCozy']] },
  { level: 8, xp: 650, opens: ['buddies', 'incubator'], text: "🐾 Buddies, and 🥚 Professor Oak's incubator, an Egg beside the one you carry", cozy: '🐾 Buddies', unlocks: [['🐾', 'Buddies'], ['🥚', 'Incubator', 'notCozy']] },
  { level: 9, xp: 900, opens: ['quests'], text: '📜 Daily quests', unlocks: [['📜', 'Quests', 'notCozy']] },
  { level: 10, xp: 1200, opens: ['settings', 'rematch', 'tower'], text: '⚔️ Challenge: rematches with the leaders, the Battle Tower, and Nuzlocke, where a mon that faints is lost for good', unlocks: [['⚔️', 'Challenge', 'notCozy']] },
  // Past the Challenge, each level brings a look of its own: a card theme, the emblem grown, or
  // something for your trainer to wear, and at the top the Pokémon Master's emblem and title
  { level: 11, xp: 1700, opens: [], reward: true, text: '🎨 The Green card theme', unlocks: [['🎨', 'Green']] },
  { level: 12, xp: 2300, opens: [], reward: true, text: '🏅 A gold rim for your emblem', unlocks: [['🏅', 'Gold rim']] },
  { level: 13, xp: 3000, opens: [], reward: true, text: '👕 Lime, magenta, and cyan for your clothes', unlocks: [['👕', 'Neon']] },
  { level: 14, xp: 3800, opens: [], reward: true, text: '🎨 The Silver card theme', unlocks: [['🎨', 'Silver']] },
  { level: 15, xp: 4700, opens: [], reward: true, text: '🏅 A halo for your emblem', unlocks: [['🏅', 'Halo']] },
  { level: 16, xp: 5700, opens: [], reward: true, text: '📌 A Master Ball pin', unlocks: [['📌', 'Master Ball pin']] },
  { level: 17, xp: 6800, opens: [], reward: true, text: '🎨 The Crystal card theme', unlocks: [['🎨', 'Crystal']] },
  { level: 18, xp: 8000, opens: [], reward: true, text: "🏅 Gems in your emblem's wreath", unlocks: [['🏅', 'Gems']] },
  { level: 19, xp: 9500, opens: [], reward: true, text: '👕 Mint, lavender, and peach for your clothes', unlocks: [['👕', 'Pastels']] },
  { level: 20, xp: 12000, opens: [], reward: true, text: '🏆 The Pokémon Master emblem and title', unlocks: [['🏆', 'Pokémon Master']] },
]
// The top level, which a level saved higher, as one there was once, comes down to
export const TOP_LEVEL = TRAINER_LEVELS.at(-1).level

export const levelForXp = (xp) => TRAINER_LEVELS.findLast((l) => xp >= l.xp).level
// Whether the save has caught a wild mon, which Lv. 2 waits for: wildCaught keeps its time, and a
// save from before it has one past Lv. 1
export const caughtWild = (save) => typeof save?.wildCaught === 'number' || Number(save?.trainerLevel) >= 2
// The level a save's XP earns: Lv. 1 till a wild mon is caught, then by its XP
export const levelEarned = (xp, wild) => (wild ? levelForXp(xp) : 1)
export const opensAt = (feature) => TRAINER_LEVELS.find((l) => l.opens.includes(feature)).level

// Whether a feature is open: by the trainer's level, or every one with /pokemon showall, but for
// Trainer mode, which opens them with the level alone. Until the level is read, as a session
// starts, all are.
export const isOpen = (feature) => allOpen() || S.trainerLevel === null || S.trainerLevel >= opensAt(feature)
// Every feature open whatever the level, as Free mode's /pokemon showall has them
export const allOpen = () => S.showAll && !S.trainerMode

// The commands of each feature the trainer's level opens, by their first word
export const OPENED_BY = {
  box: 'collection', dex: 'collection', research: 'research', map: 'collection', travel: 'collection', card: 'card', favorite: 'card', friend: 'card', thanks: 'card', cheer: 'card', hatch: 'eggs', autohatch: 'eggs', journal: 'journal', diary: 'journal', garden: 'garden', autogarden: 'garden',
  bag: 'bag', use: 'bag', gift: 'bag', redeem: 'card', open: 'bag', autoopen: 'bag', present: 'bag', stones: 'bag', buddy: 'buddies', quests: 'quests',
  nuzlocke: 'settings', gym: 'gyms', gyms: 'gyms', trade: 'collection', party: 'collection', rematch: 'rematch', tower: 'tower', call: 'phone', courier: 'phone', joy: 'collection', dojo: 'gyms', icecream: 'bag', kurt: 'bag', forge: 'bag', lab: 'lab', specimen: 'specimen', incubator: 'incubator',
}
// The Trainer level a command waits for, by its first word, or null once it's open
export const lockedAt = (verb) => (Object.hasOwn(OPENED_BY, verb) && !isOpen(OPENED_BY[verb]) ? opensAt(OPENED_BY[verb]) : null)

// What a command of a feature still shut says
export const shutReply = (feature) => ({ text: t('🔒 That opens at Trainer Lv. {level}. /pokemon trainer shows what each level opens.', { level: opensAt(feature) }) })

// What a level opens, in words, a terminal's own where the level has them
export const levelWords = (step) => t(S.cozy && step.cozy ? step.cozy : bySurface(step.text, step.term ?? step.text))
// What a level opens, each in a word with its icon, but for what Cozy mode sets aside there
export const levelUnlocks = (step) => step.unlocks.filter(([, , aside]) => !(S.cozy && aside === 'notCozy'))
// Whether a level opens anything in the mode, as Cozy mode sets some levels' all aside
export const opensInMode = (step) => levelUnlocks(step).length > 0
// Whether a level is still to open something: with every feature open already, only a reward's is
export const stillShut = (step) => opensInMode(step) && (step.reward || !allOpen())

// How far to the next level, a bar, the XP left, and what it brings, or null at the top
const PROGRESS_CELLS = 10
export function levelProgress(level, xp) {
  const at = TRAINER_LEVELS.find((l) => l.level === level)
  const next = TRAINER_LEVELS.find((l) => l.level > level && stillShut(l))
  if (!at || !next) return null
  if (level === 1 && next.level === 2) return '▱'.repeat(PROGRESS_CELLS) + '  ' + t('Catch a wild mon for Lv. 2: {opens}', { opens: levelWords(next) })
  const full = Math.floor(Math.max(0, Math.min(1, (xp - at.xp) / (next.xp - at.xp))) * PROGRESS_CELLS)
  return '▰'.repeat(full) + '▱'.repeat(PROGRESS_CELLS - full) + '  ' + t('{left} XP to Lv. {level}: {opens}', { left: Math.max(0, next.xp - xp), level: next.level, opens: levelWords(next) })
}

// The trainer's level and XP, and every level with ✅ once reached and 🔒 until then
export function roadmapLines(level, xp) {
  const next = TRAINER_LEVELS.find((l) => l.level > level && stillShut(l))
  return [
    t('Trainer Lv. {level}, {xp} XP', { level, xp }) + (level === 1 && next?.level === 2 ? t(', a wild mon to catch for Lv. 2') : next ? t(', {left} to Lv. {level}', { left: next.xp - xp, level: next.level }) : t(', the top level')),
    ...TRAINER_LEVELS.filter(opensInMode).map((l) => (l.level <= level || !stillShut(l) ? '✅' : '🔒') + ' Lv. ' + l.level + ': ' + levelWords(l)),
  ]
}
