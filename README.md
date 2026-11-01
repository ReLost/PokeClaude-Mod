<div align="center">

# Pokemon Mod

**A pixel Pokémon that lives above your Claude Code prompt and reacts to everything Claude does.**

Installed from this folder as `pokemon-mod@local-mods`.

![151 Pokémon](https://img.shields.io/badge/Pok%C3%A9mon-151-ffcb05)
![135 moves](https://img.shields.io/badge/moves-135-ee1515)


</div>

```bash
claude plugin marketplace add <path to this folder>
claude plugin install pokemon-mod@local-mods
```

Then pick your partner with `/pokemon <mon>`.

> [!TIP]
> It works best in kitty, Ghostty, or a recent iTerm2, which draw images, so the small band keeps every pixel. iTerm2 also needs images turned on in the `env` block of `~/.claude/settings.json`:
>
> ```json
> {
>   "env": {
>     "CLAUDE_CODE_FORCE_TERMINAL_IMAGES": "1"
>   }
> }
> ```

## Why you'll keep it on

- 🔎 **It watches Claude work.** A pencil for edits, a magnifier for reads, `>_` for shell commands, a TM disc for skills.
- ⚪ **Every subagent is a Poké Ball.** It drops when the subagent starts, a mon from your box steps out to work beside yours, and it goes back in when the subagent reports back.
- ❗ **It tells you when Claude needs you.** A red "!" for questions, plan approvals, and permission prompts.
- 💦 **It flinches when a tool fails.** A shake and a sweat drop, so you notice.
- ✅ **It cheers when your tests pass.** A hop and a green check mark in its bubble.
- 📈 **It levels up as you ship.** Every answered turn earns XP, and mons evolve at their levels from the games.
- 🫐 **It needs you too.** Feed it and pet it, or it gets hungry and lonely. Leave it long enough and it faints, and then it runs away.
- ⚡ **It fights.** 135 moves from gen 1, each with its own pixel animation.
- 🌿 **Wild Pokémon show up.** Your work wears them down, and `/pokemon catch` fills your Pokédex. The legendaries come only of their conditions: Zapdos in the rain, Articuno in Winter's snow, Moltres with New Year's fireworks, Mew every 1000 answered turns, and Mewtwo once every other mon is caught. The ones a state of things brings take the place of a wild encounter due while it holds, so the encounter that falls in the rain, about one rain in ten, is Zapdos; Lapras takes every other encounter on Friday afternoons, and Gyarados the ones in a downpour. No Egg holds a mon that comes only for a reason. Snorlax comes to sleep in the way when the context is nearly full, until a compact or a Poké Flute wakes it. Some mons come only for a reason too: Porygon when Claude first uses a new MCP tool or skill, Abra after Claude thinks for over a minute, Dratini after two hours of work with no failed call, Omanyte, Kabuto, or Aerodactyl when Claude digs into a file untouched for over a year, Lapras on Friday afternoons, Gyarados in a downpour, and Ditto now and then disguised as another wild mon, until a ball or a move gives it away. The Pokédex tells each one's reason. Caught, a special mon keeps the story of how it came, from its first catch: the tool Claude first used, how long it thought, the old file dug up, how full the context was, and so on, with the project the session worked in and the first words of the prompt you last sent, like "Came when Claude first used the skill translate, in my-app, as you asked: “Add a Czech locale”". The story shows in its Pokédex entry, on its card in the Box, and in the journal's entry for the catch. It stays in your save on this computer and is never put on the Trainer Card. The last form of a family, like Blastoise, never shows up wild: you raise it, and a caught mon evolving marks what it becomes in your Pokédex.
- 🐛 **A failed command can bring a Bug.** Fix it to wear the Bug out, then catch it.
- 🥚 **Eggs hatch as you work.** Every tool call that works is a step, and the mon inside is one you haven't caught yet. Once it's ready, it waits for you to press Hatch. An Egg holds gen 2's baby of its mon when there is one (Pichu, Cleffa, Igglybuff, Smoochum, Elekid, Magby, Tyrogue), and now and then a Togepi: babies grow into their gen 1 mons by friendship or by level, Tyrogue into Hitmonlee by day and Hitmonchan by night. Its shell tells how rare: cream, blue, or gold, and the rarer ones shine, twinkle, and burst bigger.
- 🎨 **All 151 gen 1 Pokémon**, each in default and shiny.

## Gameplay

A day with the mod, from the first session on. It keeps to the side of your work: most of it
runs on what Claude does, and what's left for you takes a click.

### Your first day

Professor Oak welcomes you in the mon's pane, asks how you'd like to play, and lets you pick
your partner: Bulbasaur, Charmander, or Squirtle.

- **Trainer** (recommended): you show only the mons you've caught, hatched, or raised.
- **Free**: any mon you like.
- **Cozy**: wild mons still come to be caught, but none hits back, no mon faints, and items,
  Eggs, presents, and quests wait for another mode.

### Your mon

![A few mons: Bulbasaur, Charmander, Squirtle, Pikachu, Eevee, Dragonair, and a shiny Gengar](docs/box.svg)

Your mon walks beside the transcript and acts out what Claude does. Pet it and feed it now and
then, and it grows with every answered turn, until one day it evolves.

### Trainer levels

![The Trainer emblem at its first levels, and the shape of what's to come](docs/emblems.svg)

A new save starts with your mon alone. Everything you do earns Trainer XP, and each level opens
something new, with an emblem that grows along. What comes next is for you to find out. Eight gym leaders
wait along the way, each once your mons are strong enough, and picking the right mon for each matters.
And past the last badge, someone waits at the top.

### Wild mons and the Pokédex

![The Pokédex: a caught mon in color, a seen one in grey, one not seen yet in shadow, and the mon of the day](docs/pokedex.svg)

Now and then a wild mon walks in. Your work fights it for you, and once it's worn out, a Poké
Ball catches it. A few mons come only for a reason of their own. The Pokédex keeps track of
the 151, and each day one you haven't caught yet is the mon of the day, turning up more often.

### Eggs

![Eggs: a common one, and an uncommon and a rare one still in grey](docs/eggs.svg)

Your mon finds an Egg now and then, and every tool call that works is a step toward hatching
it. What's inside stays a secret until it does, but the shell tells how rare it is, and the
rarer ones are yours to discover.

### The Bag

![A few items: a Fire Stone, Rare Candy, a Lucky Egg, and a Potion](docs/bag.svg)

Items turn up as you play, from catches and much else. Some evolve a mon, some help it grow,
and some heal it. A click on one in the Bag shows which of your mons it works on.

### The berry garden

![A garden plot, from a sprout to ripe](docs/garden.svg)

Berries grow in three plots, watered by your work, and the ones you pick feed your mon better
than any other.

### Events and presents

![Presents for Halloween, Winter, and a Mystery box](docs/presents.svg)

Holidays through the year, and your birthday, change the wild mons and dress the scene, and
each brings a present once a year. Once a day you can also send a friend a Mystery box.

### Autopilot

Auto catch, hatch, open, feed, and pet do the chores for you, each switched on its own in
Settings, and on by default in Cozy mode. Feeding and petting stop at half the meter, so the
rest of caring for your mon stays yours.

## See it

**Watch it follow Claude's tools.** A magnifier for reads, a pencil for writes, and a level-up when the answer lands.


**Run subagents and watch the balls drop.**


**Evolve it.** At the right level, or with a stone.


**Make it attack.** Magikarp uses Splash. Nothing happens. Gengar uses Night Shade.


## Commands

| Command | What it does |
| --- | --- |
| `/pokemon <mon>` | Show a mon from your box, like `/pokemon charmander`; any mon in free mode |
| `/pokemon choose <starter>` | Choose your partner as a new save starts |
| `/pokemon mode` | Trainer, free, or Cozy mode |
| `/pokemon pet` | Pet it |
| `/pokemon feed` | Toss it a berry |
| `/pokemon revive` | Take a fainted mon to a Pokémon Center |
| `/pokemon center` | Take a hurt mon to a Pokémon Center to get its HP back |
| `/pokemon settings` | Every setting, on the desktop in a tab with buttons |
| `/pokemon news` | What the latest updates added, newest first. On the desktop the What's new tab, which also opens by itself, in front, once after each update that adds something; a new save, still choosing its partner, starts having seen it |
| `/pokemon trainer` | Your Trainer level and XP, and what each level opens. A new save starts with the mon alone, petting, feeding, wild mons, levels, evolutions, and the calendar's events, and the rest open as trainer XP grows: Lv. 2 (15 XP) the Box and Pokédex, 3 (30) the Trainer Card, 4 (50) Eggs, the first an uncommon one as a gift, 5 (80) the Journal, 6 (120) the Garden, 7 (250) the Bag, item drops, presents, and the stone Evolve button, 8 (450) buddies, 9 (700) daily quests, 10 (1000) the difficulty, wild mons hitting back, and Nuzlocke settings. The gyms open with the Trainer Card at Lv. 3, each one as your mons grow strong enough for it. Until then their commands say the level, and their mechanics wait: no Egg is found, no item drops, the garden isn't watered. Trainer XP is counted from the save: 1 an answered turn, 5 a catch, 2 a level a mon grew, 10 an evolved mon or a hatched Egg, and 1 every 5 pets and feeds. A save from before levels counts its whole past at once, without a word. Each level reached toasts what it opens and goes in the journal. The Settings tab shows it on top, with the Trainer emblem, a pixel picture that grows a part a level: a Poké Ball, a Great Ball, an Ultra Ball, then a bronze, silver, and gold wreath, a ribbon, a star, sparkles, and a Master Ball at Lv. 10, crowned once all eight gym badges are won, each level listed with the emblem it brings, grey until reached. The Trainer Card shows the emblem beside your name |
| `/pokemon showall` | Open every feature at once, whatever your Trainer level (off by default, saved) |
| `/pokemon attack [move]` | Use a random move, or a named one like `thunderbolt` |
| `/pokemon evolve` | Evolve with a stone, a trade, or high friendship |
| `/pokemon stats` | Level, XP, evolution, meters, and friendship |
| `/pokemon box` | Every mon you've raised |
| `/pokemon party` | The mons that come out for subagents, and who each works for |
| `/pokemon party add <mon>` | Put a mon from your box in your party, like `/pokemon party add dratini` |
| `/pokemon party assign <agent> <mon>` | Send the same mon out for every subagent of a type, like `/pokemon party assign explore abra` |
| `/pokemon catch` | Throw a Poké Ball at a wild mon |
| `/pokemon dex` | Every wild mon you've seen and caught |
| `/pokemon hatch` | Hatch the Egg once it's ready |
| `/pokemon open` | Open the present an event brought |
| `/pokemon gift` | Today's Mystery box code for a friend |
| `/pokemon redeem <code>` | Open a friend's Mystery box, one a day |
| `/pokemon bag` | Your items, and on the desktop the Bag tab |
| `/pokemon use <item> [mon]` | Use an item: a stone, the Link Cable, Rare Candy, a Lucky Egg, a Soothe Bell, or the Everstone |
| `/pokemon journal` | What happened to your mons lately |
| `/pokemon quests` | Today's three quests |
| `/pokemon year` | Your year so far, in review |
| `/pokemon new <mon>` | Fetch a mon from gen 2 to 5, like `/pokemon new mudkip`, or a random one with `/pokemon new gen3` |

<details>
<summary>All commands</summary>

| Command | Effect |
| --- | --- |
| `/pokemon` | Show the active mon, its variant, level, meters, and the options |
| `/pokemon <mon>` | Pick the mon for this session, from your box in Trainer mode, or for every open session with `/pokemon sync` on. A new session starts with the one picked last |
| `/pokemon choose <starter>` | In Trainer or Cozy mode, Trainer on by default, a save with no mon yet starts by choosing a partner: Bulbasaur, Charmander, or Squirtle. Until then the game waits, and every option but `choose`, `birthday`, `mode`, `help`, and `list` says how to choose. On the desktop Professor Oak welcomes you in the mon's pane a step at a time, each with a Next button: his greeting with how you would like to play, Trainer, Free, or Cozy, compared side by side and Trainer recommended, your name for the Trainer Card (Enter saves it, or Skip), the difficulty to pick, Pallet Town or Indigo League with what each means, then the three starters breathing in their idle frames, a click on one or its button choosing it. Then he asks your birthday with buttons for the month and the day, Save, and Skip. A save started so hears a tip, once each, the first time something comes up: petting and feeding, a wild mon, an Egg, and a present. In the terminal `/pokemon birthday 07-29` or `/pokemon birthday skip` does the same. The partner joins your box at Lv. 5, as a catch would |
| `/pokemon mode`, `/pokemon mode trainer`, `/pokemon mode free`, `/pokemon mode cozy` | Trainer mode (on by default, saved): you show only the mons in your box, caught, hatched, evolved, or raised; `/pokemon new` fetches none; and a mon shows shiny only once one of its kind was caught or hatched shiny. A session showing a mon not in the box shows the highest level one that is. Free mode shows any mon, as the mod did before, and lets `/pokemon new` fetch more. Cozy mode shows any mon too, and wild mons still come to be caught, but they never hit back, no mon faints, however hungry and lonely, and items, the Bag, Eggs, presents, Mystery boxes, and quests are set aside: their commands say so, and Settings leaves out the difficulty, fights, nuzlocke, and quests. Mons still evolve: one that a stone or a trade evolves does so with `/pokemon evolve` and no item, and an Everstone held is left aside. To keep it quiet the pane's top row keeps only the Pokédex, Box, and Settings, and only the big moments toast: a wild mon arriving or caught, a level, an evolution; tips wait for another mode. It turns the autos on too, as `/pokemon autocatch` tells, unless you set them yourself. It only sets them aside while it is on: nothing saved changes, and another mode finds them all as they were. In Settings the three are compared side by side, or, in a pane too narrow for that, listed under each row |
| `/pokemon list` | List every mon name |
| `/pokemon help` | List every option and what it does, with each toggle's setting |
| `/pokemon shiny`, `/pokemon default` | Pick a variant, saved across sessions. In Trainer mode shiny only for a mon of a kind caught or hatched shiny |
| `/pokemon wander` | Toggle idle wandering (on by default) |
| `/pokemon pet` | Pet the mon. A sleeping mon stays asleep. Counts pets across sessions |
| `/pokemon feed` | Toss it a random oran 🫐, pecha 🍑, razz 🍓, or sitrus 🍋 berry |
| `/pokemon attack` | Use a random move from the mon's moveset |
| `/pokemon attack <move>` | Use a named move, ignoring case, spaces, and dashes |
| `/pokemon moves`, `/pokemon attack list` | List the active mon's moves, the ones TMs taught it marked (TM), and the TM it's closest to. A gym leader's TM in the bag teaches its move to any mon that doesn't know it: `/pokemon use tm34 bide pikachu`, or its button in the Bag tab. The mon on show learns a move from the tools Claude calls: at 50 calls of one it learns that tool's move for good, as a TM teaches one in the games. Grep and Glob teach Supersonic, Read Psychic, Edit Cut, Write Swift, Bash Thunderbolt, an agent Double Team, a web search or fetch Fly, the todo list Focus Energy, a question for you Sing, a skill Transform, and an MCP tool Tri Attack. Each mon counts its own calls, while it's on show |
| `/pokemon moves <mon>` | List another mon's moves |
| `/pokemon evolve` | Evolve with a stone or a trade. Also evolves a mon at its level with autoevolve off, and restarts an evolution you cancelled. Golbat becomes Crobat and Chansey Blissey with a friendship of 220, and Eevee Espeon by day (6:00 to 18:00) or Umbreon by night; those gen 2 mons are fetched the first time one evolves, so that takes a connection |
| `/pokemon evolve <mon>` | Pick what Eevee becomes, like `/pokemon evolve jolteon` |
| `/pokemon stop` | Cancel an evolution |
| `/pokemon revive`, `/pokemon revive <mon>` | Take a fainted mon to a Pokémon Center. Nurse Joy heals it in a minute in Pallet Town or 10 in Indigo League, and it stands up at full HP, 50% food, and 30% happiness |
| `/pokemon center` | Take the mon on show to a Pokémon Center to get its HP back while it's on its feet: it goes into its ball, away as long as a revive takes, and comes back at full HP with its meters as they were |
| `/pokemon difficulty`, `/pokemon difficulty pallet`, `/pokemon difficulty indigo` | The difficulty, saved, Pallet Town unless you pick one as a save starts. Pallet Town: wild mons hit softly and only now and then, HP comes back within half an hour, the Pokémon Center heals in a minute, and neglect makes a mon faint after 3 hours. Indigo League: wild mons hit hard and often, harder still when they outlevel yours, HP takes 3 hours to come back, the Center takes 10 minutes, and neglect makes a mon faint after 2 hours |
| `/pokemon foes` | Toggle wild mons hitting back (on by default, saved). In a battle a wild mon plays one of its own moves now and then, with its animation, at your mon in the home strip or at the buddy whose row it came to, which flinches and loses HP; with none left it faints, or under nuzlocke is lost, and the foe leaves. Both HP bars show over the mons while they fight |
| `/pokemon settings` | List every setting with its value. On the desktop it opens a Settings tab, also behind the ⚙ Settings button along the top of the mon's pane, in sections (Game, Care, Auto, World, Display, Sessions), each setting with its icon: each setting with what it does, its value, and a button for each choice, the difficulty with what both mean |
| `/pokemon nuzlocke` | Toggle nuzlocke (off by default, saved across sessions). On, a mon that faints is gone for good |
| `/pokemon sleep` | Tuck the mon in, so its meters drain slower until Claude starts working in a session showing it. Run it again to wake it |
| `/pokemon needs` | Toggle food and happiness (on by default). Off, the faint and runaway clocks stop too |
| `/pokemon sync` | Toggle syncing the mon across sessions (off by default, saved across sessions). On, every open session switches to the mon picked last in any of them, fetched mons included. Off, each session keeps its own. Open sessions take each other's feeds, XP, and the Egg's steps within 2 seconds, and sync or nuzlocke turned on in another within 10 |
| `/pokemon autogarden` | Turn auto garden on or off (on by default, saved): the garden plants its empty plots, picking a berry by how common it is, and picks the ripe ones for you. Off, the Garden tab has buttons to plant and to pick |
| `/pokemon autocatch`, `autohatch`, `autoopen`, `autofeed`, `autopet` | Turn an auto on or off, saved: auto catch throws a Poké Ball at a wild mon worn out to 0 HP, a sure catch; auto hatch hatches the Egg once it is ready; auto open opens a present as it comes; auto feed feeds a hungry mon, under 30% food, a berry, and auto pet pets a lonely one, under 30% happiness, its buddies as well, each filling the meter no higher than half, so the rest is yours to give, and a plain berry, the garden's kept for your own feeds. An auto never set is on in Cozy mode and off in the others, and once set it stays as you set it in every mode. Settings lists them under Auto, auto hatch from Trainer Lv. 4 and auto open from Lv. 7, and leaves those two out in Cozy mode, which sets Eggs and presents aside |
| `/pokemon autoevolve` | Toggle level evolutions starting on their own once idle (on by default). Off, the mon waits for `/pokemon evolve`, or on the desktop a ✨ Evolve button under the scene, which shows once it reaches its level or friendship |
| `/pokemon stones` | Turn the stone evolution button on or off (on by default, saved). On the desktop a button under the scene evolves the mon on show with a stone or the Link Cable once it has the item and reaches Lv. 30, or Lv. 40 for a family's third form, a baby counting for none; in Cozy mode it needs no item. /pokemon evolve and the Bag evolve at any level |
| `/pokemon bugs` | Toggle wild Bugs crawling out of failed commands (on by default, saved across sessions) |
| `/pokemon events` | Toggle the calendar's events (on by default, saved across sessions): 🎃 Halloween (Oct 24 to Nov 1: Gastly, Haunter, Zubat, Golbat, Cubone, and Drowzee take half the encounters, shiny Ghosts come twice as often, an orange moon and bats fill the sky), ❄️ Winter (Dec 20 to 31: Seel, Shellder, Jynx, Lapras, and Delibird, and the rain falls as snow), 🎆 New Year (Dec 31 to Jan 1: Fire types, and fireworks from 23:00 to 1:00), 💝 Valentine's Day (Feb 14: Clefairy, Jigglypuff, Chansey, and the Nidoran, and friendship grows twice as fast), 🎮 Pokémon Day (Feb 27, the day Red and Green came out: Pikachu and the Kanto starters), 🤡 April Fools (Apr 1: Ditto hides as every third wild mon, and the wild mons come in the wrong colors), and 🎂 your birthday, as `/pokemon birthday` saves it. Each event gives a present once a year, the first session during it, which waits wrapped until you open it: half the time, while you carry no Egg, an Egg holding one of its mons (a rare one on your birthday: Hitmonlee, Hitmonchan, Chansey, Kangaskhan, Scyther, Pinsir, Tauros, or Eevee, one you haven't caught first), and otherwise one of its items, like a Rare Candy, a Moon Stone, or a Revive at Halloween. All day long an event also dresses the scene: pumpkins on the ground and will-o'-wisps in the air with a witch's hat on the mon for Halloween, a snowman, a few falling flakes, and a Santa hat for Winter, confetti, a spark now and then, a party hat for New Year, a rose, rising hearts, and a bow for Valentine's Day, a Poké Ball, confetti, and a trainer's cap for Pokémon Day, dark glasses over the mon's eyes for April Fools, and a cake, balloons, and a party hat for your birthday. The mon's tab and the Trainer Card wear the event's icon. A session starting during one says so once, and the journal notes it |
| `/pokemon event` | Tell the event on now and until when, or the next one |
| `/pokemon birthday <month-day>` | Save your birthday, month first, like `/pokemon birthday 12-03`. From the day before to the day after it's an event of its own, ahead of any other: a cake, balloons, and a party hat in the scene, and a present, once a year. `/pokemon birthday` tells the day saved, and `off` forgets it |
| `/pokemon quests` | Today's three quests, picked at random as the day's first event comes, shared by every session: like "Catch a Water type", "Finish 5 turns in a row with no failed call", "Pet 3 different mons", "Fix a Bug", or "Wear out a wild mon in battle". Each one done gives an item, and all three a Rare Candy besides, with a word in the journal. On the desktop the Box tab shows them. `/pokemon quests off` turns them off, and `on` back on |
| `/pokemon weather` | Toggle the sky behind the scene: stars and the moon at night, warm clouds at dawn and dusk by the computer's clock, rain after three failed tool calls within five minutes, and a rainbow when a test run passes again. Only drawn, it changes nothing the mon does, though with it off no rain brings Zapdos or Gyarados either (on by default, saved across sessions) |
| `/pokemon emoji` | Toggle emoji meters, 🍓 and 💗 instead of ● and ♥ (off by default, saved across sessions) |
| `/pokemon size small`, `/pokemon size large` | Draw the band at half size or full size (large by default, saved across sessions). A short pane still shrinks it further. See [How it works](#how-it-works) for crisp small mons in iTerm2 |
| `/pokemon images auto`, `on`, `off` | Draw the small band and the hearts as pixel images, or in half blocks and text (auto by default, saved across sessions). `auto` uses images only in kitty, Ghostty, and iTerm2 builds that draw them. `off` fixes a terminal that shows boxes, and `on` tries images in a terminal not on that list |
| `/pokemon motion smooth`, `balanced`, `saver` | How often the scene's frame is looked at and drawn: smooth up to 10 times a second on the desktop and 20 in the terminal, balanced, the default, a little under 7 and 10, saver 4 and 5, for the least work. Saved. On the desktop it's under Performance in the Settings tab, which leaves out the settings only the terminal heeds, `/pokemon images` and `/pokemon width` |
| `/pokemon pane` | Move the mon out of the band into a pane half the terminal wide, docked beside the transcript in the fullscreen layout so Claude's replies keep the left half. Run it again, or close the pane, to bring it back to the band (saved across sessions). On the main screen the pane sits above the prompt instead. On the desktop only the mon's tab opens as a session starts, with a row of buttons along its top for the Pokédex, Box, Journal, Settings, and Trainer Card tabs, and ⇩ Band to move the mon to the band; there a ⇧ Pane button moves it back. The row starts folded under a ⋯ in the pane's corner, and ⌃ folds it again, as you last left it |
| `/pokemon stats` | Show the level, XP to the next one, how it evolves, the meters, its friendship, and your pets and feeds. Friendship (0 to 255) grows 3 a pet, 2 a feed, 1 a turn answered with both meters at half or more, and 2 a level, and drops 10 when the mon faints and to 0 when it runs away. A mon raised before friendship was counted starts at 70 plus its level, at most 150 |
| `/pokemon box` | List every mon you've raised, highest level first. On the desktop it also opens the Box, a tab the 📦 Box button along the top of the mon's pane opens too: your mons as a grid with their levels, friendship hearts, and marks (★ on show, ☆ buddy, ◆ holds an Everstone, ✨ can evolve now, by its level, its friendship, or a stone or trade the Evolve button would offer). Radio rows above the grid order it by level, Pokédex number, friendship, or newest catch, and show all or only the mons that can evolve now. Click one for its card and buttons to put it on show or make it a buddy |
| `/pokemon party` | List your party, the mons in your box beside the one on show, highest level first, up to 5, and the subagent each one works for. Fainted mons, ones that ran away, and ones lost in a nuzlocke stay out of it |
| `/pokemon party add <mon>`, `/pokemon party remove <mon>` | Pick your party from your box, up to 5, saved across sessions. Mons come out in the order you added them. The first change starts from the party as it stands, and a mon you take out while it works finishes its subagent first |
| `/pokemon party assign <agent> <mon>`, `/pokemon party unassign <agent>` | Tie a mon from your box to an agent type, like `explore`, `plan`, or one of your own agents' names, so you can tell which agent is working or done by who steps out (saved across sessions). The mon comes out for that type alone, outside the party of 5, and a mon works for one type at a time, so assigning it again moves it. When it's busy with another subagent of its type, or fainted, that subagent gets the next mon from the party |
| `/pokemon new <mon>` | In free mode, fetch a mon from any generation of the sprites in Credits (gen 1 to 5) and show it. It's saved in the mod's store, so it stays through plugin updates and shows up in every session. Moves come from its types, using gen 1 animations. A mon takes 3 to 16 KB of the store, which holds 4 MiB at most, so it fetches no more once the save passes 3 MiB, leaving room for the mons evolutions, Eggs, and events fetch |
| `/pokemon new random`, `/pokemon new gen<N>` | Fetch a random mon you don't have yet, from gen 2 to 5 or from gen N |
| `/pokemon nickname <name>` | Nickname the mon, up to 12 characters. It keeps the name when it evolves, and its species name takes the nickname away |
| `/pokemon release <mon>` | Release a mon from your box. It starts over at its first level with fresh meters |
| `/pokemon backup` | Back up the whole save to `~/.claude/pokemon-mod-backups`, outside the store's own file. Backups from before, in `~/.claude/pokemon-pane-backups`, are copied there once. It also backs itself up as a session starts (at most once an hour) and before a release or a nuzlocke loss. The newest 10 backups are kept, plus the first of each of the last 7 days |
| `/pokemon restore`, `/pokemon restore <backup>` | List the backups, newest first, with the mon each shows, or bring one back at once. The save as it stands is backed up first, so a restore can be undone. Other open sessions pick it up on `/reload-plugins` |
| `/pokemon catch` | Throw a Poké Ball at the wild mon. The odds rise as its HP falls |
| `/pokemon run` | Send the wild mon away, or give up a gym battle |
| `/pokemon gym` | Challenge the next gym's leader, from Trainer Lv. 3, once one of your mons is strong enough: Brock, Misty, Lt. Surge, Erika, Koga, Sabrina, Blaine, then Giovanni, one after another. On the desktop the Gyms tab's 🏟 Challenge button does the same, and a gym opening is told once in a toast. The leader sends out two or three mons in turn, and the mon on show fights them with your work as it fights a wild mon, the leader hitting back except in Cozy mode. Types matter: a mon whose type hits the leader's mon hard wears it out in fewer hits, one it hits softly in more, and one it can't touch not at all, so show the right mon first. Mid-battle, when a mon of yours would clearly do better against the leader's mon standing, a 🔁 Switch button under the leader sends it in, the battle going on, as `/pokemon <mon>` does. In Indigo League the leader's mons come up to two levels short of yours, so a strong mon still finds a fight. Beating the last one wins the gym's badge, its TM as in Red and Blue (Brock's Bide, Misty's Bubble Beam, Lt. Surge's Thunderbolt, Erika's Mega Drain, Koga's Toxic, Sabrina's Psywave, Blaine's Fire Blast, and Giovanni's Fissure), which the winning mon learns at once, or which goes to the bag as an item when it knows the move already, an item, and 20 Trainer XP, the leader staying over the scene a moment to hand you the badge, and all eight crown your Trainer emblem. Badges won before the TMs bring theirs once. With all eight badges and a mon at Lv. 55, the same command and button take on the Indigo Plateau: the Elite Four (Lorelei's Ice, Bruno's Fighting, Agatha's Ghost, and Lance's Dragon mons, three each), then Champion Blue, your rival, whose last mon is the starter that beats yours (the starter family you caught first). A run starts only with a ready team, the mon on show and its `/pokemon party`: every one at Lv. 30 or more, and one fully evolved, as the Gyms tab tells, listing your team with a ✅ or ❌ each and buttons that swap a mon short of it for the best spare one of your box. They come one after another in a run, the trainer over the scene showing which of the five they are: your mons keep their HP between battles, so switch and heal as you go, a Face button for the next one and a Potion button waiting over the scene between them, and a loss, a forfeit, or a mon that can't fight on starts the run again from Lorelei. Beating the Champion enters the mons that won into the Hall of Fame, on the Trainer Card and in the journal, sets fireworks off over the scene, gives a Rare Candy and a Max Revive, 50 Trainer XP the first time, and a green laurel around your Trainer emblem. The Plateau can be taken on again any time after. Losing leaves your mon on 1 HP, never fainted or lost, to try again, the leader having their say. A leader's mon can't be caught, and the leader waits while your mon sleeps |
| `/pokemon gyms` | Your badges and the next gym, the rest a secret, then the Indigo Plateau's run, with the types strong and weak there and your best mons for it. On the desktop it also opens the Gyms tab, also behind 🏟 Gyms along the top of the mon's pane: the next gym's leader in pixels with a word for you, their team, a mon seen before with its level and one not yet as a shadow, when the gym opens, the types strong and weak against the leader's team, your three best mons for it, each a button that puts it on show, how the mon on show would fare (strong, even, weak, or can't hurt them all), and the Challenge button once you can take it on, then each gym as its leader with the badge at their feet, won ones in color and the rest in grey, and under them the Indigo Plateau: its five trainers in pixels, grey until met, the run so far, and the Hall of Fame with the latest Champion team's pictures. With all eight badges the Plateau's next trainer leads the tab, as a gym's leader does. While you battle a leader, the pane shows them over the scene, a ball for each of their mons, and on the desktop with the mon in the band, the band shows them at its left end, the switch button under them. The terminal has them in a line of words beside the scene |
| `/pokemon dex` | Count the wild mons you've seen and caught, and list them in Pokédex order. ✦ marks a shiny catch, † a species lost in a nuzlocke, and the mons you lost are listed last. On the desktop it also opens the Pokédex in a pane of its own, a tab the 📕 Pokédex button along the top of the mon's pane opens too: the 151 mons as a grid with as many to a page as the pane has room for, caught ones in color and the rest as silhouettes, under a bar of how many are caught, how many seen are still to catch, the Type Medal nearest its next tier, and the mon of the day, its cell marked 🌟. Point at a mon for its name, and click it for its entry: when it was first seen, first and last caught, how many times (counted from v0.13 on), and its level in your box. A mon seen shows its types and how to get it, like "Evolve Wartortle into Blastoise at Lv. 36"; one caught also shows its family, the ones you haven't met in it as ???, and its Pokédex entry, read from PokéAPI the first time you open it. Any fetch the mod makes, from PokéAPI or GitHub, gives up after 15 s with no answer, so a click on the mon tries again |
| `/pokemon hatch` | Hatch the Egg once its last step has left it ready. It waits for you, however much more work is done, and on the desktop its row shows a 🥚 Hatch! button, or the scene does when the Egg has no row |
| `/pokemon open` | Open the present an event brought. It waits wrapped in the event's colors, in a row of its own on the desktop with an 🎁 Open button, or in the scene beside the Egg and the mon; it shakes, its lid flies off, and what was inside shows |
| `/pokemon gift` | Today's Mystery box code to send a friend, like `ABCD-EFGH-JKMN-PQRS`: one a day, the same all day, good for 7 days. It holds your trainer number and the day, so it can't be opened by you |
| `/pokemon redeem <code>` | Open a friend's Mystery box code: it waits as a purple present to open with Open or `/pokemon open`, holding an everyday item, now and then a better one, or half the time while no Egg is carried an Egg of a common or uncommon base form. One a day, each code once, and none older than 7 days. With no server, a code carries all there is to it: its check catches typos, not a code made up, and the one a day caps what that's worth |
| `/pokemon bag` | List your items, how many of each, and what each does. Evolution stones (Fire, Water, Thunder, Leaf, Moon) and the Link Cable are spent on the evolutions that call for them, which `/pokemon evolve` won't start without one. Rare Candy raises a mon a level at once, a Lucky Egg doubles the mon on show's XP for 20 turns, a Soothe Bell its friendship for 50, the turns left showing under its level as 🥚 20 and 🔔 50, and the Everstone, held, keeps a mon from evolving until you take it back. Items turn up now and then from a catch (better from rarer mons), and always from a fixed Bug, a hatched Egg (better from a rarer one), and each Trainer Card unlock. On the desktop it also opens the Bag tab, also behind 🎒 Bag along the top of the mon's pane: a tile for each item held, with its picture, name, and count, under its kind (Evolution, Medicine, Training, Key items), and along the top a choice of one showing all kinds or one. A click on one tells what it does, with a button for each mon in your box it works on now (a stone the mons it evolves, a Potion the hurt ones, a Revive the fainted ones), the mon on show first, and a press uses it. A stone or the Link Cable puts its mon on show first |
| `/pokemon garden` | Your berry garden: three plots, each growing an Oran, Pecha, Razz, or Sitrus Berry from a sprout to a ripe bush, every tool call that works watering each plot (Oran and Pecha ripen in 40, Razz in 60, Sitrus in 100). Ripe berries go to the bag, two or three a plot, and the next `/pokemon feed`, or the feed button, uses one, filling twice as much as a berry tossed from nowhere. On the desktop it also opens the Garden tab, which the 🌱 Garden button along the top of the mon's pane opens too, in Cozy mode as well |
| `/pokemon use <item> [mon]` | Use an item from the bag on the mon on show, or on another in your box you name: `/pokemon use rare candy pidgey`. A stone or the Link Cable evolves the mon on show if it's one it evolves. The Everstone used on a mon holding it comes back to the bag. A Potion gives back 20 HP and a Super Potion 60; a Revive wakes a fainted mon at once with half its HP, and a Max Revive with all of it, no Pokémon Center needed |
| `/pokemon journal` | List the latest 20 entries of your journal by day: Eggs found and hatched, catches (shiny ones too), wild mons that showed up or fled, Bugs and Bugs fixed, every 10th level and a mon ready to evolve, evolutions, friendship passing into other words, Trainer Card unlocks, a refreshed wake, faints, runaways, and losses. It keeps the latest 150, and a save from before it starts it with the first catch of each species in the Pokédex. On the desktop it opens the Journal in a pane of its own too, a tab the 📓 Journal button along the top of the mon's pane opens too, counting the new entries: the entries by day with each mon's picture, a page at a time, and the count of new ones on its tab until you look. Buttons filter it to Eggs, Catches, Growth, Unlocks, or Days, and the first answered turn of a day writes the day before's summary, like "Day: 120 turns, 3 caught. Dragonair +2 lv", and the first of a week the week before's, like "Week: 5 days, 640 turns, 9 caught, 3 mons of the day. Dragonair +3 lv" |
| `/pokemon year` | Your year in review so far: mons caught, new species, shinies, Eggs hatched, evolutions, and the mon that grew the most; turns and hours with Claude over how many days, the longest run of days in a row and the busiest day; the top three tools and projects; the mons that came for a reason; rains and Bugs fixed. Each finished day's tally is added to the year's, so counting began with v0.34, and the catches of the year before that come from the Pokédex. On the desktop it opens a tab of its own with pictures of the year's favorite and new species, which also opens by itself behind the mon's pane in the first session from Dec 31 on. The Trainer Card shows the same numbers, and as the year ends the journal sums it up in one entry, like "2026 in review: 120 caught, 30 new species. 2,400 turns over 200 days, 300 h with Claude. Favorite: Gengar, +40 levels". Only names and counts are kept, never what you wrote |
| `/pokemon dex <mon>` | Show one mon's Pokédex number, how rare it is, and whether you've seen or caught it |
| `/pokemon favorite <mon>` | Pick the mon your Trainer Card shows. Without one, it shows your highest level mon |
| `/pokemon card [name]` | Save your Trainer Card to `~/.claude/pokemon-trainer-card.html`: your partner, your records, the top six of your box, the eight gym badges, those still to win in grey, eight ribbons earned from the save (catches, levels, an evolved mon, 100 pets, a Bug), and a Type Medal for each of the 15 gen 1 types: bronze for a species of the type caught, silver for half of its species, gold for all of them. Also the items in your bag, each with its count and what it does, eight longer achievements with their progress (Eggs hatched, Bugs fixed, a friendship of 255, shinies, a gold medal, mons seen, Lv. 100, pets and feeds), friendship in hearts with your best friend named, a gallery of the shinies you caught, the Pokédex as a strip of 151 cells, and the mons lost in a nuzlocke. `/pokemon card theme red|blue|yellow|gold` colors its frame. A name given is kept for later cards. Ask Claude to publish it as an Artifact to share it. On the desktop the 🪪 Card button along the top of the mon's pane saves a fresh card and opens it in your browser |
| Ctrl+X Ctrl+A | Collapse or expand the band (Claude Code's own binding) |

</details>

## Requirements

- Claude Code v2.1.287 or later, in the terminal or the Desktop app's Code tab.
- In the terminal, a truecolor one, like iTerm2, Ghostty, kitty, or WezTerm. Light and dark themes both work.
- The VS Code extension and the mobile app have no band to draw in, so the mon doesn't show there.

## How it works

<details>
<summary>What the mon reacts to</summary>

| When | The mon | Driven by |
| --- | --- | --- |
| Claude works | Paces back and forth across the strip | band `isWorking` |
| Claude thinks | Shows a thought bubble with animated dots | spinner `mode === 'thinking'` |
| Claude runs a tool | Shows the tool in its bubble: a pencil for edits, a magnifier for reads and searches, `>_` for shell, a Poké Ball for subagents, a wrench for the rest | `tool.call` (main agent only) |
| A skill is used | Shows a TM disc in its bubble while a Skill call runs in any agent, and for 3 s when you type a skill as `/name`. Skills from your own files, plugins, and MCP servers count; Claude Code's built-in commands don't | `tool.call` (any agent), `command.run` |
| A tool call fails | Shakes, then holds still with a blue sweat drop. Calls you deny or interrupt don't count. It skips the flinch while a move or a "!" is showing | `tool.call` (main agent only), `tool.check` |
| A test run passes | Hops with a green check mark in its bubble for 2 s, when a shell command that calls a test runner (`npm test`, `pytest`, `dotnet test`, `cargo test`, `claude plugin test`, and the like) works and its output counts no failures, so a failing run piped through `tail` doesn't cheer | `tool.call` (main agent only) |
| A commit or a push works | Hops with the same green check mark, when a shell command running `git commit` or `git push` works. A merge conflict fails its command, so the mon flinches at it as at any failed call | `tool.call` (main agent only) |
| Claude needs you | Stops, faces you, and shows a red "!" until you answer. If you don't reply within a minute of a turn ending, it shows the "!" for 2 minutes | AskUserQuestion, ExitPlanMode, `turn.complete` |
| A subagent runs | Drops a Poké Ball that wobbles while the subagent works and pops when it ends, or when the agent list stops reporting it at work, as for a teammate in its own pane. Past six, the last slot shows `+n`. With other mons in your box, the ball opens and one steps out to work beside yours, showing that subagent's thinking and tools in its own bubble, flinching when its calls fail, and hopping when it finishes before it goes back in | `agent.spawn`, `turn.step`, `tool.call` (that agent), `turn.complete`, `$.agent.list()` |
| A turn ends | Hops twice, unless you interrupted it | `turn.complete` (main agent only) |
| A turn ends with an answer | Earns XP, and may level up or evolve | `turn.complete` (main agent only) |
| A turn ends with an answer, now and then | Hops and digs up an item, as Pickup does in the games: one turn in 50, mostly a berry or a Potion, now and then a Sitrus Berry or a Super Potion, and one time in twenty a Rare Candy. Once the Bag is open, and never in Cozy mode | `turn.complete` (main agent only) |
| A turn ends | Toasts any badge, achievement, or Type Medal tier the Trainer Card unlocked since the last turn. The first time it only notes what is already there | `turn.complete` (main agent only) |
| A wild mon is due | Walks home, and the strip widens as the foe walks in from the left | `tool.call` (main agent only), the shared `wildAt` store key |
| You point at the mon on the desktop | Shows a card with its level, the XP to the next one, and how far it is from evolving: the levels to go, the friendship to go, or the stone or trade it takes and the level its Evolve button shows from, or the Everstone holding it back. The mon on show's card also tells a Lucky Egg's and a Soothe Bell's turns left. A click on the mon pets it, as for a buddy. Pointing and clicking work anywhere along the stretch the mon walks, so the spot stays put while it moves | |
| A desktop button fails | The desktop runs every button of the mod in one frame, which a heavy load can keep from starting or drawing in time, leaving an error where a button was. The desktop tells the mod (`ui.fault`), and every button is drawn anew under new keys, in a fresh frame if need be. Faults that keep coming wait 10 s, then twice as long each time up to 5 minutes, and a calm spell resets the wait | `ui.fault` |
| Days of work in a row | Each day with an answered turn carries your streak on, weekdays one after another, while a weekend counts when you work and never breaks it when you don't. 5 days in a row bring a Lucky Egg, 10 a Soothe Bell, 20 a Rare Candy, 40 a Link Cable, and 100 make the next Egg you find shiny. `/pokemon quests` and the Trainer Card show the run, the card with your best, and the year in review counts its runs the same way | `turn.complete`, the shared `streak` store key |
| The session's context fills up | Past 60% it yawns now and then, eyes shut and a wavy line in its bubble, past 80% it walks and rests at half pace, and past 95% it dozes whenever Claude isn't working, saying once that /compact would refresh it. It's only how it looks: meters, sleep, and XP go on as ever. The context emptying, by a compact or a /clear, wakes it with a hop, refreshed (after a compact, once the next turn ends and the new size shows), and well rested it earns half again the XP for its next 10 answered turns. The mon's card and `/pokemon stats` say how tired it is and how full the context is, like "Sleepy, context 77% full" (the card to the nearest 10%, like "~80%", so the desktop draws it again only now and then) | `$.session.usage()` every 5 s |
| Two friendly buddies are out together | With both at a friendship of 150 or more, every 20 answered turns they spend together while no Egg is carried, the Day Care pair finds an Egg: the first of one of their families, shiny 1 time in 32. A legendary never breeds. `/pokemon stats` says when the pair is getting along | `turn.complete`, the shared `daycareTurns` store key |
| 40 turns are answered with no Egg carried | The mon finds an Egg, a gen 1 base form you haven't caught (any once you've caught them all, never a legendary), shiny 1 time in 64. It lies left of the mon's home and hatches after 300, 500, or 800 steps for a common, uncommon, or rare mon, a step for each tool call of yours that works. What's inside stays a secret until it hatches, so no step counts are ever shown. On the desktop it gets a row of its own under the buddies when the pane has room, with a bar and words on how close it is. The Egg is drawn big there: it sways, more often near the end, a crack runs down its shell a pixel at a time with its steps, it glows from inside close to hatching, and it hops with sparkles for each step, and a burst of shell and light as it hatches, after which the new mon shows in the row a moment. Without the room, or in the terminal, it lies in the scene beside the mon. Either way the mon joins your box as a catch would, and `/pokemon stats` and the mon's card say how close the Egg is | `turn.complete`, `tool.call` (main agent only), the shared `egg` store key |
| A command fails | A third of the time, at most every 10 minutes, a wild Bug-type mon crawls out of it. While it stands in battle, each tool call that works hits it like a move, and each command that fails again heals it. Worn out, it's yours to catch | `tool.call` (Bash, main agent only) |
| Claude works during a battle | Banks a move per tool call and answered turn, and fires one at the foe every 6 to 8 s | `tool.call` (any agent), `turn.complete` |
| You're idle | Strolls to random spots, resting 3 to 8 s between walks. With wandering off, it walks home and bobs | |
| 5 minutes with no activity | Falls asleep with pixel Zs | `prompt.edit`, `prompt.submit`, turns |
| Food or happiness under 30% | Thinks of a berry (hungry) or a heart (lonely). Walks slower when hungry | |
| Happiness at 80% or more | Hops for joy every 20 to 40 s | |
| Both meters empty for 3 hours of open time, 2 in Indigo League | Faints, and runs away after 24 more unless you revive it |
| A mon has HP | 10 and 2 a level at most, shown on its card and in `/pokemon stats`. Wild mons' moves take it, and it comes back in full within half an hour in Pallet Town or 3 hours in Indigo League, twice as fast asleep | `$.clock`, the shared `stats` store key |

The mod hooks no `classic.*` events, since some organizations run a policy plugin that
keeps them from user plugins, so the "!" doesn't show for permission dialogs. For the
same reason it hooks no `session.compact`: a compact shows in the context's size instead.

</details>

<details>
<summary>Food and happiness</summary>

Two meters sit at the bottom right of the band. Each icon is 20%.

| Meter | Icons | Empties from full in | Filled by |
| --- | --- | --- | --- |
| Food | `●●●○○` | 8 hours | `/pokemon feed`: +20 |
| Happiness | `♥♥♥♥♥`, the last two dimmed | 12 hours | `/pokemon pet`: +25, `/pokemon feed`: +5 |

The icons are plain text, one column each. Empty hearts are a dimmed `♥`, because many
fonts lack `♡` and borrow it from another font at another size. If your terminal draws
emoji well, `/pokemon emoji` swaps them for `🍓🍓🍓○ ○` and `💗💗💗♡ ♡`, two columns each.
Run it again to switch back.

The meters drain at a quarter speed while Claude Code is closed. Only the mons on show
drain, so the others in your box keep their meters until you pick them again. Each open
session shows its own mon, but level, meters, nickname, and sleep belong to the mon, so
sessions showing the same one share them. Asleep with `/pokemon sleep`, food drains at
half speed and happiness at a quarter. A new mon starts at 80%. The meters scale the XP a
turn earns, from half when both are empty to one and a half when both are full.
`/pokemon needs` turns them off, and XP then ignores them.

</details>

<details>
<summary>Your party and subagents</summary>

Each subagent Claude starts drops a Poké Ball on the left of the strip. If your box holds
other mons than the one on show, the subagent gets the next one free, highest level first,
in the variant and nickname it was saved with. `/pokemon party add <mon>` and `/pokemon
party remove <mon>` pick the party yourself, and then mons come out in the order you added them.
`/pokemon party assign <agent> <mon>` ties a mon to an agent type, matched by the Agent
tool's `subagent_type` without minding case, so an `explore` subagent always comes out as
the same mon and the others never do. Once the ball lands it opens in a flash,
and the mon hops out of it to work beside yours while the subagent runs, one mon at a
time when several balls land together. It strolls about on its own, rests 3 to 8 s
between walks, and shares the room with the other party mons, stepping aside when a
neighbor's bubble needs it. Its bubble shows its own subagent's thinking dots and tools,
a sweat drop shows when one of that subagent's calls fails, it hops along whenever your
mon hops, jumps when a wild mon walks in behind it, and hops when the subagent finishes.
Then it turns red, goes back into its ball in a flash, and the ball pops. `/pokemon party`
lists the party and the subagent each one works for. When its subagent finishes, the party mon
earns XP as an answered turn of its own that long would, `10 + 2 × level`, doubled for two
minutes or more, and grows a level as it reaches one.

Party mons stand as tall as your mon and never shrink to fit. While one is out, the strip
grows to the whole band, the same way it grows for a wild mon, and the party gets the
room left of your mon's own 40 columns. As many come out as fit there side by side, each
mon's width plus a gap, so an 80 column band fits one or two and a 160 column one up to
five. The rest keep their balls closed and wobbling, with `+n` past six as before, and
step out when room frees up. A wild mon gets its room first, so a party mon it crowds
out goes back into its ball until the foe leaves. The strip shrinks back once the last
party mon's ball pops. `/pokemon pane` follows the same rule in the pane's width.

</details>

<details>
<summary>Fainting, running away, and nuzlocke</summary>

A mon left with both meters empty for 3 hours of open session time faints. Time with
Claude Code closed or the laptop asleep never counts, and each session gives the mon 10
minutes from when it first shows it before the clock runs, so a mon you come back to
after a weekend is hungry but still yours to feed. Feeding or petting it before then
stops the clock.

A fainted mon lies still with X eyes in faded colors while dizzy stars circle over its
head. It doesn't move, earn XP, sleep, or evolve, wild mons stay away, and a foe on stage
flees. `/pokemon revive` takes it to a Pokémon Center: it turns red and goes into its
ball, and the band shows Nurse Joy, as she looks in FireRed and LeafGreen, behind her
counter with the ball in the healing machine, flashing to its jingle. After 5 minutes of
open time she bows, and the mon bursts back out of its ball at 50% food and 30%
happiness. You can switch to another mon meanwhile, and the fainted one stays fainted
in your box.

Left fainted for 24 hours of open session time, it runs away. Its record stays in your
box, marked "ran away", with its level, XP, and nickname, and the band shows your
highest level mon instead, or a line saying it ran away. The first wild encounter at
least 30 minutes later is that mon, at its own level and variant, and after that it's
one encounter in four until you catch it. It's a tier tougher and breaks out of the ball
more often, even worn out. Catching it brings it back with 50% food and 30% happiness.

`/pokemon nuzlocke` makes fainting final. A mon that faints is lost: its level, XP, and
meters are gone, it leaves your box, and the Pokédex marks its species with †. `/pokemon
dex` lists the mons you lost with their level and the date. The species can only be
raised again by catching a new one in the wild, which starts at its first level. A mon
fainted already when you turn nuzlocke on is lost at the next check, unless it's being
healed. Turning nuzlocke off brings no one back.

| State | Starts after | Ends with |
| --- | --- | --- |
| Fainted | 3 h of open time at empty meters, past a session's first 10 min | `/pokemon revive`, 5 min |
| Ran away | 24 h of open time fainted | Catching it in the wild, first encounter 30 min on, then one in four |
| Lost (nuzlocke) | The moment it would faint | Catching a new one, from its first level |

</details>

<details>
<summary>Levels and evolution</summary>

Each answered turn of the main agent earns `10 + 2 × level` XP, doubled for turns of two
minutes or more and scaled by the meters. Levels follow the games' medium fast curve, where
level L takes L³ XP. A new mon starts at 5, or at the level it evolves at, so Charmeleon
starts at 16. With 30 s turns and full meters, 5 to 16 takes about 75 turns.

When the mon reaches its evolution level from Red and Blue, it evolves once idle. It glows,
flickers between its two shapes, and flashes into its new form. `/pokemon stop` cancels,
and the next level-up tries again. Level, XP, and meters carry over. With
`/pokemon autoevolve` off, reaching the level only makes the mon ready, and it evolves when
you run `/pokemon evolve`.

The 19 mons that evolve with a stone or a trade, like Pikachu, Eevee, and Kadabra, use
`/pokemon evolve`. Eevee needs a pick, like `/pokemon evolve jolteon`.

</details>

<details>
<summary>Attacks</summary>

A move takes over the mon's body. For a move aimed ahead, the mon turns toward the roomier
side, backs up to the far edge, and then winds up, lunges, or leaps as the effect plays
across the strip. A move on itself, like Harden or Recover, plays in place, and the mon
braces, shrinks, glows, or falls asleep. Teleport moves it to a random spot, Dig tunnels it
forward, Transform borrows another mon's sprite, and Splash does nothing at all.

`hooks/moves.js` holds two tables. `MOVE_FX` maps each move to an effect, with an optional
`color`, a `power` of 1 or 2, and a `text` line. `MOVES` lists each mon's moves. An entry
can be `{ name, from: 'top' }` to launch from the top of the sprite, like Vine Whip from
Bulbasaur's bulb, or `{ name, from: 'body' }` to pour from the whole body, like Koffing's
Smog. An unknown effect plays `impact`.

| File in `hooks/effects/` | Effects |
| --- | --- |
| `beams.js` | `hyperbeam`, `solarbeam`, `psybeam`, `aurorabeam`, `icebeam`, `bubblebeam` |
| `electric.js` | `thundershock`, `thunderbolt`, `thunder`, `thunderwave` |
| `fire.js` | `ember`, `flamethrower`, `firespin`, `dragonrage` |
| `water.js` | `watergun`, `hydropump`, `surf`, `waterfall`, `bubble`, `clamp` |
| `nature.js` | `vinewhip`, `razorleaf`, `petaldance`, `leechseed`, `drain`, `leechlife`, `powder`, `stringshot` |
| `poison.js` | `poisonsting`, `twineedle`, `acid`, `sludge`, `gas`, `pinmissile`, `spikecannon` |
| `mind.js` | `confusion`, `psychic`, `kinesis`, `hypnosis`, `nightshade`, `lick`, `confuseray`, `dreameater` |
| `sound.js` | `screech`, `supersonic`, `growl`, `roar`, `sing`, `lovelykiss` |
| `charge.js` | `tackle`, `quickattack`, `bodyslam`, `headbutt`, `skullbash`, `takedown`, `rage`, `thrash`, `outrage`, `hornattack`, `horndrill`, `stomp`, `slam` |
| `strikes.js` | `pound`, `doubleslap`, `megapunch`, `cometpunch`, `firepunch`, `icepunch`, `thunderpunch`, `megakick`, `lowkick`, `doublekick`, `hijumpkick`, `seismictoss`, `submission`, `karatechop` |
| `weapons.js` | `scratch`, `slash`, `furyswipes`, `cut`, `bite`, `hyperfang`, `crabhammer`, `vicegrip`, `guillotine`, `peck`, `drillpeck`, `furyattack`, `boneclub`, `bonemerang`, `wrap` |
| `sky.js` | `gust`, `wingattack`, `fly`, `skyattack`, `agility`, `doubleteam` |
| `earth.js` | `earthquake`, `dig`, `rockthrow`, `rockslide`, `sandattack`, `blizzard`, `mist` |
| `guard.js` | `harden`, `withdraw`, `defensecurl`, `minimize`, `focusenergy`, `meditate`, `amnesia`, `barrier`, `reflect`, `lightscreen`, `acidarmor` |
| `self.js` | `recover`, `softboiled`, `rest`, `splash`, `teleport`, `transform`, `explosion` |
| `special.js` | `swift`, `payday`, `triattack`, `eggbomb` |
| `evolve.js` | `evolve`, the evolution sequence |
| `basic.js` | `impact`, the fallback |

`hooks/effects/draw.js` holds the shared drawing helpers.

</details>

<details>
<summary>Wild encounters</summary>

About every 20 to 40 minutes of work, a wild mon walks in from the left. Open sessions
share one timer, so running several brings no more, and the first one comes about 5
minutes into your work. Base forms turn up most. Evolved mons, fossils, and the likes of
Lapras and Snorlax are rarer, the five legendaries rarest, and 1 in 128 is shiny.

Each day one wild species not caught before that day is the mon of the day, the same in
every session. Once the Pokédex is open, it takes one encounter in eight until it is caught,
says so as it walks in, and its catch goes in the journal. The Pokédex and `/pokemon dex`
name it, and caught it shows ✓ for the rest of the day.

Your work does the fighting. Each tool call and each answered turn banks a move, two at
most, and the mon spends one every 6 to 8 s on a random move aimed at the foe. Each hit
shrinks the HP bar over the foe's head. A common foe takes about 3 hits, a legendary about 10.

`/pokemon catch` throws a Poké Ball. The odds rise as HP falls. At full HP the ball always
breaks free, and a worn out foe at 0 HP is a sure catch. The ball rocks once per shake
before it clicks shut or the foe breaks out.

The foe leaves after 4 minutes without a hit, 90 s after it's worn out, after 4 turns end
without a catch, when the mon falls asleep, or on `/pokemon run`. `/pokemon feed` waits
until it's gone, and so does an evolution that comes due.

The Pokédex counts wild mons only, seen when one shows up and caught when you catch it. A
caught species joins your box at its first level, unless it's there already, and
its line in `/pokemon box` shows ◓. `/pokemon <mon>` still picks any mon, and a mon
evolved from a caught one keeps its ◓. Releasing a mon keeps it in the dex, and raising that species again
shows ◓ too.

The battle needs a wider strip than the mon alone. A band 80 columns wide fits every pair,
a narrower one only the smaller foes, and under about 40 columns no encounter comes. The
desktop's pane draws the scene as a picture that fills its width, so there every battle
fits, the picture scaling down for a big foe.

</details>

<details>
<summary>Sprites and sizing</summary>

All 151 gen 1 Pokémon are included, plus `pikachu_female` and `venusaur_female`. Names
match the source folders, so use `mrmime`, `farfetchd`, `nidoran_female`, and
`nidoran_male`.

Each terminal cell holds two pixels with `▀`/`▄` half blocks, and the mon paces inside a
40 column strip. The Desktop app has no cell grid to paint, so it draws the same pixels as
an SVG, 4 px per pixel, with the level and meters beside it as text, each run of a color repeated down the rows sent as one rectangle. How often the frame is looked at, and sent or drawn when it changed, is `/pokemon motion`'s, and a picture is made at most once a tick. A new frame draws again only the pane or band showing the scene, which read its count from `$.state` as they draw, not the mod's tabs, which draw again only when what they show changed, as another session's save is checked every 5 s, so a turn's streaming reply isn't kept waiting behind them; and only a subagent's model steps pass through the mod, for its party mon's thinking dots. The build crops each 32x32 GIF to the smallest box that fits all its
frames, so the band height depends on the mon. Diglett is the smallest at 7 rows. Fearow,
Gyarados, and Pidgeot are the tallest at 17.

`/pokemon size small` draws the band at half size, laid out just like the full-size one.
kitty and Ghostty draw the small band as a real image, so every pixel stays. iTerm2 3.7
and older can't, because of an iTerm2 bug that freezes the image on its first frame.
Newer iTerm2 builds, nightlies from 2026-09-18 on included, draw the image once you set
`CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1`, for example in the `env` block of
`~/.claude/settings.json`. Every other terminal gets half blocks, because many of them,
like the xterm.js ones in VS Code, Cursor, and Obsidian, print the image as rows of boxes.
That flag makes Claude Code send images to every terminal and report them drawn, so the
mod can't tell, and it goes by the terminal's name instead. `/pokemon images on` or `off`
overrides that guess. Inside tmux the mod sees only tmux, so it draws half blocks unless
you turn images on. In half blocks the small band shrinks no shorter than a full-size Diglett, since a half-size mon in
half blocks is too small to read. In a small band a wild mon stands as tall as it would as
your mon on show, so a wild Snorlax beside a small Jigglypuff is a small Snorlax, and the
band grows taller to fit it while your mon keeps its size. At any size, a band too short
for a big wild mon, as in the Desktop app, shrinks the wild mon to fit rather than your
mon with it.

When the pane is too short, the whole scene shrinks to fit in half blocks, and so does
the small band in other terminals. Each shrunk pixel takes the most common color of its
block. Ties go to the color at the middle of the block, so lines stay unbroken, and then
to the darker color, so outlines survive. Each eye shrinks to one dot of its pupil, its
darkest color or on a dark face its brightest, with the rest of the eye painted over as
skin, so a shrunk mon never loses its eyes and both come out alike. An eye drawn as a
line keeps the middle of the line. A mon whose eyes facing you are all bigger than a
2×2 dot, like Machoke or Jigglypuff, shrinks its eyes with the rest of it instead, so
they keep their shape. The thought bubble, the Zs, and the berry
aren't shrunk with the scene, as they'd break into specks: a shrunk band draws them from
smaller art of its own: a smaller round bubble with 3 px icons and a pixel of room around
them, 3 px Zs, and a 3 px berry.
Below 4 rows it shows a line of text instead, like `Pikachu Lv 12 ●●●●○ ♥♥♥♥♡`, or
`Abra Lv 35 fainted ○○○○○ ♡♡♡♡♡` for a fainted mon.

</details>

## Hack on it

```bash
git clone <this repository> pokemon-mod
claude plugin marketplace add ./pokemon-mod
claude plugin install pokemon-mod@local-mods
```

A local marketplace loads the mod in place, so your edits apply on `/reload-plugins`.

To call a wild mon without waiting, turn on debug mode:

1. Open the mod's store file, `~/.claude/plugins/store/pokemon-mod_local-mods-<hash>.json`.
2. Add `"debug": true` to the top-level object.
3. Run `/reload-plugins`.

Then `/pokemon wild`, `/pokemon wild <mon>`, or `/pokemon wild <mon> shiny` calls one in
without waiting for the shared timer. `/pokemon kill` faints the mon on show, or loses it for good
with nuzlocke on. Without debug, `wild` and `kill` reply as unknown options.

`/pokemon debug` turns debug on and off from a session, and while it's on a probe adds a sample to the
store every 5 s, under `probe`, the newest 120 kept: the ticks run against the ticks due, the frames
the scene put out, the draws of the pane and the band the desktop asked for, how long after a frame
its draw came, and the Clients that failed, so a desktop slow to draw can be told from a mod slow to tick.

<details>
<summary>Development</summary>

```bash
claude plugin validate .
claude plugin test .
claude --plugin-dir .                            # live-reloading session
```

To try a mon beyond the bundled 151, `/pokemon new <mon>` fetches it at runtime.

| Path | Contents |
| --- | --- |
| `hooks/register.js` | The hooks |
| `hooks/play/ticking.js` | The tick: the scene's step, and each job that runs now and then |
| `hooks/play/` | What the hooks set going, a module a part, each function there handed `$`: `pokemon` (the command), `panes` and `tabs` (the desktop's tabs), `buttons`, `spawning`, `battling`, `evolving`, `hatching`, `growth`, `health`, `sessions`, `switching`, `loading`, `fetching`, `saving`, `journaling`, `bag`, `using`, `buddying`, `teams`, `trainer`, `gyms`, `league` (the Indigo Plateau's run and Hall of Fame), `blitting`, and `errors`. Past the hooks module the engine follows `$` only into a function declaration, so each one taking `$` is declared, never an arrow function |
| `hooks/buttons-client.js`, `hooks/name-client.js`, `hooks/touch-client.js`, `hooks/clients.js` | The desktop's Clients, its buttons, the trainer's name field, and the spots over the mons, and their keys, which change to draw them anew in a fresh frame |
| `hooks/state.js` | The session's band state, shared by the modules below |
| `hooks/constants.js` | The tick, and the timings and sizes the band's parts share |
| `hooks/art.js` | Pixel art for hearts, berries, bubbles, and tool icons, and the theme inks |
| `hooks/sprites.js` | Each mon's sprite measured, and its frames asleep, fainted, or resized |
| `hooks/layout.js` | The band's rows, columns, and scale, and where the mon, crew, and foe stand |
| `hooks/status.js` | Whether the mon is asleep, petted, fainted, gone, and so on |
| `hooks/motion.js` | Walking, hopping, eating, petting, flinching, and moves along the strip |
| `hooks/bubble.js` | The thought bubble, the "!", Zs, and the sweat drop |
| `hooks/scene.js` | One frame of the scene put together, party mons included |
| `hooks/paint.js` | A frame as Raster cells, an Image PNG, or an Svg, and the pixel hearts |
| `hooks/band.js` | The scene laid out in the band or pane with its meters |
| `hooks/meters.js` | Food and happiness: drain, fill, park, and icons |
| `hooks/records.js` | A mon's name, level, and condition as read from its record |
| `hooks/encounter.js` | The wild mon on show as the home mon faces it |
| `hooks/team.js` | Which boxed mons work for subagents, and the crew's walk each tick |
| `hooks/texts.js` | The stats, box, Pokédex, and help replies |
| `hooks/commands.js` | The `/pokemon` options that need nothing from the engine |
| `hooks/attacks.js` | Attack registry: each move's pose, aim, and frame |
| `hooks/effects/*.js` | Attack animations, one file per family |
| `hooks/moves.js` | Each move's effect, and each mon's moveset |
| `hooks/names.js` | Display names, like `Nidoran♀` and `Mr. Mime` |
| `hooks/levels.js` | The XP curve, and the XP a turn earns |
| `hooks/evolutions.js` | Gen 1 evolutions, and each mon's start level |
| `hooks/party.js` | The Poké Balls of running subagents |
| `hooks/crew.js` | The party mons out of those balls: lanes, strolling, coming out, and going back in |
| `hooks/dex.js` | The Pokédex, and how rare each mon is in the wild |
| `hooks/wild.js` | A wild mon's visit: walking in, battle, throws, and fleeing |
| `hooks/zoom.js` | Shrinks the band to its size and to fit a short pane |
| `hooks/png.js` | Encodes the small band's frames as PNGs for terminals that draw images |
| `hooks/eyes.js` | Each mon's eyes on every frame, shut while it sleeps |
| `hooks/faint.js` | A fainted mon's frame, X eyes in faded colors, and the dizzy stars over it |
| `hooks/joy.js` | Nurse Joy and her sparkles while a fainted mon heals |
| `hooks/frames.js` | Generated pixel frames. Don't edit by hand |
| `hooks/items-art.js` | Generated pixel art of the items, from PokéAPI's item sprites. Don't edit by hand |
| `hooks/item-icons.js` | Each item's picture for the Bag tab, the Link Cable drawn by hand |
| `hooks/garden.js`, `hooks/garden-art.js` | The berry garden's plots and berries, and their pictures |
| `hooks/trainerlevel.js`, `hooks/emblem.js` | Trainer levels and what each opens, and the emblem that grows with them |
| `hooks/news.js` | What's new, newest first, as the tab lists it |
| `types/state.d.ts` | The mod's named values in `$.state`: the scene's frame count |
| `docs/*.svg` | The pictures in Gameplay above, drawn from the mod's own pixel art |
| `tests/pokemon-1.test.ts` … `tests/pokemon-4.test.ts` | The main `claude plugin test` suite, in four files so each finishes well within the runner's 10 minutes a file |
| `tests/helpers.ts`, `tests/kit.ts` | What those tests share, and the kit's `test` with 30 s a test unless one says otherwise |

Each change moves the version in `.claude-plugin/plugin.json` on, and a change worth telling
adds an entry at the top of `hooks/news.js`, which the What's new tab shows once after the
update.

</details>

## Credits

Pokemon Mod began as [claude-pokemon](https://github.com/dgokcin/claude-pokemon-mod) by
[dgokcin](https://github.com/dgokcin), and has been rebuilt and extended since.

The sprites come from [vscode-pokemon](https://github.com/jakobhoeg/vscode-pokemon) by
[Jakob Hoeg Mørk](https://github.com/jakobhoeg), the extension that puts Pokémon in your VS
Code window. Those GIFs took slow, manual work to make, and this mod would not exist
without them. If you like the mod, give the original a star. vscode-pokemon builds on
[vscode-pets](https://github.com/tonybaloney/vscode-pets) by
[Anthony Shaw](https://github.com/tonybaloney).

`hooks/frames.js` holds the pixel frames built from the gen 1 GIFs in vscode-pokemon's
[`media/`](https://github.com/jakobhoeg/vscode-pokemon/tree/main/media) folder.

While it runs, the mod fetches from two places: the sprites of mons beyond the bundled ones
(`/pokemon new`, and the gen 2 babies and event mons) from vscode-pokemon's repository on
GitHub, and a caught mon's Pokédex entry and types from [PokéAPI](https://pokeapi.co).

The item pictures in the Bag tab are built from the item sprites of
[PokéAPI's sprites](https://github.com/PokeAPI/sprites) (`sprites/items`), cropped and
kept in `hooks/items-art.js`; the Link Cable, which has none there, is drawn in their style.

## Disclaimer

This is an unofficial, non-commercial fan project. It is not affiliated with, endorsed by,
or sponsored by Nintendo, Creatures Inc., GAME FREAK inc., or The Pokémon Company. Pokémon
and Pokémon character names are trademarks of Nintendo. The sprite artwork is © Nintendo,
Creatures Inc., GAME FREAK inc., and The Pokémon Company. Rights holders who want anything
removed can open an issue.
