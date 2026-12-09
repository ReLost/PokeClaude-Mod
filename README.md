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

### Trainer levels

![The Trainer emblem at its first levels, and the shape of what's to come](docs/emblems.svg)

- 🌟 Everything you do earns Trainer XP, and each level opens something new: the Box, the Pokédex, the Trainer Card, gyms, the phone, Eggs, the Bag, and more.
- 🧭 The Today strip and `/pokemon trainer` say what the next level brings.
- ⚔️ Lv. 10 opens the Challenge: rematches with the leaders, the Battle Tower, and Nuzlocke.
- 🏅 Levels 11 to 20 bring looks: card themes, emblem rims, clothes, and the Pokémon Master emblem at the top.
- 🪪 The Trainer Card keeps your records, your trophy case, and your Work rhythm: how your work spreads over time.

### Professor Oak

![Professor Oak](docs/oak.svg)

- 📢 He tells you what's new as it comes, each with a button to the tab it's about.
- 💡 The first time something happens, like the rain or a Bug, he explains it once.
- 📞 Early each week he calls about the week gone by, and rates your Pokédex as it grows.
- ❓ Once a week he asks *Who's that Pokémon?*, and from Wednesday, from Trainer Lv. 4, his type quiz, which type is super effective against one; a berry for each right answer.
- 📜 Everything he tells is kept as his notes, under 📜 Notes or with `/pokemon oak`.

### Professor Oak's Lab

- 🧪 From Trainer Lv. 4, the 🧪, by default at the pane's foot beside the 📞, opens a Lab tab, and so does a button in the Pokédex: his lab as a room, Oak walking from his desk to the Poké Balls, the corkboard, and his other stations while the tab is open.
- 🌙 Its window shows the hour and the weather; from midnight till 6:00, Oak naps at his desk.
- 🚪 Now and then Daisy, Mom, or a mon of your team drops by with a word.
- 🐟 The room grows with your research: an aquarium with your Water mons at 20 kinds researched, a terrarium with your Grass mons at 40, and at 75 a telescope for the moon and shooting stars.
- 📋 An assignment a day: the research task of your Box nearest its next tier, done as you play, and a berry, a Potion, or now and then a Rare Candy from him for it.
- 🎯 What to catch next, a short line each: the kinds at today's place still to catch, your mons a few levels from evolving, and the stones they wait for.
- 🗺️ His research map, a pin for every 6 kinds researched, and his posters for your Pokédex.
- 🔍 From Lv. 6, every few days he borrows a spare mon of your Box for a day of study on his examination table, sending it back with a gift; Settings can have him ask first, sent from the Lab or with `/pokemon specimen send`.
- 📌 The mons he studied go up on his corkboard, the newest 8, and the Lab's 📌 Studied mons lists each with its day and his note; on the desktop, a kind's Pokédex entry tells when he last studied it, and what he wrote.
- 🔍 The pointer resting on anything in the Lab's room tells about it: Oak and what he's doing, a visitor and what they say, a photo on the corkboard its mon, its day, his note and its research, a click opening its Pokédex entry; his desk, the Poké Balls, the bookshelf, the map and posters, the incubator, the examination table, the tanks and the telescope what they hold.
- 🥚 From Lv. 8, his incubator in the room warms an Egg beside the one you carry, about twice as slowly, and hands it to you ready once you carry none. It's upgraded as your research grows: faster heaters, Oak's Eggs sooner, rare Eggs, and shinies twice as often.
- 💡 A tip of the day from him, on the mod and on Pokémon themselves, each waiting for the feature it's about.
- 📕 His latest rating of your Pokédex, and how far the next one is.
- 🔬 The research desk: how many kinds are researched, and your rank's perks: the kinds nearest their ★ and the shiny of the day.
- ❓ The shelf of his *Who's that Pokémon?* mons, ✓ for each you guessed, and his type quiz's answers beside it.
- 📜 All his notes, newest first; 📜 Notes beside his buttons opens the Lab. `/pokemon lab` tells the tip, the rating, and the desk.
- ☕ Cozy mode sets the Lab aside.

### Your room

- 🏠 From the start, outside Cozy mode, the 🏠 at the pane's foot opens your room in Pallet Town, drawn as the Lab is: the window with the hour and the weather, a TV, the PC, your bed.
- 🧢 Your trainer stands by the TV, by the PC while Claude works, and sleeps in bed from midnight till six; your mon on show is about the room by day and sleeps on the bed by night.
- 👩 Now and then Mom comes up the stairs with a word.
- 🏆 Your trophies: the badges in a case, the League's cup, the fossils caught, and a gem for each legend.
- 🧸 Decorations come by themselves as you play: a plush for each family caught whole, posters for the League and Kanto's places, rugs for days of work in a row, consoles for your Trainer level, a berry bush, and a Battle Tower cup. The tab counts those you have and shows the three nearest.
- 🎨 Sky blue walls and light planks of its own, unlike the Lab, among 5 colors and 5 floors to pick from; striped, starry, and Poké Ball wallpaper, checkered tiles, and tatami come as you work a day where you see them on the journey.
- 🛠️ Set up your room as you like it, among what you earned: the walls and the floor, the bedding, the rug, the console, the posters, the four plushes on the shelf, the bush, and the cup, each but the walls, the floor, and the bedding left to the room by itself till you pick.
- 👆 Click what's in the room: the wardrobe changes your look, you open your Trainer Card, Mom takes a call, and the rest show their own section under the room: the badges, the Hall of Fame, the fossils, the legends, each decoration and what's next, your mon, the window's weather, the bed.
- 👩 As something new comes to your room, Mom tells you under the scene, in her own row as Oak's news comes, with a 🏠 to see it.
- 📺 Something new is on TV every day, its show on the screen; a click turns to another channel.
- 🐾 Your mon walks about the room a minute at a time, to the rug, the TV, the bookcase, a bush in flower; a click on it pets it. Your party mons not out for a subagent rest on the bed.
- 🍪 Once a day Mom brings up cookies, and your mon eats a little.
- 📚 A Pokédex bookcase, a book for every 4 kinds caught in its type's color, and the berry bush grows as your garden does.
- 🛏️ Bedding in a type's colors once half its kinds are caught, to pick in Set up your room.
- 🚲 Your journey about the room: the Bicycle, your rod, the S.S. Ticket, the Safari Pass, the Secret Key, the Silph Scope, the Legend Radar, a Master Ball, the Oval Charm; your Egg in a nest under the desk; a Mystery box from a friend that Mom keeps for you, wrapped by the bed; a friend's partner visiting you comes up too.
- 🌧️ Rain and snow fall in the window, and the low sun's rays cross the floor at dawn and dusk. A click on the window draws the curtains; on the door, a do not disturb sign keeps Mom and visitors away. 📷 saves a photo of the room.
- 🎄 The calendar comes in: a tree in winter, pumpkins at Halloween, a cake on your birthday, fireworks at New Year, and more; snow, blossoms, and leaves in the window by the season.
- 🖥️ On your PC, Professor Oak's study of your week: your time and turns this week and last, the hour you work most, your tools, your streak, and a word from him. `/pokemon room` tells it all in words.

### The phone

- 📞 From Trainer Lv. 3, call Professor Oak or Mom with the 📞, by default at the pane's foot, or with `/pokemon call oak` or `mom`. The 📞 stands framed in gold till you first press it.
- 💡 Oak picks the most useful tip: a kind to catch here today, the kind nearest its ★, your next Trainer level, or the next gym. *Another topic* gives the next.
- 👩 Mom talks about your day: the hours worked, your streak, a late night. She praises today's wins and asks after your mon.
- 📦 On the first call of the day she sends a parcel: a berry, a Potion, now and then better.
- 🕒 Oak and Mom are each free once every 6 hours. Their button says when to try again, like *in the evening*.
- 🤹 Called too soon, Oak says when to call back, and Mom is busy, or Mr. Mime picks up for her.
- 📳 Now and then Oak is out in the field and calls back. Mom rings on your birthday and deep in a night of work.
- 📇 People you meet give you their numbers: those of the errands once theirs is done and rewarded, each gym leader after their badge, Blue once you beat him, and Nurse Joy the next time a mon of yours goes to a Pokémon Center.
- 🎲 Up to 4 of them can be reached each day, picked by the day. Each takes one call, then is gone till tomorrow.
- ☕ Cozy mode keeps only Mom and Oak on the phone.
- 🚀 Now and then a wrong number reaches Team Rocket, and Blue picks up at the lab and shouts for Grandpa, and Oak can't recall Blue's name at first. Daisy fetches Oak on other calls and has a word for your mon.
- 😴 Deep in the night Oak is asleep: there is a time and place for everything, but not now.
- 🐾 Your mon now and then calls out a hello on Mom's line. She speaks of the season and of your rival beaten.
- 💭 Mom remembers your late nights, names the mon you caught today, and asks about the rain and your Ranch. On the calendar's holidays she and Oak have a word for them.
- 🍓 Once a day you can send Mom the berry you have most of. She thanks you on her next call.
- 🎂 On your birthday everyone you call wishes you a happy one. Leaders now and then speak of your strongest mon.
- 🎀 The Trainer Card has three phone ribbons, for 10, 50, and 100 calls.

### Gyms

![Gyms: Brock's beaten with the Boulder Badge, the next ones still in grey, and someone waiting at the top](docs/gyms.svg)

- 🏟 Eight gym leaders wait along the way, each once your mons are strong enough and, as in FireRed, the way to them is open.
- 🔍 The Gyms tab tells you who to bring; the right type matters.
- 💿 Each badge comes with the leader's TM, and past the last badge, someone waits at the top.

### A journey through Kanto

![Earned along the way: the Old and Super Rods, an Ultra Ball, HM Surf, and the Bicycle](docs/journey.svg)

- 🗺️ Each day of work takes you to the next of Kanto's 25 places, with its own scenery and wild mons.
- 🦅 After each pass of the whole map, fully evolved mons turn up in the wild now and then, two-stage lines' first and three-stage lines' from the second pass, more often with each pass but never as often as the others.
- 🎣 Some places have more: a legend, water to fish in, or someone blocking the road.
- 🔑 Key items come along the way: better balls, rods, HMs, a Bicycle, and a Legend Radar.
- 🌫️ A map of Kanto shows in the Pokédex, places not reached yet under fog.
- ✈️ Fast Travel takes you back to any place you've worked at, a trip a day.

### On to Johto

- ⛵ Once you're Champion, the S.S. Aqua Ticket takes you to Johto: a banner atop the Gyms tab, the ship rocking on the waves, opens the Johto tab, where you decide to set off or wait. A gold bar atop the pane points there till you go or close it, and Professor Oak tells you of it once.
- 📖 The Johto tab tells what Johto brings in small frames: its mons to catch, the Dark and Steel types, the type chart's changes, the Kanto mons that evolve further, and its leaders and map, its places under fog till you get there, and what's left to do in Kanto. It opens by itself once you set off, and 📖 About Johto beside the Gyms tab's regions, or `/pokemon johto intro`, brings it back. In Cozy mode it opens as gen 2 comes, without the journey's frames.
- 🗺️ Each day of work there takes you to the next of Johto's 26 places, with Gold and Silver's mons, some only by day and some only by night.
- 🔤 Unown lives only at the Ruins of Alph, and one Tyrogue in three becomes Hitmontop, so every one of Johto's 100 can be caught.
- 🗿 Unown come as 26 letters, a long hunt: the four panels at the Ruins open them, each woken by the Pokémon carved on it, a riddle the Report and Professor Elm give clues to as you come closer, the Unown Report under Unown's entry in the Pokédex keeps each one caught, and a click puts it on your Unown. All 26 bring a Master Ball, 50 Trainer XP, and the Report framed on your room's wall; every Master Ball now holds Johto's legends too, not only Mewtwo and Mew.
- 📞 Professor Elm's line speeds the hunt, once you're in Johto with a letter caught, while the panels awake hold another to catch: your phone rings on the main screen, Elm asking your help from the Ruins of Alph, a little differently each time, and saying how long it takes, and I'll help opens his tab at the Ruins of Alph: his weekly riddle, two minutes at most, a Pokémon's name in Unown to read there or with `/pokemon unown read <name>`, Elm thanking you in the tab; a call let ring rings again the next day; a strange radio signal once a week, a quarter of an hour to tune in under the scene or with `/pokemon radio`; and on the desktop, from Thursday, a panel's sliding puzzle, five minutes at most. The riddle and the puzzle are yours to take on, one at a time, or turn down with Not this week; a wrong reading has Elm say so in his tab, and three leave the Ruins silent till next week's riddle, and 🗿 Ruins shows (!) while something waits in his tab. Each brings a wild Unown of a letter still to catch. Cozy mode sets it aside.
- 🏛️ The Ruins of Alph, Professor Elm's tab, open for good from your first Unown letter, out of Cozy mode: a scene with the hour and weather, the Research Center, the dig site, and your letters floating over the grass; four chambers carved with Kabuto, Omastar, Aerodactyl, and Ho-Oh, dark till their panel wakes; click a door to see its wall's word in Unown, your letters lit, and unfold the Unown Report under them, clicks and all, as in the Pokédex. A word read whole (ESCAPE, WATER, LIGHT, HO-OH) opens a niche once, however many sessions are open: an Old Amber, a Water Stone, a Sun Stone, and three Rare Candy with a carving of Ho-Oh for your room. The spiral panel wakes with Omastar.
- 🕳️ All 26 letters open the inner chamber at the Ruins of Alph, the slab with Unown's eye in the grass sliding aside: its wall holds two empty niches over a sealed stone, for ! and ?, two more Unown, and the Unown Report grows to 28, seven a row. Professor Elm's radio signal brings the !, and a week later the ?, and now and then one turns up wild at the Ruins. With both in, the stone falls away from a relief of an old legend of Hoenn, a titan of the land, a titan of the sea and a great serpent of the sky above them, Professor Elm calls with a letter from Professor Birch of Hoenn, and a postcard from Hoenn hangs in your room. After that, now and then, after six silent weeks at most, a week's signal glitters and brings a shiny Unown; every shiny Unown caught is marked ✨ in the Report. In Cozy mode, which keeps the Ruins aside, ! and ? come only wild, once all 26 are in.
- ⛏️ The dig site at the Ruins of Alph is dug by your work: about every three days of work something turns up, mostly an evolution stone or Rare Candy put in the Bag quietly, now and then a Helix or Dome Fossil or one of eight ancient ornaments for a glass case on your room's wall, rarely Old Amber, and very rarely a stone carved with a letter you're missing, calling its Unown. The pit goes down through four layers as finds come up, sand, clay, bedrock, and an ancient floor, all but the clay turning up some finds more often, its walls showing the layers dug through, a ladder from the bedrock on, and a lantern on the ancient floor, lit at night. 🧩 On the ancient floor each find uncovers a piece of a mosaic of 12, in an order of its own for every pit, shown on the pit's floor and, folded under the dig, big, gold once whole. Ground or Rock mons from your Box, out of your party, help, each kind with gifts of its own: the one digging shows in the scene, now and then vanishing underground, and stays off the Ranch meanwhile. A helper tires after a while and rests, the next rested one stepping in by itself, unless the dig's buttons in the Ruins tab, `/pokemon dig <mon>` or `manual`, pick one by hand, or `none` digs alone; `/pokemon dig auto` has them take turns again. The diggers' register, folded in its own frame under the Unown Report as the Report is, or `/pokemon dig list`, shows each kind's power, stamina, rest, and knack for some finds, turned up twice as often, and its rank, Novice to Digger and Archaeologist as its hours dug grow, each a little faster, sorted as you pick by any of them or by hours dug.
- 📓 The researchers at the Ruins of Alph keep a notebook under the dig: each Monday an entry about the week, what the dig turned up, the Unown caught (shiny ones ✨), the words the letters spelled, and one of their theories about the Ruins, a year of entries kept, the older a page at a time. Now and then, about every two hours, the Unown letters floating over the Ruins line up into a word in the sky for ten minutes, in the mod's language, of letters you caught: the day's own on an event's day, COMMIT after a commit that works and TEST after tests that pass, sleepy ones after midnight, one in about 50 in shiny colors; and once ever, something more. Once a word is seen, the notebook's 📖 Unown dictionary lists every word seen, a to z, and how many, never how many there are. 🌙 On a night of the full moon a big moon rises over the Ruins and the letters go round it across the sky.
- 🧪 Professor Elm has Chikorita, Cyndaquil, and Totodile for you to pick from, and a red-haired boy runs off with another.
- 🥚 After 4 Johto badges Professor Elm calls with an Egg of one of his other two, and after 8 with the last, so all three can be yours.
- 🍼 Once you set off, Eggs may hold Johto's babies, Pichu, Cleffa and the rest, Professor Elm calling to say so, and the Pokédex entry of a Kanto kind with a baby names it; your first baby hatched gets a Journal line and a call from Elm.
- ⚔️ Silver, that red-haired boy, waits at five stops along Johto's way, his team growing from the one he took.
- 🔀 The map switches between Johto and Kanto: the other region is a day trip away, or a move back for good.
- 🎀 A day at every place of Johto brings its Tour Ribbon, Fast Travel there, and Johto's mons in the wild everywhere.
- 📕 The Pokédex shows Kanto, Johto, or both, and Gold and Silver's type chart starts as you set off.
- 🏅 Eight more gyms, Falkner to Clair, with their badges kept apart from Kanto's, and the way to them as in Gold and Silver: Team Rocket at the Slowpoke Well and in Mahogany Town, the Burned Tower, the Kimono Girls' dance, a medicine for Ampharos, and HM Strength.
- 📻 Team Rocket takes Goldenrod's Radio Tower, its four executives in a row, and the director gives you the Silver Wing; the eighth badge brings the Rainbow Wing.
- 🌊 Lugia waits at Whirl Islands for the Silver Wing, and 🌈 Ho-Oh at the Bell Tower for the Rainbow Wing, the Legend Radar telling of both.
- 🌩️ Raikou, Entei, and Suicune wake at the Burned Tower and roam Johto, somewhere new each day: the first meeting with each flees, and the Legend Radar follows them after.
- 🏆 The Johto League, Will to Champion Lance, and once you're Johto's Champion, Mt. Silver on the route, where someone silent waits at the top.
- 🍃 Once you're Johto's Champion, Kurt calls about the GS Ball, and at the shrine in Ilex Forest Celebi comes out of it: it takes you back to your first week, the scene in sepia, and joins you at Lv. 65 as you go back to today. Once a month after, it takes you to a day the time capsule kept a month before, but never on a day you'd miss wild mons for, for a few hours, till it circles you restless and 🍃 Back to today, or `/pokemon back`, brings you home. A sepia photo on your room's shelf remembers it.
- 🕰️ The time capsule: once a month, on a day of work picked by chance, each session is asked for its topic in a short phrase, and the day after one small Haiku call makes the phrases one sentence for Celebi's memories, the phrases then let go. `/pokemon capsule`, or Settings, turns the asking off, the day kept without the sentence.
- 🔀 The Gyms tab switches between Johto and Kanto, and the Trainer Card shows a row of Johto's badges, its journey bars counting Johto's badges and story too.
- 🛋️ In Cozy mode, 60 days in, Professor Elm sends you a starter of your first partner's type, his other two following as Eggs 30 and 60 days later, each hatching as it comes; the Unown panel for X to Z wakes once every other letter is caught, as Ho-Oh never comes there; and 150 days in the GS Ball opens by itself, with no Kurt or shrine.

### People along the way

![A Super Nerd, a Helix Fossil, a girl in Celadon, and the Karate Master](docs/errands.svg)

- 💬 At some places someone asks for a hand: fossils to dig out, rocks to find, mons to care for.
- 🎁 They thank you with a fossil to revive or a mon of their own.
- 🔄 Traders swap a mon of theirs for one of yours, as in Red and Blue.
- 📬 Some come to you: Lenny writing his book on legends, a postman who loses letters, and an elderly couple on Grandparents' Day.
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
- 🧺 Extras lets you put away or bring back what the levels brought.

### Research tasks

- 🔬 From Trainer Lv. 4, every kind in the Pokédex has research tasks, as in Legends: Arceus.
- 📋 They count on their own as things happen: catches, pets, berries, battles, days on the Ranch with its tab open, and more.
- ⭐ 15 points make a kind researched, a ★ on its cell, and every tier of every task a gold ⭐.
- ✨ Research brings shinies: a researched kind comes shiny more often, and special mons and legends come shiny only through it.
- 🎁 Rewards come along: Rare Candies, stones, Trainer XP, rank perks, outfits, and at all 151 the Oval Charm.
- 📖 As a kind's research grows, its Pokédex entry shows more: its favorite berry, its signature move, a field note, and its shiny colors.
- 📓 Professor Oak visits the Ranch, observes a mon, and writes about it in the Journal.

### Eggs

![Eggs: a common one, and an uncommon and a rare one still in grey](docs/eggs.svg)

- 🥚 Your mon finds an Egg now and then, and every tool call that works is a step toward hatching it.
- 🔒 What's inside stays a secret, but the shell tells how rare it is.

### The Bag

![A few items: a Fire Stone, Rare Candy, a Lucky Egg, and a Potion](docs/bag.svg)

- 🎒 Items turn up as you play: some evolve a mon, some help it grow, and some heal it.
- 🔗 A few Kanto mons evolve as in Gold and Silver: Gloom into Bellossom with a Sun Stone, and Poliwhirl, Slowpoke, Onix, Scyther, Seadra, and Porygon in a trade holding a King's Rock, a Metal Coat, a Dragon Scale, or an Up-Grade. The Dark and Steel types come with them, and gen 2's mons come with the mod, so an evolution or an Egg never waits for a download. In Cozy mode they wait for 60 days of your journey.

### The berry garden

![A garden plot, from a sprout to ripe](docs/garden.svg)

- 🌱 Berries grow in three plots, watered by your work, and feed your mon better than any other.

### Events and presents

![Presents for Halloween, Winter, and a Mystery box](docs/presents.svg)

- 🎃 Holidays through the year and your birthday change the wild mons, dress the scene, and bring a present.
- 🎁 Send a friend a Mystery box once a day, or trade them a mon as a code; the Friends tab takes anything a friend sends you in one field, and Mom keeps a box that comes before your Bag.

### Keeping it calm

- 📅 The Today strip tells the day at a glance: where you are, the day's quests, your streak, and what's next.
- 🔕 Settings can keep only the important toasts.
- 🔘 Settings' Buttons section puts each of the pane's buttons on the top row with its name, at most 10 there, or in the bottom corner as its icon, in the order ▲ and ▼ set; the Ranch, the Lab, your room, Friends, and the photo can be off. Once the pane holds a dozen buttons, Professor Oak tells you of it once, his button opening it.
- 🎧 Focus keeps wild mons and battles away for 30, 60, or 120 minutes.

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
| `evolve [mon]`, `stop` | Evolve with a stone, a trade, or friendship, or cancel |

### Battles and gyms

| Command | What it does |
| --- | --- |
| `attack [move]` | Use a random move, or the one named |
| `moves [mon]` | The moves it knows, and the TMs it has learned |
| `catch` | Throw your ball at the wild mon |
| `run` | Send the wild mon away, or give up a gym battle |
| `gym`, `gyms` | Challenge the next gym's leader, or see your badges and best mons for it |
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
| `research [mon]` | A kind's research tasks, or how far your research is |
| `map`, `map on`, `map off` | Kanto's places, and the map in the Pokédex |
| `photo` | Save a photo of the scene |
| `travel <place>`, `travel back` | Fast Travel to a place you've worked at, and back |
| `travel stay <place>` | Once in Johto, move the journey back to the other region for good |
| `johto go`, `johto <mon>` | Set off for Johto once Champion, and pick Professor Elm's starter |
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
| `garden` | Your berry garden |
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
| `lab` | Professor Oak's tip of the day, his rating, and the research desk; on the desktop the Lab tab |
| `room` | Your room's decorations, those nearest, the TV, and your week; on the desktop the Room tab |
| `call [who]` | Call Professor Oak for a tip, Mom for a chat and her parcel, or one of the day's contacts; alone, who you can call |
| `guess <name>` | Answer Professor Oak's weekly *Who's that Pokémon?*, or his type quiz with a type |
| `today` | The day at a glance |
| `name <name>` | Your name, for your Trainer Card and friend codes |
| `year` | Your year so far, in review |
| `trainer` | Your Trainer level, and what each level opens |
| `look [roll\|boy\|girl]` | Make your trainer on the desktop, keeping looks as presets; in the terminal roll a new look, or pick boy or girl |
| `news`, `news all` | What the latest update added, or every update |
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
