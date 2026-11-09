// Professor Oak telling what a happening of the game means, once a save, the first time it
// comes: the rain, a downpour, a rainbow, a Bug, Pickup's find, a bite, the Day Care's Egg,
// the mon tiring and waking refreshed, fainting, a mon strong enough to be a buddy and what
// buddies do, evolving other than by level, a favorite berry and a trick, a shiny, a Ditto,
// the mon of the day, and each special mon. Cozy mode hears only of what it has.

import { SPECIAL_HOW } from '../events.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { addNews, oakInTurn } from './guide.js'
import { outfitNewsOf } from './outfits.js'
import { termWords } from '../surface.js'
import { t } from '../i18n.js'

const LORE = {
  rain: { cozy: true, says: 'Rain! It comes when a few commands fail close together, and clears in a few minutes, or at once when the tests pass. They say something rare flies in on the rain.' },
  downpour: { cozy: true, says: 'A downpour! The errors kept coming in the rain. Something big and angry stirs in weather like this.' },
  rainbow: { cozy: true, says: 'A rainbow! Tests passing clear the rain away at once.' },
  bug: { cozy: true, says: () => 'A Bug crawled out of a failed command! Each command that works hits it, and each one that fails heals it. Wear it out, then catch it.' + (S.cozy ? '' : isOpen('bag') ? ' A Bug fixed always leaves an item in the Bag.' : ' Once your Bag opens, a Bug fixed leaves an item in it.') },
  pickup: { cozy: false, says: 'Your mon dug something up! Like Pickup in the games, it finds an item every 50 answers, and with the Itemfinder every 30.' },
  fishing: { cozy: false, says: 'A bite! At a place with water, a tool call running a minute or more casts a line, and a better rod bites more often.' },
  daycare: { cozy: false, says: 'Your buddies found an Egg together! Two friendly buddies out together now and then find one of their own family.' },
  tired: { cozy: true, says: "Your mon is getting tired: this session's context is filling up. It only looks so, and /compact or /clear wakes it refreshed." },
  rested: { cozy: true, says: 'Your mon woke up refreshed! Once a tired mon has its context cleared, by /compact or /clear, it earns half again the XP for a while.' },
  faint: { cozy: true, says: () => 'Your mon fainted: its meters ran out' + (S.cozy ? '' : ', or a fight wore it down') + '. /pokemon revive takes it to a Pokémon Center to heal, and one left fainted a day runs away.' },
  buddyReady: {
    cozy: true,
    show: () => (S.cozy ? null : { key: 'open-party', label: '👥 Open the Party' }),
    says: () =>
      S.cozy
        ? 'A mon of yours reached Lv. 30, strong enough to be a buddy! /pokemon buddy <mon> makes it walk beside your mon and play with it.'
        : 'A mon of yours reached Lv. 30, strong enough to be a buddy! Pick it with ☆ in the Party tab, and it walks beside your mon, plays with it, and helps it in battle.',
    term: () =>
      S.cozy
        ? 'A mon of yours reached Lv. 30, strong enough to be a buddy! /pokemon buddy <mon> makes it walk beside your mon in the Pokémon pane, which /pokemon pane opens, and play with it.'
        : 'A mon of yours reached Lv. 30, strong enough to be a buddy! /pokemon buddy <mon> makes it walk beside your mon in the Pokémon pane, which /pokemon pane opens, play with it, and help it in battle.',
  },
  buddyPlay: {
    cozy: true,
    says: () =>
      S.cozy
        ? 'Your buddy came over to play! Buddies drop by for a game now and then, cheer your mon on, and keep it company when things go wrong. Some types have a game of their own, which comes up most: hide-and-seek for a Ghost, floating for a Psychic, splashing for a Water, and sparks for an Electric.'
        : 'Your buddy came over to play! Every game they finish grows their bond: at 10 they dance together, at 25 one gives the other a piggyback ride, and at 50 the buddy teaches your mon a move. Now and then they race, or spar for a little XP. Some types have a game of their own, which comes up most: hide-and-seek for a Ghost, floating for a Psychic, splashing for a Water, and sparks for an Electric.',
  },
  bondDance: { cozy: false, says: 'Your buddy and your mon are close enough to dance together! At 25 games, piggyback rides come next.' },
  bondRide: { cozy: false, says: 'Piggyback rides! Their bond keeps growing: at 50 games, the buddy starts teaching your mon its moves.' },
  bondTeach: { cozy: false, says: 'Their bond is at its strongest: now and then, once a day at most, the buddy teaches your mon one of its own moves.' },
  buddyHelp: { cozy: true, says: () => 'Your buddies cheer your mon on in a fight: each lends a Helping Hand, 10% more to its moves' + (S.cozy ? '.' : ', and a buddy close to it and to you may join in with a move of its own.') },
  buddyBerry: { cozy: true, says: 'With a buddy out, your mon eats the edges of its berry, still a full feed, and drops the middle for its buddy, split in two when two are out.' },
  buddyGift: { cozy: false, says: 'A present from your buddy! Once a day a buddy may bring something for the Bag when it comes over to play.' },
  evolveWays: { cozy: true, says: "Not every mon evolves by level: some need a friendship of 220, some an evolution stone or a trade. Its card tells how far it is, and a ✨ Evolve button shows under its meters once it's ready.",
    term: "Not every mon evolves by level: some need a friendship of 220, some an evolution stone or a trade. /pokemon stats tells how far it is, and /pokemon evolve evolves it once it's ready.",
  },
  favorite: { cozy: true, says: 'Your mon found its favorite berry! Each kind of mon has one, and it grows friendship twice as fast.' },
  trick: { cozy: true, says: 'A trick! As a mon grows fond of you it learns the spin, the dance, and the flip, and plays one now and then when petted.' },
  shiny: { cozy: true, says: 'A shiny! Its colors are rare among wild mons, and some events make them twice as likely. Catch it while you can.' },
  ditto: { cozy: true, says: 'That was a Ditto in disguise! Now and then a wild mon is one, until a ball or a move gives it away.' },
  daily: { cozy: true, says: 'The mon of the day! Each day one mon comes more often, marked with a 🌟 in the Pokédex.' },
  look: {
    cozy: true,
    show: { key: 'look-edit', label: '🎨 Make your trainer' },
    says: "Let me get a look at you! Make your trainer: your gender, hair, cap, clothes, and backpack. You'll stand on your Trainer Card, and now and then beside your mon.",
    term: "Let me get a look at you! There you are, ready for the road; you'll walk beside your mon now and then. /pokemon look roll rolls another look, and on the desktop /pokemon look lets you pick each part.",
  },
}

