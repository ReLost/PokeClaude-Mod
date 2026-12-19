// What's left to do in Kanto, for the Johto tab's last frames, a section each, those with nothing
// left out: your rival's battles in one line; the species still to catch and the places still
// under fog, unnamed as the map has them; the puzzles, the Pokémon Tower's ghost and the legends
// still to catch, as much of each as the Legend Radar knows; Team Rocket's beats told as what to
// do; and the trades and requests, a place's trades in one line, those you can still make

import { DEX, isCaught, LEGENDARY, legendDexOf } from '../dex.js'
import { canMeet, ERRANDS, runningErrands, tradeHas } from '../errands.js'
import { KANTO_COUNT, placeWords } from '../routes.js'
import { S } from '../state.js'
import { isWon, SIDES } from '../story.js'
import { isOpen } from '../trainerlevel.js'
import { kantoBeats } from './journey.js'
import { LEGEND_ICONS, onLegendTrail, placeOf } from './legends.js'
import { andList, displayName } from '../names.js'
import { t } from '../i18n.js'

// The ghost's and Team Rocket's beats as what's left to do
const BEAT_WORDS = {
  rocket1: '🚀 Stop Team Rocket digging for fossils in Mt. Moon.',
  hideout: "🚀 Find Team Rocket's hideout under Celadon City's Game Corner.",
  marowak: "👻 Solve the mystery of the Pokémon Tower's restless ghost.",
  tower: '🚀 Free Mr. Fuji from Team Rocket at the Pokémon Tower.',
  silph: "🚀 Drive Team Rocket out of Silph Co., by Saffron's gate on Route 5.",
  return1: '🚀 Team Rocket is back: stop its grunts in Celadon City.',
  return2: "🚀 Track Team Rocket's Executive down to Cinnabar Mansion.",
  return3: '🚀 Face Giovanni once more on Route 23.',
}

// Your rival's battles still to come, their places in order in one line
function rivalLines(beats) {
  const places = beats.filter((beat) => beat.kind === 'rival').map((beat) => placeWords(beat.at))
  if (places.length === 0) return []
  return [t(places.length === 1 ? 'Blue waits for a battle at {place}.' : 'Blue waits for a battle at {places}, one after another.', { place: places[0], places: andList(places) })]
}

// The legends still to catch: each met by its name and place, each on the trail by its place, and
// the rest, Mew with no place to find among them, as one rumor
function legendLines(dex) {
  const { seen } = legendDexOf(dex)
  const left = LEGENDARY.filter((mon) => !isCaught(dex?.[mon]))
  const placed = left.filter((mon) => placeOf(mon) && onLegendTrail(dex, mon))
  const rumored = left.filter((mon) => !placed.includes(mon) && !(mon === 'mew' && seen.includes(mon))).length
  return [
    ...placed.map((mon) =>
      seen.includes(mon)
        ? t('{icon} {mon} still waits to be caught at {place}.', { icon: LEGEND_ICONS[mon], mon: displayName(mon), place: placeWords(placeOf(mon).name) })
        : t('{icon} A legendary Pokémon waits at {place}.', { icon: LEGEND_ICONS[mon], place: placeWords(placeOf(mon).name) }),
    ),
    ...(left.includes('mew') && seen.includes('mew') ? [t('{icon} Mew still roams free, coming by once in a great many answered turns.', { icon: LEGEND_ICONS.mew })] : []),
    ...(rumored > 0 ? [t(rumored === 1 ? '❔ A legendary Pokémon still hides somewhere in Kanto.' : '❔ {n} legendary Pokémon still hide somewhere in Kanto.', { n: rumored })] : []),
  ]
}

// The trades you can still make, a place's in one line with what each gives for what, one whose
// kind you have already never to be made; then the people still to help: one met, by name, and one
// still to meet, nameless, as the map hints at them; the Lab, met again for every fossil, and one
// whose time has passed left out
function errandLines() {
  const running = runningErrands(S.errands)
  const trades = running.filter((key) => ERRANDS[key].trade && !tradeHas(key))
  const tradeLines = [...new Set(trades.map((key) => ERRANDS[key].at))].map((at) => {
    const deals = trades.filter((key) => ERRANDS[key].at === at).map((key) => t('{gives} for {wants}', { gives: displayName(ERRANDS[key].trade.gives), wants: displayName(ERRANDS[key].trade.wants) }))
    return t(deals.length === 1 ? '🔁 {place}: a Trader gives {deals}.' : '🔁 {place}: Traders give {deals}.', { place: placeWords(at), deals: andList(deals) })
  })
  const helping = running.filter((key) => !ERRANDS[key].trade).map((key) => t('💬 {who} at {place} still waits on your help.', { who: ERRANDS[key].who, place: placeWords(ERRANDS[key].at) }))
  const toMeet = Object.keys(ERRANDS)
    .filter((key) => !ERRANDS[key].again && canMeet(S.errands, key, isOpen, {}) && (!ERRANDS[key].after || ERRANDS[key].after(S.errands)))
    .map((key) => t('💬 Someone at {place} could use a hand.', { place: placeWords(ERRANDS[key].at) }))
  return [...tradeLines, ...helping, ...toMeet]
}

function pokedexLines(dex) {
  const species = DEX.filter((mon) => !isCaught(dex?.[mon])).length
  const fogged = KANTO_COUNT - S.tourCount
  return [
    ...(species > 0 ? [t(species === 1 ? '📕 1 Kanto species still to catch.' : '📕 {n} Kanto species still to catch.', { n: species })] : []),
    ...(fogged > 0 ? [t(fogged === 1 ? '🌫 1 place in Kanto still under fog.' : '🌫 {n} places in Kanto still under fog.', { n: fogged })] : []),
  ]
}

// The sections, each its key, title, and lines, those with nothing left out: the rival's and the
// Pokédex's first, short as they always are, side by side atop a wide tab
export function kantoLeftSections(dex) {
  const beats = kantoBeats().filter((beat) => !isWon(S.story, beat.key))
  const words = (kind) => beats.filter((beat) => beat.kind === kind).map((beat) => t(BEAT_WORDS[beat.key]))
  const sections = [
    { key: 'rival', title: t('{icon} Your rival', { icon: SIDES.rival.icon }), lines: rivalLines(beats) },
    { key: 'pokedex', title: t('📕 Pokédex'), lines: pokedexLines(dex) },
    { key: 'puzzles', title: t('🔍 Puzzles'), lines: [...words('ghost'), ...legendLines(dex)] },
    { key: 'rocket', title: t('🚀 Team Rocket'), lines: words('rocket') },
    { key: 'errands', title: t('🔁 Trades and requests'), lines: errandLines() },
  ]
  return sections.filter((section) => section.lines.length > 0)
}
