<div align="center">

# PokéClaude Mod

**A Pokémon journey that lives beside your Claude Code session: a pixel partner that reacts to
everything Claude does, grows with your work, and sets out with you across Kanto.**

</div>

```bash
claude plugin marketplace add https://github.com/ReLost/pokeclaude-mod.git
claude plugin install pokeclaude-mod@local-mods
```

The repository is private for now, so git needs your GitHub login once:
`git ls-remote https://github.com/ReLost/pokeclaude-mod.git` asks for it. Installed this way, the
mod comes with its [updates](#updates). To work on it from a clone of your own, see
[Hack on it](docs/HACKING.md).

Then start a session: Professor Oak welcomes you and helps you pick your partner. In the
terminal the band walks you through the same, a line at a time, and `/pokemon help` lists what
to start with.

> [!TIP]
> In the terminal, it works best in kitty, Ghostty, or a recent iTerm2, which draw images, so the small band keeps every pixel. iTerm2 also needs images turned on in the `env` block of `~/.claude/settings.json`:
>
> ```json
> {
>   "env": {
>     "CLAUDE_CODE_FORCE_TERMINAL_IMAGES": "1"
>   }
> }
> ```

[Why you'll keep it on](#why-youll-keep-it-on) · [Gameplay](#gameplay) · [Three ways to play](#three-ways-to-play) · [The Ranch](#the-ranch) · [Research](#research-tasks) · [Kanto](#a-journey-through-kanto) · [Commands](#commands) · [Updates](#updates) · [Requirements](#requirements) · [Learn more](#learn-more) · [Credits](#credits)

## Why you'll keep it on

- 🔎 **It watches Claude work.** A pencil for edits, a magnifier for reads, `>_` for shell commands, a TM disc for skills.
- ⚪ **Every subagent is a Poké Ball.** A mon from your box steps out to work beside yours, and goes back in when the subagent reports back. On a narrow pane it waits in its ball; the first time, Professor Oak tells you how it goes.
- ❓ **It tells you when Claude needs you.** A blue "?" while Claude asks something, a red "!" when a turn has waited a while for your word.
- 💦 **It flinches when a tool fails**, and ✅ **cheers when your tests pass**.
- 📈 **It levels up as you ship.** Every answered turn earns XP, and mons evolve at their levels from the games.
- 🎀 **Your work earns ribbons**, and 🔥 **your streak counts workdays**, so a weekend off never breaks it.
- 🫐 **It needs you too.** Feed it and pet it, or it gets hungry and lonely.
- ⚡ **It fights.** 140 moves, each with its own pixel animation.
- 🌿 **Wild Pokémon show up.** Your work wears them down and a Poké Ball catches them; some come only for a reason of their own.
- 🐛 **A failed command can bring a Bug**, and 🥚 **Eggs hatch as you work**.
- 🏟 **Gym leaders wait**, and 🗺️ **every day of work is a step through Kanto**.
- 💬 **People ask for a hand**, and ⚔️ **your rival and Team Rocket cross your path**.
- 🏡 **Your box lives on a Ranch** of its own, and 🔬 **every kind has research tasks**, as in Legends: Arceus.
- 🎨 **All 251 Pokémon of the first two generations**, each in default and shiny: Kanto's 151 from the start, and Johto's 100 once you get there.

## Gameplay

The mod keeps to the side of your work: most of it runs on what Claude does, and what's left for
you takes a click. Every detail of every feature is in
[the game in detail](docs/HOW-IT-WORKS.md#the-game-in-detail).

### Your first day

- 👋 Professor Oak welcomes you and asks how you'd like to play.
- 🧢 He asks your name, lets you make your trainer, and has you pick a difficulty.
- 🌱 Then you pick your partner: Bulbasaur, Charmander, or Squirtle, or in Free and Cozy mode any of the 151.
- 🎂 Last he asks your birthday, for a party and a present on the day; Skip leaves it for later, and `/pokemon birthday` saves it any time.
- ☕ Cozy mode skips the questions, the birthday too, and goes straight to your partner.

### Your trainer

![A few trainers: Ash, one in a hat, Misty's and Lt. Surge's looks, a Champion in a cape, and a witch's hat for Halloween](docs/trainers.svg)

- 🎨 Make your trainer as you start, and change the look any time with 🎨 on the Trainer Card or `/pokemon look`.
- 💾 Keep your favorite looks as presets.
- ☕ Your trainer walks over to your mon now and then: with a coffee in the morning, for a badge, or to cheer through a battle.
- 👕 New clothes, hairstyles, and accessories come as you play, each marked ✨ till you wear it.

### Three ways to play

Pick one as you start, and switch any time in Settings or with `/pokemon mode`. Switching loses
nothing: what one mode sets aside waits for you in the others.

- 🎒 **Trainer**: the journey. Build your box by catching, hatching, and raising; features open with your Trainer level.
- 🎨 **Free**: the sandbox. Any of the 151 is yours to show from day one, a mon you haven't caught coming as a guest.
- ☕ **Cozy**: the quiet companion. Wild mons still come, but nothing fights back, no mon faints, and the chores run themselves.

| | 🎒 Trainer | 🎨 Free | ☕ Cozy |
| --- | --- | --- | --- |
| Type of play | Full story | Sandbox | Idle |
| Mons you can show | Your box | Any, a guest till caught | Any, a guest till caught |
| Features open | With your Trainer level | With your level, or all at once | With your level, or all at once |
| Wild mons | Can hit back | Can hit back | Never hit back |
| Fainting | If neglected or beaten | Same | Never |
| Items, Eggs, quests, gyms, garden, story | Yes | Yes | Set aside |
| Research tasks | From Trainer Lv. 4 | Same | Set aside, counted quietly |
| Professor Oak's Lab | From Trainer Lv. 4 | Same | Set aside |
| The Lab's specimen and incubator | From Trainer Lv. 6 and 8 | Same | Set aside |
| Autos and evolving on its own | Off till you turn them on | Same | On |
| Toasts | Everything, or the important ones | Same | Only the big moments |

### Your mon

![A few mons: Bulbasaur, Charmander, Squirtle, Pikachu, Eevee, Dragonair, and a shiny Gengar](docs/box.svg)

- 🐾 Your mon walks beside the transcript and acts out what Claude does.
- 🫐 Pet it and feed it now and then, and it grows with every answered turn, until one day it evolves.
- 🍓 Each kind has a favorite berry to find, and a mon fond of you learns tricks.
- 🤝 Buddies of Lv. 30 and up show and play beside it in the Pokémon pane.
- 🎂 Every year to the day you met, a buddy brings it a cake.
- 🏥 Healing mons from your Box, Chansey, Clefairy, Jigglypuff, Snubbull, Miltank and their kin, help Nurse Joy: a mon taken to the Pokémon Center is back sooner, and every other job's helpers rest sooner. Their section is in the Party tab, and the helper peeks over Joy's counter; Cozy mode sets them aside.
- 🥊 Fighting mons from your Box, Machop, Mankey, Poliwrath, Hitmonlee, Hitmonchan, Heracross and their kin, spar by the gym with a mon of your Box, the lowest level first or one you pick: it grows a little with each of your turns, never as far as evolving nor past your mon on show's level. Their DOJO is in the Gyms tab, with the sparring drawn in a new round each minute; Cozy mode sets it aside.
- 🍦 Ice mons from your Box, Seel, Shellder, Jynx, Lapras, Swinub, Sneasel, Delibird, Articuno and their kin, serve at an ice cream stand on the Ranch: every few hours of your work an Ice Cream goes to the Bag, sooner in summer and later in winter, up to 5, and the next time you pet your mon, it gets one, for twice the happiness and a little friendship. The Ranch's 🍦 opens the stand, as does a click on its cart, and pointing at the cart says what it is and who serves; the cart sits on the meadow with snow on its parasol in winter, and your mons come by for a cone; Cozy mode sets it aside.
- ⚒️ Steel mons from your Box, Magnemite, Onix, Scyther, Pineco, Skarmory and their kin, work the fire at Kurt's forge once he has given you his box for Apricorns: after a few hours of your work Kurt makes a second ball, one a day at most, of the Apricorn he would make his next of, and a thrifty helper now and then spares it. The helper stands at the forge in the workshop's picture, its section under it in the Bag tab; Cozy mode sets it aside.

### Trainer levels

![The Trainer emblem at its first levels, and the shape of what's to come](docs/emblems.svg)

- 🌟 Everything you do earns Trainer XP, and each level opens something new: the Box, the Pokédex, the Trainer Card, gyms, the phone, Eggs, the Bag, and more.
- 🧭 The Today strip and `/pokemon trainer` say what the next level brings.
- ⚔️ Lv. 10 opens the Challenge: rematches with the leaders, the Battle Tower, and Nuzlocke.
- 🏅 Levels 11 to 20 bring looks: card themes, emblem rims, clothes, and the Pokémon Master emblem at the top.
- 🪪 The Trainer Card keeps your records, your trophy case, and your Work rhythm: how your work spreads over time.

### Professor Oak

![Professor Oak](docs/oak.svg)

- 📢 He tells you what's new as it comes, each with a button to the tab it's about; a turn of the story, like the Hall of Fame or Professor Ivy's call, comes in a gold bubble.
- 💡 The first time something happens, like the rain or a Bug, he explains it once.
- 📞 Early each week he calls about the week gone by, and rates your Pokédex as it grows.
- ❓ Once a week he asks *Who's that Pokémon?*, and from Trainer Lv. 4 his type quiz from Wednesday, which type is super effective against one, and his lore quiz from Friday, on the history of Pokémon, three answers to pick; a berry for each right answer.
- 📜 Everything he tells is kept as his notes, under 📜 Notes or with `/pokemon oak`.

### Professor Oak's Lab

- 🧪 From Trainer Lv. 4, the 🧪 opens Oak's Lab: his lab as a room, Oak busy at his stations, napping at his desk at night, and now and then a visitor.
- 🐟 The room grows with your research: an aquarium, a terrarium, and a telescope for the night sky.
- 📋 An assignment a day, done as you play, with a small reward from him.
- 🎯 What to catch next, his research map, his tip of the day, and how your Pokédex rates.
- ⚪ His ball registry: how many of your mons rest in each ball, and Kurt's seven balls to gather; once all seven are in your Box, a ball rack goes up on his wall.
- 🔍 From Lv. 6 he borrows a spare mon now and then for a day of study, sending it back with a gift; the mons he studied go up on his corkboard.
- 🥚 From Lv. 8 his incubator warms a second Egg for you, better as your research grows.
- 🔥 Mons from your Box help at the incubator: Fire ones warm its Egg, an Egg of their own type faster still, and Electric ones power it while it stands empty, so his own Egg comes sooner and is more often a rarer one. The Egg's hatch in the Journal names who warmed it.
- 👆 Rest the pointer on anything in the Lab for a closer look.
- 📜 His notes, his quiz shelves, and the research desk; `/pokemon lab` tells the main things in words.
- ☕ Cozy mode sets the Lab aside.

### Your room

- 🏠 The 🏠 opens your room in Pallet Town: the window with the hour and the weather, a TV, the PC, your bed, your trainer, and your mon about the room.
- 👩 Mom comes up now and then with a word, cookies, or news of something new in your room.
- 🏆 Your trophies: badges, the League's cup, fossils, and a gem for each legend.
- 🧸 Decorations come by themselves as you play: plushes, posters, rugs, consoles, bedding, wallpaper, and more.
- 🛠️ Set up your room picks the walls, the floor, and each decoration from what you earned.
- 👆 Click what's in the room: the wardrobe, the TV's channels (it's off while the house sleeps), your mon to pet it, the window's curtains, a do not disturb sign on the door.
- 🎄 The calendar and the seasons come in, and your journey's key items lie about the room.
- 🖥️ Your PC holds Oak's study of your week; `/pokemon room` tells it in words.
- 🪽 Once the phone is open, Flying mons from your Box fly errands for you from a perch by your bed, a click on it telling who flies and what came today: Mom's parcel comes without a call, errands move on, today's place is scouted, and postcards bring small gifts.
- 🔭 A Sky courier, a courier of the top rank, finds a mon of today's place you name once a day: the next wild mon to come.
- ☕ Cozy mode sets your room and the couriers aside.

### The phone

- 📞 From Trainer Lv. 3, the 📞 or `/pokemon call oak` or `mom` calls Professor Oak or Mom, each once every 6 hours.
- 💡 Oak picks the most useful tip for now; *Another topic* gives the next.
- 👩 Mom talks about your day and your mon, and her first call of the day sends a parcel.
- 🍓 Once a day you can send Mom a berry.
- 📇 People you meet give you their numbers: errand-givers, gym leaders, Blue, Nurse Joy. Up to 4 can be reached a day, one call each.
- 📳 Now and then Oak calls back, and Mom rings on your birthday and deep in a night of work.
- 🚀 Expect a few surprises on the line.
- 🎀 Phone ribbons for 10, 50, and 100 calls.
- ☕ Cozy mode keeps only Mom and Oak on the phone.

### Gyms

![Gyms: Brock's beaten with the Boulder Badge, the next ones still in grey, and someone waiting at the top](docs/gyms.svg)

- 🏟 Eight gym leaders wait along the way, each once your mons are strong enough and, as in FireRed, the way to them is open.
- 🔍 The Gyms tab tells you who to bring; the right type matters.
- 🏅 Once every badge is won, the leaders shrink to a small row, and so do the Elite Four and the Hall of Fame once you're Champion, so what lies ahead stands out.
- 💿 Each badge comes with the leader's TM, and past the last badge, someone waits at the top.

### A journey through Kanto

![Earned along the way: the Old and Super Rods, an Ultra Ball, HM Surf, and the Bicycle](docs/journey.svg)

- 🗺️ Each day of work takes you to the next of Kanto's 25 places, with its own scenery and wild mons.
- 🦅 After each pass of the whole map, fully evolved mons turn up in the wild now and then, two-stage lines' first and three-stage lines' from the second pass, more often with each pass but never as often as the others.
- 🎣 Some places have more: a legend, water to fish in, or someone blocking the road.
- 🔑 Key items come along the way: better balls, rods, HMs, a Bicycle, and a Legend Radar.
- 🌫️ A map of Kanto shows in the Pokédex, places not reached yet under fog.
- ✈️ Fast Travel takes you back to any place you've worked at, a trip a day.

### The Orange Islands

- 🍊 Once you're Kanto's Champion, Professor Ivy calls from Valencia Island, and the journey sails south through twelve islands before Johto, a day of work at each; they stay off the map until then.
- 🏝️ Four trials of the Orange Crew wait on their islands, and Drake's Orange League on Pummelo Island; the journey stays on a trial's island till you win it, from the Gyms tab's Take the trial or Face Drake button.
- 🎯 Each trial is more than a battle: your best Water mon shoots Cissy's five targets as you work, each hit wearing her team; Danny's waits atop Navel's peak, a step up with each answer, then your best Ice mon freezes the geyser there and your mon races him down on a sled, the happier the faster, each stretch won wearing his team; Rudy's is fought on Lapras's back out at sea, where Electric and Grass mons do better and Fire ones worse; Luana's is a double battle, your buddy joining every move, their bond wearing her team sooner; and against Drake your Party fights by turns, six at most and buddies aside, the next stepping in when one can't go on.
- 🌊 Each island has its beach, its word the first day there, and gen 1 mons, some of the sea; Team Rocket turns up twice.
- 💎 Something glitters among Sunburst Island's rocks.
- 🌸 Everyone on Pinkan Island turns pink for the day, your mon too. Officer Jenny protects its pink mons: battle them all you like, but a ball only flies back.
- 🍊 A Snorlax sleeps in the Grapefruit Islands' grove, eating a fruit with each answer; once they're gone it gets up for a battle, and one that gets away leaves you the islanders' basket of fruit.
- 🎐 Shamouti Island hides the three spheres of its festival, and its old song plays after 18:00. Keep an eye on the sea.
- 🐚 Your mon finds a shell on each island, for the necklace on the door in your room; a click on it tells where each is from.
- 🧑‍🔬 Professor Oak tells what is particular to an island as you reach it.
- ✏️ Once you're the Orange League's Champion, Tracey stays on at Oak's Lab and sketches one of your kinds a day of work in pencil, newly caught ones first, his sketchbook in the Lab tab, a scene of each trial you won first.
- 🐚 A young Lapras carries you island to island, shown only while your mon rides it, and the GS Ball from Ivy goes with you to Kurt in Johto.
- 🏆 Drake's Winner's Trophy brings the S.S. Aqua Ticket and the journey home; Lapras may stay with you.
- ⚔️ From then on the Orange Crew take rematches too, once a day each, every trial its own way.
- 🛋️ Cozy mode sets the islands aside.

### On to Johto

- ⛵ Once you're the Orange League's Champion, the S.S. Aqua Ticket takes you to Johto, and its tab tells what Johto brings before you set off.
- 🧪 Professor Elm has Chikorita, Cyndaquil, and Totodile to pick from; the other two come as Eggs after 4 and 8 Johto badges.
- 🗺️ Each day of work takes you to the next of Johto's 26 places, with Gold and Silver's mons, some only by day or only by night.
- 🏅 Eight more gyms, Falkner to Clair, and the way to them as in Gold and Silver, Team Rocket included.
- ⚔️ Silver, the red-haired boy who ran off with a starter, waits at five stops along the way.
- 🌊 Lugia, Ho-Oh, and three roaming legends wait somewhere in Johto, and the Legend Radar helps find them.
- 🏆 The Johto League, and past it, Mt. Silver.
- 🍃 As Johto's Champion, a call about the GS Ball leads to Celebi, who takes you back in time; while Kurt studies the ball, his workshop shows it on his anvil and tells what he finds.
- 🕰️ Once a month, each session is asked for its topic in a short phrase for Celebi's memories; `/pokemon capsule` turns it off.
- 🍼 Once you set off, Eggs may hold Johto's babies, Pichu, Cleffa, and the rest.
- 🔀 The map, the Gyms tab, and the Pokédex switch between Johto and Kanto, the other region a day trip away.
- 🎀 A day at every place of Johto brings its Tour Ribbon.
- 🍑 From your first day in Azalea Town, your mon picks Apricorns from the trees of the Johto places it works at, and Kurt makes a ball a day of them: Level, Lure, Moon, Friend, Love, Heavy, and Fast, each thrown by itself, by auto catch too, at a new kind it suits or, all but the general Level Ball, at a kind of your Box still in a plain ball and never in your party. On auto Kurt makes the ball the new kinds of the next few places want most. Kurt's workshop, folded in the Bag tab, shows him hammering, dozing with no Apricorn, and a shelf of every ball he has made; every other day once Team Rocket is gone from the Slowpoke Well, a Slowpoke dozes in his open doorway, and while he naps or studies, his granddaughter looks after the workshop, with a word for you each day, and while he dozes, now and then a proud one about your mons in his balls. His basket holds the Apricorns you have, his vice the next ball, and the season shows at his door. The workshop or `/pokemon kurt` picks the color of his next ball. A mon keeps the ball it was first caught in. Till it joins your party, a Poké, Great, or Ultra Ball gives way to one of Kurt's or a Master Ball, which then never changes; once it joins, its ball is fixed for good. An evolving mon takes its ball along, shown on its Box card and on its ball when it comes out for a subagent. Cozy mode sets them aside.
- 🛋️ In Cozy mode Johto comes with time instead: Elm's starters from 60 days in, the GS Ball at 150.

### The Ruins of Alph

- 🔤 Unown comes as 26 letters, a long hunt. The Unown Report in the Pokédex keeps each one, and all 26 bring a Master Ball.
- 📞 Professor Elm calls from the Ruins for your help: a weekly riddle, a strange radio signal, a sliding puzzle, each bringing a letter still to catch.
- 🏛️ The Ruins tab opens with your first letter: the Research Center, four chambers with words in Unown to read, and your letters floating over the grass.
- 🕳️ All 26 letters open something more, and ! and ? are still to find.
- ⛏️ Your work digs the dig site: Rare Candy, Everstones, Revives, fossils, ornaments for your room, now and then an evolution stone, and an ancient mosaic deep down. Ground and Rock mons from your Box help.
- 🔮 Psychic mons from your Box read the Ruins with you: Elm's signal lasts longer, his riddle shows a letter now and then, his puzzle points at the next tile, and the sky spells more words.
- 📓 The researchers write up each week in a notebook, and now and then the letters spell a word in the sky.
- 🛋️ Cozy mode sets the Ruins tab, Elm's calls, the dig, and the readers aside; the letters still come.

### People along the way

![A Super Nerd, a Helix Fossil, a girl in Celadon, and the Karate Master](docs/errands.svg)

- 💬 At some places someone asks for a hand: fossils to dig out, rocks to find, mons to care for.
- 🎁 They thank you with a fossil to revive or a mon of their own.
- 🔄 Traders swap a mon of theirs for one of yours, as in Red and Blue.
- 📬 Some come to you: Lenny writing his book on legends, a postman who loses letters, and an elderly couple on Grandparents' Day.
- 📓 Lenny brings rumours about the Pokémon world too. Look into them, and Lenny stamps each in his notebook in the Journal, TRUE, MYTH, or UNSETTLED, with Professor Oak's note on what really happened.
- 📔 Your mon keeps a diary: a page for each day of work, in its own voice and with a crayon drawing, by whichever mon was most on show that day. It looks back at earlier pages, buddies add a word in the margin, its drawings get better the longer you work together, and a star keeps a page for good. Never a word about your projects or prompts.
- 🔵 Catch a Marill or a Raichu, and Professor Oak gets a little carried away.
- 📒 Get a Kadabra, and Mom sends a card binder for your bookcase, with a story behind its empty pocket.
- 📺 Catch a Porygon, and a gentle bit of Pokémon TV history follows, with nothing on screen ever flashing.
- 🌙 Work deep into the night, and Mom leaves a sandwich on your desk; work on till morning, and Professor Oak notices.
- 🚚 After Lt. Surge, an old truck stands by the S.S. Anne's pier at Vermilion Harbor. Look under it, and come back to it now and then (`/pokemon truck` in the terminal).
- 🎭 Your team's mons with a trick drop by the scene too: Gengar's prank, Magikarp's Splash, Snorlax's yawn, and more.

### Your rival and Team Rocket

![Your rival, Team Rocket, Jessie and James, and their boss still a secret](docs/story.svg)

- 🥊 Your rival waits at a few stops, always a step ahead, and writes you a letter once a week.
- 🚀 Team Rocket has plans of its own, from Mt. Moon's fossils to Silph Co.
- ⚔️ Both come in place of a wild mon, and your work battles them as it does a gym's leader.
- 🎤 Now and then a certain duo turns up with a motto.

### Wild mons and the Pokédex

![The Pokédex: a caught mon in color, a seen one in grey, one not seen yet in shadow, and the mon of the day](docs/pokedex.svg)

- 🌿 Now and then a wild mon walks in; your work fights it, and a Poké Ball catches it.
- 📕 The Pokédex keeps track of the 151, by number or, on the desktop, by habitat.
- 🌟 Each day one you haven't caught yet is the mon of the day, turning up more often.
- ✨ Catch one kind again and again for a shiny chain, its shinies coming more often.
- ✨ A kind caught shiny has a ✨ by its number in the Pokédex, and its entry shows it in its shiny or its usual colors, as you pick.
- 🔥 A mighty mon leaves a trail of its types behind it as it walks.
- 📈 Wild mons grow stronger with your Trainer level.

### The Ranch

- 🏡 On the desktop app, from 20 species caught, the Box's 🏡 Ranch opens: a meadow of your own where your box's mons live a few at a time.
- 🍓 They wander, nap, eat the berries that drop, and sleep together by the barn at night.
- 💕 Time there, berries, and pets make them fonder of you; the grass turns up items, and two fond of you may find an Egg.
- 📈 It levels up as you look after it, each level bringing something new to its meadow.
- 🗺️ Its land grows with your Pokédex, and snow, a volcano, a beach, and a city come with their kinds.
- 🤝 Mons make friends, do chores by their type, and have ways of their own, like Snorlax napping across the path.
- 🐦 Wild mons, your trainer, and Professor Oak drop by now and then.
- 🌧️ The weather, night, and the year's events show on the meadow too.
- 🧺 Extras lets you put away or bring back what the levels brought, each in a frame of its own, a biome's in the color of its ground.
- 🍦 An ice cream stand serves on the meadow once an Ice mon of your Box is there to serve.

### Research tasks

- 🔬 From Trainer Lv. 4, every kind in the Pokédex has research tasks, as in Legends: Arceus.
- 📋 They count on their own as things happen: catches, pets, berries, battles, days on the Ranch with its tab open, and more.
- ⭐ 15 points make a kind researched, a ★ on its cell, and every tier of every task a gold ⭐.
- ✨ Research brings shinies: a researched kind comes shiny more often, and special mons and legends come shiny only through it.
- 🎁 Rewards come along: Rare Candies, Trainer XP, rank perks, outfits, and at all 151 the Oval Charm.
- 📖 As a kind's research grows, its Pokédex entry shows more: its favorite berry, its signature move, a field note, and its shiny colors.
- 📓 Professor Oak visits the Ranch, observes a mon, and writes about it in the Journal.

### Eggs

![Eggs: a common one, and an uncommon and a rare one still in grey](docs/eggs.svg)

- 🥚 Your mon finds an Egg now and then, and every tool call that works is a step toward hatching it.
- 🔒 What's inside stays a secret, but the shell tells how rare it is.

### The Bag

![A few items: a Fire Stone, Rare Candy, a Lucky Egg, and a Potion](docs/bag.svg)

- 🎒 Items turn up as you play: some evolve a mon, some help it grow, and some heal it.
- 💎 Evolution stones are rare: your mon finds one now and then at a place that has it, like a Moon Stone at Mt. Moon or a Leaf Stone in Ilex Forest.
- 🔗 A few Kanto mons evolve as in Gold and Silver: Gloom into Bellossom with a Sun Stone, and Poliwhirl, Slowpoke, Onix, Scyther, Seadra, and Porygon in a trade holding a King's Rock, a Metal Coat, a Dragon Scale, or an Up-Grade. The Dark and Steel types come with them, and gen 2's mons come with the mod, so an evolution or an Egg never waits for a download. In Cozy mode they wait for 60 days of your journey.

### The berry garden

![A young garden of two plots, and one grown to six with its three helpers at work](docs/garden.svg)

- 🌱 Berries grow in front of your house, watered by your work, in two plots at first and a plot more as you pick them, up to six, and feed your mon better than any other.
- 🧑‍🌾 Mons from your Box help in the garden: Water ones water it, Grass ones pick the seeds, Bug ones pollinate.
- 🌙 Ghost and Dark ones keep the night watch from the fence, a lantern lit beside them at night: no Spearow snatches a berry, and after dark the wild mons of the night come more often.
- 🌦️ It lives with the year: blossom in spring, more berries in autumn, a slower winter till its greenhouse works, rain that waters it, Mom's scarecrow, and a bench where your mon sits.
- 🌼 Wild mons visit its plots in flower, one a day following you out into the wild, and a Spearow eyes your berries.
- 🧃 A Shuckle in your Box turns an Oran Berry into Berry Juice once a day: the next feed reaches for it first, filling more than a garden berry and healing 20 HP.
- 🌿 A herbarium keeps a card for each kind of berry you pick, gold at 100 picked; fill it, and it stands on your bookcase.
- 🌳 Once Kurt has given you his box, an Apricorn you have plenty of is planted behind the fence: your work grows it into a tree that gives an Apricorn of its color a day, anywhere you are, up to three trees.

### Events and presents

![Presents for Halloween, Winter, and a Mystery box](docs/presents.svg)

- 🎃 Holidays through the year and your birthday change the wild mons, dress the scene, and bring a present.
- 🎁 Send a friend a Mystery box once a day, or trade them a mon as a code; the Friends tab takes anything a friend sends you in one field, and Mom keeps a box that comes before your Bag.

### Keeping it calm

- 📅 The Today strip tells the day at a glance: where you are, the day's quests, your streak, and what's next.
- 🔕 Settings can keep only the important toasts.
- 🔘 Settings' Buttons section puts each of the pane's buttons on the top row with its name, at most 10 there, or in the bottom corner as its icon, in the order ▲ and ▼ set; the Ranch, the Lab, your room, Friends, and the photo can be off. Once the pane holds a dozen buttons, Professor Oak tells you of it once, his button opening it.
- 🎧 Focus keeps wild mons and battles away for 30, 60, or 120 minutes.
- 📂 Each tab opens one folded section at a time, so it stays light.

### Autopilot

- 🤖 Auto catch, hatch, open, feed, pet, evolve, and garden do the chores for you, each switched on its own in Settings' Auto section. Once two worn out wild mons got away uncaught, Professor Oak offers Auto catch once, his button turning it on, and what Auto catch caught out of your sight he tells as you come back, 🆕 by a kind new to your Pokédex.
- 🫐 Feeding and petting stop at half, so the rest of caring for your mon stays yours.

### In Polish

- 🇵🇱 The mod speaks English or Polish: switch in Settings or with `/pokemon language pl`.
- 📺 The Polish follows the anime's dub: Zespół R, Centrum Pokémon, the Elitarna Czwórka.

## Commands

Every command starts with `/pokemon`, like `/pokemon feed`. `/pokemon help` lists the ones to
start with, and `/pokemon help all` every one. On the desktop most also have a tab or a button.
The fine print is in [every command in detail](docs/HOW-IT-WORKS.md#every-command-in-detail).

### Your mon

| Command | What it does |
| --- | --- |
| `choose <mon>` | Choose your partner while a new save has none yet |
| `<mon>` | Show a mon from your box, like `/pokemon charmander` |
| `shiny`, `default` | Show its shiny or its default colors |
| `pet [buddy]`, `feed [buddy]` | Pet it, or toss it a berry |
| `sleep` | Tuck it in, or wake it |
| `stats` | Its level, XP, meters, and friendship |
| `nickname <name>` | Give it a nickname |
| `buddy <mon>`, `buddy off [mon]` | Show a mon of Lv. 30+ beside yours in the Pokémon pane, or put buddies away |
| `center` | Get its HP back at a Pokémon Center |
| `revive [mon]` | Take a fainted mon to a Pokémon Center |
| `joy [mon\|none\|auto\|manual\|list [sort]]` | Nurse Joy's helpers at the Pokémon Center, taking turns, one picked by hand, or none, and the healers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank` |
| `dojo [mon\|none\|auto\|manual\|list [sort]\|train [mon\|auto]]` | The dojo's training partners by the gym, taking turns, one picked by hand, or none, the sparring partners' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank`, and the trainee, picked with `train` |
| `kurt [color\|auto]` | Kurt's work in Azalea Town, and the color of Apricorn his next ball is made of |
| `forge [mon\|none\|auto\|manual\|list [sort]]` | Kurt's forge in Azalea Town, taking turns, one picked by hand, or none, the forge helpers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank`, and the next second ball |
| `icecream [mon\|none\|auto\|manual\|list [sort]]` | The ice cream stand on the Ranch, taking turns, one picked by hand, or none, the servers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank`, and the next Ice Cream |
| `evolve [mon]`, `stop` | Evolve with a stone, a trade, or friendship, or cancel |

### Battles and gyms

| Command | What it does |
| --- | --- |
| `attack [move]` | Use a random move, or the one named |
| `moves [mon]` | The moves it knows, and the TMs it has learned |
| `catch` | Throw your ball at the wild mon |
| `run` | Send the wild mon away, or give up a gym battle |
| `gym`, `gyms` | Challenge the next gym's leader, or an island's trial, or see your badges and best mons for it |
| `gyms johto`, `gyms kanto` | Once in Johto, see the other region's gyms |
| `rematch [name]` | From Trainer Lv. 10, a rematch with a leader |
| `tower`, `tower leave` | From Trainer Lv. 10, the Battle Tower |

### Your collection

| Command | What it does |
| --- | --- |
| `box` | Every mon you've raised |
| `dex [mon]` | The mons you've seen and caught |
| `unown <letter>` | Your Unown shows a letter you caught; `dex unown` lists the Unown Report |
| `unown read [name]` | Professor Elm's weekly riddle, or your reading of it |
| `radio` | Tune in to the strange radio signal while it lasts |
| `dig [mon\|none\|auto\|manual\|list [sort]]` | The dig at the Ruins of Alph, its helpers taking turns, one picked by hand, or none, and the diggers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank` |
| `reader [mon\|none\|auto\|manual\|list [sort]]` | The readers at the Ruins of Alph, taking turns, one picked by hand, or none, and the readers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank` |
| `courier [mon\|none\|auto\|manual\|list [sort]\|scout [mon]]` | The couriers in your room, taking turns, one picked by hand, or none, the couriers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank`, and a Sky courier sent to find a mon of today's place |
| `research [mon]` | A kind's research tasks, or how far your research is |
| `map`, `map on`, `map off` | Kanto's places, and the map in the Pokédex |
| `photo` | Save a photo of the scene |
| `travel <place>`, `travel back` | Fast Travel to a place you've worked at, and back |
| `travel stay <place>` | Once in Johto, move the journey back to the other region for good |
| `back` | From a day in the past, go back to today with Celebi once it offers |
| `truck` | Look under the old truck at Vermilion Harbor, once Lt. Surge is beaten, on a day you're there |
| `johto go`, `johto <mon>` | Set off for Johto with the S.S. Aqua Ticket, and pick Professor Elm's starter |
| `johto intro` | What Johto brings, and on the desktop its tab |
| `bicycle on`, `bicycle off` | Ride the Bicycle, or put it away |
| `party …` | Your party of up to 5, who comes out for subagents |
| `favorite [mon]` | Pick the mon your Trainer Card shows |
| `card …` | Save your Trainer Card as a page or a picture, or pick its frame |
| `trade <mon>`, `trade import <code>` | Send a mon to a friend as a code, or bring one in |
| `release <mon>`, `release undo [mon]` | Release a mon, or bring it back within a week |
| `list` | Every mon name |
| `new <mon>` | In Free mode, add a mon from gen 2 to 5, fetching any beyond gen 2 |

### Items, Eggs, and events

| Command | What it does |
| --- | --- |
| `bag` | Your items |
| `use <item> [mon]` | Use an item, like `/pokemon use rare candy pidgey` |
| `garden [water\|grass\|bug\|night ...]` | Your berry garden, and its helpers in each role |
| `incubator [fire\|electric ...]` | The helpers at Professor Oak's incubator, in each role |
| `hatch`, `open` | Hatch the Egg once it's ready, or open a present |
| `gift`, `redeem <code>` | Send a friend today's Mystery box, or open theirs |
| `friend …` | Your friend code, or add or remove a friend |
| `thanks`, `cheer <friend>` | Thank a friend for a gift, or cheer them on |
| `event` | The event on now, or the next one |
| `birthday <month-day>` | Save your birthday for a party and a present |
| `quests` | Today's three quests |
| `quests on`, `quests off` | Turn the daily quests on or off |
| `pick <what>` | Take what someone you helped gives, or trade with a Trader |

### Your story

| Command | What it does |
| --- | --- |
| `journal` | What happened to your mons lately |
| `oak` | Professor Oak's notes |
| `diary` | The mon's diary: its newest page; on the desktop its tab, with the drawings and the pages before |
| `rumours` | Lenny's notebook: the rumours he brought, each stamped as you look into it; on the desktop its tab |
| `lab` | Professor Oak's tip of the day, his rating, and the research desk; on the desktop the Lab tab |
| `room` | Your room's decorations, those nearest, the TV, and your week; on the desktop the Room tab |
| `call [who]` | Call Professor Oak for a tip, Mom for a chat and her parcel, or one of the day's contacts; alone, who you can call |
| `guess <name>` | Answer Professor Oak's weekly *Who's that Pokémon?*, his type quiz with a type, or his lore quiz with a, b or c |
| `today` | The day at a glance |
| `name <name>` | Your name, for your Trainer Card and friend codes |
| `year` | Your year so far, in review |
| `trainer` | Your Trainer level, and what each level opens |
| `look [roll\|boy\|girl]` | Make your trainer on the desktop, keeping looks as presets; in the terminal roll a new look, or pick boy or girl |
| `news`, `news all` | What the updates since your previous version added, or every update |
| `backup`, `restore [backup]`, `check` | Back up the save, bring a backup back, or look the save over |

<details>
<summary>Settings</summary>

| Command | What it does |
| --- | --- |
| `settings` | Every setting; on the desktop a tab with a button for each |
| `help`, `help all` | The commands to start with, or every one |
| `language en`, `language pl` | English or Polish |
| `toasts all`, `toasts important` | Every toast, or only the important ones |
| `focus 30\|60\|120`, `focus off` | Keep wild mons and battles away for a while |
| `mode trainer`, `free`, `cozy` | How you play; see [Three ways to play](#three-ways-to-play) |
| `difficulty pallet`, `indigo` | How hard wild mons hit, and how fast your mon heals |
| `foes`, `nuzlocke`, `needs` | Wild mons hitting back, fainted mons lost for good, food and happiness |
| `showall on\|off` | In Free and Cozy mode, open every feature at once |
| `specimen auto`, `specimen ask`, `specimen send` | Whether Professor Oak borrows a mon of your Box for a day of study by himself or asks first, and send the one he asked for |
| `autocatch`, `autohatch`, `autoopen`, `autofeed`, `autopet`, `autogarden` | Let the chores run themselves |
| `autoevolve`, `stones` | Evolve on its own, and a button for a stone's evolution |
| `bugs`, `events`, `weather` | Bugs from failed commands, the calendar's events, and the sky |
| `wander`, `emoji`, `size`, `monsize`, `images`, `motion` | How the mon moves and how it's drawn |
| `pane`, `width [n]`, `width auto` | Move the mon to a pane beside the transcript, and set its width |
| `sync` | The same mon in every open session |
| `update`, `update check`, `updates` | Install a new version now, only look, or turn Professor Oak's word of them on or off |
| Ctrl+X Ctrl+A | Collapse or expand the band (Claude Code's own binding) |

</details>

## Updates

- 🔄 Installed from a marketplace, the mod looks once a day for a newer version, and Professor Oak tells you of it with a button that installs it.
- ⬇️ `/pokemon update` installs one right away, and `/reload-plugins` brings it in at once.
- 📰 The What's new tab shows what the updates since your last version added, each update with a framed headline under its version, a few words on what it brought, gray, blue for something big, or gold for 0.96.0's Johto, and one that brought several things a headline over each of them, a gold line naming that version under them, the whole series you had under the line from its x.y.0, and 📜 Show every update lists the rest, as many as the tab has room for, /pokemon news all every one.
- ⚙️ Claude Code can also update the mod by itself: `/plugin`, Marketplaces, the mod's marketplace, Enable auto-update.

## Requirements

- Claude Code v2.1.287 or later, in the terminal or the Desktop app's Code tab.
- In the terminal, a truecolor one, like iTerm2, Ghostty, kitty, or WezTerm. Light and dark themes both work.
- The VS Code extension and the mobile app have no band to draw in, so the mon doesn't show there.

## Learn more

- [How it works](docs/HOW-IT-WORKS.md): what the mon reacts to, how it draws, [the game in detail](docs/HOW-IT-WORKS.md#the-game-in-detail), and [every command in detail](docs/HOW-IT-WORKS.md#every-command-in-detail).
- [Hack on it](docs/HACKING.md): run it from a clone, test it, and find your way around its files.

## Credits

PokéClaude Mod began as [claude-pokemon](https://github.com/dgokcin/claude-pokemon-mod) by
[dgokcin](https://github.com/dgokcin), and has been rebuilt and extended since.

The sprites come from [vscode-pokemon](https://github.com/jakobhoeg/vscode-pokemon) by
[Jakob Hoeg Mørk](https://github.com/jakobhoeg), the extension that puts Pokémon in your VS
Code window. Those GIFs took slow, manual work to make, and this mod would not exist
without them. If you like the mod, give the original a star. vscode-pokemon builds on
[vscode-pets](https://github.com/tonybaloney/vscode-pets) by
[Anthony Shaw](https://github.com/tonybaloney).

`hooks/frames.js` holds the pixel frames built from the gen 1 GIFs in vscode-pokemon's
[`media/`](https://github.com/jakobhoeg/vscode-pokemon/tree/main/media) folder, and
`hooks/frames-johto.js` those of gen 2's 100 mons; `hooks/frames-unown.js` holds Unown's letters B to Z, ! and ?,
and `hooks/frames-hoenn.js` gen 3's Groudon, Kyogre and Rayquaza, carved in the relief at the Ruins of Alph.

While it runs, the mod fetches from two places: the sprites of mons beyond the bundled ones
(`/pokemon new`, and event mons like Porygon-Z) from vscode-pokemon's repository on
GitHub, and a caught mon's Pokédex entry and types from [PokéAPI](https://pokeapi.co).

The item pictures in the Bag tab are built from the item sprites of
[PokéAPI's sprites](https://github.com/PokeAPI/sprites) (`sprites/items`), cropped and
kept in `hooks/items-art.js`. The ones with none there are drawn in their style in
`hooks/item-icons.js`: the Link Cable, the gyms' TMs, the rods, the balls and HMs among the key
items, the Itemfinder, the Super Repel, the Safari Pass, the Bicycle, the Silph Scope, the Oval Charm,
the S.S. Ticket, the Secret Key, the fossils, and the berries.

## Disclaimer

This is an unofficial, non-commercial fan project. It is not affiliated with, endorsed by,
or sponsored by Nintendo, Creatures Inc., GAME FREAK inc., or The Pokémon Company. Pokémon
and Pokémon character names are trademarks of Nintendo. The sprite artwork is © Nintendo,
Creatures Inc., GAME FREAK inc., and The Pokémon Company. Rights holders who want anything
removed can open an issue.
