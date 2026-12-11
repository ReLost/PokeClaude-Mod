// Professor Oak telling what a happening of the game means, once a save, the first time it
// comes: the rain, a downpour, a rainbow, a Bug, Pickup's find, a bite, the Day Care's Egg,
// the mon tiring and waking refreshed, fainting, a wild mon's first hit, the story's first
// battle, a mon strong enough to be a buddy and what
// buddies do, evolving other than by level, a favorite berry and a trick, a shiny, a Ditto,
// the mon of the day, and each special mon. Cozy mode hears only of what it has.

import { autoKey, isAuto } from '../autopilot.js'
import { SPECIAL_HOW } from '../events.js'
import { ALL_LEGENDARY } from '../dex.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { BUDDY_LEVEL, buddyNamed } from '../buddy.js'
import { isWilful } from './buddying.js'
import { friendshipOf, levelOf, nameOf } from '../records.js'
import { MONS } from '../sprites.js'
import { inBox, isGone } from '../status.js'
import { addNews, MODE_NEWS, oakInTurn, oakTellsAnew } from './guide.js'
import { claimed } from './saving.js'
import { outfitNewsOf } from './outfits.js'
import { termWords } from '../surface.js'
import { RANCH_SPECIES } from '../ranch.js'
import { GATES } from '../gates.js'
import { t } from '../i18n.js'
import { FOSSILS } from '../errands.js'
import { ANCIENT } from '../texts.js'
import { openPanels, panelOpen, PANELS } from '../unown.js'
import { LORE_TOLD_CLAIM_KEY, LORE_TOLD_KEY, WORN_FLED_KEY } from '../storekeys.js'

