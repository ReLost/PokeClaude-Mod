// What's new, newest first: the version each change came in and what it added, as the What's
// new tab lists it, once after each update, and /pokemon news. An update with nothing to tell
// adds no entry, so the tab doesn't open for it. Each has its icon and title, a headline framed
// under its version in the tab, and its rank, how big it was: 1 for most updates, 2 for one that
// brought something big, 3 for one that opened a new adventure.
// One that brought more than one thing has the others under more, each with its own icon,
// title, rank and items, framed and listed after the first.

import { t } from './i18n.js'

export const NEWS = [
  {
    version: '1.6.3',
    icon: '🐚',
    title: 'Island life',
    rank: 1,
    items: [
      '🏝️ Some places at sea have a life of their own now, and Professor Oak tells what to look for as you get there.',
      '🐚 Something new hangs in your room, and grows along the way.',
    ],
  },
  {
    version: '1.6.2',
    icon: '🛷',
    title: 'Once more at sea',
    rank: 1,
    items: [
      "🛷 What waits at sea has more to it now, and once it's behind you, it takes you on again, once a day.",
      "✏️ The sketchbook at Oak's Lab remembers it too.",
    ],
  },
  {
    version: '1.6.1',
    icon: '🖍️',
    title: 'Notes in the margin',
    rank: 1,
    items: [
      '🖍️ The diary remembers earlier pages, buddies add a word in the margin, and drawings get better the longer you work together.',
      '⭐ Star a page to keep it for good.',
    ],
  },
  {
    version: '1.6.0',
    icon: '📔',
    title: "The mon's diary",
    rank: 2,
    items: [
      '📔 Your mon keeps a diary now: a page for each day of work, in its own voice and with a drawing. Some kinds have habits all their own.',
      "The first page comes with your next day of work, from the Journal's 📔 button or /pokemon diary. Cozy mode sets it aside.",
    ],
  },
  {
    version: '1.5.3',
    icon: '✏️',
    title: 'A sketchbook at the lab',
    rank: 1,
    items: ["✏️ Once the islands are behind you, someone new keeps a sketchbook at Oak's Lab."],
  },
  {
    version: '1.5.2',
    icon: '💎',
    title: 'Something glitters',
    rank: 1,
    items: ['💎 Something glitters out at sea.'],
  },
  {
    version: '1.5.1',
    icon: '🎯',
    title: 'Trials of their own',
    rank: 1,
    items: ["🎯 What waits at sea asks more than a battle now, some of it done as you work, told in the Gyms tab once you're there."],
  },
  {
    version: '1.5.0',
    icon: '⛵',
    title: 'A new chapter at sea',
    rank: 3,
    items: [
      "⛵ Once you are Kanto's Champion, a call comes from far to the south, and your journey sets sail for a while before Johto. A Champion who hasn't left for Johto yet gets the call too.",
      'Cozy mode sets the trip aside.',
    ],
  },
  {
    version: '1.4.8',
    icon: '🧺',
    title: 'The workshop, true to life',
    rank: 1,
    items: ["🧺 Kurt's workshop shows what you hold: your Apricorns in his basket, his next ball half made in the vice, and the season at his door.", "👧 His granddaughter takes pride in the mons living in his balls, and has a word about them now and then.", "⚪ Auto catch throws Kurt's balls too, and they now go to a kind of your Box still in a plain ball as well.", "⚪ A mon never in your party keeps the ball it was first caught in, swapped only for one of Kurt's or a Master Ball."],
  },
  {
    version: '1.4.7',
    icon: '⚪',
    title: 'Ball registry',
    rank: 1,
    items: ["⚪ Professor Oak keeps a ball registry in his Lab: how many of your mons rest in each ball, and Kurt's seven balls to gather in your Box, with a little something once all are there. A mon in one of Kurt's balls or a Master Ball now keeps it when its kind is caught again."],
  },
  {
    version: '1.4.6',
    icon: '👧',
    title: "Kurt's granddaughter",
    rank: 1,
    items: ["👧 When Kurt naps or is lost in his studies, his granddaughter looks after the workshop, and has a word for you each day."],
  },
  {
    version: '1.4.5',
    icon: '💤',
    title: "A guest at Kurt's",
    rank: 1,
    items: [
      "💤 Once Azalea Town's trouble is over, a sleepy guest sometimes dozes in Kurt's doorway.",
      "🧺 The Ranch's Extras stand in even frames, each with its name over its choices, a biome's frame in its ground's color.",
      "🎒 The Bag's key items and what's still ahead stand in frames of their own, each folded with a click.",
      "📦 A mon's card in the Box shows its state and your time together side by side, the ball it was caught in by its name.",
      "💎 Evolution stones are rare now: found now and then at the places that have them, at six Johto places too, and in an uncommon Egg's shell, no longer from Bugs, gyms, catches, quests, or research.",
      "⚪ Till a mon joins your party, its ball is the one its kind was last caught in; then it keeps that one for good, and comes out of a ball in those colors for a subagent.",
    ],
  },
  {
    version: '1.4.4',
    icon: '🔍',
    title: "Kurt's study",
    rank: 1,
    items: ["🔍 While Kurt studies a certain ball, you can watch him at it in his workshop, and read what he finds day by day."],
  },
  {
    version: '1.4.3',
    icon: '🌳',
    title: 'Apricorn trees',
    rank: 1,
    items: ['🌳 An Apricorn you have plenty of takes root in your garden, and your work grows it into a tree that gives one a day, even far from Johto.'],
  },
  {
    version: '1.4.2',
    icon: '🔨',
    title: "Kurt's smarter picks",
    rank: 1,
    items: ['🔨 On auto Kurt makes the ball the new kinds ahead of you want most, and his workshop comes alive: hammering, dozing, a shelf of every ball he made.'],
  },
  {
    version: '1.4.1',
    icon: '⚒️',
    title: "Kurt's forge",
    rank: 1,
    items: ["⚒️ Steel mons from your Box work the fire at Kurt's forge, and now and then he makes a second ball in a day."],
  },
  {
    version: '1.4.0',
    icon: '🍑',
    title: "Apricorns and Kurt's balls",
    rank: 2,
    items: ["🍑 In Johto your mon picks Apricorns from trees along the way, and Kurt in Azalea Town makes a ball a day of them: Level, Lure, Moon, Friend, Love, Heavy, and Fast, each thrown by itself at a wild mon it suits."],
  },
  {
    version: '1.3.6',
    icon: '🍦',
    title: 'Ice cream stand',
    rank: 1,
    items: ['🍦 Ice mons from your Box serve at an ice cream stand on the Ranch, now and then making an Ice Cream for your Bag; the next time you pet your mon, it gets one.'],
  },
  {
    version: '1.3.5',
    icon: '🥊',
    title: 'Training partners',
    rank: 1,
    items: ["🥊 Fighting mons from your Box spar by the gym with another mon of your Box, helping it grow a little with each of your turns, though never as far as evolving."],
  },
  {
    version: '1.3.4',
    icon: '🌙',
    title: 'The night watch',
    rank: 1,
    items: ["🌙 Ghost and Dark mons from your Box keep watch over your garden from the fence: no Spearow snatches a berry, and after dark the wild mons of the night come more often."],
  },
  {
    version: '1.3.3',
    icon: '🏥',
    title: "Nurse Joy's helpers",
    rank: 1,
    items: ["🏥 Healing mons from your Box help Nurse Joy at the Pokémon Center: a mon you take there is back on its feet sooner, and every other job's helpers rest sooner."],
  },
  {
    version: '1.3.2',
    icon: '🪽',
    title: 'Couriers in your room',
    rank: 1,
    items: ["🪽 Flying mons from your Box fly errands for you from a perch in your room: Mom's parcel comes without a call, errands move on, today's place is scouted, and postcards come now and then."],
  },
  {
    version: '1.3.1',
    icon: '🔮',
    title: 'Readers at the Ruins of Alph',
    rank: 1,
    items: ["🔮 Psychic mons from your Box read the Ruins of Alph with you: Professor Elm's signal lasts longer, his riddle shows a letter now and then, his puzzle points at the next tile, and the sky spells more words."],
    more: [
      {
        icon: '📂',
        title: 'One section at a time',
        rank: 1,
        items: ['📂 Each tab opens one folded section at a time: opening one folds the others, so tabs stay light.'],
      },
    ],
  },
  {
    version: '1.3.0',
    icon: '🔥',
    title: "Professor Oak's incubator helpers",
    rank: 2,
    items: [
      '🔥 Fire mons from your Box warm the Egg in his incubator, an Egg of their own type faster still.',
      '⚡ Electric mons power it while it stands empty: his own Egg comes sooner and is more often a rarer one.',
    ],
  },
  {
    version: '1.2.4',
    icon: '🌿',
    title: "The gardener's herbarium",
    rank: 1,
    items: ['🌿 The Garden tab keeps a herbarium: a card for each kind of berry you pick, gold at 100. Fill it, and it joins your bookcase.'],
  },
  {
    version: '1.2.3',
    icon: '🧃',
    title: "Shuckle's Berry Juice",
    rank: 1,
    items: ['🧃 A Shuckle in your Box turns an Oran Berry into Berry Juice once a day. The next feed takes it first: it fills more than a garden berry and heals a little.'],
  },
  {
    version: '1.2.2',
    icon: '🌼',
    title: 'Garden visitors',
    rank: 1,
    items: [
      '🌼 Wild mons drop by the plots in flower, the kinds the season and the hour bring, and one a day may follow you out.',
      '🐦 Mind the Spearow: it has an eye on your berries.',
    ],
  },
  {
    version: '1.2.1',
    icon: '🌦️',
    title: 'A garden for every season',
    rank: 1,
    items: [
      "🌦️ The garden lives with the year: it blossoms in spring, gives more in autumn, slows in winter, and the rain waters it.",
      '🏡 Mom sends your garden a present as it grows; once full-grown it gets a working greenhouse, and your mon a bench out there.',
    ],
  },
  {
    version: '1.2.0',
    icon: '🧑‍🌾',
    title: 'Garden helpers',
    rank: 2,
    items: [
      '🌱 The garden grows in front of your house now: two plots at first, a plot more as you pick its berries, up to six. Each plot takes longer but gives more; a garden you already had starts with four.',
      '🧑‍🌾 Mons from your Box help out there: Water ones water it, Grass ones pick the seeds, Bug ones pollinate.',
    ],
  },
  {
    version: '1.1.6',
    icon: '🌙',
    title: 'Up late',
    rank: 1,
    items: ['🌙 Working late into the night? Mom and Professor Oak notice.'],
  },
  {
    version: '1.1.5',
    icon: '📚',
    title: "Professor Oak's lore quiz",
    rank: 1,
    items: ['📚 Once a week from Friday, and from Trainer Lv. 4, Professor Oak asks about the history of Pokémon, with a berry for the right answer.'],
  },
  {
    version: '1.1.4',
    icon: '🔵',
    title: "Professor Oak's old notes",
    rank: 1,
    items: ['🔵 Catch a Marill or a Raichu, and Professor Oak gets a little carried away.'],
  },
  {
    version: '1.1.3',
    icon: '📒',
    title: 'A binder from Mom',
    rank: 1,
    items: ['📒 Get a Kadabra, and Mom will have something for your bookcase.'],
  },
  {
    version: '1.1.2',
    icon: '📺',
    title: 'Off the air',
    rank: 1,
    items: [
      '📺 Catch a Porygon, and a gentle bit of Pokémon TV history follows: from Professor Oak, Lenny, Nurse Joy, and the TV in your room.',
      '🌙 The TV in your room stays on in the evening, till bedtime.',
    ],
  },
  {
    version: '1.1.1',
    icon: '🚚',
    title: 'An old truck',
    rank: 1,
    items: ['🚚 With the Thunder Badge won, an old truck stands by the pier at Vermilion Harbor. Lenny has heard something about it.'],
  },
  {
    version: '1.1.0',
    icon: '📓',
    title: 'Rumours to check',
    rank: 2,
    items: [
      '📓 Lenny the legend fan now brings rumours about the Pokémon world. His notebook opens from the Journal, or with /pokemon rumours.',
      'Look into each one: Lenny stamps it TRUE, MYTH, or UNSETTLED, and Professor Oak tells what really happened in the games and the anime.',
    ],
  },
  {
    version: '1.0.1',
    icon: '🔁',
    title: 'Clearer trades',
    rank: 1,
    items: [
      '🔁 A Trader says what they want and shows both mons, what you give and what you get, with one 🔁 Make the trade button.',
      "While you don't have the mon a Trader wants, it shows grey, with no button, and a Trader whose own mon you already have says so.",
    ],
  },
  {
    version: '1.0.0',
    icon: '🪶',
    title: 'Lighter on your computer',
    rank: 1,
    items: [
      '🪶 A session open alone checks the save less often and saves a little less, so the mod asks less of a busy computer. With several sessions open, everything is shared as fast as before.',
      "⚡ Claude's tool calls, turns, and commands never wait for the mod to save anything.",
      "🗂️ A tab behind the one on screen isn't checked or drawn again until you bring it to the front.",
    ],
    more: [
      {
        icon: '🛟',
        title: 'Steadier and tidier',
        rank: 1,
        items: [
          '🛟 If the Pokémon tab ever fails to draw, your mon goes back to the band above the prompt instead of vanishing, and the tab tries again a moment later.',
          "🧹 Turning debug off clears the probe's samples from the save.",
          '🗄️ Of the backups kept before each new version, the newest 10 stay and the older ones are removed. The daily and recent backups are kept as before.',
        ],
      },
    ],
  },
  {
    version: '0.99.3',
    icon: '📖',
    title: 'The Unown keep a secret',
    rank: 1,
    items: [
      "📖 The researchers' notebook keeps its Unown dictionary hidden till your first word in the sky, and never tells how many words there are.",
    ],
  },
  {
    version: '0.99.2',
    icon: '📌',
    title: 'The Pokédex remembers',
    rank: 1,
    items: [
      '📌 A Pokédex entry tells when Professor Oak last studied that kind in his Lab, and what he wrote.',
      '✨ A kind caught shiny has a ✨ by its number, and its entry lets you pick its usual colors or its shiny ones.',
    ],
    more: [
      {
        icon: '🍼',
        title: 'Babies in Johto',
        rank: 1,
        items: [
          '🥚 Once you set off for Johto, Eggs may hold babies, and Professor Elm calls to tell you.',
          '🍼 The first to hatch gets a line of its own in the Journal.',
        ],
      },
    ],
  },
  {
    version: '0.99.1',
    icon: '🥚',
    title: 'Babies wait for Johto',
    rank: 1,
    items: [
      "🥚 Gen 2's babies hatch only once you've set off for Johto, so Eggs keep Johto's secrets till then. In Cozy mode they wait till Johto opens there.",
    ],
  },
  {
    version: '0.99.0',
    icon: '🔍',
    title: 'A closer look at the Lab',
    rank: 1,
    items: [
      "🔍 Rest the pointer on anything in Professor Oak's Lab for a closer look: the photos on his corkboard, his desk and shelves, the tanks, the telescope, and Oak himself.",
    ],
    more: [
      {
        icon: '🆕',
        title: 'New kinds marked',
        rank: 1,
        items: [
          "🆕 Professor Oak's word of what Auto catch caught while you were away marks the kinds new to your Pokédex.",
        ],
      },
    ],
  },
  {
    version: '0.98.4',
    icon: '🧩',
    title: 'The ancient mosaic',
    rank: 1,
    items: [
      "🧩 The dig's ancient floor hides a mosaic, uncovered a piece at a time as finds come up. 🧩 Ancient mosaic under the dig shows how far it's come.",
    ],
    more: [
      {
        icon: '🌙',
        title: 'Nights at the Ruins',
        rank: 1,
        items: [
          '🌙 On a night of the full moon, the sky over the Ruins changes. Look up.',
          '💤 Late at night, the words in the sky get sleepy.',
        ],
      },
    ],
  },
  {
    version: '0.98.3',
    icon: '📓',
    title: "The researchers' notebook",
    rank: 1,
    items: [
      '📓 The researchers at the Ruins of Alph keep a notebook under the dig: each Monday an entry on the week gone by, what was dug up and caught, and one of their theories. Older entries ▸ pages back through a year.',
    ],
    more: [
      {
        icon: '🌌',
        title: 'Words in the sky',
        rank: 1,
        items: [
          '🌌 Now and then the Unown over the Ruins line up into a word in the sky, spelled with letters you caught. Some words keep to their own days, and once ever, something more.',
          'Unown C, G, S, Z and ? show over the Ruins at full size, no longer halved.',
        ],
      },
    ],
  },
  {
    version: '0.98.2',
    icon: '🕳️',
    title: 'The inner chamber',
    rank: 2,
    items: [
      '🕳️ All 26 Unown letters open something at the Ruins of Alph.',
      "! and ? join the Unown Report, two more letters to find. What waits behind them, you'll see there.",
      '✨ Now and then the radio signal glitters.',
      'Cozy mode keeps the Ruins aside: there ! and ? come as wild Unown once all 26 letters are in.',
    ],
  },
  {
    version: '0.98.1',
    icon: '⛏️',
    title: 'The dig at the Ruins of Alph',
    rank: 2,
    items: [
      '⛏️ A dig site opens at the Ruins of Alph: your work digs it, and every few days something turns up, mostly stones and Rare Candy, now and then something rarer.',
      'Ground and Rock mons from your Box help at the dig, taking turns as they tire; the Ruins tab or /pokemon dig picks one by hand.',
      '🟫 The pit goes deeper as finds come up, and the deeper layers hold rarer things.',
      "🚪 The chambers' buttons in the Ruins tab stand in frames, the one picked in gold.",
      'Cozy mode sets the Ruins of Alph aside; what they gave you stays yours.',
    ],
    more: [
      {
        icon: '🏺',
        title: 'Finds on show',
        rank: 1,
        items: [
          "📒 The diggers' register lists your Ground and Rock kinds with their gifts and ranks; /pokemon dig list tells it too.",
          '🏺 The ornaments dug up fill a gallery of their own under the dig.',
        ],
      },
    ],
  },
  {
    version: '0.98.0',
    icon: '🗿',
    title: 'The Ruins of Alph',
    rank: 2,
    items: [
      "🗿 Professor Elm's tab becomes the Ruins of Alph, open from your first Unown letter: the Research Center, the dig site, and your letters floating over the grass.",
      'Four chambers stay dark till their panels wake. Each wall bears a word in Unown, and a wall you can read hides something.',
      'The 🗿 Ruins button shows (!) while a riddle or a puzzle waits.',
    ],
  },
  {
    version: '0.97.5',
    icon: '🔄',
    title: 'Sturdier updates',
    rank: 1,
    items: [
      "🔄 A failed look for a new version is tried again an hour on, and Professor Oak's word of an update always names the newest.",
      "🛡️ Safer, clearer updates: an install for a project stays with it, Update pressed twice runs once, a failure gives Claude Code's own reason, and on Windows only the Claude Code your system knows runs.",
    ],
  },
  {
    version: '0.97.4',
    icon: '🥚',
    title: "Elm's other starters",
    rank: 1,
    items: [
      '🥚 Professor Elm sends his other two starters as Eggs as your Johto journey goes on, so all three can be yours.',
      'In Cozy mode the last Unown panel wakes once every other letter is caught.',
    ],
    more: [
      {
        icon: '🛠️',
        title: 'Steadier everywhere',
        rank: 1,
        items: [
          "A trainer's battle suggests a mon of your Party to switch in, and the pane fits the Party in less room.",
          'Over twenty rare slips fixed across the mod.',
        ],
      },
    ],
  },
  {
    version: '0.97.3',
    icon: '🧹',
    title: 'Tidier inside',
    rank: 1,
    items: [
      "Tidier under the hood: the mod's parts were sorted so each loads on its own, whichever loads first. Nothing in play changes.",
    ],
  },
  {
    version: '0.97.2',
    icon: '🔧',
    title: 'Steadier questions',
    rank: 1,
    items: [
      "🔧 A question asked before something is done for good goes after five minutes or with its tab, and a double click can't answer it.",
      'A nickname, a release, a send-off or a trade no longer slips when another session changed things meanwhile.',
    ],
  },
  {
    version: '0.97.1',
    icon: '🔎',
    title: 'Clearer in every tab',
    rank: 1,
    items: [
      '🔎 The Gyms, the Lab, the Box, the Party and the Journal lay things out more plainly, and dates, counts, help texts and the Polish read smoother.',
      "Buttons do what they say: Professor Oak's open what his words name, desktop replies name the button to press, and what's done for good asks first, with Cancel beside Yes.",
      "Professor Elm's riddles and puzzles come one at a time, with a warning before the last try.",
    ],
    more: [
      {
        icon: '🪶',
        title: 'Lighter on the app',
        rank: 1,
        items: [
          '🪶 The Ranch and the tabs with pictures send up to a third less with each frame, each made once, not twice.',
        ],
      },
      {
        icon: '🛠️',
        title: 'Many small fixes',
        rank: 1,
        items: [
          '🛠️ An evolution cut short plays once your mon is back on its feet, two sessions saving at once lose nothing, and dates follow your time zone.',
        ],
      },
    ],
  },
  {
    version: '0.97.0',
    icon: '🪶',
    title: 'Lighter on the app',
    rank: 1,
    items: [
      'Lighter on the app: every picture is about a tenth shorter, so each frame of the scene, the Ranch, and the tabs sends less.',
      "A busy turn saves the day's counts once a minute instead of every ten seconds.",
      'With debug on, the probe also shows which button failed and why, the longest pause, and how long the save takes to read and write.',
    ],
  },
  {
    version: '0.96.6',
    icon: '📻',
    title: "Professor Elm's line",
    rank: 1,
    items: [
      "📻 Once you're in Johto with an Unown letter caught, Professor Elm calls once a week with a riddle spelled in Unown. 🗿 I'll help opens his tab.",
      'A strange radio signal crackles now and then: tune in with 📻 under the scene or /pokemon radio.',
      "Some weeks he calls about a panel's puzzle instead. Each one solved brings a letter you still need. Cozy mode skips his calls.",
      "📰 What's new frames a headline under each update that brought something big.",
    ],
  },
  {
    version: '0.96.5',
    icon: '🗿',
    title: 'Unown letters',
    rank: 2,
    items: [
      '🗿 Unown come in 26 letters: each one met at the Ruins of Alph adds its letter to the Unown Report under its Pokédex entry. Click a letter to put it on your Unown.',
      'Only A shows at first. The four panels at the Ruins open the rest, each with a riddle of its own.',
      'All 26 bring a reward worth the hunt. Cozy mode has them too.',
    ],
  },
  {
    version: '0.96.4',
    icon: '🍃',
    title: 'Celebi',
    rank: 2,
    items: [
      "🍃 Once you're Johto's Champion, Kurt calls about a strange Poké Ball. What it holds, you'll find out.",
      'Some sessions note their topic in a few words for a later memory; Settings can turn it off.',
      'In Cozy mode it opens on its own, in time.',
    ],
    more: [
      {
        icon: '⚡',
        title: "Johto's legends",
        rank: 2,
        items: [
          '⚡ Legendary Pokémon roam Johto and wait at its famous places, and the Legend Radar helps you find them.',
        ],
      },
      {
        icon: '🚀',
        title: 'Old rivals',
        rank: 1,
        items: [
          '🚀 Team Rocket returns, and a red-haired boy waits for you along the way, stronger each time.',
        ],
      },
      {
        icon: '🗺️',
        title: 'All of Johto',
        rank: 1,
        items: [
          "🗺️ All 100 of Johto's mons can be caught, and the Johto tab lists what's left to do in Kanto.",
        ],
      },
    ],
  },
  {
    version: '0.96.3',
    icon: '🔭',
    title: 'Johto in front of you',
    rank: 1,
    items: [
      "🔭 Once you're Champion, a ship appears at sea atop the Gyms tab, and the Johto tab shows what waits there. You choose when to set off.",
    ],
    more: [
      {
        icon: '🧭',
        title: 'Little helps',
        rank: 1,
        items: [
          '🧭 Professor Oak offers Auto catch after two wild mons get away, points you to the Buttons section once the pane is busy, and lists what Auto catch caught while you were away.',
          "What's new shows your whole series under its gold line.",
        ],
      },
    ],
  },
  {
    version: '0.96.2',
    icon: '🏅',
    title: "Johto's gyms and League",
    rank: 1,
    items: [
      "🏅 Johto's eight gyms wait past Kanto's League, the way to them as in Gold and Silver, their badges with a row of their own on your Trainer Card.",
      'With all eight comes the Johto League, and after it a mountain with someone waiting at the top.',
      'The Gyms tab switches between Johto and Kanto, and both take rematches. Cozy mode sets them aside.',
    ],
  },
  {
    version: '0.96.1',
    icon: '🌄',
    title: 'The Johto region',
    rank: 1,
    items: [
      '🌄 As Champion with the S.S. Aqua Ticket, set off for Johto from the Gyms tab or with /pokemon johto go: 26 new places, a new professor, and three new starters to choose from.',
      "Gold and Silver's type chart starts as you set off, and the map, the Pokédex and Fast Travel cover both regions.",
      'In Cozy mode Professor Elm sends you a starter after 60 days.',
    ],
  },
  {
    version: '0.96.0',
    icon: '⛵',
    title: 'A new adventure: Johto',
    rank: 3,
    items: [
      '⛵ Gen 2 arrives: new evolutions by stone and by trading with a held item, the Dark and Steel types, and every gen 2 mon ready in the mod.',
      'In Cozy mode they come after 60 days of your journey.',
    ],
  },
  {
    version: '0.95.5',
    icon: '🎁',
    title: "Mom's boxes",
    rank: 1,
    items: [
      '🎁 The Mystery boxes Mom keeps for you till your Bag opens sit wrapped by your bed, and the Friends tab counts them.',
    ],
  },
  {
    version: '0.95.4',
    icon: '👋',
    title: 'Friends made easier',
    rank: 1,
    items: [
      '👋 The Friends tab takes anything a friend sends you in one field: a code, a Mystery box, a thank-you, or a cheer.',
    ],
  },
  {
    version: '0.95.3',
    icon: '☕',
    title: 'Smoother everyday play',
    rank: 1,
    items: [
      "☕ Pick your Card partner from the Box, Nuzlocke asks before it takes a fainted mon, What's new can list every update, and the mod reads the save less often with no other session open.",
    ],
  },
  {
    version: '0.95.2',
    icon: '🚲',
    title: 'Your room keeps your journey',
    rank: 1,
    items: [
      '🚲 Your room fills with your journey: the key items you earn find a place in it, the weather shows in the window, and the 📷 saves a photo of it.',
    ],
  },
  {
    version: '0.95.1',
    icon: '📺',
    title: 'Your room comes alive',
    rank: 1,
    items: [
      "📺 Your room comes alive: the TV has its shows, your mon wanders about, Mom drops by with cookies, and the calendar's days decorate it.",
      'Paused buttons are said so on the band too, while the desktop app is too busy to draw them.',
    ],
  },
  {
    version: '0.95.0',
    icon: '🏠',
    title: 'Your room',
    rank: 2,
    items: [
      "🏠 Your room in Pallet Town, the 🏠 at the pane's foot: you, your mon, and Mom at home, and decorations that come by themselves as you play. Click what's in it for a closer look.",
      'Your trophies move in from the Lab, and walls and floors to pick from come along the journey.',
      'The first time a mon of your party comes out for a subagent, Professor Oak tells you how it goes.',
    ],
  },
  {
    version: '0.94.2',
    icon: '❓',
    title: "Professor Oak's type quiz",
    rank: 1,
    items: [
      "❓ Once a week, Professor Oak's type quiz: which type is super effective, a berry for the right answer.",
    ],
    more: [
      {
        icon: '🧪',
        title: 'A Lab to look into',
        rank: 1,
        items: [
          "🧪 Professor Oak's Lab becomes a room you look into, Oak at work in it, visitors dropping by, and your research filling it.",
        ],
      },
      {
        icon: '🛠️',
        title: 'Steadier everywhere',
        rank: 1,
        items: [
          '🛠️ A big look over the whole mod fixed battles, evolutions, restores, quizzes and birthdays, and sessions start faster.',
          'After each pass of the whole map, rarer forms turn up in the wild now and then.',
        ],
      },
    ],
  },
  {
    version: '0.94.1',
    icon: '🧫',
    title: 'The Lab gets to work',
    rank: 1,
    items: [
      "🧫 Professor Oak's Lab gets to work: an assignment a day, what to catch next, and as your level grows, a day of study for a spare mon and an incubator for a second Egg.",
    ],
  },
  {
    version: '0.94.0',
    icon: '🧪',
    title: "Professor Oak's Lab",
    rank: 2,
    items: [
      "🧪 Professor Oak's Lab, a tab from Trainer Lv. 4 under the 🧪 at the pane's foot: his tip of the day, his rating of your Pokédex, the research desk, and all his notes. Cozy mode sets it aside.",
    ],
    more: [
      {
        icon: '🔘',
        title: 'Your buttons, your way',
        rank: 1,
        items: [
          "🔘 Settings has a Buttons section: put each of the pane's buttons on the top row or in the corner, reorder them, or turn some off.",
          'Fixes for research, calls, and birthdays.',
        ],
      },
    ],
  },
  {
    version: '0.93.0',
    icon: '📞',
    title: 'The phone',
    rank: 2,
    items: [
      "📞 A phone at the pane's foot, from Trainer Lv. 3: Professor Oak has a tip that fits your day, and Mom asks how you are and sends a parcel now and then.",
      'The people you meet give you their numbers along the way, and each has a few things of their own to say. Cozy mode keeps Mom and Oak alone.',
      "Now and then a call goes somewhere you didn't expect.",
    ],
  },
  {
    version: '0.92.0',
    icon: '🔬',
    title: 'Research',
    rank: 2,
    items: [
      '🔬 From Trainer Lv. 4, research tasks in the Pokédex, as in Legends: Arceus: each kind counts what you do with it, and enough points make it researched, a ★ in the Pokédex.',
      "Research brings rewards, ranks with perks and outfits of their own, and Professor Oak's word at milestones. Cozy mode leaves it out, though it counts quietly.",
      'A kind opened in the Pokédex shows its research and reveals more as it grows; /pokemon research tells it too.',
    ],
    more: [
      {
        icon: '⚡',
        title: 'Signature moves',
        rank: 1,
        items: [
          "⚡ The Trainer Card's partner shows off its signature move, like Pikachu's Thunderbolt.",
        ],
      },
    ],
  },
  {
    version: '0.91.4',
    icon: '🟣',
    title: 'Ditto on the Ranch',
    rank: 1,
    items: [
      '🟣 On the Ranch Ditto now and then turns into your trainer, the wind blows across the meadow, and the moon shines on the pond at night.',
      "Settings' Updates section has a 📰 What's new button.",
    ],
  },
  {
    version: '0.91.3',
    icon: '🔥',
    title: 'The Ranch by night',
    rank: 1,
    items: [
      "🔥 Night on the Ranch has its own sights, your trainer drops by now and then, and the calendar's events dress the meadow.",
    ],
  },
  {
    version: '0.91.2',
    icon: '🌻',
    title: 'Life on the Ranch',
    rank: 1,
    items: [
      "🌻 The Ranch's mons have ways of their own: favorites with habits from the games, games by the campfire, and little reactions to each other and the weather. Watch and see.",
      'Mons that spend a while side by side become friends, and each takes on a chore by its type that helps the Ranch.',
      "Wild mons drop by now and then, and the scene's weather falls over the meadow too.",
    ],
  },
  {
    version: '0.91.1',
    icon: '🛠️',
    title: 'After an update',
    rank: 1,
    items: [
      '🛠️ After an update Professor Oak tells how it went, or why it failed and what mends it, and Windows finds Claude Code in more places.',
    ],
    more: [
      {
        icon: '🌳',
        title: 'Room to grow',
        rank: 1,
        items: [
          "🌳 The Ranch's biomes grow over each other where they meet, and 🧺 Extras can share out their sizes by hand.",
        ],
      },
    ],
  },
  {
    version: '0.91.0',
    icon: '🏡',
    title: 'The Ranch',
    rank: 2,
    items: [
      "🏡 The Box has a Ranch, open from 20 species caught: a meadow where a few of your box's mons live, taking turns, growing fonder of you as you watch, pet, and feed them.",
      "The Ranch levels up as it's kept, its land grows with your Pokédex, and its 🧺 Extras put away or bring back what it earned.",
    ],
    more: [
      {
        icon: '✨',
        title: 'Shinies and trails',
        rank: 1,
        items: [
          '✨ Shiny mons of your Party walk the scene in their shiny colors, and mighty ones leave a trail of their types.',
        ],
      },
      {
        icon: '🛠️',
        title: 'Many small fixes',
        rank: 1,
        items: [
          '🛠️ Streak rewards, small toasts, backups over an idle night, and double clicks in Settings behave better.',
        ],
      },
    ],
  },
  {
    version: '0.90.0',
    icon: '🎓',
    title: 'As in FireRed',
    rank: 1,
    items: [
      "🎓 As in FireRed, some gym leaders wait on more than a strong mon: a shut door, a riddle of why, and Professor Oak's hint of where to look.",
      'Along the way, a few familiar faces hand over what the way ahead needs.',
    ],
    more: [
      {
        icon: '🌱',
        title: 'A gentler start',
        rank: 1,
        items: [
          '🌱 A gentler start for a new trainer, more reactions when you pet your mon, and the Pokédex drawn by habitat.',
        ],
      },
    ],
  },
  {
    version: '0.89.6',
    icon: '🔗',
    title: 'Shiny chains',
    rank: 1,
    items: [
      '🔗 Shiny chains: catch one species again and again and it comes more often, its shinies too, the chain counted on the Today strip.',
      'A wild mon worth the catch stays longer before it leaves.',
    ],
    more: [
      {
        icon: '🧭',
        title: 'Little helps',
        rank: 1,
        items: [
          '🧭 The Pokédex sorts by habitat as FireRed does, a battle shows your Party to switch in, and Settings can check for an update now.',
          'No two legends come close together, and Psychic mons teleport about the scene.',
        ],
      },
      {
        icon: '💻',
        title: "Programmers' Day",
        rank: 1,
        items: [
          "💻 A new event, Programmers' Day, on the year's 256th day, with a present of its own. And after the Hall of Fame, a surprise from the west.",
        ],
      },
    ],
  },
  {
    version: '0.89.5',
    icon: '⏱️',
    title: 'Effort in Work rhythm',
    rank: 1,
    items: [
      "Beside the model you work with most, the Trainer Card's Work rhythm names the effort its turns asked, the most used first, like high 98% · xhigh 2%, counted from now on.",
      "A new version waiting to be installed marks Settings with (!), and the folded ⋯ in the pane's corner too, as Professor Oak would tell of it, and its Update button stands out in gold with a ✨, in Settings and in his news alike.",
      'Work rhythm no longer says how long a day of work runs from its first turn to its last.',
    ],
  },
  {
    version: '0.89.4',
    icon: '♻️',
    title: 'Updates try again',
    rank: 1,
    items: [
      "An update Windows held up for a moment, as an antivirus scanning the marketplace's folder does, tries once more by itself a few seconds on, and says so if that too was held.",
    ],
  },
  {
    version: '0.89.3',
    icon: '❗',
    title: 'Why an update failed',
    rank: 1,
    items: [
      "❗ An update that can't be installed says why and what you can do, and Settings says when the day's look failed.",
    ],
  },
  {
    version: '0.89.1',
    icon: '📘',
    title: 'Install from GitHub',
    rank: 1,
    items: [
      'The README shows how to install the mod from GitHub, the way that brings each new version: Professor Oak tells of it, and its button installs it.',
    ],
  },
  {
    version: '0.89.0',
    icon: '🔔',
    title: 'Updates once a day',
    rank: 1,
    items: [
      '🔔 Installed from a marketplace, the mod looks once a day for a newer version, Professor Oak tells you of it with a button to install it, and Settings has an Updates section.',
      "What's new marks the version you had before an update with a gold line, so all that came since stands above it; /pokemon news all marks it too.",
    ],
  },
  {
    version: '0.88.0',
    icon: '📈',
    title: 'Work rhythm',
    rank: 1,
    items: [
      '📈 The Trainer Card has a Work rhythm section: your months, hours, and days of work, the tools and tokens, and when you reached each level. Each month is summed up in the Journal.',
      'A Bonds fold lists the mons you have worked beside the longest.',
    ],
    more: [
      {
        icon: '💭',
        title: 'Remembered',
        rank: 1,
        items: [
          '💭 Back after a few days away, your mon greets you, and now and then someone from long ago remembers you too.',
          'Your Pokédex says where you first met a kind, for the kinds met from here on.',
        ],
      },
    ],
  },
  {
    version: '0.87.1',
    icon: '🗼',
    title: 'The Battle Tower remembers',
    rank: 1,
    items: [
      'A Battle Tower run keeps the trainer it has lined up for you next, even if you win a badge in the middle of the run.',
      "A gym opening, its TMs, and Professor Oak's word on your Pokédex are each told on their own, so one that can't be told never keeps the others from you.",
    ],
  },
  {
    version: '0.87.0',
    icon: '🚀',
    title: "Team Rocket's last plot",
    rank: 2,
    items: [
      "🚀 Once you're Champion, Team Rocket returns for one last plot across Kanto.",
      'Your rival Blue drops by once a week with a letter, kept in the Journal.',
      'The Trainer Card has a trophy case, and a battle cut short by a restart goes on.',
    ],
    more: [
      {
        icon: '🎉',
        title: 'Little surprises',
        rank: 1,
        items: [
          "🎉 Professor Oak's weekly Who's that Pokémon?, your journey's anniversary, special days, and a few visitors with stories of their own.",
          'The mons of your team with a trick of their own drop by the scene to show it.',
          'Settings show every on and off as a choice, and say what each setting does.',
        ],
      },
    ],
  },
  {
    version: '0.86.1',
    icon: '⏳',
    title: 'Lighter and safer',
    rank: 1,
    items: [
      "⏳ When the app is too busy to draw the mod's buttons, a ⏳ line says they're paused, and they come back sooner.",
      'Lighter on the app, and safer with files and git.',
    ],
  },
  {
    version: '0.86.0',
    icon: '📡',
    title: 'The Legend Radar',
    rank: 1,
    items: [
      "📡 The Legend Radar comes with the first legend you meet and tells more as you learn more, and Professor Oak tells you the day before the journey reaches a legend's place.",
      "A legend's coming shakes the scene, and the Trainer Card has a Legends section.",
    ],
    more: [
      {
        icon: '⭐',
        title: 'Trainer levels to 20',
        rank: 1,
        items: [
          '⭐ Trainer levels go on to 20, each bringing a look, and a weekend off never breaks your work streak.',
          "Clearer tabs: a bar to the next level, Oak's news all at once, and the Box counting mons that can evolve.",
        ],
      },
    ],
  },
  {
    version: '0.85.0',
    icon: '⚔️',
    title: 'Rematches and the Battle Tower',
    rank: 1,
    items: [
      "⚔️ Trainer Lv. 10's Challenge brings rematches with the leaders you've beaten, once a day, and the Battle Tower's run of battles, each a level stronger. Both wait in the Gyms tab.",
    ],
    more: [
      {
        icon: '🎗️',
        title: 'Ribbons and the diploma',
        rank: 1,
        items: [
          '🎗️ The Trainer Card lists every achievement and ribbon with how far along it is, and new ribbons come for your work with Claude.',
          'Catch all 151 and Professor Oak hands you his diploma.',
        ],
      },
      {
        icon: '🌕',
        title: 'The moon and the map',
        rank: 1,
        items: [
          "🌕 The night sky shows the moon's real phase, and the map keeps places you haven't worked at under fog.",
        ],
      },
    ],
  },
  {
    version: '0.84.3',
    icon: '🔄',
    title: 'Sessions in sync',
    rank: 1,
    items: [
      '🔄 What one session changes reaches the others within seconds, and an evolution never loses the mon as sessions sync.',
      'Many smaller fixes.',
    ],
  },
  {
    version: '0.84.2',
    icon: '🪟',
    title: 'Other sessions in the Today strip',
    rank: 1,
    items: [
      '🪟 With more than one session open, the Today strip says what another has worth a look.',
    ],
  },
  {
    version: '0.84.1',
    icon: '🎤',
    title: "Team Rocket's motto",
    rank: 1,
    items: [
      '🎤 Jessie and James say their motto before they battle.',
      "A trainer's battle never stalls when your mon was away, and the Polish words are fixed.",
    ],
  },
  {
    version: '0.84.0',
    icon: '🎮',
    title: 'Three ways to play',
    rank: 1,
    items: [
      '🎮 The three ways to play part ways: Trainer opens features with your level, Free can open them all at once, and Cozy is as idle as it gets.',
      'In Free and Cozy mode any of the 151 can be your partner, and the welcome fits each way to play.',
    ],
  },
  {
    version: '0.83.0',
    icon: '⌨️',
    title: 'Full play in the terminal',
    rank: 1,
    items: [
      '⌨️ The terminal is a full way to play: Professor Oak speaks in toasts, your trainer gets a look, and new commands show your day and the news.',
      'The desktop band shows more and fits better.',
    ],
  },
  {
    version: '0.82.0',
    icon: '🫐',
    title: 'Your trainer lends a hand',
    rank: 1,
    items: [
      '🫐 Your trainer now and then lends a hand: a berry, a fishing rod, and a few holiday treats.',
      'Buddies play more games together, and your mon shows off its types standing idle.',
      'An Egg that comes while you carry one waits its turn.',
    ],
  },
  {
    version: '0.81.0',
    icon: '🍩',
    title: 'Polish holidays',
    rank: 1,
    items: [
      "🍩 Three Polish holidays, in either language: Fat Thursday, Dyngus Day, and Children's Day, each with its own treat.",
      'Your trainer rides, shelters from the rain, and celebrates with you.',
      "Safer saves, and a new save starts in your system's language.",
    ],
  },
  {
    version: '0.80.0',
    icon: '🇵🇱',
    title: 'In Polish',
    rank: 2,
    items: [
      "🇵🇱 PokéClaude Mod speaks Polish: pick Polski in Settings or with /pokemon language pl. The Polish follows the anime's Polish dub.",
      "Buddies play the games of their types, and your trainer cheers from your side in a trainer's battle.",
    ],
  },
  {
    version: '0.79.0',
    icon: '📜',
    title: "Professor Oak's weekly call",
    rank: 1,
    items: [
      "📜 Professor Oak calls early each week with your catches and a hint of what's still missing, rates your Pokédex as it grows, and keeps all he tells as notes.",
    ],
  },
  {
    version: '0.78.1',
    icon: '🌀',
    title: 'Evolution waits for you',
    rank: 1,
    items: [
      'A new save waits for you to evolve your mon: /pokemon evolve or the ✨ button, so you see it happen. /pokemon autoevolve has it evolve on its own, as before.',
      'The map of Kanto has a legend under it: what its dots and rings mean, from the mons caught at a place to someone waiting there.',
    ],
  },
  {
    version: '0.78.0',
    icon: '🧢',
    title: 'Make your trainer',
    rank: 2,
    items: [
      '🧢 Make your trainer part by part, in the welcome and any time in the Your Trainer tab, and keep your favorite looks as presets.',
      "Your trainer walks over to your mon for life's moments, and more of your look comes along the way.",
    ],
    more: [
      {
        icon: '💾',
        title: 'Your save, kept',
        rank: 1,
        items: [
          "💾 Settings' Save section backs up now and brings a backup back, and each new version keeps the save as it was before it.",
          'Trainer levels come at a calmer pace, and fixes from a full check of the mod.',
        ],
      },
    ],
  },
  {
    version: '0.77.0',
    icon: '🧓',
    title: 'Professor Oak tells',
    rank: 1,
    items: [
      "🧓 Professor Oak under the scene tells what you've won as it comes, with a button to its tab, and explains each new happening once.",
      "A task's reward waits for you to take it, and Fast Travel opens when a place holds something for you.",
    ],
  },
  {
    version: '0.76.0',
    icon: '📖',
    title: 'The story on the road',
    rank: 1,
    items: [
      '📖 The story and the errands come on Fast Travel trips too, and the story gives its key items.',
      'A restless spirit waits at the Pokémon Tower.',
    ],
    more: [
      {
        icon: '🔁',
        title: 'Trades of Red and Blue',
        rank: 1,
        items: [
          '🔁 Traders across Kanto swap their mons for yours, as in Red and Blue, and the starters come as gifts, as in Yellow.',
          "The Trainer Card's Journey shows your badges, the story, Kanto, and the Pokédex as bars.",
        ],
      },
    ],
  },
  {
    version: '0.75.0',
    icon: '🐾',
    title: 'Buddies keep company',
    rank: 1,
    items: [
      '🐾 Buddies keep your mon company: they visit, play games of their types, share berries, and cheer its big moments.',
      'A buddy and your mon grow a bond with every game, and a strong bond brings something special.',
    ],
    more: [
      {
        icon: '🎂',
        title: 'Anniversaries and favorites',
        rank: 1,
        items: [
          '🎂 A year after you met a mon, a buddy brings a cake; each kind has a favorite berry, and a fond mon learns tricks.',
          "Moves come with levels, and the mon's size on the desktop can be set.",
        ],
      },
    ],
  },
  {
    version: '0.74.0',
    icon: '🤝',
    title: 'Friends',
    rank: 2,
    items: [
      "🤝 Friends: share codes, and a friend's partner drops by your scene once a day, leaving a gift.",
      'The 💌 Friends tab: your code, your friends, Mystery Gift, thanks and cheers, and bonds that grow to Best Friends.',
    ],
    more: [
      {
        icon: '🖼️',
        title: 'Your card as a picture',
        rank: 1,
        items: [
          '🖼️ Your Trainer Card saves as a picture, /pokemon check looks your save over, and several open sessions show as a 🔗.',
        ],
      },
    ],
  },
  {
    version: '0.73.0',
    icon: '⛏️',
    title: 'Pickup on show',
    rank: 1,
    items: [
      '⛏️ Pickup shows: a mound of earth comes up beside your mon, and what it found rises out of it.',
      'Any party mon of Lv. 30 or more can be a ☆ Buddy, walking beside your mon.',
      "The map shows a place's card at a click, and Focus keeps the pane quiet.",
    ],
  },
  {
    version: '0.72.1',
    icon: '🔧',
    title: 'Fixes',
    rank: 1,
    items: [
      '🔧 Fixes for feeds, battles, Snorlax, trades in Trainer XP, fishing across sessions, and tabs showing changes at once.',
    ],
  },
  {
    version: '0.72.0',
    icon: '✈️',
    title: 'Fast Travel',
    rank: 1,
    items: [
      "✈️ Fast Travel, once you've worked a day at every place of Kanto: one trip a day to a place's wild mons and fishing, from the map or /pokemon travel.",
      'The Pokédex lists each type with its Type Medal.',
    ],
  },
  {
    version: '0.71.0',
    icon: '👥',
    title: 'The Party tab',
    rank: 1,
    items: [
      '👥 The Party tab: the mon on show, your party, and your buddies, with their HP, healing, the Pokémon Center, and how far each is from evolving.',
      'A Trainer Card tab, a 📷 for a photo of the scene, and two new achievements.',
    ],
  },
  {
    version: '0.70.0',
    icon: '📅',
    title: 'The Today strip',
    rank: 1,
    items: [
      "📅 The Today strip at the top of the Pokémon tab: today's place, quests, streak, focus, and errand in one line.",
      'Focus for 30, 60, or 120 minutes keeps everything but your work away, and toasts can be kept to the important ones.',
    ],
    more: [
      {
        icon: '🖼️',
        title: 'A roomier pane',
        rank: 1,
        items: [
          '🖼️ The scene widens with the pane, gym leaders and rivals get a big row of their own, and big buttons stand in frames.',
          "Settings can be searched, and colors follow the app's theme.",
        ],
      },
    ],
  },
  {
    version: '0.69.0',
    icon: '🥊',
    title: 'Your rival Blue',
    rank: 2,
    items: [
      '🥊 Your rival Blue waits at stops on the way to the Indigo Plateau, his starter the one that beats yours.',
      'Team Rocket schemes across Kanto, and Jessie, James, and Meowth turn up now and then.',
    ],
    more: [
      {
        icon: '🌿',
        title: 'Wild mons grow with you',
        rank: 1,
        items: [
          "🌿 Wild mons are met near your Trainer level, and your buddies' rows show today's place.",
        ],
      },
    ],
  },
  {
    version: '0.68.0',
    icon: '📋',
    title: 'Errands',
    rank: 1,
    items: [
      "📋 Errands: people met on their place's day ask for a hand, the task moving on with your work.",
      'Some of them dig for fossils with you, and some have a mon to give.',
    ],
  },
  {
    version: '0.67.0',
    icon: '😴',
    title: 'Snorlax, ghosts and rods',
    rank: 1,
    items: [
      "😴 Something big naps across the road, and the Pokémon Tower's ghosts can't be told apart without the right item.",
      '🎣 Fishing rods come with your progress, each biting better than the last.',
      'Key items come as you go, and the Box filters by type.',
    ],
  },
  {
    version: '0.66.0',
    icon: '⚡',
    title: 'Legends at their places',
    rank: 1,
    items: [
      '⚡ Legends wait at their places in Kanto, now and then among the wild mons until caught.',
      "Pickup finds a place's item, fishing casts a line on long tool calls, and each place has a mood.",
      'The garden grows slower, and the Trainer Card is shorter.',
    ],
  },
  {
    version: '0.65.0',
    icon: '🗺️',
    title: 'Routes',
    rank: 2,
    items: [
      '🗺️ Routes: each day of work takes you to the next place of Kanto, its scenery behind your mon and its own wild mons. /pokemon map lists them.',
      'Ribbons for hours worked together, the Shiny Charm, and a release bin that brings a mon back within a week.',
    ],
  },
  {
    version: '0.64.1',
    icon: '🛡️',
    title: 'Safer trades',
    rank: 1,
    items: [
      '🛡️ Trades are safer: any name makes a readable code, a code is checked before the mon leaves, and a double click sends one.',
      'Fixes for runaways, gyms, sessions, and Cozy mode.',
    ],
  },
  {
    version: '0.64.0',
    icon: '📔',
    title: "A mon's diary",
    rank: 1,
    items: [
      "A mon's diary: its card in the Box tab tells when you met and how long you have worked together, in hours, days, and turns, counted from the turns it is on show or a buddy for. A mon you had before tells its date from the Pokédex, and its time from now on.",
    ],
  },
  {
    version: '0.63.1',
    icon: '🥚',
    title: "The Egg's own row",
    rank: 1,
    items: [
      "On the desktop the mon's pane always gives the Egg and a present a row of their own under the mon and its buddies, where it used to squeeze them into the scene though there was room.",
    ],
  },
  {
    version: '0.63.0',
    icon: '📨',
    title: 'Trades',
    rank: 1,
    items: [
      '📨 Trades: send a mon of your box to a friend as a code, or bring one in. Some evolve as they arrive, as in the games.',
      'The journal counts your badges, and Cozy mode sets trades aside.',
    ],
  },
  {
    version: '0.62.1',
    icon: '🧸',
    title: 'Cozy mode sets more aside',
    rank: 1,
    items: [
      'Cozy mode sets the gyms, the Indigo Plateau, and the berry garden aside too, so as little as can happens around your work. Your badges, your Hall of Fame, and your plots wait in the other modes as they were.',
      'The Pokédex leaves out the Type Medal nearest its next tier, which the Trainer Card still counts.',
    ],
  },
  {
    version: '0.62.0',
    icon: '🏆',
    title: 'The Indigo Plateau',
    rank: 2,
    items: [
      '🏆 The Indigo Plateau: with all eight badges and a ready team, the Elite Four and the Champion, one after another.',
      'Your mons keep their HP between battles, so switch and heal as you go. Win, and your team enters the Hall of Fame.',
    ],
  },
  {
    version: '0.61.0',
    icon: '🏟️',
    title: 'Gyms',
    rank: 2,
    items: [
      '🏟️ Gyms, from Trainer Lv. 3: eight leaders to beat one after another, each with a badge and a TM. The Gyms tab or /pokemon gym takes them on.',
      "Types matter: the Gyms tab shows the leader's team and picks your best mons for it, and a mon with the edge can switch in mid-battle.",
      'Your badges crown your Trainer emblem.',
    ],
  },
  {
    version: '0.60.0',
    icon: '🍒',
    title: 'Pickup and the weekly journal',
    rank: 1,
    items: [
      '🍒 Pickup: now and then your mon digs something up as a turn ends.',
      "The journal sums up each week too: the first turn of a new week writes the last one's days, turns, catches, mons of the day, and the mons that grew most.",
    ],
  },
  {
    version: '0.59.1',
    icon: '✔️',
    title: 'A hop for a commit',
    rank: 1,
    items: [
      'A commit or a push Claude makes that works gets a hop and a check mark, as passing tests do. A merge conflict makes the mon flinch, as any failed command does.',
    ],
  },
  {
    version: '0.59.0',
    icon: '🌟',
    title: 'The mon of the day',
    rank: 1,
    items: [
      'A mon of the day: each day one wild species you have yet to catch turns up more often, about one encounter in eight, until you catch it.',
      'The Pokédex names it under its goals and marks its cell 🌟, it says so as it comes, and its catch goes in the journal.',
    ],
  },
  {
    version: '0.58.0',
    icon: '🤖',
    title: 'Autos',
    rank: 1,
    items: [
      '🤖 Autos in Settings catch, hatch, open, feed, and pet for you, up to half the meters, so the rest is yours to give. On by default in Cozy mode.',
      'A party mon now earns XP for the subagent it came out for, so your box grows from the work itself.',
    ],
  },
  {
    version: '0.57.4',
    icon: '🖱️',
    title: 'Smoother clicks',
    rank: 1,
    items: [
      "🖱️ The buttons no longer fail while Claude works, and show as plain text for a moment if the desktop still can't keep up.",
    ],
  },
  {
    version: '0.57.1',
    icon: '🔰',
    title: 'Trainer emblem',
    rank: 1,
    items: [
      '🔰 A Trainer emblem that grows with your level, in Settings and on the Trainer Card.',
    ],
  },
  {
    version: '0.57.0',
    icon: '⭐',
    title: 'Trainer levels',
    rank: 1,
    items: [
      '⭐ Trainer levels: a new trainer starts with the mon alone, and the rest opens a level at a time, Trainer XP coming from everything you do.',
      'The Settings tab shows your Trainer level on top, with what each level opens; /pokemon trainer says it too, and /pokemon showall opens everything at once.',
    ],
  },
  {
    version: '0.56.0',
    icon: '🌱',
    title: 'The berry garden',
    rank: 1,
    items: [
      '🌱 A berry garden in the 🌱 Garden tab: each tool call that works waters it, and berries grow from a sprout to a ripe bush. Auto garden tends it for you.',
      'Picked berries go to the bag, and the next feed uses one: it fills twice as much as a berry tossed from nowhere.',
    ],
  },
  {
    version: '0.55.1',
    icon: '🃏',
    title: 'A richer mon card',
    rank: 1,
    items: [
      "🃏 Pointing at a mon shows more on its card: what it needs to evolve, and a held item's turns left.",
    ],
  },
  {
    version: '0.55.0',
    icon: '🗂️',
    title: 'The Box in order',
    rank: 1,
    items: [
      'The Box orders your mons by level, Pokédex number, friendship, or newest catch, and can show only the ones that can evolve now, marked ✨.',
      'The Pokédex shows a bar of how many you have caught, how many seen are still to catch, and the Type Medal nearest its next tier.',
    ],
  },
  {
    version: '0.54.2',
    icon: '💨',
    title: 'Lighter tabs',
    rank: 1,
    items: [
      'Open tabs draw again only when what they show has changed, not every few seconds, so the desktop has less to do while Claude works.',
    ],
  },
  {
    version: '0.54.1',
    icon: '✨',
    title: 'Evolve when you like',
    rank: 1,
    items: [
      'With /pokemon autoevolve off, a mon that reaches its evolution level, or its friendship, gets a ✨ Evolve button too, so it evolves when you say.',
    ],
  },
  {
    version: '0.54.0',
    icon: '💎',
    title: 'Stone evolution button',
    rank: 1,
    items: [
      "A button under the scene evolves your mon with a stone, or the Link Cable, once it has the item and reaches Lv. 30, or Lv. 40 for a family's third form. In Cozy mode it needs no item.",
      '/pokemon stones, or Stone evolution button in Settings, turns the button off. /pokemon evolve and the Bag still evolve at any level.',
    ],
  },
  {
    version: '0.53.3',
    icon: '🎞️',
    title: 'Smoother animations',
    rank: 1,
    items: [
      'Smoother animations while Claude works: a new frame draws only the scene again, not every tab, so attacks and Poké Balls play out mid-task.',
      "This What's new tab, once after each update, and a narrower Settings.",
    ],
  },
  {
    version: '0.52.3',
    icon: '🛋️',
    title: 'Cozy mode and the Bag',
    rank: 1,
    items: [
      'Cozy mode: wild mons still come to be caught, but none hits back, no mon faints, and items, Eggs, and quests wait for another mode. Pick it in Settings, or /pokemon mode cozy.',
      "Professor Oak's welcome asks how you'd like to play, and the Bag tab shows your items as pictures.",
    ],
  },
]

