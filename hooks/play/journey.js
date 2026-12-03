// The journey under the Trainer Card: how far along the badges, the story, Kanto, and the
// Pokédex are, each as a bar, and the next few goals, from the Trainer level's next unlocks to
// the species still to catch.

import { errandsAhead, storyAhead } from '../ahead.js'
import { DEX } from '../dex.js'
import { GYMS, nextGym, titled, typeWords } from '../gyms.js'
import { keyItemsComing } from '../keyitems.js'
import { regionPlaces, ROUTES } from '../routes.js'
import { departed } from '../johto.js'
import { S } from '../state.js'
import { inMainStory, isWon, storyOn } from '../story.js'
import { isOpen } from '../trainerlevel.js'
import { nextUnlock, unlockWords } from './guide.js'
import { gymWhen } from './gyms.js'
import { isChampion, nextMember } from './league.js'
import { t } from '../i18n.js'

const BAR_CELLS = 10
const LABEL_WIDTH = 9
const GOALS = 3

const bar = (label, done, total, unit = '') => {
  const filled = Math.floor((done / total) * BAR_CELLS)
  return label.padEnd(LABEL_WIDTH) + '■'.repeat(filled) + '□'.repeat(BAR_CELLS - filled) + '  ' + done + '/' + total + unit
}

// Johto's places as Kanto's, once you set off for it
function johtoBar() {
  const { tourPasses, lapPlaces, tourCount } = S.johtoJourney
  const places = regionPlaces('johto').length
  return tourPasses > 0 ? bar('Johto ×' + (tourPasses + 1), lapPlaces, places, t(' places')) : bar('Johto', tourCount, places, t(' places'))
}

export function journeyBars() {
  // Team Rocket's return a new chapter of it once you are in the Hall of Fame
  const beats = S.storyBeats.filter((beat) => inMainStory(beat) || isChampion())
  return [
    bar(t('Badges'), Object.keys(S.gyms).length, GYMS.length),
    ...(storyOn() && beats.length > 0 ? [bar(t('Story'), beats.filter((beat) => isWon(S.story, beat.key)).length, beats.length)] : []),
    // Past the first pass of the map, the pass under way, as its round
    S.tourPasses > 0 ? bar('Kanto ×' + (S.tourPasses + 1), S.lapPlaces, ROUTES.length, t(' places')) : bar('Kanto', S.tourCount, ROUTES.length, t(' places')),
    ...(departed() ? [johtoBar()] : []),
    bar('Pokédex', S.caughtCount, DEX.length),
  ]
}

// The next goals, the nearest first of each kind: the Trainer level's next unlocks, the story,
// the gym or Plateau, an errand, a key item, and the Pokédex. bag is the Bag as last read, for
// the Lab's fossils.
export function nextGoals(bag) {
  const level = nextUnlock()
  const gym = isOpen('gyms') ? (nextGym(S.gyms) ?? nextMember()) : null
  return [
    ...(level ? [t('⭐ Trainer {words}', { words: unlockWords(level) })] : []),
    ...storyAhead().slice(0, 1),
    ...(gym ? ['🏟 ' + titled(gym) + ', ' + typeWords(gym) + '. ' + gymWhen(gym)] : []),
    ...errandsAhead(bag).slice(0, 1),
    ...keyItemsComing().slice(0, 1).map((item) => '🔑 ' + item),
    ...(S.caughtCount < DEX.length ? [t('📕 {n} species still to catch', { n: DEX.length - S.caughtCount })] : []),
  ].slice(0, GOALS)
}