// What Oak says of a happening, by its id, like "rain" or "special:abra", or null
const SPECIAL = 'special:'
// An outfit earned, like "outfit:brock", as outfits.js tells it
const OUTFIT = 'outfit:'
export function loreOf(id) {
  if (Object.hasOwn(LORE, id)) {
    const { cozy, show } = LORE[id]
    const now = (part) => (typeof part === 'function' ? part() : part)
    return { cozy, show: now(show) ?? null, says: t(now(termWords(LORE[id]))) }
  }
  if (typeof id === 'string' && id.startsWith(OUTFIT)) return outfitNewsOf(id.slice(OUTFIT.length))
  const mon = typeof id === 'string' && id.startsWith(SPECIAL) ? id.slice(SPECIAL.length) : null
  if (!mon || !Object.hasOwn(SPECIAL_HOW, mon)) return null
  const how = SPECIAL_HOW[mon]
  return { cozy: true, show: null, says: t('A wild {name}! It {how}.', { name: displayName(mon), how: how[0].toLowerCase() + how.slice(1), told: t(how) }) }
}
export const specialLore = (mon) => SPECIAL + mon

// A happening told by Oak the first time it comes, saved as told so no session tells it
// again, in turn with the rest of his news; one Cozy mode sets aside waits till it ends
export function oakExplains($, id) {
  return oakInTurn(() => explainNow($, id))
}
async function explainNow($, id) {
  const lore = loreOf(id)
  if (!lore || (S.cozy && !lore.cozy)) return
  const saved = await $.store.get('loreTold')
  const told = Array.isArray(saved) ? saved.filter((t) => typeof t === 'string') : []
  if (told.includes(id)) return
  await $.store.set('loreTold', [...told, id])
  await addNews($, 'lore:' + id)
}