export const LATEST_NEWS = NEWS[0].version

// An entry's headline, its icon and title, for one that brought something big
export const headlineOf = (entry) => entry.icon + ' ' + t(entry.title)
// An entry's groups, each a headline with its items: the entry itself first, then those under more
export const groupsOf = (entry) => [entry, ...(entry.more ?? [])]

// Below zero, zero, or above as version a comes before b, is it, or comes after it
export function compareVersions(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}

// Whether a value is a version of the mod, like 0.88.1, as its plugin.json gives them
export const isVersion = (v) => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v)

// Where the line marking the version you had before the update stands among the entries: above
// the first as old as it, or under them all when every one is newer; -1 with none to mark
export function beforeAt(entries, before) {
  if (!before) return -1
  const at = entries.findIndex((n) => compareVersions(n.version, before) <= 0)
  return at < 0 ? entries.length : at
}
// How many entries under that line are of the minor series you had, x.y.0 up to your version
export function seriesUnder(entries, before) {
  const at = beforeAt(entries, before)
  if (at < 0) return 0
  const series = before.split('.').slice(0, 2).join('.') + '.'
  const after = entries.slice(at).findIndex((n) => !n.version.startsWith(series))
  return after < 0 ? entries.length - at : after
}
export const beforeLabel = (before) => t('Your version before: {version}', { version: before })

