// The journey under the Trainer Card: how far along the badges, the story, Kanto, Johto's too
// once you set off for it, and the Pokédex are, each as a bar, and the next few goals, from the Trainer level's next unlocks to
// the species still to catch.

import { errandsAhead, storyAhead } from '../ahead.js'
import { DEX } from '../dex.js'
import { GYMS, gymsIn, titled, typeWords } from '../gyms.js'
import { keyItemsComing } from '../keyitems.js'
import { KANTO_COUNT, tourPlaces } from '../routes.js'
import { departed } from '../johto.js'
import { S } from '../state.js'
import { inMainStory, isWon, storyOn } from '../story.js'
import { isOpen } from '../trainerlevel.js'
import { nextUnlock, unlockWords } from './guide.js'
import { challengeRegion, gymWhen, nextFoe, topLevel } from './gyms.js'
import { orangeLines, trialFoe } from './islands.js'
import { isChampion, runRegion } from './league.js'
import { islandsKnown } from '../orange.js'
import { t } from '../i18n.js'

const BAR_CELLS = 10
const GOALS = 3

// A bar's label and the bar itself
const bar = (label, done, total, unit = '') => {
  const filled = Math.floor((done / total) * BAR_CELLS)
  return [label, '■'.repeat(filled) + '□'.repeat(BAR_CELLS - filled) + '  ' + done + '/' + total + unit]
}

// Johto's badges, story, and places as Kanto's, once you set off for it
function johtoBars() {
  const { tourPasses, lapPlaces, tourCount } = S.johtoJourney
  const places = tourPlaces('johto').length
  const beats = S.storyBeats.filter((beat) => beat.johto)
  return [
    bar(t('Johto badges'), Object.keys(S.johtoGyms).length, gymsIn('johto').length),
    ...(storyOn() && beats.length > 0 ? [bar(t('Johto story'), beats.filter((beat) => isWon(S.story, beat.key)).length, beats.length)] : []),
    tourPasses > 0 ? bar('Johto ×' + (tourPasses + 1), lapPlaces, places, t(' places')) : bar('Johto', tourCount, places, t(' places')),
  ]
}

// Kanto's story, Team Rocket's return a new chapter of it once you are in the Hall of Fame, the
// Orange Islands' beats a chapter of their own
export const kantoBeats = () => S.storyBeats.filter((beat) => !beat.johto && !beat.orange && (inMainStory(beat) || isChampion()))

export function journeyBars() {
  const beats = kantoBeats()
  const bars = [
    bar(t('Badges'), Object.keys(S.gyms).length, GYMS.length),
    ...(storyOn() && beats.length > 0 ? [bar(t('Story'), beats.filter((beat) => isWon(S.story, beat.key)).length, beats.length)] : []),
    // Past the first pass of the map, the pass under way, as its round
    S.tourPasses > 0 ? bar('Kanto ×' + (S.tourPasses + 1), S.lapPlaces, KANTO_COUNT, t(' places')) : bar('Kanto', S.tourCount, KANTO_COUNT, t(' places')),
    ...(departed() ? johtoBars() : []),
    bar('Pokédex', S.caughtCount, DEX.length),
  ]
  return bars
}

// The next goals, the nearest first of each kind: the Trainer level's next unlocks, the story,
// the gym or Plateau, an errand, a key item, and the Pokédex. bag is the Bag as last read, for
// the Lab's fossils.
export function nextGoals(bag) {
  const level = nextUnlock()
  const gym = isOpen('gyms') ? nextFoe(challengeRegion()) : null
  // An island's trial today comes before the Plateau, as its line in the Gyms tab tells
  const trial = gym && challengeRegion() === 'kanto' && !runRegion() && islandsKnown() && trialFoe() ? orangeLines(topLevel(), runRegion()).slice(0, 1) : null
  return [
    ...(level ? [t('⭐ Trainer {words}', { words: unlockWords(level) })] : []),
    ...storyAhead().slice(0, 1),
    ...(trial ?? (gym ? ['🏟 ' + titled(gym) + ', ' + typeWords(gym) + '. ' + gymWhen(gym)] : [])),
    ...errandsAhead(bag).slice(0, 1),
    ...keyItemsComing().slice(0, 1).map((item) => '🔑 ' + item),
    ...(S.caughtCount < DEX.length ? [t('📕 {n} species still to catch', { n: DEX.length - S.caughtCount })] : []),
  ].slice(0, GOALS)
}