// A wild mon's first hit, HP shown over the mon in battle, and in the Party tab once it opens
const HIT = "A wild mon hit back! Each hit takes some of your mon's HP, shown over it in battle, and HP comes back on its own over time."
const HIT_PARTY = "A wild mon hit back! Each hit takes some of your mon's HP, shown over it in battle and in the Party tab, and HP comes back on its own over time."
const PARTY_BALL_COZY = 'A subagent! As Claude starts one, a mon of your party comes to help: its Poké Ball drops in at the left of the strip, and once the pane has room, the mon steps out of it to work beside yours. On a narrow pane it waits in its ball.'
// Auto catch offered, as wornOutFled tells it
const AUTO_CATCH = 'autocatch'
// The Unown Report full, and in Cozy mode, where the Ruins and your room are set aside
const UNOWN_FULL = "Professor Elm called: all 26 Unown letters! Your Unown Report is full, the first I've ever seen. Take this Master Ball, and look in your room: the Report hangs there now, framed in gold. Odd, though: two more shapes turned up at the end of the Report, a ! and a ?. Keep your eyes open at the Ruins."
const UNOWN_FULL_COZY = "Professor Elm called: all 26 Unown letters! Your Unown Report is full, the first I've ever seen. Take this Master Ball! Odd, though: two more shapes turned up at the end of the Report, a ! and a ?. Keep your eyes open: Unown turn up anywhere."
// The first Porygon caught, its lore's id
export const PORYGON_LORE = 'porygon-episode'
const LORE = {
  // The Unown Report, told by Professor Elm with the first letter caught, full, with all 26, and
  // whole, with ! and ? too, his call of Professor Birch's letter from Hoenn
  unown: { cozy: true, says: () => unownIntro(false), term: () => unownIntro(true) },
  'unown-full': { cozy: true, says: () => (S.cozy ? UNOWN_FULL_COZY : UNOWN_FULL) },
  hoenn: { says: "Professor Elm called: the ! and the ? too, all 28! The stone in the inner chamber fell away from a relief of an old legend of Hoenn, far to the south: a titan of the land, a titan of the sea, and a great serpent of the sky above them. I sent a sketch to my old friend Professor Birch there, who knows the tale like no one else, and he wrote back at once, with a postcard for you: it's pinned up in your room now." },
  // Babies in Eggs once the S.S. Aqua sails, and the first one hatched, told by Professor Elm
  'johto-babies': { says: 'Professor Elm called: Johto awaits! Eggs may hold baby Pokémon now too, the first forms of mons you know, like Pichu, Cleffa, and Igglybuff. Babies come only from Eggs, so keep one with you.' },
  'first-baby': { says: 'Professor Elm called: your first baby Pokémon hatched! Babies are a mystery we are only starting to understand. Raise it well: some evolve once they trust you, others as they grow stronger.' },
  // The first Porygon caught, and the TV episode it is known for, told gently
  [PORYGON_LORE]: { cozy: true, says: "A Porygon, the first Pokémon made by people out of computer code! It's known for an old TV episode from 1997 that was never shown again: its flashing lights made many viewers feel unwell. That was never Porygon's fault, so be kind to it. And when you watch TV, keep the lights on and sit back a little!" },
  // The legendary beasts woken at the Burned Tower, told once they roam
  roamers: { says: 'Three legendary Pokémon woke under the Burned Tower and ran off across Johto! Each roams a new place every day. Meet one, and the Legend Radar follows it from then on.' },
  // The welcome's last word, for the way to play chosen
  'farewell-trainer': { says: "Your journey begins! While Claude works, your mon grows and wild mons turn up: catch one, and Lv. 2 opens at once. Each Trainer level opens something new, and I'll tell you of each as it comes." },
  'farewell-free': {
    says: () => (S.showAll ? "It's all yours! While Claude works, your mon grows and wild mons turn up. Every feature is open already, and any mon can go on show, as a guest until you catch one." : "It's all yours! While Claude works, your mon grows and wild mons turn up. Any mon can go on show, as a guest until you catch one, and the features open with your Trainer level, or all at once from Settings."),
    term: () => (S.showAll ? "It's all yours! While Claude works, your mon grows and wild mons turn up. Every feature is open already, and any mon can go on show, as a guest until you catch one." : "It's all yours! While Claude works, your mon grows and wild mons turn up. Any mon can go on show, as a guest until you catch one, and the features open with your Trainer level, or all at once with /pokemon showall on."),
  },
  'farewell-cozy': { cozy: true, says: "Sit back and enjoy! While Claude works, your mon grows and wild mons turn up. You needn't do a thing: your mon is looked after, wild mons never hit back, and I'll speak up only when it's worth it." },
  // A mode switched to, and Cozy's left
  'mode-cozy': {
    cozy: true,
    says: 'Cozy mode! Your mon is fed and petted up to a berry and a pet short of full, it evolves on its own, and wild mons never hit back. The Journal, items, Eggs, quests, gyms, the story, and the research tasks wait for you, kept as they were.',
  },
  'mode-free': {
    says: 'Free mode! Any mon can go on show now, as a guest until you catch one. The rest stays as it was, and Settings can open every feature at once.',
    term: 'Free mode! Any mon can go on show now, as a guest until you catch one. The rest stays as it was, and /pokemon showall on opens every feature at once.',
  },
  'mode-trainer': { says: 'Trainer mode! Only the mons in your box go on show, and the features open with your Trainer level alone.' },
  'mode-free-back': { says: 'Free mode! The Journal, items, Eggs, quests, gyms, and the story are back as you left them, wild mons can hit back again, and your own auto settings are back. Any mon can still go on show, as a guest until you catch one.' },
  'mode-trainer-back': { says: 'Back to Trainer mode! The Journal, items, Eggs, quests, gyms, and the story are back as you left them, wild mons can hit back again, and your own auto settings are back. Only the mons in your box go on show.' },
  rain: { cozy: true, says: 'Rain! It comes when a few commands fail close together, and clears in a few minutes, or at once when the tests pass. They say something rare flies in on the rain.' },
  downpour: { cozy: true, says: 'A downpour! The errors kept coming in the rain. Something big and angry stirs in weather like this.' },
  heat: { cozy: true, says: 'A heat wave! Your work is on fire. Something fiery stirs in weather like this.' },
  rainbow: { cozy: true, says: 'A rainbow! Tests passing clear the rain away at once.' },
  bug: { cozy: true, says: () => 'A Bug crawled out of a failed command! Each command that works hits it, and each one that fails heals it. Wear it out, then catch it.' + (S.cozy ? '' : isOpen('bag') ? ' A Bug fixed always leaves an item in the Bag.' : ' Once your Bag opens, a Bug fixed leaves an item in it.') },
  ranch: {
    cozy: false,
    show: { key: 'open-ranch', label: '🏡 Open the Ranch' },
    says: () => t("{n} species caught: the Ranch is open! Mons of your box live on its meadow a few at a time, taking turns. With its tab open, time there, berries, and pets make them fonder of you, and they may find an item or an Egg. It grows in levels as you look after it, each bringing it something. Its 📌 button shows it on the band.", { n: RANCH_SPECIES }),
    term: () => t('{n} species caught: the Ranch is open in the desktop app! Mons of your box live on its meadow a few at a time, taking turns, and grow fonder of you there.', { n: RANCH_SPECIES }),
  },
  // Auto catch offered once worn out wild mons got away uncaught, its button turning it on; Cozy
  // mode has it on already
  [AUTO_CATCH]: {
    cozy: false,
    show: { key: 'setting-to:autocatch on', label: '🎯 Turn on Auto catch' },
    says: 'Two worn out wild mons got away before a ball came! Auto catch throws one for you as soon as a wild mon is worn out. The button below turns it on, and Settings turns it off again.',
    term: 'Two worn out wild mons got away before a ball came! Auto catch throws one for you as soon as a wild mon is worn out: /pokemon autocatch turns it on, and off again.',
  },
  // Settings' Buttons section, once the desktop's pane holds many buttons, its button opening it
  buttons: {
    cozy: false,
    show: { key: 'arrange-buttons', label: '⚙ Arrange buttons' },
    says: 'Your pane has gathered quite a few buttons! Settings has a Buttons section: put the ones you use most on the top row with their names, tuck the rest into the corner as icons, and order them with ▲▼. The Ranch, the Lab, Friends, the photo, and your room can be turned off too.',
    term: 'Your pane in the desktop app has gathered quite a few buttons! Its Settings tab has a Buttons section: put the ones you use most on the top row, tuck the rest into the corner as icons, order them, and turn some off.',
  },
  // The research tasks, and the counts of kinds researched, each once, waiting out Cozy mode, which
  // never shows the research
  research: {
    cozy: false,
    show: { key: 'open-dex', label: '📕 Open the Pokédex' },
    says: "Research tasks, as my aides keep them! Every kind in your Pokédex has its own: seeing it, catching it, petting it, its days with you and on the Ranch, its signature move, and more. Each counts on its own as it happens, every tier a point, and 15 points make the kind researched, with a ★ in the Pokédex. Click a mon there to see its tasks.",
    term: 'Research tasks, as my aides keep them! Every kind in your Pokédex has its own: seeing it, catching it, petting it, its days with you and on the Ranch, its signature move, and more. Each counts on its own as it happens, every tier a point, and 15 points make the kind researched. /pokemon research <mon> shows its tasks.',
  },
  research10: { cozy: false, says: "10 kinds researched! A Field Researcher already, as my aides would say." },
  research25: { cozy: false, says: "25 kinds researched! A Senior Researcher already. Keep it up!" },
  research50: { cozy: false, says: '50 kinds researched! Lead Researcher: half a Pokédex studied the way it should be.' },
  research100: { cozy: false, says: "100 kinds researched! I couldn't do my work without you. My right hand!" },
  research151: { cozy: false, says: "Every one of the 151 researched! A true Pokédex Scholar. I'm proud of you." },
  // Cozy mode's Ranch, opened with the Box, no count to reach, and none of the finds and Eggs
  ranchCozy: {
    cozy: true,
    show: { key: 'open-ranch', label: '🏡 Open the Ranch' },
    says: () => t("Your Box opened the Ranch too! Mons of your box live on its meadow a few at a time, taking turns. With its tab open, time there, berries, and pets make them fonder of you. It grows in levels as you look after it, each bringing it something. The pane's 🏡 Ranch button opens it, and its 📌 button shows it on the band."),
    term: () => t('Your Box opened the Ranch too, in the desktop app! Mons of your box live on its meadow a few at a time, taking turns, and grow fonder of you there.'),
  },
  ranch2: {
    cozy: true,
    says: () =>
      S.cozy
        ? t('Your Ranch grew to Lv. 2! Time with its tab open, its berries, its pets, and each new kind living there raise its level, and each level brings it something: more mons out, things on its meadow. Its tab says what comes next.')
        : t('Your Ranch grew to Lv. 2! Time with its tab open, its berries, its pets, its finds, its Eggs, and each new kind living there raise its level, and each level brings it something: more mons out, things on its meadow, more finds. Its tab says what comes next.'),
    term: () => t('Your Ranch grew to Lv. 2! Each level brings it something, and its tab in the desktop app says what comes next.'),
  },
  terrain: {
    cozy: true,
    says: () =>
      t("The Ranch's land changes with your Pokédex: each biome grows as you catch more of its kinds, and new ones, snow, a volcano, a beach, and a city, get a place at the Ranch's Lv. 3, 5, 7, and 9 once a few of theirs are caught, off till you turn them on in 🧺 Extras, which also sets a biome back to its start size."),
    term: () => t("The Ranch's land changes with your Pokédex: each biome grows as you catch more of its kinds, and new ones, snow, a volcano, a beach, and a city, get a place at the Ranch's Lv. 3, 5, 7, and 9 once a few of theirs are caught, off till you turn them on in the desktop app."),
  },
  ranch3: { cozy: true, says: () => t("Lv. 3 already! A kind of mon that never lived on the Ranch before counts extra, so the more kinds your box holds, the faster it grows. At Lv. 5 you can keep a mon you like there for good, from its card in the Box."),
    term: () => t('Lv. 3 already! A kind of mon that never lived on the Ranch before counts extra, so the more kinds your box holds, the faster it grows. At Lv. 5 you can keep a mon you like there for good, in the desktop app.'),
  },
  cut: { cozy: false, says: 'HM Cut at work! Once a day of work, at a place with grass, your mon cuts down a bush and finds what lies behind it.' },
  pickup: { cozy: false, says: 'Your mon dug something up! Like Pickup in the games, it finds an item every 50 answers, and with the Itemfinder every 30.' },
  fishing: { cozy: false, says: 'A bite! At a place with water, a tool call running a minute or more casts a line, and a better rod bites more often.' },
  wilful: {
    cozy: false,
    says: () =>
      isOpen('collection')
        ? "Ha! Your Pikachu won't go back in its Poké Ball, will it? A wilful one, that. It walks beside your mon as a buddy instead, whatever its level or yours. Unbuddy in the Box puts it away."
        : "Ha! Your Pikachu won't go back in its Poké Ball, will it? A wilful one, that. It walks beside your mon as a buddy instead, whatever its level or yours. /pokemon buddy off pikachu puts it away.",
    term: "Ha! Your Pikachu won't go back in its Poké Ball, will it? A wilful one, that. It walks beside your mon as a buddy in the Pokémon pane instead, whatever its level or yours. /pokemon buddy off pikachu puts it away.",
  },
  daycare: { cozy: false, says: 'Your buddies found an Egg together! Two friendly buddies out together now and then find one of their own family.' },
  tired: { cozy: true, says: "Your mon is getting tired: this session's context is filling up. It only looks so, and /compact or /clear wakes it refreshed." },
  streak: { cozy: true, says: "Your streak counts your days of work. A weekend off never breaks it, so rest easy, and a Saturday or Sunday you do sit down to work counts too." },
  rested: { cozy: true, says: 'Your mon woke up refreshed! Once a tired mon has its context cleared, by /compact or /clear, it earns half again the XP for a while.' },
  faint: {
    cozy: true,
    show: () => (isOpen('collection') && !S.cozy ? { key: 'open-party', label: '👥 Open the Party' } : null),
    says: () =>
      S.cozy
        ? 'Your mon fainted. In Cozy mode a fainted mon goes to a Pokémon Center on its own, and comes back healed.'
        : isOpen('collection')
          ? 'Your mon fainted: its meters ran out, or a fight wore it down. 🏥 Center in the Party tab takes it to a Pokémon Center to heal, and one left fainted a day runs away.'
          : 'Your mon fainted: its meters ran out, or a fight wore it down. /pokemon revive takes it to a Pokémon Center to heal, and one left fainted a day runs away.',
    term: () => (S.cozy ? 'Your mon fainted. In Cozy mode a fainted mon goes to a Pokémon Center on its own, and comes back healed.' : 'Your mon fainted: its meters ran out, or a fight wore it down. /pokemon revive takes it to a Pokémon Center to heal, and one left fainted a day runs away.'),
  },
  hit: {
    cozy: false,
    show: () => (isOpen('collection') ? { key: 'open-party', label: '👥 Open the Party' } : null),
    says: () =>
      t(isOpen('collection') ? HIT_PARTY : HIT) +
      ' ' +
      t(isOpen('collection') ? 'The Pokémon Center heals it in full: 🏥 Center in the Party tab, or /pokemon center.' : 'The Pokémon Center heals it in full: /pokemon center.') +
      ' ' +
      t(isOpen('bag') ? 'A Potion from the Bag heals it at once.' : 'Once your Bag opens, a Potion heals it at once.') +
      ' ' +
      t('With no HP left, a mon faints.'),
    term: () =>
      t(HIT) +
      ' ' +
      t('The Pokémon Center heals it in full: /pokemon center.') +
      ' ' +
      t(isOpen('bag') ? 'A Potion heals it at once: /pokemon use potion.' : 'Once your Bag opens, a Potion heals it at once.') +
      ' ' +
      t('With no HP left, a mon faints.'),
  },
  story: {
    cozy: false,
    says: "Your rival Blue is on the road too, and Team Rocket is up to no good in Kanto! They come in place of a wild mon at places along your journey, and your work battles them as it does a gym's leader. Each one beaten moves the story on.",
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
  focus: {
    cozy: true,
    says: () =>
      'Focus! Nothing wild will come while it lasts' +
      (S.cozy ? '' : ', and your rival and Team Rocket keep their distance') +
      '; only the big news still toasts. The pane goes quiet too: its buttons shrink to icons, the Today strip comes down to Today alone, and the minutes left stand over the 🎧. It ends by itself, or with focus off.',
    term: () =>
      'Focus! Nothing wild will come while it lasts' +
      (S.cozy ? '' : ', and your rival and Team Rocket keep their distance') +
      '; only the big news still toasts. It ends by itself, or with /pokemon focus off.',
  },
  buddyGift: { cozy: false, says: 'A present from your buddy! Once a day a buddy may bring something for the Bag when it comes over to play.' },
  evolveWays: { cozy: true, says: "Not every mon evolves by level: some need a friendship of 220, some an evolution stone or a trade. Its card tells how far it is, and a ✨ Evolve button shows under its meters once it's ready.",
    term: "Not every mon evolves by level: some need a friendship of 220, some an evolution stone or a trade. /pokemon stats tells how far it is, and /pokemon evolve evolves it once it's ready.",
  },
  herbarium: { says: "Your herbarium is complete! A hundred of every berry, each pressed and dated. A true gardener's book: keep it on your shelf, and keep growing!" },
  berryJuice: { says: "Shuckle stores berries in its shell, and they ferment into Berry Juice! It makes one from an Oran Berry a day while it's with you. A feed reaches for the juice first: it fills three times as much and heals a little." },
  favorite: { cozy: true, says: 'Your mon found its favorite berry! Each kind of mon has one, and it grows friendship twice as fast.' },
  trick: { cozy: true, says: 'A trick! As a mon grows fond of you it learns the spin, the dance, and the flip, and plays one now and then when petted.' },
  shiny: { cozy: true, says: 'A shiny! Its colors are rare among wild mons, and some events make them twice as likely. Catch it while you can.' },
  ditto: { cozy: true, says: 'That was a Ditto in disguise! Now and then a wild mon is one, until a ball or a move gives it away.' },
  // The first subagent a party mon comes out for; Cozy mode, which sets the Party aside, without it
  'party-ball': {
    cozy: true,
    show: () => (isOpen('collection') && !S.cozy ? { key: 'open-party', label: '👥 Open the Party' } : null),
    says: () => (S.cozy ? PARTY_BALL_COZY : "A subagent! As Claude starts one, a mon of your party comes to help: its Poké Ball drops in at the left of the strip, and once the pane has room, the mon steps out of it to work beside yours. On a narrow pane it waits in its ball. The Party tab picks who comes."),
    term: () => (S.cozy ? PARTY_BALL_COZY : "A subagent! As Claude starts one, a mon of your party comes to help: its Poké Ball drops in at the left of the strip, and once the pane has room, the mon steps out of it to work beside yours. On a narrow pane it waits in its ball. /pokemon party picks who comes."),
  },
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
// Professor Elm's word on the Unown Report as the first letter is caught: its panels a riddle, three
// ancient Pokémon and a rainbow bird carved on them, with a nudge as far as you've come: the rocks,
// then the fossils and the Cinnabar Lab once you hold one or have an ancient mon, or three panels
// awake already
function unownIntro(terminal) {
  const ancient = ANCIENT.filter((mon) => S.caughtKinds.includes(mon))
  const woken = PANELS.filter((panel) => !panel.cozyByLetters && panelOpen(panel)).length
  const bag = S.bagRead?.bag ?? {}
  const fossil = Object.keys(FOSSILS).some((name) => bag[name] > 0)
  const nudge =
    woken === ANCIENT.length
      ? 'It seems your ancient Pokémon have woken three panels already!'
      : ancient.length > 0 || fossil
        ? 'You know what? Those carvings look just like the fossils from Mt. Moon and the amber from the museum! If the Cinnabar Lab brought them back to life...'
        : 'Maybe something of them is left in the rocks?'
  return [
    t('Professor Elm called: Unown come in 26 shapes, one for each letter, and the Unown Report in your Pokédex keeps every letter you catch.'),
    ...(openPanels().length === 0 ? [t('Only A has shown itself so far.')] : []),
    t('Four panels on the walls of the Ruins each carry a carved Pokémon, and the Unown seem to wake as someone finds that Pokémon again. Three of them are ancient creatures no one has seen alive for thousands of years; the fourth, a great bird in rainbow colors...'),
    t(nudge),
    t(terminal ? '/pokemon unown <letter> shows one on your Unown, and /pokemon dex unown lists the Report.' : 'Click a letter in the Report, and your Unown shows it.'),
  ].join(' ')
}
// A legend come at its place, like "legend:zapdos", told the first time it comes
const LEGEND = 'legend:'
// An outfit earned, like "outfit:brock", as outfits.js tells it
const OUTFIT = 'outfit:'
// A mon of the box offered as the first buddy, like "buddy:snorlax", as offerBuddy tells it
const BUDDY = 'buddy:'
// A gym's gate, like "gate:surge", told as your mon is strong enough but the way is shut, and
// one waited on too long, like "gate-rush:surge"
const GYMS_BUTTON = { key: 'open-gyms', label: '🏟 Open the Gyms' }
const GATE = 'gate:'
const GATE_RUSH = 'gate-rush:'
export function loreOf(id) {
  if (typeof id === 'string' && id.startsWith(GATE) && GATES[id.slice(GATE.length)]) return { cozy: false, show: GYMS_BUTTON, says: t(GATES[id.slice(GATE.length)].says) }
  if (typeof id === 'string' && id.startsWith(GATE_RUSH) && GATES[id.slice(GATE_RUSH.length)]) return { cozy: false, show: GYMS_BUTTON, says: t(GATES[id.slice(GATE_RUSH.length)].rushSays) }
  // Turned on before it was told, it's no news
  if (id === AUTO_CATCH && isAuto('catch')) return null
  if (Object.hasOwn(LORE, id)) {
    const { cozy, show } = LORE[id]
    const now = (part) => (typeof part === 'function' ? part() : part)
    return { cozy, show: now(show) ?? null, says: t(now(termWords(LORE[id]))) }
  }
  if (typeof id === 'string' && id.startsWith(OUTFIT)) return outfitNewsOf(id.slice(OUTFIT.length))
  if (typeof id === 'string' && id.startsWith(BUDDY)) return buddyOfferOf(id.slice(BUDDY.length))
  if (typeof id === 'string' && id.startsWith(LEGEND) && ALL_LEGENDARY.includes(id.slice(LEGEND.length))) {
    return { cozy: false, show: null, says: t('{name}, a legendary mon! One like it comes once in a long while: wear it out, then throw the best ball you have.', { name: displayName(id.slice(LEGEND.length)) }) }
  }
  const mon = typeof id === 'string' && id.startsWith(SPECIAL) ? id.slice(SPECIAL.length) : null
  if (!mon || !Object.hasOwn(SPECIAL_HOW, mon)) return null
  const how = SPECIAL_HOW[mon]
  return { cozy: true, show: null, says: t('A wild {name}! It {how}.', { name: displayName(mon), how: how[0].toLowerCase() + how.slice(1), told: t(how) }) }
}
export const specialLore = (mon) => SPECIAL + mon
export const legendLore = (mon) => LEGEND + mon

// Oak's offer of a mon as the first buddy, its button making it one as the Party tab's ☆ does.
// Cozy mode keeps it for later.
function buddyOfferOf(mon) {
  if (!MONS.includes(mon)) return null
  const vars = { name: nameOf(mon), level: levelOf(mon), lead: nameOf(S.mon), key: mon }
  const says = termWords({
    says: '{name} is Lv. {level}, strong enough to be your buddy! As a buddy it walks beside {lead} in a row of its own, plays with it, and helps it in battle.',
    term: '{name} is Lv. {level}, strong enough to be your buddy! /pokemon buddy {key} makes it walk beside {lead} in the Pokémon pane, which /pokemon pane opens, play with it, and help it in battle.',
  })
  return { cozy: false, show: { key: 'party-buddy-' + mon, label: t('☆ Make {name} your buddy', vars) }, says: t(says, vars) }
}

// The first buddy offered, once a mon of the box but the one on show is strong enough: the
// highest level one, the friendlier of two alike. Told once, under the id the words of old had,
// so a save that heard them hears no offer; Cozy mode, and a buddy picked already, leave it for
// later. The welcome's Pikachu, out by itself rather than picked, is none.
const BUDDY_TOLD = 'buddyReady'
export function offerBuddy($) {
  if (S.offeredBuddy || S.choosing || S.cozy || !isOpen('buddies') || S.buddies.some((b) => !isWilful(b.name))) return Promise.resolve()
  const best = Object.keys(S.stats)
    .filter((name) => name !== S.mon && !buddyNamed(name) && MONS.includes(name) && inBox(name) && !isGone(name) && levelOf(name) >= BUDDY_LEVEL)
    .sort((a, b) => levelOf(b) - levelOf(a) || friendshipOf(b) - friendshipOf(a))[0]
  if (!best) return Promise.resolve()
  S.offeredBuddy = true
  return oakInTurn(() => tellOnce($, BUDDY_TOLD, 'lore:' + BUDDY + best))
}

// A mode switched to, Oak telling what changes from the one left, Cozy's left its own words. A
// news of a switch before that's still waiting goes, so only the latest is told.
export function oakTellsMode($, from, to) {
  if (from === to) return Promise.resolve()
  return oakTellsAnew($, MODE_NEWS + to + (from === 'cozy' ? '-back' : ''), (n) => n.startsWith(MODE_NEWS))
}

// Every worn out wild mon got away uncaught counted, a save's first WORN_FLED_OFFER bringing
// Oak's offer of Auto catch, while it's off and was never set
const WORN_FLED_OFFER = 2
export async function wornOutFled($) {
  if (S.cozy || isAuto('catch') || typeof (await $.store.get(autoKey('catch'))) === 'boolean') return
  const fled = Number(await $.store.get(WORN_FLED_KEY)) || 0
  if (fled >= WORN_FLED_OFFER) return
  await $.store.set(WORN_FLED_KEY, fled + 1)
  if (fled + 1 >= WORN_FLED_OFFER) await oakExplains($, AUTO_CATCH)
}

// A happening told by Oak the first time it comes, saved as told so no session tells it
// again, in turn with the rest of his news; one Cozy mode sets aside waits till it ends
export function oakExplains($, id) {
  return oakInTurn(() => explainNow($, id))
}
async function explainNow($, id) {
  const lore = loreOf(id)
  if (!lore || (S.cozy && !lore.cozy)) return
  await tellOnce($, id, 'lore:' + id)
}
// Whether news under id was told already
export async function loreTold($, id) {
  const saved = await $.store.get(LORE_TOLD_KEY)
  return Array.isArray(saved) && saved.includes(id)
}
// News told once a save, under id, as loreTold keeps what was, by one of two sessions telling it
// at once, as both do as they load; read again once claimed, so another's news told meanwhile is
// kept, and this one told by neither twice. The claim lost to another session telling its own
// news, this one is tried again once that's saved, so neither is lost.
const toldOf = (saved) => (Array.isArray(saved) ? saved.filter((t) => typeof t === 'string') : [])
const TELL_TRIES = 3
const TELL_WAIT_MS = 1000
async function tellOnce($, id, news) {
  for (let tries = 0; tries < TELL_TRIES; tries++) {
    if (toldOf(await $.store.get(LORE_TOLD_KEY)).includes(id)) return
    if (await claimed($, LORE_TOLD_CLAIM_KEY)) {
      const told = toldOf(await $.store.get(LORE_TOLD_KEY))
      if (told.includes(id)) return
      await $.store.set(LORE_TOLD_KEY, [...told, id])
      return addNews($, news)
    }
    await $.clock.sleep(TELL_WAIT_MS).catch(() => {})
  }
}