// The newest entries that fit in this many characters, each as sizeOf measures it drawn with its
// rule: under the 100,000 a drawn tree may hold, with room left for the line, the note and the tab
// around them
const NEWS_CHARS = 94000
export function newsFitting(entries, sizeOf) {
  let left = NEWS_CHARS
  const fits = entries.findIndex((n) => (left -= sizeOf(n)) < 0)
  return fits < 0 ? entries : entries.slice(0, fits)
}

// The entries as the terminal says them, every one unless given fewer, as /pokemon news says those
// since the version you had before and /pokemon news all every one, that version marked
export function newsText(entries = NEWS, before = null) {
  const lines = entries.map((n) => n.version + '\n' + groupsOf(n).map((g) => '  [' + headlineOf(g) + ']\n' + g.items.map((item) => '  • ' + t(item)).join('\n')).join('\n'))
  const at = beforeAt(entries, before)
  if (at >= 0) lines.splice(at, 0, '── ' + beforeLabel(before) + ' ──')
  return t("What's new") + ':\n' + lines.join('\n')
}
// Those since the version you had before, its minor series with them, or the latest with none
export const sinceNews = (entries, before) => {
  const at = beforeAt(entries, before)
  return entries.slice(0, at > 0 ? at + seriesUnder(entries, before) : 1)
}
export const latestNewsText = (before = null) => newsText(sinceNews(NEWS, before), before) + '\n' + t('/pokemon news all lists every update.')
