// What's new, newest first: the version each change came in and what it added, as the What's
// new tab lists it, once after each update, and /pokemon news. An update with nothing to tell
// adds no entry, so the tab doesn't open for it. One that brought something big has its icon and
// title, a headline framed under its version in the tab, and one that opened a new adventure is
// big, its frame gold.

import { t } from './i18n.js'

export const NEWS = [
  {
    version: '0.96.6',
    items: [
      "Professor Elm's line to the Ruins of Alph, a quicker way to the Unown letters still to catch, once you're in Johto with a letter caught, while the panels awake hold another to catch: once a week your phone rings on the main screen, Elm asking your help with a riddle, two minutes at most, and I'll help opens his tab, the Ruins of Alph, a gate carved with Unown over it and, in a wide pane, a column either side: a Pokémon's name spelled in Unown, the letters you caught in their colors and the rest in shadow, longer as your Report grows, three tries to read it in the tab's field or with /pokemon unown read <name>, and Elm thanking you there once it's read; closed with something still in it, 🗿 in the pane's corner brings it back. A call let ring rings again the next day. Once a week a strange signal crackles on the radio for a quarter of an hour, tuned in with 📻 under the scene or /pokemon radio, and back once in a day or two when missed; and from Thursday on the desktop he calls the same way about a panel's sliding puzzle, five minutes at most, its letter yours to pick once it's whole. Each brings a wild Unown of a letter still to catch. Cozy mode sets his line aside.",
      "What's new puts a short headline in a frame under the version of each update that brought something big, as the Ranch, the phone, or Professor Oak's Lab did, and a gold one under 0.96.0, where Johto's adventure began.",
    ],
  },
  {
    version: '0.96.5',
    icon: '🗿',
    title: 'Unown letters',
    items: [
      "Unown's 26 letters, a long hunt: each Unown met at the Ruins of Alph is one letter, and the Unown Report under Unown's entry in the Pokédex keeps every one you catch, a click on one putting it on your Unown (in a terminal, /pokemon unown <letter>, and /pokemon dex unown lists them). Only A shows at first; the four panels at the Ruins open the rest, each woken by the Pokémon carved on it, a riddle the Report and Professor Elm give clues to as you come closer. All 26 bring Professor Elm's word, a Master Ball, which, as every Master Ball now, holds Johto's legends too, 50 Trainer XP, a ✓ on the Report's row of your Trainer Card, and a gold frame on your room's wall. Cozy mode has them too.",
    ],
  },
  {
    version: '0.96.4',
    icon: '🍃',
    title: 'Celebi',
    items: [
      "Celebi: once you are Johto's Champion, Kurt calls about the GS Ball, and at the shrine in Ilex Forest it opens. Celebi takes you back to your first week, the scene in sepia, the mons of those days drifting by as echoes, and joins you at Lv. 65 as you go back to today. After that, once a month, it takes you to a day the time capsule kept, for a few hours, till it circles you restless and 🍃 Back to today brings you home. On the capsule's day each session names its topic in a short phrase, the day after made one sentence for Celebi's memories; Settings can turn that off. A sepia photo on your room's shelf remembers it, and in Cozy mode the GS Ball opens by itself 150 days in.",
      "Raikou, Entei, and Suicune wake once the journey works a day at the Burned Tower, and roam Johto after, each somewhere new every day, at Lv. 60. The first meeting with each flees at once; after that, the Legend Radar follows it on the map and in the Pokédex, and the Today strip tells when one is near.",
      "Team Rocket takes Goldenrod's Radio Tower with Johto's seventh badge: beat Proton, Petrel, Ariana, and Archer in a row, and the director gives you the Silver Wing. The eighth badge brings the Rainbow Wing. With them, Lugia may come at Whirl Islands and Ho-Oh at the Bell Tower, at Lv. 70, drawn smaller on the band, and the Legend Radar tells of both.",
      "Silver, the red-haired boy who ran off with one of Professor Elm's Pokémon, waits for you at five stops in Johto, as in Gold and Silver: Cherrygrove City, Azalea Town, the Burned Tower, Goldenrod City, and Blackthorn City, his team growing from the one he took.",
      "The Johto tab ends with what's left to do in Kanto, in small frames: your rival's battles, the Pokédex and the places under fog, the puzzles and legends, Team Rocket, and the trades and requests. It stays after you set off, for the trips back.",
      "Unown lives only at the Ruins of Alph, and at Lv. 20 one Tyrogue in three becomes Hitmontop, so every one of Johto's 100 can be caught. A Delibird caught in Winter before you set off for Johto is kept in the Box at once.",
    ],
  },
  {
    version: '0.96.3',
    items: [
      "Johto in front of you: once you are Champion, a banner atop the Gyms tab shows the S.S. Aqua at sea, rocking as the waves roll by, a gold bar atop the pane points there till you go or close it, and Professor Oak tells you of Johto once.",
      "The Johto tab: what Johto brings in small frames, its mons to catch, the Dark and Steel types, the type chart's changes, the Kanto mons that evolve further, and its leaders and map, its places under fog till you get there. The banner's button opens it, and you decide at its foot whether to set off or wait. It opens by itself once you set off, the 📖 About Johto button beside the Gyms tab's regions and /pokemon johto intro bring it back, and in Cozy mode it opens as gen 2 comes, without the journey's frames.",
      "Once two worn out wild mons got away uncaught, Professor Oak offers Auto catch once, his button turning it on. Cozy mode has it on already.",
      "Once the pane holds a dozen buttons, Professor Oak tells once of Settings' Buttons section, where they go on the top row or in the corner, in the order you like, and some can be turned off; his button opens it. Cozy mode, with few buttons, leaves it be.",
      "What Auto catch caught out of your sight, while another tab hides the mon's pane or after ten minutes with no sign of you in any session, a prompt, a /pokemon command, typing, or a press, Professor Oak tells as you come back, each kind with how many, a shiny marked ✨, and the Box a button away. Cozy mode leaves it be.",
      "What's new shows the whole series you had under its gold line, from its x.y.0 up to your version.",
    ],
  },
  {
    version: '0.96.2',
    items: [
      "Johto's gyms and League: Falkner to Clair wait in Johto at levels past Kanto's League, each with the TM Gold and Silver give, and the way to them as there: Team Rocket at the Slowpoke Well and under Mahogany Town, a day at the Burned Tower, the Kimono Girls' dance for HM Whirlpool, a SecretPotion from Cianwood City, and HM Strength. Johto's badges are kept apart from Kanto's, in a row of their own on the Trainer Card, in your room, and at the Ranch. With all eight, the Johto League: Will, Koga, Bruno, Karen, and Champion Lance. Once you are Johto's Champion, Mt. Silver joins the route, and on a day there someone silent waits at the top, again on every day you come back. The Gyms tab switches between Johto and Kanto, /pokemon gyms johto and gyms kanto too, and Johto's leaders and League take rematches. Cozy mode sets them aside.",
    ],
  },
  {
    version: '0.96.1',
    items: [
      "Johto, a region of its own: once Champion, the S.S. Aqua Ticket in your Bag and a gold panel in the Gyms tab, or /pokemon johto go, set off, and the next day your journey goes on at New Bark Town, a place a day through Johto's 26, each with Gold and Silver's mons, some only by day and some only by night. Professor Elm has Chikorita, Cyndaquil, and Totodile for you to pick from, and a red-haired boy runs off with another. Gold and Silver's type chart starts as you set off, Magnemite and Magneton turn Steel, and Dark and Steel join the medals, the type quiz, and the Box's filter. The map switches between Johto and Kanto, the other region a day trip away or a move back for good. A day's work at every place of Johto brings the Johto Tour Ribbon, Fast Travel there, and Johto's mons in the wild everywhere, Kanto too. The Pokédex shows Kanto, Johto, or both, with Professor Elm's diploma for Johto's, and every gen 2 mon has its moves. In Cozy mode, 60 days in, Professor Elm sends you one of his three, of your first partner's type.",
    ],
  },
  {
    version: '0.96.0',
    icon: '⛵',
    title: 'A new adventure: Johto',
    big: true,
    items: [
      "Johto's first steps: Gloom evolves into Bellossom with a Sun Stone, and a trade with an item to hold evolves Poliwhirl and Slowpoke (King's Rock), Onix and Scyther (Metal Coat), Seadra (Dragon Scale), and Porygon (Up-Grade), the items found around Kanto, the Sun Stone wherever stones turn up and the rest wherever the Link Cable does. The Dark and Steel types come with them, gen 2's mons are part of the mod now, so an evolution or an Egg never waits for a download, and they shut their eyes to sleep. In Cozy mode they come after 60 days of your journey.",
    ],
  },
  {
    version: '0.95.5',
    items: [
      "Mom's boxes in view: the Mystery boxes Mom keeps for you till your Bag opens sit wrapped by your bed and are counted in the Friends tab and /pokemon room, her reply says when a note came with one, and the pointer's card over a fully evolved mon is narrower.",
    ],
  },
  {
    version: '0.95.4',
    items: [
      "Friends made easier: the Friends tab takes anything a friend sends you in one field, their code or a Mystery box, a thank-you, or a cheer, and a Mystery box opens from Trainer Lv. 3, Mom keeping it safe until your Bag opens.",
    ],
  },
  {
    version: '0.95.3',
    items: [
      "Smoother everyday play: ⭐ Make Card partner on a mon's card in the Box picks who your Trainer Card shows, Nuzlocke asks before it takes the mons fainted already, the Trainer section of Settings keeps your level in view while folded, a plain wild mon walking in is a small toast, What's new has a button listing every update, the Box and the Pokédex label their rows of choices, Porygon comes once a day at most, and with no other session open the mod reads the save less often.",
    ],
  },
  {
    version: '0.95.2',
    items: [
      "Your room keeps your journey: the Bicycle by the bed, your rod, the S.S. Ticket, and the Safari Pass by the wardrobe, the Secret Key on the door, and on the bookcase the Silph Scope, the Legend Radar, a Master Ball, and the Oval Charm; your Egg sits in a nest under the desk, and a friend's partner visiting you comes up too. Rain and snow fall in the window, the low sun lays its rays across the floor at dawn and dusk, a click on the window draws the curtains, a click on the door hangs a do not disturb sign, and the 📷 saves a photo of the room.",
    ],
  },
  {
    version: '0.95.1',
    items: [
      "Your room comes alive: the TV shows its show and a click turns the channel, your mon wanders to the TV, the bookcase, and the bush and a click pets it, your party rests on the bed, Mom brings cookies once a day, a Pokédex bookcase fills with books, the berry bush grows as your garden does, bedding in a type's colors comes with half its kinds, and the calendar comes in: a tree in winter, pumpkins at Halloween, a cake on your birthday, and the season in the window.",
      "Paused buttons are said so on the band too, while your mon is on it: a short ⏳ line atop it, as the pane and the tabs have, while the Desktop app is too busy to draw them.",
    ],
  },
  {
    version: '0.95.0',
    icon: '🏠',
    title: 'Your room',
    items: [
      "Your room in Pallet Town, a tab from the start outside Cozy mode, the 🏠 at the pane's foot: you by the TV, at the PC while Claude works, or asleep in bed at night, your mon on the rug or curled up on the bed, Mom at the door now and then, and something new on TV every day. Decorations come by themselves as you play: plushes for families caught whole, posters for the League and Kanto, rugs for days of work in a row, consoles for your Trainer level, a berry bush, and a Battle Tower cup, set up by themselves or as you like. Your trophies move in from the Lab: the badge case, the League's cup, the fossils, and the legends' gems; and on your PC, Professor Oak's study of your week. His Lab gets a map of the research instead. Sky blue walls and light planks of its own, or another of 5 colors and 5 floors, and on the journey striped, starry, and Poké Ball wallpaper, checkered tiles, and tatami to bring home. Click what's in it: the wardrobe for your look, Mom for a call, the badge case, the cup, the TV, the PC, and the rest for a closer look under the room. Mom tells you, in her own row under the scene, as something new comes to it.",
      "The first time a mon of your party comes out for a subagent, Professor Oak tells you how it goes: its Poké Ball drops in at the left of the strip, and the mon steps out once the pane has room, waiting in its ball on a narrow one.",
    ],
  },
  {
    version: '0.94.2',
    items: [
      "Professor Oak's Lab becomes a room you look into: Oak walks between his stations, the window shows the hour and the weather, he naps at his desk deep in the night, and Daisy, Mom, or a mon of your team drops by now and then. The incubator and the examination table stand in it, the mons he studied go up on his corkboard with his notes, and your research brings an aquarium of your Water mons, a terrarium of your Grass mons, and a telescope.",
      "From Wednesday, once a week, Professor Oak's type quiz: which of four types is super effective against one, a berry for the right answer, and the answers kept in the Lab beside the Who's that Pokémon? shelf.",
      "A big look over the whole mod: a mon switched into a trainer's battle must be fit to fight, a kept battle comes back once your mon is up, a shiny mon stays shiny when it evolves, the Ranch is never started over by a lost save file, a restore keeps your friends, your name, and what Professor Oak explained, a quiz asked late waits a day, a birthday on New Year leaves the fireworks and the present coming too, items can be named in Polish, and sessions start faster with many backups.",
      "After each pass of the whole map, the last forms of the evolution lines turn up in the wild now and then, in place of a mon of their line: those of two-stage lines from the first pass, those of three-stage lines from the second, more often with each pass but never as often as the others. The Journey's Kanto bar shows the pass under way.",
      "Once you are Champion, the Gyms tab no longer leads with the whole Plateau panel between runs: a short gold frame says the Plateau waits for another run, with its button, or what your team still lacks.",
    ],
  },
  {
    version: '0.94.1',
    items: [
      "Professor Oak's Lab gets to work: an assignment a day from your Box's research, what to catch next, your trophies about his lab, and his study of your week; from Lv. 6 he borrows a spare mon for a day of study and sends it back with a gift, and from Lv. 8 his incubator warms an Egg beside the one you carry, upgraded as your research grows.",
    ],
  },
  {
    version: '0.94.0',
    icon: '🧪',
    title: "Professor Oak's Lab",
    items: [
      "Professor Oak's Lab, a tab from Trainer Lv. 4 that the 🧪 at the pane's foot or a button in the Pokédex opens: Oak in his lab among his books, his PC, and the three Poké Balls, blinking now and then over a steaming mug, with his tip of the day, his latest rating of your Pokédex and the next one, the research desk, the shelf of his Who's that Pokémon? mons, and all his notes. 📜 Notes beside his buttons opens it, and /pokemon lab tells the tip, the rating, and the desk. Cozy mode sets it aside.",
      "Settings has a Buttons section: each of the pane's buttons on the top row with its name, at most 10 there, or in the bottom corner as its icon with its marks short beside it, the corner wrapping onto more lines as it fills; the Ranch, the Lab, Friends, and the photo can be off, and ▲ and ▼ set their order along each. By default the Garden and Friends stand in the corner, the rest as they did.",
      "Fixes from a check of the last three versions: a research ★ is told and rewarded once, also with two sessions open or a broken save; a call coming in while you dial comes as a toast, not lost; Mom's parcel comes once a day across sessions; a call left on the line hangs up after 10 minutes; calls wait while a wild mon is out; the shiny kind of the day stays all day; a 29 February birthday brings the Ranch's cake on 1 March, as Mom's call; Professor Oak leaves the Ranch as Cozy mode begins.",
    ],
  },
  {
    version: '0.93.0',
    icon: '📞',
    title: 'The phone',
    items: [
      "A 📞 at the pane's foot, and /pokemon call oak or mom: Professor Oak picks the most useful tip for you, a kind still to catch at today's place, the kind nearest its ★, your next Trainer level, or the next gym and the type to bring, with Another topic for the next; Mom talks of your day, the hours worked, your streak, a late night or a weekend, praises today's wins, asks after your mon, and sends a parcel on the first call of the day.",
      "Professor Oak and Mom are each free once every 6 hours, their button saying when to try again; called too soon, Oak says when to call back, and Mom is busy or Mr. Mime picks up for her. Now and then Oak is out in the field and calls back later, and Mom rings on your birthday and deep in a night of work. About one call in four is small talk.",
      "The phone opens at Trainer Lv. 3, its 📞 framed in gold as new till first pressed, and the people you meet give you their numbers: those of the errands once theirs is done and rewarded, each gym leader after their badge, and Blue once beaten. Up to four of them can be reached each day, picked by the day, each once, gone till tomorrow after a call; Cozy mode keeps Mom and Oak alone.",
      "Little touches on the phone: now and then a wrong number reaches Team Rocket, and Blue picks up at the lab and shouts for Grandpa; Mom remembers your late nights, names the mon you caught today, asks about the rain and your Ranch, and greets your very first call; Mom and Oak have a word for the calendar's holidays, and everyone you call wishes you a happy birthday on it; leaders now and then speak of your strongest mon; once a day you can send Mom the berry you have most of; and the Trainer Card has three phone ribbons, for 10, 50, and 100 calls.",
      "More on the phone: Nurse Joy gives you her number the next time a mon of yours goes to a Pokémon Center; Daisy fetches Oak now and then with a word for your mon; Oak, woken deep in the night, says there is a time and place for everything; he can't recall his grandson's name at first; your mon calls out a hello on Mom's line; and Mom speaks of the season and of your rival beaten.",
    ],
  },
  {
    version: '0.92.0',
    icon: '🔬',
    title: 'Research',
    items: [
      "From Trainer Lv. 4, research tasks in the Pokédex, as in Legends: Arceus: each kind has its own, each counted as it happens: seen, caught, at night, in the rain, and at different places, petted, fed its favorite berry, its level, seen evolving, days together and on the Ranch, battles won in your team, and seen using its signature move, by a mon of yours, a wild one, or a trainer's; one more by its first type's way on the Ranch; and the favorites' own, like Magikarp's leaps or Slowpoke's fishing, these and the signature move counted once a day. Each tier reached is a point, 15 points make the kind researched, a ★ in the Pokédex, and every tier a gold ⭐. What your save knew already counts from the start.",
      "A mon opened in the Pokédex shows its research under its entry, and /pokemon research <mon> tells it, or with no mon how far your research is. A kind researched is told in a toast and the Journal, Professor Oak speaks up at 10, 25, 50, 100, and all 151, the Trainer Card names your rank of researcher and counts the kinds researched, and 25 of them earn your trainer a researcher's field coat. A kind researched brings a Rare Candy, every tier of it an evolution stone, each tier reached a point of Trainer XP, and no task asks for a shiny: a kind researched comes shiny twice as often, one with every tier four times, and a special one like Snorlax or a legend may come shiny once researched.",
      "The Pokédex counts the kinds researched and filters those still to research or researched; a kind opened names its task nearest the next tier and shows more as its research grows: its favorite berry, its signature move to play, a field note from PokéAPI, and its shiny colors. Ranks bring perks: the kinds nearest their ★ named, a wild kind of the day coming shiny twice as often, and a shiny chain growing two a catch; and Professor Oak now and then drops by the Ranch with his notebook. Cozy mode leaves the research out, though it counts quietly all along.",
      "On the Ranch no wild mon drops by in the rain or with your trainer or Professor Oak there, the campfire goes out in the rain, and one put away in Extras warms the night no more; a special mon, a legend at its place or Dratini by the Super Rod too, now comes shiny only by its research.",
      "The Pokédex lists kinds by research too, those nearest their ★ first, and one with every tier has its entry framed in gold, a gold spark on its picture. Professor Oak on the Ranch goes up to one of the mons to observe it, a task of its own: a point after 3 times, then at 6 and 10, and what he writes of it goes quietly in the Journal. Ranks bring more outfits: round glasses at 50 kinds researched, their rims in a color you pick, the Trainer level's glasses now sunglasses, a magnifying glass at 100, and at all 151 Professor Oak's own lab coat, with the Oval Charm, Eggs hatching half again as fast.",
      "The Trainer Card's partner shows off its signature move, the one its kind is best known for, like Pikachu's Thunderbolt or Meowth's Pay Day, rather than the first of its moves.",
    ],
  },
  {
    version: '0.91.4',
    items: [
      "Settings' Updates section has a 📰 What's new button that opens the What's new tab, a mod run from its own folder showing the section too with its version, and a new player's Settings start with every section folded.",
      "On the Ranch Ditto now and then turns into your trainer as it visits, in lavender; now and then a gust blows across the meadow, leaves and petals along it and the event's hats tugged its way; and by night the moon shines on the pond, the night owls going to its shore to look at it.",
    ],
  },
  {
    version: '0.91.3',
    items: [
      "On the Ranch the fire ones glow by night; Drowzee and Hypno swing a pendulum before another, which drops off to sleep, and now and then walk in their sleep of a night; the water ones blow bubbles and squirt a fire friend, steam rising off it; a Nidoran pair keeps together, hearts between them; your trainer drops by now and then in your own look, the mons gathering round; on your birthday they party round a cake; and every event of the calendar dresses the meadow, its things on the grass, its hat on each mon, and New Year's fireworks at midnight wake the sleepers.",
    ],
  },
  {
    version: '0.91.2',
    items: [
      "The Ranch's mons have ways of their own now: the bats now and then nap hanging upside down under the barn's eaves; Abra and the other Psychic ones teleport about; Ditto turns into a mon near it a while, in lavender; Snorlax lies down across the path for a long nap, snoring, the others walking round it; Slowpoke fishes with its tail by the pond, noticing a bite only a while after; the fighting ones spar or punch a tree; the grass ones bask in the midday sun; the younger of a family follow the elder in a line; a friend now and then shares a berry; a few play hide-and-seek behind the trees; and in the snow they leave paw prints and shake the flakes off after.",
      "By the Ranch's campfire the mons sing now and then, notes rising by them; and of some evenings, Jigglypuff among them, it sings its lullaby and all by the fire fall asleep there, waking one after another to go to their beds; every other such evening Jigglypuff, cross that they slept through its song, scribbles a mustache on each sleeper's face, there till morning.",
      "The Ranch's mons notice things now: those standing turn to a berry, a visitor, or the campfire, the near ones looking up startled; one come out of the barn is welcomed by its friend and another; two friends passing stop face to face, a heart between them, and now and then play tag; the rain over, they shake the drops off; a sleeper dreams of a friend or its favorite berry; the fliers fly and perch on the barn's roof and the treetops; Diglett and Sandshrew dig down and come up elsewhere; the ghosts fade away and back, now and then giving a sleeper a start; Magikarp leaps in the pond, splashing one close by; and of a snowy day two of them build a snowman.",
      "On the Ranch the ghosts and the bats stay up all night about the meadow; of a morning each mon wakes at a time of its own, the sleepyheads like Snorlax last, yawning as it stretches; an Egg two find lies a while on the grass between them; a mon runs to its favorite berry and hops for joy eating it; and the rain leaves puddles a while, the water mons going to stand by them.",
      "The Ranch's mons make friends: two that spend a while side by side become friends, told in a small toast and the Journal, and seek each other out after, the pointer over one naming its friends; a mon that evolves keeps its friends.",
      "Each mon on the Ranch takes on a chore by its first type, said on its card, a sign over it now and then: grass mons tend the berries, so they come sooner; water ones water the meadow, so a berry brings a friendship point more; electric ones power the barn, a point more every other minute; fighting, rock, and ground ones move the rocks, so finds turn up more often (not in Cozy mode, which has no finds); and, from the Ranch's Lv. 5, fire ones light a campfire by the barn at night, the bigger the further they evolved and the higher their level, and warm the night, so the sleepers grow fonder of you then too, while you look at the Ranch. Now and then each goes off to do it where it's done, by the berry bush or the flower bed, the well, the windmill or the barn's door, a boulder, or the campfire, falling leaves, drops, sparks, a kicked pebble, or smoke showing it.",
      "With the Ranch's tab open, by day, a wild mon of one of its zones, never a legend, drops by now and then to wander a while, told in a small toast and the Journal.",
      "The scene's weather falls over the Ranch too, rain or snow, heat haze, and a rainbow, and in the rain or snow all but the water mons shelter by the barn, the water ones playing in it, hopping and splashing through the puddles, and a wild visitor but a water one goes home.",
      "Life on the Ranch is fuller: friends sleep side by side; of an evening, with a fire mon out, the campfire not put away, and no rain or snow, the mons gather round the lit campfire before bed, one after another, the friends in pairs, or all at once, sparks rising over a big fire; each mon has a favorite spot it goes back to, its card saying where; about half the wild visitors leave a berry behind, in front of the barn; and the Ranch's tab tells the friendships made and the visitors since you last looked, and ⓘ lists the friends.",
    ],
  },
  {
    version: '0.91.1',
    items: [
      "After /pokemon update or Settings' ✨ Update, Professor Oak tells how it went: that /reload-plugins brings the new version in, or why it failed, what mends it, and how else to update, with a button to try again where that may help.",
      "On Windows, /pokemon update and Settings' ✨ Update find Claude Code in more places when a terminal doesn't: the Microsoft Store's Claude app, Claude Code's own installer, and npm.",
      "The Ranch's biomes grow over their neighbors where they meet, the smaller on top, never over the path or the barn, so most have room to grow now. Its 🧺 Extras can also set their sizes by hand: the steps your Pokédex grew them make a pool of points to share out among them, up to four steps each, and a catch that would grow one brings a point instead. By the Pokédex, they grow by themselves as before; Cozy mode keeps that.",
    ],
  },
  {
    version: '0.91.0',
    icon: '🏡',
    title: 'The Ranch',
    items: [
      "The Box has a 🏡 Ranch, open from 20 species caught: a fenced meadow with a barn, trails, trees, flowers, and a pond, laid out for you alone, where a few of your box's mons live at a time, taking turns, each in the zone of its habitat, the forest, the meadow, the pond, or the rocks, their edges blending into each other, wandering, napping, playing their gags on each other, eating the berries that drop, and sleeping together by the barn at night, a card as you point at one and a pet as you click it. With its tab open, time there, berries, and pets make them fonder of you, the grass turns up an item now and then, and two fond of you that spend a while side by side may find an Egg. The Ranch levels up as it's kept, each level bringing more mons out, more berries and finds, things on its meadow, and from Lv. 5 a mon of your choosing kept there. Its 📌 button puts it on the band while your mon is in the pane, to look at and pet.",
      "The Ranch's barn grows with its level, a silo and a weathervane coming in time, with cases on its wall for the badges you win; your first Hall of Fame stands in stone along its path, as its winners or its whole team; and its 🧺 Extras, over the meadow so a change shows on it at once, put away each thing it earned, or bring it back, and pick the statues.",
      "The Ranch's tab is tidier, its ⓘ button showing what it gives, who comes out of the barn next, and hints of what the levels hold, the mons off the meadow longest coming out first; looked at again after a while, it tells what happened since. A mon's card there shows its zone, its time till the barn, and ❤ once it grew fonder of you today. Night darkens the meadow and brings fireflies; dusk and dawn warm it; a level reached throws confetti, and what it brings to the meadow shines for a day. Its 📷 saves a photo of the meadow, and a 🏡 beside the pane's 📷 and 🎧 opens it.",
      "The Ranch's land grows with your Pokédex, by itself: the forest, the rocks, and the pond grow as you catch more of their kinds, and snow, a volcano, a beach, and a corner of a city can come once you've caught a few of theirs, one at each of the Ranch's Lv. 3, 5, 7, and 9, off at first until you turn it on in 🧺 Extras, their mons moving in. 🧺 Extras sets a biome back to its start size, or turns a new one off.",
      "Shiny mons of your Party and your buddies walk the scene in their shiny colors, as the Pokédex marks them.",
      "Mighty mons leave a trail: the last of a family of three from Lv. 50, like Charizard or Gengar, and a legend at any level, leave specks of their types behind them as they walk, embers, drops, leaves, sparks, or wisps, on the scene, in a buddy's row, and on the Ranch.",
      "A streak's rewards come the first time a run reaches their days; a run started over brings them again only past your best, and one earned before the Bag opens, a right guess in Professor Oak's quiz included, waits for it.",
      "Other mons' level-ups, from your Party or your buddies, and their new tricks, the Ranch's too, come as small toasts, left out when only the important toasts show; one that can evolve still says so in full. Another session's wild mon or battle line comes as a small toast too.",
      "Backups no longer fill up over an idle night, one cut short or dated ahead by a clock set wrong is written over first, and the day's quests and your streak ride out a clock set back or ahead.",
      "Settings' on and off buttons set the side pressed, so a double click no longer turns a setting back.",
    ],
  },
  {
    version: '0.90.0',
    items: [
      "As in FireRed, the gym leaders wait on more than a strong mon: Team Rocket driven out of Mt. Moon for Misty, HM Cut from the S.S. Anne's captain for Lt. Surge, HM Flash for Erika, the Poké Flute for Koga, Silph Co. freed for Sabrina, and the Secret Key from Cinnabar Mansion for Blaine, each shut door with a riddle of why, Professor Oak's hint of who and where, and a week of waiting bringing it to you.",
      "A gentler start for a new trainer: the first wild mon is a plain one of the place, your birthday answered or skipped right after your partner brings that first wild mon at once, Professor Oak's last word says what happens while Claude works, the Today strip starts unfolded on your first steps till they're done or you fold it, and the line saying the app is busy stands out in bold.",
      "Petting your mon brings far more reactions, some of them its types' own, and some only Pikachu, Snorlax, Magikarp, Gengar, and other favorites have.",
      "By habitat, the Pokédex draws each habitat as a strip of its scenery, from Grassland's flowers to the sea's waves and the city's houses, its mons framed in its color.",
      "Bill, past Nugget Bridge, hands over the S.S. Ticket, your rival's S.S. Anne stop gives HM Cut, which finds an item behind a bush once a day of work at a grassy place, and Mr. Psychic, on Route 5 at Saffron's gate, gives TM29 Psychic.",
    ],
  },
  {
    version: '0.89.6',
    items: [
      "Your first wild mon caught brings Trainer Lv. 2 at once, with the Box and the Pokédex, and the Party outside Cozy mode, instead of the turns going by.",
      "The Pokémon tab's row of buttons starts unfolded, so the tabs are there to see, and a click anywhere on the Today strip's line unfolds it, not only on its ▾.",
      "No two legends come close together: Mew, too, now waits out the legends' five days of rest after one came, and starts that rest itself, a legend in one session keeps them away in every other open one at once, and the Trainer Card's Legends section says only the day each was caught and where.",
      "Settings' Updates section has a 🔍 Check now button that looks for a new version at once, turning into the gold ✨ Update button once it finds one, and /pokemon update check does the same from the prompt.",
      "A Psychic mon of your team teleports in and out of the scene, a ring of light passing over it, a wild Abra or Kadabra teleports away, and a Psychic buddy put away teleports out of its row.",
      "A wild mon worth the catch stays longer before it leaves: half again for a kind still to catch, the mon of the day, or an event's or a special one, twice as long for a shiny, and three times for a legend.",
      "The desktop's Pokédex tab sorts by habitat too, as FireRed does: Grassland, Forest, Cave, and the rest, each with how many of it are caught, and every habitat complete brings Professor Oak's word and a Rare Candy.",
      "Shiny chains: catch one species again and again and from 2 in a row it comes more often where it lives, its shinies twice as often from 5 in a row, three times from 10, and four times from 20, counted on the Today strip from 5, auto catch leaving other species be to keep the chain going.",
      "In a battle with a trainer, a gym's leader, or Team Rocket, a desktop pane with room shows your Party's mons to switch in under the scene, the super effective ones framed in gold with a ⭐.",
      "The day's quests give their reward only once all three are done: a Rare Candy and an item, so evolution stones come less often.",
      "Once you enter the Hall of Fame, Professor Elm from the region to the west sends a mysterious Egg the next day. In Cozy mode it comes 30 days into your journey.",
      "On macOS and Linux an update finds Claude Code when the `claude` command doesn't: through the PATH your own shell sets, which an app opened from the Dock misses, or where its installers put it.",
      "A new event, 💻 Programmers' Day, on the year's 256th day (September 13th, the 12th in a leap year): Porygon, Porygon2, and Porygon-Z turn up more often, their shinies twice as often, bits fall down the sky all day, and its present is a Link Cable or a Rare Candy.",
    ],
  },
  {
    version: '0.89.5',
    items: [
      "Beside the model you work with most, the Trainer Card's Work rhythm names the effort its turns asked, the most used first, like high 98% · xhigh 2%, counted from now on.",
      "A new version waiting to be installed marks Settings with (!), and the folded ⋯ in the pane's corner too, as Professor Oak would tell of it, and its Update button stands out in gold with a ✨, in Settings and in his news alike.",
      "Work rhythm no longer says how long a day of work runs from its first turn to its last.",
    ],
  },
  {
    version: '0.89.4',
    items: [
      "An update Windows held up for a moment, as an antivirus scanning the marketplace's folder does, tries once more by itself a few seconds on, and says so if that too was held.",
    ],
  },
  {
    version: '0.89.3',
    items: [
      "An update that can't be installed says why and what you can do: a Claude Code command that doesn't start, GitHub asking for your login, no connection, or a wait too long. On Windows a Claude Code command that doesn't start gives way to the desktop app's own.",
      "Settings' Updates section says when the day's look for a new version failed, and why.",
    ],
  },
  {
    version: '0.89.1',
    items: [
      "The README shows how to install the mod from GitHub, the way that brings each new version: Professor Oak tells of it, and its button installs it.",
    ],
  },
  {
    version: '0.89.0',
    items: [
      "What's new marks the version you had before an update with a gold line, so all that came since stands above it; /pokemon news all marks it too.",
      "Installed from a marketplace, the mod looks once a day for a newer version, and Professor Oak tells you of it once, with a button that installs it for the next start of Claude Code. /pokemon update looks and installs at once.",
      "For a mod installed from a marketplace, Settings has an Updates section: the version you have, a newer one with its button, whether Claude Code updates the mod by itself or how to have it do so, and whether Professor Oak tells you of new versions.",
    ],
  },
  {
    version: '0.88.0',
    items: [
      "The Trainer Card has a Work rhythm section: this month against the one before, the turns of each month as bars, the hours and the days of the week you mostly work in, how long a day of work runs, how the tool calls went, the tokens, and the day you reached each Trainer level.",
      "Each month gone by is summed up in the Journal, as a week and a year already are.",
      "The Trainer Card has a Bonds fold: the mons you have worked beside the longest, counted by the days they were really out, and under them the ones you let go for good.",
      "Your Pokédex says where you first met a kind, for the kinds met from here on.",
      "Come back after a few days away and your mon greets you with a heart, and Professor Oak says how long it was and what ripened in your garden meanwhile.",
      "Someone you met on an errand long ago drops by months later to say they remember where you met, and what you have come to since.",
    ],
  },
  {
    version: '0.87.1',
    items: [
      "A Battle Tower run keeps the trainer it has lined up for you next, even if you win a badge in the middle of the run.",
      "A gym opening, its TMs, and Professor Oak's word on your Pokédex are each told on their own, so one that can't be told never keeps the others from you.",
    ],
  },
  {
    version: '0.87.0',
    icon: '🚀',
    title: "Team Rocket's last plot",
    items: [
      "Once you're the Champion, Team Rocket returns for one last plot across Kanto, their boss waiting for you at the end.",
      "Your rival Blue drops by once a week with a letter, read out over the scene and kept in the Journal under its new Letters filter: how he trains, what he caught, and what he plans next.",
      "The Trainer Card has a trophy case: the Hall of Fame, the Elite Four and the Champion beaten, rematches, the Battle Tower, and your longest run of wins.",
      "A trainer battle, a gym's, the Plateau's, the Battle Tower's, or the story's, goes on when the session comes back within an hour, closed or restarted mid-fight.",
      "Your journey has its own anniversary, a year from the first mon you met: a buddy's cake, Professor Oak's look back at all of it, and three Rare Candies.",
      "Once a week Professor Oak asks Who's that Pokémon?: a shadow and five names to pick from, a berry for a right guess, and the answer either way.",
      "Now and then Professor Oak gets a name wrong, as old professors do, and owns up to it the next time he speaks.",
      "The mons of your team with a trick of their own drop by the scene while you work, your mon greeting each with a heart and a puzzled ?: Gengar's prank, Voltorb posing as a Poké Ball, Magikarp's Splash, Ditto's copy, Abra's teleports, Psyduck's headache, Snorlax's yawn, Machop's flex, Jigglypuff's lullaby, Slowpoke's fishing, Mr. Mime's wall, Meowth's coin, Onix too long for the strip, Exeggcute's heads, Porygon's glitch, Farfetch'd's leek, and Clefairy's dance.",
      "The first time you focus, Professor Oak tells you what it does: no wild mons, no rival, no Team Rocket, only the big news, and the pane quiet until it ends.",
      "On Grandparents' Day, January 21 and 22, an elderly couple ask you to take their Pokémon on your adventure. It's an absolute sweetheart, they say.",
      "Lenny, a boy writing a book on the legendary Pokémon, drops by once you've seen one, and again for each one you catch.",
      "Now and then the postman loses a letter along your journey, and a couple of days later your mon finds it.",
      "Abra now waits for a long think without a break, and comes once a day at most, so it no longer takes most of the wild encounters.",
      "In Settings every setting turned on and off shows both as a choice, the one on marked, lined up at the right, and every setting says what it does.",
    ],
  },
  {
    version: '0.86.1',
    items: [
      "When the Claude app is too busy to draw the mod's buttons, a ⏳ line atop the Pokémon pane and each tab says they're paused, and the paused ones show dim with ⏳, so nothing looks clickable that isn't; they come back after 3 seconds rather than 10.",
      "Lighter on the app: the context's fill redraws only the mon's card, the garden is saved every half minute, the backups list reads only new files, and the mod's background jobs never run twice at once.",
      "Safer: a file Claude was refused never reaches git, nor does a network path, and a broken mon picture can't take up the memory.",
    ],
  },
  {
    version: '0.86.0',
    items: [
      "Professor Oak tells you the day before the journey reaches a legendary mon's place, naming the legend once it was seen.",
      "The Legend Radar comes with the first legendary mon you meet and tells more as you learn more: a rumor of each legend, then its place on the map and its day once the journey reaches it or Professor Oak tells of it, then its name and every way it comes once met; the Today strip tells when one is near.",
      "When a legendary mon comes, the scene flashes and shakes, sparkles in its color ring it, and the first time a legend comes to its place Professor Oak says a word of it.",
      "The Trainer Card has a Legends section, each legend with the day it was caught and how it came, and two new ribbons: Legendary Birds and Legend Hunter.",
      "Trainer levels go on to 20, each bringing a look: the Green, Silver, and Crystal card themes, a gold rim, a halo, and gems for your emblem, neon and pastel clothes, a Master Ball pin, and at the top the Pokémon Master emblem and title.",
      "A weekend off never breaks your work streak, and a weekend day worked counts: Professor Oak tells you once, and the Today strip and the Trainer Card say so.",
      "The Your Trainer tab tells how many new choices wait to be tried, with a button marking them all seen at once.",
      "With more of Professor Oak's news waiting, his row says how many, and ✔ Got all is done with them at once, each kept in his notes.",
      "The Pokédex tab shows all its mons, only those still to catch, or only those caught, as you last left it.",
      "The Trainer Card and Settings show the way to the next Trainer level as a bar, with the XP left and what it brings.",
      "The Box's button counts the mons in it that can evolve now, like 📦 Box ✨ 2.",
      "Moltres and Articuno no longer wait on the calendar: Moltres comes in a heat wave, and Articuno in the calm after deep focus.",
      "The rested boost after a /compact lasts as long as the mon was tired: 5, 10, or 15 turns for a context past 60%, 80%, or 95%.",
      "Your mon walks the whole width of the scene, as buddies do, stepping back to its side when a party mon comes out.",
    ],
  },
  {
    version: '0.85.0',
    items: [
      "Trainer Lv. 10's Challenge brings rematches and the Battle Tower. The leaders you've beaten, and the Elite Four and the Champion once you're Champion, take a rematch once a day, their mons fully evolved at five levels over your best, each win bringing an item. The Tower runs battle after battle till one is lost, each trainer a level stronger, an item every seven wins. Both wait in the Gyms tab, its button marked (!) while a Tower run goes on.",
      "The Trainer Card's tab lists every achievement, ribbon, and Type Medal with how far along it is, each kind folded under its title and marked ✨ when something new is in it. A click on your partner has it hop with a flourish of its type, and the next shows off its signature move, as one on your trainer plays a gesture; while no partner is picked, the card offers the pick of one.",
      "New ribbons: Builder, Explorer, and Tester for 1000 edits, 1000 reads and searches, and 500 test runs with Claude, counted from this update on; Rematch Master for a rematch won with each of them; and Tower Ace, Master, and Legend for Tower streaks of 10, 25, and 50.",
      "Catch all 151 and Professor Oak hands you his diploma, framed in gold at the top of the Pokédex, with the Pokédex Master Ribbon and a Trainer Card framed in double gold.",
      "The night sky has the moon in its real phase, and under a full moon Clefairy and Jigglypuff come out more. On the map, a place you haven't worked a day at stays under fog, its card telling only how many days of work till the journey comes.",
      "A blue ? shows while Claude asks you something or waits for a plan's approval, and a boost at work shows under your mon's level with a green ↑ and its turns left: 💤 rested, 🥚 a Lucky Egg, 🔔 a Soothe Bell.",
      "Professor Oak offers your first buddy once a mon of yours can be one, except in Cozy mode, and tells what the Bicycle does as it comes and that Settings puts it away, its helmet after. After a trainer's battle, a button under the scene brings back the mon you had on show before switching, and a buddy that stepped in. The Birthday section leaves Settings once a birthday is saved (/pokemon birthday still changes it), a Settings search no longer counts what it hid as seen, what one session has seen new the others have too, and /pokemon settings marks what Cozy mode sets aside.",
    ],
  },
  {
    version: '0.84.3',
    items: [
      "An evolution ending just as your open sessions synced could lose the mon from your save; its record now always moves over to the evolved form.",
      "Needs, foes, quests, and the difficulty changed in one session now reach your other open sessions within seconds, so a need turned off never makes the mon faint elsewhere.",
      "Your trainer's rod and cheer no longer hold your mon away from its spot, so a hooked mon always walks in and a battle never stalls.",
      "Many smaller fixes: Lucky Egg and Soothe Bell turns kept when used mid-turn, a Rare Candy never spent for nothing, a buddy picked once however often pressed, a day counted once in your year in review, the birthday in Settings kept, the Journal set aside in Cozy mode, and Splash hurting no one.",
    ],
  },
  {
    version: '0.84.2',
    items: [
      "With more than one session open, the Today strip says what another has worth a look: a wild mon of a kind you haven't caught, a legend, a shiny, one of the story's, or a trainer's battle, with a toast the first time (none in Cozy mode).",
    ],
  },
  {
    version: '0.84.1',
    items: [
      "Jessie and James say their motto before they battle, a line at a time the first time they come and from their names on after, James with his rose and Meowth popping up at the end.",
      "A trainer's mon no longer waits for good when your mon was away as the battle began: your trainer comes to cheer once it has walked in.",
      "Settings' ✨ New and the Pokédex's New each have their own Polish word again.",
    ],
  },
  {
    version: '0.84.0',
    items: [
      "The three ways to play part ways: Trainer opens every feature with your Trainer level alone, Professor Oak telling you of each; Free can open them all at once; and Cozy is as idle as it gets, with no trainer walks, Journal, or difficulty, evolving on its own, and its autos topping up to a berry and a pet short of full.",
      "The welcome fits each way to play: in Free and Cozy mode any of the 151 can be your partner, picked from a list as in the Pokédex, Free mode asks whether the features open step by step or all at once, and Cozy's welcome is short. ◂ Back takes you a step back, and a ▶ Pokémon Intro button plays the theme.",
      "In Free and Cozy mode a mon you haven't caught is a guest: it grows with you, but stays out of your box, your Trainer XP, and the gyms. The difficulty and wild mons' hits can be changed from the start, and Trainer Lv. 10 brings the Challenge: Nuzlocke.",
      "What a Trainer level opens stands in a gold frame until you first see it, Professor Oak ends the welcome with a word for your way to play and tells what changes as you switch modes, and Settings has a Birthday section.",
      "A Trader after a mon you already have says so kindly, and a ✕ on an errand's person sends them off till tomorrow, plus fixes from full checks of the mod.",
    ],
  },
  {
    version: '0.83.0',
    items: [
      "The terminal is a full way to play: Professor Oak speaks in toasts, tips and his words name the commands, your trainer gets a look of their own (/pokemon look roll for another), and the welcome tells the ways to play, your name, and the difficulty.",
      "New commands: /pokemon name gives your trainer a name, /pokemon today shows your day, /pokemon help is short with /pokemon help all for the rest, and /pokemon news shows the latest update.",
      "The desktop band shows more and fits better: the Egg, the mon just hatched, a present, and the person of an errand at its left end, a tip on what they ask as you point at them, a short card for your mon, Oak's news counted beside ⇧, sharper big mons, and today's place running behind it all.",
      "Your trainer raises the ball in a buddy's row when the buddy made the catch, and buddies and your mon stay put while your trainer is over. The Eggs waiting their turn are listed in the Bag.",
      "Your mon warns you once when it gets hungry or lonely with its auto off, plus fixes from two full checks of the mod.",
    ],
  },
  {
    version: '0.82.0',
    items: [
      "Your trainer now and then brings the berry over when you feed your mon or a buddy, reels in a bite with a fishing rod in the colors of the rod in hand, eats a pączek on Fat Thursday, and splashes water from a bucket on Dyngus Day. A catch a buddy makes in its row has your trainer raise the ball there.",
      "Two buddies out now and then come over together for tag, a ring dance, or a ball passed round a triangle, and more pairs of types have games of their own: a campfire, catch with their minds, a kite, an ice slide, a tower of stones that topples, a butterfly over a flower, and a play fight.",
      "Standing idle, your mon now and then shows off one of its types: embers, bubbles, a leaf, sparks, snowflakes, and more.",
      "An uncommon or rare Egg that comes while you carry one waits its turn instead of being lost, and the babies are uncommon Eggs of their own, so a Pikachu Egg hatches a Pikachu.",
      "Your trainer goes first on the strip, a buddy waiting for them to walk out, plus fixes from two full checks of the mod.",
    ],
  },
  {
    version: '0.81.0',
    items: [
      "Three Polish holidays, in either language: Fat Thursday tosses pączki that feed twice as much, Dyngus Day splashes the scene and brings Water types, and Children's Day brings first forms, hatches Eggs twice as fast, and gives an Egg holding a gen 2 baby.",
      "Your trainer rides a bicycle across the scene on a trip and once a day with the Bicycle on, holds an umbrella in the rain and wears a bobble hat in Winter, raises the ball a special catch was made with, a legend's in a shower of sparkles, and hops at each Trainer level. A click on them on the Trainer Card plays a gesture.",
      "Buddies play the games of their types most often, and two buddies share the berry's dropped half between them.",
      "The map's legend folds away under its title, the Trainer Card leaves your projects off, a new save starts in your system's language, and gen 2 sprites are fetched ahead, so evolving and hatching work offline.",
      "Safer saves: a mon just caught is never lost to two sessions saving at once, a restore holds the other sessions off, and a long session backs up every hour. Plus fixes from a full check of the mod: the Pokédex stays within what a tab can draw, What's new shows the latest ten, and more.",
    ],
  },
  {
    version: '0.80.0',
    icon: '🇵🇱',
    title: 'In Polish',
    items: [
      "PokéClaude Mod speaks Polish: pick Polski in Settings, with /pokemon language pl, or in the corner of Professor Oak's welcome. The Polish follows the anime's Polish dub: Zespół R and their motto, Centrum Pokémon, the Elitarna Czwórka, and the types, the holidays, and a few key items in Polish.",
      "Buddies play the games of their types most often: hide-and-seek for a Ghost, floating for a Psychic, splashing for a Water, and sparks for an Electric.",
      "Through a battle with a trainer, your trainer cheers from behind your mon, on your side of the strip, and a trainer's mon is named as theirs, not as a wild one.",
      "A restore keeps the language you picked, and someone who gives you a mon as you meet them keeps what they said first in their bubble.",
    ],
  },
  {
    version: '0.79.0',
    items: [
      "Professor Oak calls early each week: the kinds you caught the week before, your Pokédex's count, and a hint of what's still missing and where to look.",
      "He rates your Pokédex as it passes 10, 25, 50, 75, 100, 125, and 151 kinds, each with a hint.",
      "Everything he tells is kept as his notes: 📜 Notes beside his buttons, the Journal's Oak filter, and /pokemon oak.",
    ],
  },
  {
    version: '0.78.1',
    items: [
      "A new save waits for you to evolve your mon: /pokemon evolve or the ✨ button, so you see it happen. /pokemon autoevolve has it evolve on its own, as before.",
      "The map of Kanto has a legend under it: what its dots and rings mean, from the mons caught at a place to someone waiting there.",
    ],
  },
  {
    version: '0.78.0',
    icon: '🧢',
    title: 'Make your trainer',
    items: [
      "Make your trainer: a gender, skin, hair, a cap, and colors for your clothes and backpack, picked part by part or rolled at random, in the welcome after your name, and any time in a Your Trainer tab of its own, opened by 🎨 Change look on the Trainer Card or /pokemon look. Keep up to six looks as presets to wear again, beside Ash's, always there.",
      "Your trainer stands on the Trainer Card, and walks over to your mon: with a coffee on the first turn of a morning and a torch on the first of an evening, for a high five when you win a badge, waving at a legend caught, and cheering it on through a battle with a trainer.",
      "More of your look comes along the way, marked ✨ till you try it on, and told by Professor Oak: hairstyles, colors, glasses, and a scarf with your Trainer levels; each gym leader's style, and their look as a preset; Team Rocket's uniform, a medium's robe, a lab coat, your rival's look, and the Champion's cap and cape from the story; Pokédex patches, a shiny cap, and a type's color for each gold Type Medal; a bike helmet, a fisher's and an explorer's hat, and an Ace Trainer's look on the journey; hats and a Poké Ball pin for the year's days; and a heart pin and a Link Cable with friends. Next to earn shows the four nearest, and how far along you are.",
      "The welcome and Settings compare the ways to play and the difficulties in tables, the ways to play starting with the type of play: full story, sandbox, or idle. As you choose your partner, the starters show off their moves in turn.",
      "Professor Oak tells each tab a Trainer level opens on its own, with its own button, and keeps every level's news for its turn, up to eight waiting.",
      "The Settings tab's Save section backs up now, opens the backups' folder, and brings a backup back with Restore and a Yes. It folds away like the other sections, its backups on their own. Each new version keeps the save as it was before it, as before-<version>.",
      "Trainer Cards are saved in ~/.claude/pokemon-photos/trainer-cards, beside the photos, and the Card tab's 📂 opens them.",
      "Trainer levels come at a calmer pace: the first ones spread over your first days, not a single afternoon, and Lv. 10 a few days later than before. A level reached already stays.",
      "Mew comes once every 1500 answered turns, not every 1000, so meeting it means a little more.",
      "Fixes from a full check of the mod: a restore reaches every open session at once; an Egg, a trade's evolution, and an evolution due are never lost to a busy moment or a session closing; a Lucky Egg or Soothe Bell adds to the turns left; an Everstone holds in Cozy mode too, and Cozy mode tells what its levels set aside once it ends; two sessions no longer give one reward twice; and moves aim at the foe in battle.",
    ],
  },
  {
    version: '0.77.0',
    items: [
      "Professor Oak under the scene of the Pokémon tab tells what you've won as it comes: each Trainer level and what it opens, Fast Travel, each key item and rod, each badge with its TM, the story's rewards, and the Hall of Fame, with a button to the tab it's about. His news waits its turn, Got it bringing the next, and he has a portrait of his own, big when the pane has room.",
      "Oak also tells, once, what a happening means the first time it comes: the rain, a downpour, a rainbow, a Bug, Pickup's find, a bite on the line, the Day Care's Egg, the mon tiring and waking refreshed, a faint, a mon ready to be a buddy and what buddies do together, evolving by friendship, a stone, or a trade, a favorite berry, a trick, a shiny, a Ditto, the mon of the day, and each special mon with how it comes.",
      "A task's reward now waits for you to take it, with 🎁 Take in the Pokémon tab or /pokemon pick, wherever you are. Its giver stays a while with their thanks, a ✕ sending them off, and someone waiting on you stays in view while Oak talks.",
      "Fast Travel opens the first time a place you've worked a day at holds something for you: someone to meet or to trade with, the story, or more the Silph Scope or the Safari Pass opens there. Trips go only to the places you've worked at, the rest faint on the map till the journey comes there.",
      "A new trainer meets each tab with a word on what it's for, hears a tip the first time a catch, a level, an evolution, an errand, the story, or a buddy comes, and sees the next Trainer level's unlocks in the Today strip.",
      "The Bag opens at Trainer Lv. 5 now, and the Journal at Lv. 7. The feed button shows the berry the next feed tosses, your garden's best first.",
    ],
  },
  {
    version: '0.76.0',
    items: [
      "The story and the errands come on Fast Travel trips too: a stop or a person waiting at the place you travel to meets you there, so the story no longer takes rounds of the journey to finish. Once the story is won and you are in the Hall of Fame, a trip brings that place's legend too.",
      "Marowak's ghost haunts the Pokémon Tower once the Silph Scope is yours, before Team Rocket and Mr. Fuji there: it can't be caught, but worn out it finds its rest, and the Channeler gives you its Cubone.",
      "The story gives key items: the Silph Scope now comes from the Rocket Hideout, Mr. Fuji gives the Poké Flute with the Soothe Bell, and the President of Silph Co. a Master Ball, a second one coming with the Hall of Fame.",
      "The trades of Red and Blue: Traders at Kanto's places swap their Mr. Mime, Jynx, Farfetch'd, Nidorina, Lickitung, Electrode, Seel, and Tangela for a mon of yours, asking first; the first five come no other way. And the starters come as gifts, as in Yellow: Bulbasaur from a girl on Route 4 once you have cared for your mons, Charmander on Route 24, and Squirtle from Officer Jenny after Lt. Surge's badge.",
      "A middle form, like Ivysaur or Kadabra, comes wild only once you have caught its first form, and the Pokédex says so.",
      "The Trainer Card's Journey: your badges, the story, Kanto, and the Pokédex as bars, and your next three goals. The tabs are split into sections with a title and a line, like Kanto in the Pokédex and Earned as you go in the Bag.",
      "Smaller item pictures in the Bag, new berries and garden plants, berries for your mon drawn sharper, and redrawn Link Cable, Itemfinder, Super Repel, Safari Pass, Bicycle, and fossils.",
      "A mon that evolved from a kind you caught now always marks its new form in the Pokédex, older records included, like a Dragonite evolved from a Dragonair of long ago.",
    ],
  },
  {
    version: '0.75.0',
    items: [
      "Buddies keep your mon company: now and then, while your mon is free, a buddy leaves its row and walks into your mon's, hearts rise as they meet, and they kick a ball to each other a while, a little happier for it; with a buddy out your mon eats its berry's edges, still a full feed, and drops the middle to each buddy, which walks over and eats it, even when your mon is already full; and asleep with your mon, a buddy walks home under it to nap.",
      "Each play is a game picked at random: ball, or one of its type or your mon's, a floating ball for Psychic types, hide-and-seek for Ghosts, splashing for Water, sparks for Electric; now and then a friendly spar instead, and once a day a gift for the Bag. Cozy mode keeps the visits and leaves spars and gifts out.",
      "Buddies come over to cheer your mon's new level, a catch, a badge, or an evolution, keep it company after failed calls or a faint, and greet you back after a break; each kind of visit noted in the journal once a day.",
      "Lighter tabs: a journal entry or a mon's records now draw again only the tabs that show them, not every tab, the Trainer Card reads only what it shows, the tabs check the save only for the tabs open, and a quiet tab draws again once an hour, not every minute, so the desktop gets less to draw while Claude works.",
      "In a fight your buddies cheer your mon on, named as the foe arrives, each lending a Helping Hand: 10% more to its moves.",
      "More with buddies: a race across your mon's strip, the faster by level winning; games two types make together, steam for Fire and Water, a little storm for Electric and Water, a flower for Grass and Water; a buddy copying a move your mon just used, not always well; with auto feed on, a buddy bringing your hungry mon its berry; tests that pass bring a buddy over to cheer, tests that fail to comfort; and once a battle, a buddy close to your mon and to you joining its move, the hit landing half again as hard.",
      "Games grow livelier: now and then a kick falls short and its kicker runs after the ball; the floating ball is lobbed from head to head, and the Psychic of the two lifts the other off the ground a while; hide-and-seek has the buddy fade away and pop up on either side of your mon. And a buddy and your mon grow a bond with every game they finish: at 10 they dance together, at 25 one gives the other a piggyback ride, a Ghost floating over it, and at 50 the buddy teaches your mon one of its moves now and then, once a day at most. The Party tab shows each buddy's bond; Cozy mode grows no bond and leaves dances and rides out, but a bond earned before still teaches its moves.",
      "Anniversaries: a year to the day after you met your mon or a buddy, and every year after, a buddy brings a cake, the day is noted in the journal, and a Rare Candy goes in the Bag, Cozy mode leaving it out. Mons met before dates were kept get theirs from the Pokédex, written down once.",
      "Each kind of mon has a favorite berry, growing its friendship twice as fast, found out the first time it eats one; and as a mon grows fond of you it learns tricks, the spin, the dance, and the flip, playing one now and then when petted. /pokemon stats shows both.",
      "Mon size in Settings, or /pokemon monsize: large, big, medium, or small caps how big the mon grows on the desktop as the pane widens; big is the size it always had.",
      "Moves come with levels: a mon knows its first two moves from the start and learns the rest as it grows, all of them before it evolves, each one toasted and noted in the journal. An evolved mon takes its new form's moves, those its level has reached.",
    ],
  },
  {
    version: '0.74.0',
    icon: '🤝',
    title: 'Friends',
    items: [
      "Friends: /pokemon friend gives your code and adds a friend's, and once a day at most their partner drops by your scene while you work, hopping with a heart beside your mon.",
      "The 💌 Friends tab along the Pokémon tab's top, opening with the Trainer Card at Trainer Lv. 3: your friend code to copy, a field to add a friend's, your friends, a field for what a friend sent you, a box, a thank-you, or a cheer, and Mystery Gift: today's box made with its note, its redeem line or code copied at a press.",
      "A friend's code carries their Trainer level, badges, and mons caught, shown beside them in the Friends tab, and their partner leaves a berry or a Potion as it visits, once the Bag opens.",
      "Thanks and cheers: /pokemon thanks, or the Friends tab's 💌 thank-you button, gives a thank-you for a friend's Mystery box, /pokemon cheer <friend>, or 📣 Cheer, a cheer for a friend, once a day; opened with /pokemon redeem, their mon warms to them twice as fast for 10 turns.",
      "Your bond with each friend grows with their visits, boxes, thanks, and cheers, from Acquaintance to Pal to Best Friends, and your first Best Friends earn the Friendship Ribbon.",
      "Your Trainer Card as a picture: /pokemon card png, or the Card tab's 🖼 button, saves the simple card as a PNG, taken by Edge or Chrome with no window, and shows it in its folder, ready to paste in a chat.",
      "/pokemon check looks your save over, its mons, its Pokédex, and its backups, and says it's healthy or what's wrong; the Settings tab ends with a Save section saying the same, with the newest backups.",
      "With several Claude sessions open on your save, a dim 🔗 and the number open sit in the Pokémon tab's bottom left corner, naming their projects as you point at it.",
      "A note with your Mystery box: /pokemon gift <words> hides up to 40 characters of them in the code under your name, and your friend sees them with 💌 only as the box opens.",
      "With debug on, every tab says DEBUG in its bottom left corner, as the Pokémon tab does.",
      "After a run of failed calls your mon's bubble holds a warm heart, and the first call that works after it, it hops with you.",
      "A tired mon no longer dozes off between its moves at a foe awake in front of it, a Snorlax the Poké Flute woke among them: it stays up for the fight.",
    ],
  },
  {
    version: '0.73.0',
    items: [
      "Pickup shows: a mound of earth comes up beside your mon, clods flying, and what it found rises out of it for a moment, its picture in the mon's bubble.",
      "The Pokémon tab's buttons drawn as icons name their tab in a chip to their left as you point at them, and the 🎧 says its words over it, nothing in the row moving.",
      "Focus keeps the pane quiet: its buttons as icons, and the Today strip down to Today, the day behind ▾. The minutes left show over the 🎧 in the corner, Cozy mode as well.",
      "A ✈ Trip in the Today strip while a trip is still to take today, opening the map.",
      "The Party tab tells what a working mon is at: the tool its subagent runs, or its thinking.",
      "A buddy is one of the party now: any party mon of Lv. 30 or more can be made a ☆ Buddy in the Party tab, walking beside your mon instead of working, and one taken out of the party goes back in its ball.",
      "The map rings the next day's place faintly beside today's, and pointing at a place names it, and a click on it shows its card under the map: its mons caught and those still missing, when the journey comes there, and a hint of who waits there. Fast Travel goes to the place clicked.",
    ],
  },
  {
    version: '0.72.1',
    items: [
      "A feed counts, for the card, the day's quests, and the errands, once the berry is eaten, not when it's thrown, and a buddy takes one berry at a time, as the mon on show does.",
      "Your rival and Team Rocket start in one session at a time, Jessie and James count for the week only once they come, and a trainer due as Cozy mode comes on waits for another mode.",
      "A legend, Snorlax, or a trainer due while another battle or a Bug is on waits up to half an hour instead of being missed, a caught Snorlax blocks the road no more, and a Ditto in disguise comes at the level of the mon it looks like.",
      "A mon traded in counts toward your Trainer level only for the levels it grows with you, and a backup restored keeps your unlocks and a Master Ball spent.",
      "Fishing's ten minutes between bites hold across all your sessions, a mon that evolves mid-battle fights a trainer's mon as its new form, and a trainer's battle ends as a faint would when your mon runs away or is lost in another session.",
      "The tabs show what a command or a click changed at once, and a Master Ball thrown stays spent while it shakes.",
    ],
  },
  {
    version: '0.72.0',
    items: [
      "Fast Travel, once you've worked a day at every place of Kanto: one trip a day, from the map or /pokemon travel <place>, brings a place's wild Pokémon and fishing till the day ends, the journey, the story, and the errands waiting where they are. The map shows under the Pokédex, or with map off in a Map tab of its own that a button there opens.",
      "The Pokédex tab folds a list of each type under its pages: the species of it caught, as a bar and a count, and its Type Medal, opened by a click on its title. Cozy mode leaves it out.",
    ],
  },
  {
    version: '0.71.0',
    items: [
      "The 👥 Party tab: the mon on show, your party, and your buddies, each with its HP and what it's up to, and buttons to heal them from the Bag, send the mon on show to the Pokémon Center, order and pick the party or let it pick itself, and tie a mon to an agent type. /pokemon party up, down, auto, and picked do it too, and the Box marks a pick ⚑.",
      "In the Party tab each mon tells how far it is from evolving, the Bag's stone or Link Cable and its friendship of 220 counted, and its ⚔ opens its moves, the next TM its work brings, and a button for each TM in the Bag it doesn't know. The Box's card tells the same of evolving.",
      "The 🪪 Card button opens a Trainer Card tab: the card simple, framed in its theme, with radio buttons for the frame, a button opening the full card in the browser, and buttons saving the simple or the full card to a file. /pokemon card simple saves the simple one.",
      "Two new achievements on the Trainer Card: Mystery Gift, for a gift made for a friend and one opened from them, and Trader, for a Pokémon traded away and one taken in.",
      "📷 at the Pokémon tab's foot, or /pokemon photo, saves a photo of the scene, the mon, its buddies, and today's place, as a page under ~/.claude/pokemon-photos, and opens it.",
    ],
  },
  {
    version: '0.70.0',
    items: [
      "The Today strip at the top of the desktop's Pokémon tab: today's place, the day's quests, your streak, focus, and the errand under way, in one line, and a click on ▾ shows the lines behind it. Cozy mode leaves it out.",
      "Toasts that come close together come out as one, the first at once and the rest a moment later, or as soon as the turn, command, or click that brought them ends. /pokemon toasts important, or Settings, keeps only the important ones: a catch, a level, an evolution, a badge, the story.",
      "Focus, for 30, 60, or 120 minutes from /pokemon focus or Settings: no wild mons, fishing, Bugs, rival, or Team Rocket, and only the important toasts, in every session, told when it is over. Your mon still grows with your work. The 🎧 in the Pokémon tab's bottom right corner, its words showing as you point at it, starts it for as long as last time, an hour at first, and stops it.",
      "On the Indigo League, a wild battle shows in the Today strip: the foe, its level and types, and how your mon fares against it.",
      "Settings can be searched, the settings filtering as you type, and each section folds away by a click on its title.",
      "A sleeping Snorlax lies across the way already, its Zs rising, and once woken hops up with a \"!\" before the fight.",
      "A ✨ button naming the form stands beside the mon that's ready to evolve, under its meters.",
      "The Gyms tab puts the fight ahead in a gold frame under the leader, its Challenge or Face button big in the middle, with its sections titled.",
      "The mons grow with a wider Pokémon tab up to a size of their own, and past it the scene widens on its left instead, its ground, scenery, and decorations running on, a wild mon striding in as soon as before. The buttons along its top wrap onto a second line, and go as their icons only once two lines aren't enough. A narrow Pokémon tab draws compact: the Today strip as icons and numbers, and the big rows' pictures smaller.",
      "The frames, the speech bubbles, and the bars take their colors from the app's theme, light or dark.",
      "The buttons along the top of the Pokémon tab leave out the tabs open already, each coming back once its tab is closed, and debug mode says DEBUG small in the tab's bottom left corner.",
      "A gym leader, your rival, or Team Rocket gets a big row of their own under the scene when the pane has room for it, as an errand's person does: a picture twice as detailed, with eyes, brows, and shading the small one has no room for, their words in a speech bubble through the battle and after it, the balls of their team, and their buttons. Without the room they stay in the strip over the scene.",
      "Big buttons stand in frames so they read as buttons: gold for a fight, 🥚 Hatch!, and 🎁 Open!, grey for your gym picks, 🧺 picking the garden, using an item, a mon's card in the Box, an errand's Take, and the welcome's. The fields to type in stand in frames too: a friend's trade code in the Box, with a 📥 Bring in button beside it, the Settings search, and your name in the welcome.",
    ],
  },
  {
    version: '0.69.0',
    icon: '🥊',
    title: 'Your rival Blue',
    items: [
      "Your rival Blue: six stops on the way to the Indigo Plateau, from Route 22 to the S.S. Anne, the Pokémon Tower, and Silph Co., each on its place's day once you have the badges for it. He comes instead of a wild mon and your work battles him as it does a leader, his starter the one that beats yours. Lost, or missed on a short day, he's back the next day of work; all six won, the Rival Ribbon.",
      "Team Rocket: a grunt after the fossils at Mt. Moon, the Rocket Hideout under Celadon's Game Corner with Giovanni at its end, the Pokémon Tower where they hold Mr. Fuji, and Silph Co., where Giovanni waits again. A Rare Candy, a Soothe Bell from Mr. Fuji, and a Lapras from Silph Co. come of it, and the Rocket Buster Ribbon.",
      "Jessie, James, and Meowth turn up once a week or so, motto and all, and blast off again when beaten. On the Indigo League a Rocket who beats you steals an item from your Bag, never a key item or a TM, and you get it back by beating them.",
      "The Bag, the Today strip, and the map tell where your rival and Team Rocket wait next, and each stop won counts toward your Trainer level.",
      "Your buddies are part of the journey too: their rows on the desktop have today's place, its mood, the sky, and an event's decorations behind them, as your mon's scene does.",
      "On the desktop the line under your mon's meters stays put, empty until a battle's buttons take it, so nothing moves as one starts.",
      "Wild mons grow with you: they're met at your Trainer level and 5, a few levels more by chance, and join your box at the level you met them, a legend at its own. Caterpie, Weedle, Metapod, and Kakuna stay under the level they evolve at.",
    ],
  },
  {
    version: '0.68.0',
    items: [
      "Errands: people met on their place's day ask for a hand, under the scene on the desktop's Pokémon tab with their picture, what they say, and their task's bar, and small at the band's left end, the task moving on with your work on any day. The Bag lists the ones running, and who still waits where, the Today strip and the map mark their places with 💬, and /pokemon pick takes what they offer.",
      "Fossils: at Mt. Moon, Super Nerd Miguel digs with you for 25 turns, and you pick the Helix or the Dome Fossil, the other dug out on a later visit; after Brock's badge the Pewter Museum's scientist on Route 3 gives the Old Amber for 3 Rock-type catches. On a Cinnabar Mansion day the Lab takes them, and in 3 hours of your work brings back Omanyte, Kabuto, or Aerodactyl, at Lv. 30.",
      "Gifts: a girl in Celadon gives her Eevee, Lv. 25, for 10 pets and feeds of your mons, the Saffron Dojo's Karate Master on Route 5, after Sabrina's badge, Hitmonlee or Hitmonchan, Lv. 30, for 10 wild mons worn out before they land a hit, while wild mons hit back, and on Route 4 the Magikarp salesman his Magikarp, no refunds.",
    ],
  },
  {
    version: '0.67.0',
    items: [
      "Snorlax sleeps across Route 12 and Cycling Road, the day's first wild mon there, wandering off after half an hour's nap, and a Poké Flute button by the battle buttons wakes a sleeping foe at a press.",
      "Ghosts at the Pokémon Tower: until your fourth badge brings the Silph Scope, its mons come as a Ghost no one can tell, hit, or catch, and fade away.",
      "Fishing rods: the Old Rod from the start, biting one time in three and mostly hooking a Magikarp, the Good Rod with the third badge, the Super Rod with the sixth, which bites two times in three and now and then hooks a Dratini. The Bag shows the rod in hand with a picture of its own, and the Pokédex's Today strip names it on a day to fish.",
      "The day's summary tells the place it was worked at, a mon's Box card its favorite place, and the Trainer Card shows Kanto: the places worked at and the legends caught.",
      "The Box filters by type, the types of your box's mons as radio buttons.",
      "Key items that come with your progress, each in the Bag with a picture of its own: the Great Ball with the second badge and the Ultra Ball with the fifth, holding mons better; the Master Ball with the Hall of Fame, kept for Mewtwo or Mew; HM Surf and the Safari Pass with the fifth badge; HM Flash at 10 species caught, the Itemfinder at 30, the Super Repel at 50; and the Bicycle at a 15-day streak, which Settings can put away.",
    ],
  },
  {
    version: '0.66.0',
    items: [
      'Legends at their places: Zapdos on Power Plant days, Articuno at Seafoam Islands, Moltres on Victory Road, and after the Hall of Fame Mewtwo in Cerulean Cave, now and then among the wild mons until caught, more often before your first legend.',
      "Pickup finds a place's item now and then: a Moon Stone at Mt. Moon, a Thunder Stone at the Power Plant, a Water Stone at Seafoam, a Fire Stone at Cinnabar, and any stone in Celadon.",
      'Fishing: on Vermilion Harbor, Route 21, and Seafoam days, a tool call of a minute or more casts a line, its bobber on the band, and as it ends something may bite.',
      'The garden grows ten times slower, Oran and Pecha ripening in 400 tool calls, Razz in 600, Sitrus in 1,000: some 15 berries on a busy day rather than a hundred and more.',
      'The Trainer Card is shorter: the year in review splits into its mons and its work side by side, and the Bag is a row of small chips, what each item does shown on hover.',
      "The Kanto Tour Ribbon for a day's work at each of the 25 places, the places a mon is found at in its Pokédex entry, and a mood for some: night over Mt. Moon and the Pokémon Tower, snow at Seafoam, embers at Cinnabar, sparks at the Power Plant.",
    ],
  },
  {
    version: '0.65.0',
    icon: '🗺️',
    title: 'Routes',
    items: [
      "Routes: each day of work takes you to the next place of Kanto, Route 1 to Cerulean Cave, its scenery behind your mon and about half the wild mons that come by chance ones found there. The Pokédex tab tells where you are and which of its mons you haven't caught, /pokemon map lists every place's mons caught, and a map of Kanto under the Pokédex tab can be turned on in Settings.",
      'Ribbons for the hours you work together: Work at 10 h, Partner at 50 h, Best Friends at 100 h, on the Box card, and the week sums up with the mon of the week, the one you spent the most time with.',
      'The Shiny Charm, for every mon of the Pokédex caught but Mew: shinies come three times as often. A Day Care Egg from a mon another trainer sent you is four times as likely to be shiny, the Masuda method.',
      'A release bin: a mon released waits a week, and /pokemon release undo or the Box tab brings it back just as it was.',
      'When the desktop app is slow to draw, the mod sends it the next frame only once it drew the last, so it never falls behind and shows the scene as it is now, a feed or a move included.',
    ],
  },
  {
    version: '0.64.1',
    items: [
      "Trades are safer: a nickname or trainer name in Japanese, emoji, or other wide characters no longer makes a code that can't be read, a code is read back before the mon leaves, a double click sends one code, and a code can't come in twice by adding letters to it.",
      "A mon that ran away still counts as yours, since catching its kind brings it back, so no trade or evolution takes its record over, and its card and replies say it ran away rather than that you have one.",
      "Words pasted after a trade code, like a thank-you, are left out rather than spoiling it, and the clipboard taking long no longer holds up the next trade.",
      "Cozy mode hides the Plateau run's next-trainer and Potion buttons too, a buddy reaching its level no longer says it can evolve into a kind you have, and turning debug off stops the probe in every session.",
      "A gym won before the Bag opens keeps its TM waiting, and gives it once the Bag opens, where it used to be lost when the mon knew its move already.",
      "Two sessions can't win one badge twice or skip a trainer of a Plateau run between them, a hit landing after you run from a gym battle takes nothing, and a TM is only used once taken from the bag.",
      "Gym battles draw lighter, the best mon to switch to worked out once a second rather than every frame, and the Gyms tab reads the save only when it draws anew, while badges, a Plateau run, and trades from another session show in the tabs at once.",
    ],
  },
  {
    version: '0.64.0',
    items: ["A mon's diary: its card in the Box tab tells when you met and how long you have worked together, in hours, days, and turns, counted from the turns it is on show or a buddy for. A mon you had before tells its date from the Pokédex, and its time from now on."],
  },
  {
    version: '0.63.1',
    items: ["On the desktop the mon's pane always gives the Egg and a present a row of their own under the mon and its buddies, where it used to squeeze them into the scene though there was room."],
  },
  {
    version: '0.63.0',
    items: [
      "Trades: /pokemon trade <mon> sends a mon of your box to a friend as a code, with its level, colors, nickname, and TM moves, and /pokemon trade import <code> brings one in. It leaves your box for good once you confirm, the save backed up first, and on the desktop the Box card's 🔁 Trade button copies the code for you. The Box tab's Trades section takes a friend's code, and copies the ones you sent again.",
      'A Kadabra, Machoke, Graveler, or Haunter that comes in a trade evolves as it arrives, as in the games, and your own code sent back to yourself counts as a trade too.',
      "The day's and the week's journal summaries count the gym badges you won, and a 🏆 Hall of Fame entry.",
      'Cozy mode sets trades aside, as it does gyms and the garden.',
      "A mon no longer evolves into a kind your box holds already, which took over that mon's record: its card says so, and its Evolve button stays away until you trade or release the other.",
    ],
  },
  {
    version: '0.62.1',
    items: ['Cozy mode sets the gyms, the Indigo Plateau, and the berry garden aside too, so as little as can happens around your work. Your badges, your Hall of Fame, and your plots wait in the other modes as they were.', 'The Pokédex leaves out the Type Medal nearest its next tier, which the Trainer Card still counts.'],
  },
  {
    version: '0.62.0',
    icon: '🏆',
    title: 'The Indigo Plateau',
    items: [
      "The Indigo Plateau: with all eight badges and a mon at Lv. 55, the Elite Four, Lorelei, Bruno, Agatha, and Lance, then Champion Blue, your rival, whose last mon is the starter that beats yours. /pokemon gym or the Gyms tab's Face button takes each on.",
      "A run starts only with a ready team, the mon on show and its party: every one at Lv. 30 or more, and one fully evolved. They come one after another: your mons keep their HP between battles, so switch and heal as you go, and a loss starts the run again from Lorelei.",
      "Between battles a Face button for the next trainer and a Potion button wait over the scene, and in battle the trainer shows which of the five they are. The Gyms tab checks your team against the rule, with buttons that swap a mon short of it for your best spare one.",
      "Beating the Champion sets fireworks off over the scene and enters your mons into the Hall of Fame, in the Gyms tab, on the Trainer Card, and in the journal, with a Rare Candy, a Max Revive, and a green laurel around your Trainer emblem.",
    ],
  },
  {
    version: '0.61.0',
    icon: '🏟️',
    title: 'Gyms',
    items: [
      "Gyms, opening with the Trainer Card at Trainer Lv. 3: eight leaders to beat one after another, each with a badge. Once one of your mons is strong enough, the gym is told open, and the Gyms tab's 🏟 Challenge, or /pokemon gym, takes it on.",
      "In Indigo League the leaders' mons come up close to your mon's level, so the gyms stay a fight. Win or lose, the leader has their say over the scene.",
      "Big wild mons, like Onix and Gyarados, now come to a narrow pane on the desktop too: the scene scales down to fit the battle, where they used to skip it.",
      "A leader waiting for your challenge marks the 🏟 Gyms button with (!). On the desktop band, an event's decorations now run its whole width, under the Egg and the leader.",
      "The leader's mons come out in turn and your work fights them, and types matter: the Gyms tab shows the leader's team, tells the types strong there, picks your best mons for it, and shows one at a click.",
      "Mid-battle, a mon of yours with the edge over the leader's mon gets a 🔁 Switch button, which sends it in without ending the battle. The leader and the button show in the pane, and in the band too when the mon is there.",
      'Each leader is drawn in pixels, as Professor Oak is: in the Gyms tab with a word for you, and over the scene while you battle them.',
      "Each leader also gives their TM from Red and Blue, Brock's Bide to Giovanni's Fissure: the mon that won learns it, or, knowing it already, it goes to the Bag's TMs for another mon. Badges won before bring their TMs once.",
      'In the terminal, the leader you battle is named in a line beside the scene, with a ball for each of their mons.',
      'The 🏟 Gyms tab and the Trainer Card show your badges, and all eight crown your Trainer emblem. The card\'s old badges are Ribbons now, each one you held kept.',
    ],
  },
  {
    version: '0.60.0',
    items: [
      'Pickup: now and then, as a turn ends, your mon hops and digs something up, mostly a berry or a Potion, and once in a while something better.',
      "The journal sums up each week too: the first turn of a new week writes the last one's days, turns, catches, mons of the day, and the mons that grew most.",
    ],
  },
  {
    version: '0.59.1',
    items: ['A commit or a push Claude makes that works gets a hop and a check mark, as passing tests do. A merge conflict makes the mon flinch, as any failed command does.'],
  },
  {
    version: '0.59.0',
    items: [
      'A mon of the day: each day one wild species you have yet to catch turns up more often, about one encounter in eight, until you catch it.',
      'The Pokédex names it under its goals and marks its cell 🌟, it says so as it comes, and its catch goes in the journal.',
    ],
  },
  {
    version: '0.58.0',
    items: [
      'Autos, under Auto in Settings: auto catch throws a ball at a worn out wild mon, auto hatch and auto open hatch a ready Egg and open a present, and auto feed and auto pet look after a hungry or lonely mon, up to half its meters, so the rest is yours to give.',
      "They're on by default in Cozy mode and off in the others, and each stays as you set it.",
      'A party mon now earns XP for the subagent it came out for, so your box grows from the work itself.',
    ],
  },
  {
    version: '0.57.4',
    items: [
      "The click and pointer layer over your mon no longer starts anew with every frame of its walk, which kept the desktop busy and made the mod's buttons fail while Claude worked.",
      "If the desktop still can't keep up, the buttons show as plain text for a moment instead of an error, and come back as soon as the turn ends.",
    ],
  },
  {
    version: '0.57.1',
    items: ['A Trainer emblem that grows with your level: a Poké Ball, a Great Ball, an Ultra Ball, a bronze, silver, then gold wreath, a ribbon, a star, sparkles, and at the top a Master Ball. It shows in Settings, beside each level the emblem it brings, and on the Trainer Card.'],
  },
  {
    version: '0.57.0',
    items: [
      'Trainer levels: a new trainer starts with the mon alone, and the Box, Pokédex, Trainer Card, Eggs, Journal, Garden, Bag, buddies, quests, and the last settings open a level at a time, each told once as it opens.',
      'Trainer XP comes from everything you do: answered turns, catches, levels grown, evolutions, Eggs hatched, and petting and feeding. A save from before counts its whole past, so yours keeps everything open.',
      'The Settings tab shows your Trainer level on top, with what each level opens; /pokemon trainer says it too, and /pokemon showall opens everything at once.',
    ],
  },
  {
    version: '0.56.0',
    items: [
      'A berry garden, in the 🌱 Garden tab: each tool call that works waters its three plots, and Oran, Pecha, Razz, and Sitrus Berries grow from a sprout to a ripe bush.',
      'Auto garden, on by default, plants the empty plots and picks the ripe berries for you, so it tends itself beside your work. /pokemon autogarden, or Settings, turns it off.',
      'Picked berries go to the bag, and the next feed uses one: it fills twice as much as a berry tossed from nowhere.',
    ],
  },
  {
    version: '0.55.1',
    items: ["Pointing at a mon shows more on its card: the friendship it needs to evolve, the stone or trade it takes and the level its Evolve button shows from, an Everstone holding it back, and a Lucky Egg's or a Soothe Bell's turns left."],
  },
  {
    version: '0.55.0',
    items: [
      'The Box orders your mons by level, Pokédex number, friendship, or newest catch, and can show only the ones that can evolve now, marked ✨.',
      'The Pokédex shows a bar of how many you have caught, how many seen are still to catch, and the Type Medal nearest its next tier.',
    ],
  },
  {
    version: '0.54.2',
    items: ['Open tabs draw again only when what they show has changed, not every few seconds, so the desktop has less to do while Claude works.'],
  },
  {
    version: '0.54.1',
    items: ["With /pokemon autoevolve off, a mon that reaches its evolution level, or its friendship, gets a ✨ Evolve button too, so it evolves when you say."],
  },
  {
    version: '0.54.0',
    items: [
      "A button under the scene evolves your mon with a stone, or the Link Cable, once it has the item and reaches Lv. 30, or Lv. 40 for a family's third form. In Cozy mode it needs no item.",
      '/pokemon stones, or Stone evolution button in Settings, turns the button off. /pokemon evolve and the Bag still evolve at any level.',
    ],
  },
  {
    version: '0.53.3',
    items: [
      'Smoother animations while Claude works: a new frame draws only the scene again, not every tab, so attacks and Poké Balls play out mid-task.',
      '🥚 and 🔔 under your mon\'s level count the turns a Lucky Egg or a Soothe Bell has left.',
      'Settings fits a narrow pane, listing each choice under its row.',
      'Daily quests turn on and off with one button, like the other settings.',
      'This What\'s new tab, once after each update. /pokemon news opens it again.',
    ],
  },
  {
    version: '0.52.3',
    items: [
      'Cozy mode: wild mons still come to be caught, but none hits back, no mon faints, and items, Eggs, and quests wait for another mode. Pick it in Settings, or /pokemon mode cozy.',
      'Professor Oak\'s welcome starts by asking how you\'d like to play: Trainer, Free, or Cozy.',
      'The Bag tab: your items as pictures, filtered by kind, and a button for each mon an item works on.',
      'Settings compares the difficulties and the modes side by side.',
      'Cozy mode keeps quiet: the pane\'s top row keeps the Pokédex, Box, and Settings, and only the big moments toast.',
    ],
  },
]

export const LATEST_NEWS = NEWS[0].version

// An entry's headline, its icon and title, for one that brought something big
export const headlineOf = (entry) => (entry.title ? entry.icon + ' ' + t(entry.title) : null)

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

// The entries as the terminal says them, every one unless given fewer, as /pokemon news says the
// latest and /pokemon news all every one, given the version you had before marked
export function newsText(entries = NEWS, before = null) {
  const lines = entries.map((n) => n.version + '\n' + (n.title ? '  [' + headlineOf(n) + ']\n' : '') + n.items.map((item) => '  • ' + t(item)).join('\n'))
  const at = beforeAt(entries, before)
  if (at >= 0) lines.splice(at, 0, '── ' + beforeLabel(before) + ' ──')
  return t("What's new") + ':\n' + lines.join('\n')
}
export const latestNewsText = () => newsText(NEWS.slice(0, 1)) + '\n' + t('/pokemon news all lists every update.')
