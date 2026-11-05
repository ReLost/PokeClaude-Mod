// The journey under the Trainer Card: how far along the badges, the story, Kanto, and the
// Pokédex are, each as a bar, and the next few goals, from the Trainer level's next unlocks to
// the species still to catch.

import { errandsAhead, storyAhead } from '../ahead.js'
import { DEX } from '../dex.js'
import { GYMS, nextGym, titled, typeWords } from '../gyms.js'
import { keyItemsComing } from '../keyitems.js'
import { ROUTES } from '../routes.js'
import { S } from '../state.js'
import { isWon, storyOn } from '../story.js'
import { isOpen, TRAINER_LEVELS } from '../trainerlevel.js'
import { gymWhen } from './gyms.js'
import { nextMember } from './league.js'

const BAR_CELLS = 10
const LABEL_WIDTH = 9
const GOALS = 3

const bar = (label, done, total, unit = '') => {
  const filled = Math.floor((done / total) * BAR_CELLS)
  return label.padEnd(LABEL_WIDTH) + '■'.repeat(filled) + '□'.repeat(BAR_CELLS - filled) + '  ' + done + '/' + total + unit
}

export function journeyBars() {
  const beats = S.storyBeats
  return [
    bar('Badges', Object.keys(S.gyms).length, GYMS.length),
    ...(storyOn() && beats.length > 0 ? [bar('Story', beats.filter((beat) => isWon(S.story, beat.key)).length, beats.length)] : []),
    bar('Kanto', S.tourCount, ROUTES.length, ' places'),
    bar('Pokédex', S.caughtCount, DEX.length),
  ]
}

// The next goals, the nearest first of each kind: the Trainer level's next unlocks, the story,
// the gym or Plateau, an errand, a key item, and the Pokédex. bag is the Bag as last read, for
// the Lab's fossils.
export function nextGoals(bag) {
  const level = S.trainerLevel === null ? null : TRAINER_LEVELS.find((l) => l.level === S.trainerLevel + 1)
  const gym = isOpen('gyms') ? (nextGym(S.gyms) ?? nextMember()) : null
  return [
    ...(level ? ['⭐ Trainer Lv. ' + level.level + ' in ' + (level.xp - S.trainerXp) + ' XP: ' + level.unlocks.map((unlock) => unlock.join(' ')).join(', ')] : []),
    ...storyAhead().slice(0, 1),
    ...(gym ? ['🏟 ' + titled(gym) + ', ' + typeWords(gym) + '. ' + gymWhen(gym)] : []),
    ...errandsAhead(bag).slice(0, 1),
    ...keyItemsComing().slice(0, 1).map((item) => '🔑 ' + item),
    ...(S.caughtCount < DEX.length ? ['📕 ' + (DEX.length - S.caughtCount) + ' species still to catch'] : []),
  ].slice(0, GOALS)
}
