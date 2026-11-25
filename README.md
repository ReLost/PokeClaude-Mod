<div align="center">

# PokéClaude Mod

**A Pokémon journey that lives beside your Claude Code session: a pixel partner that reacts to
everything Claude does, grows with your work, and sets out with you across Kanto.**

</div>

```bash
claude plugin marketplace add https://github.com/ReLost/pokeclaude-mod.git
claude plugin install pokeclaude-mod@local-mods
```

The repository is private for now, so git needs your GitHub login once: `git ls-remote
https://github.com/ReLost/pokeclaude-mod.git` asks for it. Installed this way the mod comes
with its [updates](#updates). To work on it from a clone of your own instead, see
[Hack on it](docs/HACKING.md).

Then start a session: Professor Oak welcomes you and helps you pick your partner. In the
terminal the band says the same in words, a line each: how to play, the difficulty, your name
(`/pokemon name`), the language, and `/pokemon choose` for your partner. `/pokemon help` lists
what to start with.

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

[Why you'll keep it on](#why-youll-keep-it-on) · [Gameplay](#gameplay) · [Three ways to play](#three-ways-to-play) · [Kanto](#a-journey-through-kanto) · [Commands](#commands) · [Updates](#updates) · [Requirements](#requirements) · [Learn more](#learn-more) · [Credits](#credits)

## Why you'll keep it on

- 🔎 **It watches Claude work.** A pencil for edits, a magnifier for reads, `>_` for shell commands, a TM disc for skills.
- ⚪ **Every subagent is a Poké Ball.** It drops when the subagent starts, a mon from your box steps out to work beside yours, and it goes back in when the subagent reports back.
- ❓ **It tells you when Claude needs you.** A blue "?" while Claude asks you something or waits for a plan's approval, and a red "!" when a turn has waited a while for your word.
- 💦 **It flinches when a tool fails.** A shake and a sweat drop, so you notice.
- ✅ **It cheers when your tests pass.** A hop and a green check mark in its bubble.
- 📈 **It levels up as you ship.** Every answered turn earns XP, and mons evolve at their levels from the games. A `/compact` wakes a tired mon refreshed, the more tired the longer, and a boost at work shows under its level with a green ↑: 💤 rested, 🥚 a Lucky Egg, 🔔 a Soothe Bell, each with its turns left.
- 🎀 **Your work earns ribbons.** Builder for 1000 edits, Explorer for 1000 reads and searches, and Tester for 500 test runs with Claude, beside the ribbons of the game.
- 🔥 **Your streak counts workdays.** A weekend off never breaks it, and a weekend day you do work counts, so there's no need to sit down on a Sunday.
- 🫐 **It needs you too.** Feed it and pet it, or it gets hungry and lonely. Leave it long enough and it faints, and then it runs away.
- ⚡ **It fights.** 140 moves, gen 1's and Outrage, each with its own pixel animation.
- 🌿 **Wild Pokémon show up.** Your work wears them down, and a Poké Ball catches them. Some come only for a reason of their own, like the rain, a long think, or an old file Claude digs up, and keep the story of how they came. The legendaries take more than luck.
- 🐛 **A failed command can bring a Bug.** Fix it to wear the Bug out, then catch it.
- 🥚 **Eggs hatch as you work.** Every tool call that works is a step, and the mon inside is one you haven't caught yet. Its shell tells how rare it is, some hold a baby from gen 2, and one given while you carry one waits its turn.
- 🏟 **Gym leaders wait.** Eight of them, each with a type to read and a badge to win, and someone else past the last one.
- 🗺️ **Every day of work is a step through Kanto.** A new place each day, with its own scenery, wild mons, and sometimes a legend or a lake to fish.
- 💬 **People ask for a hand.** A fossil to dig out, a mon to care for, a dojo to prove yourself to, each a little mission that moves on with your work.
- ⚔️ **Your rival and Team Rocket cross your path.** A rival always a step ahead, and a gang with plans of its own, each battled the way you battle a gym.
- 🎨 **All 151 gen 1 Pokémon**, each in default and shiny.

## Gameplay

A day with the mod, from the first session on. It keeps to the side of your work: most of it
runs on what Claude does, and what's left for you takes a click.

### Your first day

Professor Oak welcomes you in the mon's pane and asks how you'd like to play. In Trainer and
Free mode he then asks your name (in Free mode first whether everything opens at once or a
step at a time), lets you make your trainer, has you pick a difficulty, and has you pick your
partner: Bulbasaur, Charmander, or Squirtle, each showing off its move in turn in Trainer mode.
In Free mode any of the 151 may be your partner, legends too: under the three the welcome
lists them all, as the Pokédex does, and the one you click stands in a gold frame with its
button to choose it. ◂ Back in the top left corner takes you a step back, keeping what you
picked, and on the desktop his first page has a ▶ Pokémon Intro button, the theme to play in
the background, with another take on it beside. Once your partner is chosen, his last word fits the way you play,
and says what happens from then on: while Claude works, your mon grows and wild mons turn up.

Cozy mode's welcome is short: from Oak's greeting straight to your partner, any of the 151 as
in Free mode, your trainer's look rolled for you, and no name, difficulty, or birthday asked,
each yours to set later with `/pokemon name`, `/pokemon look`, and the Birthday section in
Settings or `/pokemon birthday`, as a birthday skipped in any mode is.

In the terminal the welcome comes a line at a time: how to play, in Free mode
`/pokemon showall on` to open everything at once, the difficulty and your name but in Cozy
mode, and your partner, `/pokemon choose eevee` taking any mon in Free and Cozy mode.
`/pokemon mode free` or `/pokemon mode cozy` switches the welcome's way to play as it goes.
Your trainer gets a look rolled at random, `/pokemon look roll` rolling another of the same
gender, the one before kept as a preset.

### Your trainer

![A few trainers: Ash, one in a hat, Misty's and Lt. Surge's looks, a Champion in a cape, and a witch's hat for Halloween](docs/trainers.svg)

Make your trainer as you start, and change the look any time with 🎨 on the Trainer Card or
`/pokemon look`: pick each part or roll the dice, and keep your favorite looks as presets. Your
trainer stands on your Trainer Card and now and then walks over to your mon: with a coffee in
the morning, to celebrate a badge, or to cheer through a battle. They ride by on a bicycle for a
Fast Travel trip, raise the ball over a special catch, the one they caught it in, with a shower
of sparkles for a legend, hop at a new Trainer level, now and then bring the berry over when
you feed your mon or a buddy, putting it down in front of them, at most once an hour, and reel
in a bite with a fishing rod. They wear a bobble hat in Winter and hold an umbrella in the rain,
eat a pączek on Fat Thursday, splash and get splashed on Dyngus Day, and gesture when clicked
on the card, which says so till your first click, and where a click on your partner has it hop with a flourish of its type: embers for a
Fire, bubbles for a Water, and so on, a mon of two types taking them in turn, and the next shows
off its signature move, the one its kind is best known for, like Pikachu's Thunderbolt or Meowth's Pay Day. Cozy mode keeps your trainer off the strip, so the
scene is your mons' alone.

New clothes, hairstyles, and accessories come as you play: from Trainer levels, gym leaders,
the story, your Pokédex and its research, the journey, the year's holidays, and friends. Professor Oak tells you
of each, the creator marks each new choice with a ✨ till you wear it, or till ✔ Mark all as
seen clears them all at once, and it shows what's nearest to earn next.

### Three ways to play

Pick one as you start, and switch any time in Settings or with `/pokemon mode`. Switching
loses nothing: what one mode sets aside waits for you in the others, and Professor Oak tells
you what changes.

- 🎒 **Trainer**: the journey. You start with one partner and build your box by catching,
  hatching, and raising, and a shiny shows only once you've found one of its kind. Every
  feature opens with your Trainer level, Professor Oak telling you of each.
- 🎨 **Free**: the sandbox. Any of the 151 is yours to show from day one, shiny or not, and you
  can fetch more from gen 2 to 5, and your partner can be any of the 151 too. A mon you
  haven't caught comes as a guest: it grows with you, but stays out of your box and your
  Trainer XP, and can't challenge the gyms or the Indigo Plateau. A Pokédex entry of a mon
  you've seen has a Show button. The welcome asks whether the rest opens step by step, as in
  Trainer mode, or all at once (`/pokemon showall on`).
- ☕ **Cozy**: the quiet companion. Any mon too, your partner included, and wild mons still
  come to be caught, but nothing fights back, no mon faints, the gyms and the garden wait, and
  the chores run themselves: your mon is fed and petted up to a berry and a pet short of full,
  the last left for you, it evolves on its own, Professor Oak's news moves on by itself, and
  What's new comes as a toast.

| | 🎒 Trainer | 🎨 Free | ☕ Cozy |
| --- | --- | --- | --- |
| Type of play | Full story | Sandbox | Idle |
| Mons you can show | Your box | Any, and more fetched, one not caught as a guest | Any, one not caught as a guest |
| Features open | With your Trainer level | With your Trainer level, or all at once (`showall on`) | With your Trainer level, or all at once (`showall on`) |
| Wild mons | Can hit back | Can hit back | Never hit back |
| Your trainer on the strip | Yes | Yes | No, the strip is your mons' alone |
| Fainting and running away | If you neglect it or lose a fight | Same | Never; one fainted before goes to a Pokémon Center |
| Items, Eggs, presents, quests, gyms, garden, trades, thanks and cheers, routes, errands, story, ribbons | Yes | Yes | Set aside |
| The Friends, Party, and Card tabs | Yes | Yes | Set aside; friends' partners still visit, their gifts going to the Bag |
| The Journal | Yes | Yes | Set aside, its entries still kept |
| Research tasks | From Trainer Lv. 4 | Same | Set aside, still counted quietly |
| Buddy visits | Yes | Yes | Yes, without spars, gifts, or a growing bond |
| Autos (catch, hatch, open, feed, pet) | Off until you turn them on; feed and pet up to half | Same | On, Cozy keeping its own choices; feed and pet up to a berry and a pet short of full |
| Evolving on its own | Off until you turn it on | Same | On |
| Toasts | Everything, or the important ones | Everything, or the important ones | Only the big moments, What's new among them |
| Professor Oak's news | Waits for Got it | Same | Moves on by itself after a while |

### Your mon

![A few mons: Bulbasaur, Charmander, Squirtle, Pikachu, Eevee, Dragonair, and a shiny Gengar](docs/box.svg)

Your mon walks beside the transcript and acts out what Claude does. Its buddies show and play
in rows under it in the Pokémon pane, on the desktop or with `/pokemon pane`; the band above
the prompt shows your mon alone. Pet it and feed it now and then, and it grows with every
answered turn, until one day it evolves. Each kind has a favorite
berry for you to find, a pet brings one of many reactions, some its types' or its own kind's,
a mon fond of you learns tricks to play as you pet it, and every year to
the day after you met, a buddy brings it a cake. Your journey has its day too, a year from the
first mon you met: a cake, Professor Oak's look back at all of it, and a gift. Standing idle, it now and then shows off its
type: embers for Fire, rising bubbles for Water, a Ghost fading to half, snowflakes for Ice.

### Trainer levels

![The Trainer emblem at its first levels, and the shape of what's to come](docs/emblems.svg)

A new save starts with your mon alone. Your first wild mon caught brings Lv. 2 at once, with the
Box and the Pokédex, and the Party outside Cozy mode; no number of turns brings it. Right after
your partner, Professor Oak asks your birthday (not in Cozy mode), and answered or skipped, the
first wild mon comes at once, a plain one of where you are; otherwise it comes about a minute
into the work. Till you've petted and fed your partner, caught that mon, and looked into the
Pokédex, the Today strip lists them as your first steps, ticked one by one, outside Cozy mode,
unfolded to start with until you fold it. From there
everything you do earns Trainer XP, and each level opens something new, with an emblem that
grows along. `/pokemon trainer` lists every level and what
it opens, and the Today strip, or `/pokemon today`, names what the next one brings, as a bar on
the Trainer Card and in Settings does with the XP left. On the
desktop what a level opens stands in a gold frame until you first see it: a tab's button
until you open the tab, and a setting, marked ✨ New, until you close Settings with it in
view, as one a search or a folded section hid stays new. What one session has seen, the others
have seen too.

Lv. 10 opens the Challenge. The leaders you've beaten take a rematch once a day each,
and the Elite Four and the Champion too once you're Champion, their mons fully evolved at five
levels over your best mon, each win bringing an item, and a win against every one the Rematch
Master Ribbon. The Battle Tower runs battle after battle
till one is lost, each trainer a level stronger than the last: faces you know for the first seven,
the Tower's own six trainers for the next seven, then anyone of them, an item every seven wins,
and your best streak on the Trainer Card with a ribbon at 10, 25, and 50. The card's Work rhythm section reads back how your work spreads over time: this month against the one
before, the turns of each month as a row of bars and the best of them, the hours of the day you
mostly work between and the day of the week, the hours a day of work comes to, how the tool calls and the turns went, the longest stretch
without a failed call and the most failed calls in a row, the tokens and the
model with the effort levels its turns asked, the day you reached each Trainer level, and the busiest day of all. Each month gone by is
summed up in the Journal too, as a week and a year already are. Cozy mode, which sets the
journey's reckoning aside, leaves all of it out.

The card's Bonds fold names the mons you have worked beside the longest, counted by the days
they were really out with you, and under them the ones you let go for good, each with its days
and the day it went. The card's trophy case
keeps it all: the Hall of Fame, the Elite Four beaten, rematches, the Tower, and your longest run
of wins. Both wait in the Gyms
tab, its button marked (!) while a Tower run goes on, and between a
run's battles the next one, with your streak and best under it, a Potion, and a way out wait over the scene, as at the Plateau. Cozy
mode sets them aside with the gyms.

Past the Challenge, Trainer levels go on to 20, each bringing a look rather than a feature: the
Green, Silver, and Crystal card themes at 11, 14, and 17, a gold rim, a halo, and gems for your
emblem at 12, 15, and 18, neon clothes at 13, a Master Ball pin at 16, pastels at 19, and at 20
the Pokémon Master emblem, rainbow sparkles round it, and the title on your Trainer Card. Levels
reached together are told together, in one toast and one word from Professor Oak, and wild mons
grow no stronger past Lv. 10.

### Professor Oak

![Professor Oak](docs/oak.svg)

Professor Oak stands under the scene of the Pokémon tab with news as it comes: each Trainer
level and each tab it opens, Fast Travel, each key item, rod, and badge with its TM, the story's
rewards, and the Hall of Fame, each with a button to the tab it's about. His news waits its
turn right under your mon, Got it bringing the next; while your mon is on the desktop's band, a
💬 beside its ⇧ counts what waits. The first time something happens, like the rain, a Bug, a
bite on the line, a wild mon's first hit, your rival's first battle, or a mon ready to be a
buddy, he tells you once what it means, and each tab greets a new trainer with a word on what
it's for. In Cozy mode his news moves on by itself after a few minutes. With more news waiting,
his row says how many, and ✔ Got all is done with them at once.

Early each week he calls about the week gone by: the kinds you caught, your Pokédex's count,
and a hint of what's still missing and where to look. As your Pokédex passes 10, 25, 50, 75,
100, 125, and 151 kinds, he rates it, and every one of the 151 caught earns his diploma, framed
in gold at the top of the Pokédex, the Pokédex Master Ribbon, and a Trainer Card framed in double
gold. Everything he tells is kept as his notes, under 📜 Notes
beside his buttons, in the Journal's Oak filter, and with `/pokemon oak`.

In the terminal, with no row under the scene, he tells his news in toasts instead, one at a
time, naming the commands where the desktop has a tab or a button, and the tips, a Trainer
level's toast, and a new trainer's first wild battles name them too.

Come back after a few days away and your mon has a heart over its head for you, while he says
how long it was and what ripened in your garden meanwhile. Once a week he asks *Who's that
Pokémon?*: a shadow in his row and five names to pick from, a
berry for a right guess, and the answer the next day either way. And now and then, being
an old professor, he gets a name wrong, and owns up to it the next time he speaks.

### Gyms

![Gyms: Brock's beaten with the Boulder Badge, the next ones still in grey, and someone waiting at the top](docs/gyms.svg)

Eight gym leaders wait along the way, each once your mons are strong enough and, as in
FireRed, the way to them is open: Team Rocket driven out of Mt. Moon for Misty, HM Cut from the
S.S. Anne's captain for Lt. Surge (Bill, past Nugget Bridge, has your ticket), HM Flash for
Erika, the Poké Flute from Mr. Fuji for Koga, Silph Co. freed for Sabrina, and the Secret Key
from Cinnabar Mansion for Blaine. A shut door has a few words on why, a riddle more than a
recipe, Professor Oak drops a hint of who and where, and after a week of work waiting, it comes to
you wherever you work. Their mons come
out one by one and your work fights them, so the right type matters, and the Gyms tab tells you
who to bring. Mid-battle on the desktop your Party's mons wait under the scene to switch in, the super effective
ones framed in gold with a ⭐ (or, with no room, a button switches in a mon with the edge), and once the battle is over
another brings back the one you had on show, and a buddy that stepped in. Each badge comes with the leader's TM. And past
the last badge, someone waits at the top.

### A journey through Kanto

![Earned along the way: the Old and Super Rods, an Ultra Ball, HM Surf, and the Bicycle](docs/journey.svg)

Each day of work takes you to the next of Kanto's 25 places, from Route 1 to Cerulean Cave. Its
scenery stands behind your mon and its buddies, its wild mons turn up more often, and some
places have more: a legend, water to fish in, a night sky of their own, or someone blocking the
road. Days off skip nothing, as only the days you work move you on. Along the way, key items
come with your badges, the species you catch, the story, and your streak of work: better balls,
rods, HMs, a Bicycle, and a Legend Radar, each told by Professor Oak as it comes, the Bicycle with what it does
and how Settings puts it away, its helmet after. Oak tells you the day before the journey reaches a
legend's place, and a legend comes in a flash and a shake, sparkles in its color around it. The
Trainer Card keeps a Legends section, each with the day it was caught and where, and a
ribbon for the three birds and one for all five. The Legend Radar, with your first legend met, tells more as you learn more:
a rumor of each legend at first, then its place on the map and in the Pokédex once the journey
reaches it or Oak tells of it, then its name and every way it comes once you meet it, and the
Today strip tells when one is near. `/pokemon map` lists the
places, and a map of Kanto shows in the Pokédex or its own Map tab, a place you haven't worked
a day at yet under fog, its name and its mons unknown, its card telling only how many days of
work till the journey reaches it. The night sky has the moon
in its real phase, and under a full moon Clefairy and Jigglypuff come out more, the Journal
telling the night. The first time a place
you've worked a day at holds something for you, someone to meet, the story, or a place the Silph
Scope or the Safari Pass opens, Fast Travel takes you on a trip a day to any place you've worked
at, for its wild Pokémon and fishing, and the story and the errands waiting there.

### People along the way

![A Super Nerd, a Helix Fossil, a girl in Celadon, and the Karate Master](docs/errands.svg)

At some places someone asks for a hand: fossils to dig out, a few rocks to find, mons to care
for, a clean fight to prove yourself. They stand under your mon with what they say, and their
task moves on with your work, on any day. Point at them on the desktop to see what they ask
and what they give for it. They thank you with a fossil to bring back to life (the Cinnabar Lab revives every fossil you leave with it,
all taken with one 🎁 Take both, a kind you have already coming as a Rare Candy),
or a mon of their own, which waits under your mon for 🎁 Take or `/pokemon pick`. Bill gives you
the S.S. Ticket, a scientist in Cinnabar Mansion the Secret Key, and Mr. Psychic, on Route 5 at Saffron's gate, his
TM29 Psychic; with the captain's HM Cut, once a day of work at a grassy place your mon cuts down
a bush and finds an item behind it. Traders at a
few places swap a mon of theirs for one of yours, as in Red and Blue, asking first, and one
whose mon you have already only tells you to take good care of yours. As in Yellow the three
starters come as gifts along the way. The ✕ by someone's name sends them off till tomorrow, in
every session; a reward they hold waits for you in the Bag. The Bag tells who still waits, and
where.

Some come to you instead. Lenny, a boy writing a book on the legendary Pokémon, drops by once
you've seen one, and again for each one you catch. The postman loses a letter now and then,
and a couple of days later your mon finds it. And on Grandparents' Day an elderly couple ask
you to take their Pokémon on your adventure; it's an absolute sweetheart, they say.

The mons of your team with a trick of their own drop by the scene too while you work, your mon
greeting each with a heart and a puzzled "?": Gengar's prank, Voltorb posing as a Poké Ball,
Magikarp's Splash, Ditto's copy, Abra's teleports, Psyduck's headache, Snorlax's yawn, Machop's
flex, Jigglypuff's lullaby, Slowpoke fishing with its tail, Mr. Mime's invisible wall, Meowth's
coin, Onix too long for the strip, Exeggcute's heads falling out of line, Porygon's glitch,
Farfetch'd's leek, and Clefairy's dance.

### Your rival and Team Rocket

![Your rival, Team Rocket, Jessie and James, and their boss still a secret](docs/story.svg)

Your rival waits at a few stops along the journey, always a step ahead, his team growing with
yours. Team Rocket has plans of its own, from Mt. Moon's fossils to Silph Co. Both come in place
of a wild mon, and your work battles them as it does a gym's leader. Miss one on a short day,
or lose, and they're back on your next day of work. On the Indigo League a Rocket who beats you
takes an item from your Bag, until you beat them back. Once the Silph Scope is yours, Marowak's
ghost haunts the Pokémon Tower until your work lays it to rest. And now and then, a certain duo
turns up with a motto, the first time one of them at a time, before they name themselves
side by side and Meowth pops up between them. Once you're the Champion, Team Rocket returns
for one last plot, its boss waiting for you at the end. Your rival also drops by once a week
with a letter, read out over the scene and kept in the Journal: how he trains, what he caught,
and what he plans next.

### Wild mons and the Pokédex

![The Pokédex: a caught mon in color, a seen one in grey, one not seen yet in shadow, and the mon of the day](docs/pokedex.svg)

Now and then a wild mon walks in. Your work fights it for you, and once it's worn out, a Poké
Ball catches it. A few mons come only for a reason of their own. The Pokédex keeps track of
the 151, showing all of them, only those still to catch, or only those caught, by number or, on
the desktop, by habitat as FireRed sorts them (Grassland, Forest, Cave, and the rest), each drawn as a strip of
its scenery over its mons, framed in its color, each habitat complete
bringing Professor Oak's word and a Rare Candy, and each day
one you haven't caught yet is the mon of the day, turning up more often. The Box's button counts
the mons in it that can evolve now, like 📦 Box ✨ 2, and from 20 species caught its 🏡 Ranch button opens a meadow seen from a little above (till then
it reads 🔒 with your count, and Professor Oak tells it as it opens; in Cozy mode, or with every feature shown in Free mode, it opens with the Box, Professor Oak telling it in Cozy mode too, in its own words) where
a few of your box's mons live at a time, taking turns, each in the area of its habitat (the forest,
the meadow, the pond, or the rocks, laid out for you alone and blending into each other at their edges), with a fence, a barn they take turns in, paths and trails, trees, flowers, and a pond with reeds: they wander every which way, stand about, nap, play their gags on each other,
eat the berries that drop now and then, visit each other, and sleep together by the barn at night, a card as you point at one
and a pet as you click it.
Time there, a berry, and a pet make them fonder of you, the grass turns up an item now and then,
and two fond of you that spend a while side by side may find an Egg, as a Day Care pair does (Cozy mode has the friendship alone).
The Ranch levels up as it's kept, from Lv. 1 to 10: time with its tab open, berries, pets, finds, Eggs, and each kind that lives
there for the first time count (its minutes by day alone, as they all sleep at night), and each level brings some of these: more mons out at once, more berries, more and likelier finds, evolution stones among them from Lv. 9
(Cozy mode, without finds and Eggs, has the rest), a thing on its meadow (a flower bed, a bench, a berry bush, a campfire, a well, a beehive, a scarecrow,
a windmill), at Lv. 5 a mon you keep there for good, and at Lv. 8 berries worth twice the friendship.
Its barn grows with it, bigger at Lv. 4, a silo beside it at Lv. 7 and a weathervane at Lv. 10, and once the gyms are open a case on its wall either side of
the door holds the eight badges, each won in its color, as the pointer over it lists them, and the team of your first Hall of Fame stands in stone
along the path, an avenue of statues, a card naming them and the day (Cozy mode, with no gyms nor League, has neither).
Everything the Ranch earned comes out by itself; its 🧺 Extras button lists it over the meadow, compact, in two sections each folded by a click on its title, 🌷 Decorations and 🗺️ Biomes, each on or off, so what you change shows on the meadow at once,
and for the statues a choice of the mons that won the League's battles, the whole team (kept from 0.91 on), or none.
Its land grows with your Pokédex, by itself: the forest, the rocks, and the pond grow a step at half their kinds caught and another at most of them,
and snow (ice types), a volcano (fire types), a beach (sea mons), and a corner of a city (city mons) can come once a quarter of their kinds are caught (two at least), one at each of the Ranch's Lv. 3, 5, 7, and 9, off at first until you turn it on in Extras,
and grow a step at 60% and another at most of them (never every kind, so the snow's last step doesn't wait on Articuno), each as far as the meadow's edge, the path, and the barn let it, over its neighbors where they meet, the smaller on top, the beach a bay by the bottom edge, its sea a flat strip along it, their mons moving in; Extras sets a biome back to its start size, or a new one off, or, outside Cozy mode, sets the biomes' sizes by hand: the steps the Pokédex grew them make a pool of points to share out among them, a − and + beside each, up to four steps, a catch bringing a point rather than growing one.
Its tab keeps to its title, its level, and two lines, a long one wrapping: what the next level brings, or, looked at again after a while, what happened since (the points, berries eaten, finds, Eggs, and new kinds).
Its ⓘ button shows the rest in the meadow's place, as a table: what it gives, what earns points, and who comes out of the barn next, the mons out longest ago coming out first, and no turns at night, when all sleep;
under it a folded list of what the levels hold, those reached said and those ahead only hinted at.
The pointer over a mon shows its zone too, how long till it goes into the barn or that it's kept there, and ❤ once it grew fonder of you there today.
Two mons that spend a while side by side there become friends, told in a small toast (left out in Cozy mode, as small toasts are) and the Journal, and seek each other out after, the pointer over one naming its friends; one that evolves keeps them.
Each mon takes on a chore by its first type, said on its card, a small sign over it now and then as it stands: a grass mon tends the berries, so they come sooner; a water one waters the meadow, so a berry brings a friendship point more;
an electric one powers the barn, a point more every other minute; a fighting, rock, or ground one moves the rocks, so finds turn up more often (not in Cozy mode, which has no finds); and, from Lv. 5, a fire one lights the campfire by the barn at night, but in the rain or snow, the bigger the further it evolved and the higher its level, and warms the night, so the sleepers grow fonder of you then too, while you look at the Ranch, the campfire not put away in Extras and the night dry. Now and then each goes off to do its chore where it's done, by the berry bush (or the flower bed), the well, the windmill (or the barn's door), a boulder, or the campfire, falling leaves, drops, sparks, a kicked pebble, or smoke showing it.
With its tab open, by day and dry, a wild mon of one of its zones, never a legend, drops by now and then, never with your trainer or Professor Oak there, at most one each half hour, to wander a while and go, told in a small toast and the Journal, a card as you point at it.
The scene's weather falls over the meadow too, rain or snow, heat haze, and a rainbow, unless /pokemon weather is off, and in the rain or snow all but the water mons shelter by the barn, the water ones playing in it, hopping and splashing, and a wild visitor but a water one goes home.
Friends sleep side by side; of an evening, from 21:00, with a fire mon out, the campfire not put away, and no rain or snow, the mons gather round it, lit for them, before bed, one after another, the friends in pairs, or all at once, as the evening has it, sparks rising over a big fire.
Each mon has a favorite spot it goes back to now and then, its card saying where (under a tree, by the pond, by the well…); about half the wild visitors, leaving by day, leave a berry where they stood, in front of the barn, unless one lies there already;
looked at again after a while, the tab tells the friendships made and the visitors too, and ⓘ lists the friends on the Ranch.
The ghosts and the bats stay up all night about the meadow, napping more by day; of a morning each mon wakes at a time of its own between 6:00 and a quarter past, the sleepyheads (Snorlax, Slowpoke, Slowbro) twenty minutes on, yawning as it stretches; an Egg two find lies a while on the grass between them; a mon runs to its favorite berry from wherever it is, twice as fast, and hops for joy eating it; and the rain leaves puddles for two minutes after it, the water mons now and then standing by one.
The mons notice things: those standing turn to a berry lying, a visitor, or the campfire lit, those near a berry dropped or a visitor come looking up with a "!"; one come out of the barn by day is welcomed by two others, its friend first, the two glad of each other; two friends passing stop face to face a moment, a heart between them, and two near each other now and then play tag a while, the one caught running after the other next; the rain over, the mons it caught shake the drops off; a sleeper now and then dreams, of a friend or of its favorite berry; the flying mons (Doduo, Dodrio, Gyarados, Butterfree, and Scyther aside) fly up as they go, a shadow under them, and perch on the barn's roof or a treetop; Diglett, Dugtrio, Sandshrew, and Sandslash go underground and come up elsewhere, leaving a mound; Gastly, Haunter, and Gengar fade away and back somewhere else, at night now and then beside a sleeper, which wakes with a start; rings spread on the pond, and a mon in its water leaps out now and then, Magikarp most often, splashing one close by; and of a snowy day two mons build a snowman, which stands till midnight.
The mons have ways of their own too: the bats now and then nap by day hanging upside down under the barn's eaves; Abra and the other Psychic ones now and then teleport where they're going; Ditto turns into the mon nearest it a few minutes, in lavender; Snorlax lies down across the path for a long nap, snoring, and the others walk round it; Slowpoke and Slowbro fish with their tails by the pond, a "!" over them only a while after a bite; the fighting ones spar with another near or punch a tree, its leaves falling; the grass ones bask in the midday sun, their eyes shut; the younger of a family follow the one further evolved in a line; a friend near now and then goes along to share a berry, fond of it too; one now and then starts a game of hide-and-seek, the others hiding behind the trees and peeking out; and in the snow they leave paw prints, shaking the flakes off once it stops, the ice ones aside.
By the campfire of an evening the mons now and then sing, notes rising by them; and some evenings, with Jigglypuff among them, it sings its lullaby a while after the last has come, and all by the fire fall asleep there, each waking at a time of its own, five to forty minutes on, to go to its bed; every other such evening Jigglypuff, cross that they slept through its song, goes round with a marker and scribbles a mustache and a line across the brow on each sleeper's face, in a color that stands out from its own, there till it wakes of a morning.
The fire ones glow by night, so where they sleep shows; Drowzee and Hypno now and then swing a pendulum before one standing near, which sways and drops off to sleep, and of a night walk in their sleep a little way from their beds and back; the water ones blow bubbles, one close by hopping after them, and squirt a fire friend, steam rising off it; a Nidoran pair (their evolutions too) keeps together, the other following, hearts between them; your trainer drops by now and then with the tab open, in the look you made, the mons gathering round glad of it; on your birthday a cake stands on the meadow, confetti falling, the mons partying round it; and every event of the calendar dresses the meadow as it does the scene, its things on the grass, its hat on each mon, its motes in the air, Programmers' Day's bits falling, and New Year's fireworks at midnight waking the sleepers to watch. Ditto, one visit in two, turns into your trainer as it gathers round, in lavender; now and then by day a gust blows across the meadow, leaves and petals along it and the hats tugged its way; and by night the moon shines on the pond in tonight's phase, the night owls now and then going to its shore to look at it.
Night darkens the meadow, fireflies over it, and dusk and dawn warm it; a level reached throws confetti over it, and the thing it brought shines for a day.
Its 📷 button saves a photo of the meadow, as the scene's does, and once the Ranch is open a 🏡 beside the pane's 📷 and 🎧 opens its tab.
On the desktop its 📌 button puts the Ranch's mons on the band, in a row, while your mon is in the pane, just to look at
and pet: its gifts come while its tab is open, though a pet there still makes a mon fonder of you and counts toward the level, and its time counts a quarter as fast. Catch one species again and again for a
shiny chain: from 2 in a row it comes more often where it lives, its shinies twice as often from 5 in a row, three times from
10, and four times from 20, counted on the Today strip from 5, and auto catch
leaves other plain wild mons be to keep it going.
A mighty mon leaves a trail: the last of a family of three from Lv. 50, like Charizard, Gengar, or Alakazam, and a legend at any level,
leave specks of their types behind them as they walk (embers, drops, leaves, sparks, wisps), on the scene, in a buddy's row, and on the Ranch.
A middle form, like Ivysaur or Kadabra, comes wild only once you've caught its first form.
The wild mons grow with you: the higher your Trainer level, the stronger the ones you meet, up to
Lv. 15 to 18 from Trainer Lv. 10 on, and they join your box at the level you met them.
A kind's entry says where you first met it, under the day it was first seen, for the kinds you
meet from 0.88.0 on: one your save already knew keeps no place of its own, rather than being
given today's for a meeting long past.

### Research tasks

From Trainer Lv. 4, as in Legends: Arceus, each kind in the Pokédex has research tasks, each
counted on its own as it happens, with no button to press: seen, caught (up to 10 times, once for a kind that never comes
wild), at night, in the rain, and at three places, petted, fed its favorite berry,
the level it reached, seen evolving, days together and days out on the Ranch, battles won with it
in your team, and seen using its signature move, by a mon of yours, a wild one,
a trainer's, or your partner on the Trainer Card. One more task follows its first type's way on
the Ranch: the grass, water, electric, fire (once the campfire is there and not put away), rock,
and ground ones' chores, the fighting ones'
sparring, the Psychic ones' teleporting, the ghosts' fading, the fliers' perching, and making
friends for the rest, the friendships made before counted too; and some favorites have their own, like Magikarp's leaps, Slowpoke's
fishing, Snorlax's naps across the path, or Jigglypuff's lullaby. The signature move seen, the ways
on the Ranch, and a favorite's own count once a day, so their tiers tell days, not how busy one day
was. Each tier reached is a point: 15 points make the kind researched, a ★ on its cell in the Pokédex, and every tier of every task a
gold ⭐; a task counts no more past its last tier, and one the weather turned off sets aside keeps the
points it has. What your save already
knew, its catches, levels, days together, and evolutions, counts from the start, and a mon let go
keeps the research it brought. The research counts all along, quietly before Lv. 4 and in Cozy
mode, which leaves it out as asking too much reading, and what it reached meanwhile is told, and
rewarded, once it shows again.

The Pokédex counts the kinds researched as a bar under its own, its filters show the kinds still
to research or those researched, and it can list them by research, those nearest their ★ first. A mon opened in it shows its research under its entry, in a
frame: a bar of its level, each task with its tiers as dots, and the task nearest its next tier;
and as its research grows, more of it: its favorite berry from Lv. 3, its signature move from Lv.
5 with a ▶ that plays it there, a field note from Lv. 7, a second entry read from PokéAPI where it
has one, and its shiny colors once researched; one with every tier has its entry framed in gold and a gold
spark on its picture. `/pokemon research <mon>` tells its tasks too. A kind
researched is told in a toast and the Journal, more than three at once in one toast and one line, Professor Oak speaks up at 10, 25, 50, 100, and all 151, the Trainer Card
names your rank, from Research Assistant to Pokédex Scholar, and counts the kinds researched, and
25 of them earn your trainer a researcher's field coat, 50 round glasses, their rims in a color you
pick, 100 a magnifying glass,
and all 151 Professor Oak's own lab coat, with the Oval Charm, Eggs hatching half again as fast. A
rank brings more: from 25 kinds the
Pokédex names the three nearest their ★, from 50 Professor Oak tells of a wild kind seen that comes
shiny twice as often that day, and from 100 a chain of catches grows two a catch. Now and then by
day Professor Oak himself drops by the Ranch with his notebook, going up to one of the mons, which waits for
him, to observe it a while, from the shore for one in the water, a task of its research of his own: a point after 3 times, then at 6 and 10;
what he writes of it, a line like "Pikachu yawns after every berry", goes quietly in the Journal.

No task asks for a shiny: the research brings them instead, as in Legends: Arceus. A kind
researched gets a roll more at a shiny, 1 in 128, in the wild, by the rod, or as a Bug, and one
with every tier three, on top of the Shiny Charm and a chain: twice and four times as often in the
wild. A special one, like Snorlax, Lapras, Dratini by the Super Rod, or a legend, coming of itself is
never shiny of its own, the Shiny Charm's rolls none (one an event or the full moon brings rolls as
any other), may come shiny once researched, three times as
likely with every tier; Ditto, only ever in another's guise, never. A ⭐ once reached stays. A kind researched also brings a Rare Candy, every tier of it an
evolution stone, kept for you till the Bag opens, those of many at once together, and each tier
reached a point of Trainer XP.

### Eggs

![Eggs: a common one, and an uncommon and a rare one still in grey](docs/eggs.svg)

Your mon finds an Egg now and then, and every tool call that works is a step toward hatching
it. What's inside stays a secret until it does, but the shell tells how rare it is, and the
rarer ones are yours to discover. An uncommon or rare Egg given while you carry one, by
Professor Oak or in a present, waits in line, told in the Bag, and starts as soon as yours
hatches. On the desktop the Egg and the mon just out of it stand at the band's left end, beside
a present and the person of an errand while the band is wide enough for them all, someone
waiting on your pick staying longer than a present. Once you enter the Hall of Fame, Professor
Elm from the region to the west sends a mysterious Egg of his own the next day.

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

Holidays through the year (Poland's Fat Thursday, Dyngus Day, and Children's Day among them) and
your birthday change the wild mons and dress the scene, and each brings a present once a year.
Once a day you can also send a friend a Mystery box, and any time trade them a mon as a code,
which evolves on arrival if it's one that evolves by trade.

### Keeping it calm

The Today strip at the top of the desktop's Pokémon tab tells the day at a glance: where you
are, the day's quests, your streak, the errand under way, and what the next Trainer level opens.
With more than one session open, a line under it says what another one has worth a look: a
wild mon of a kind you haven't caught, a legend, a shiny, one of the story's, or a trainer's
battle, with a toast the first time (none in Cozy mode).
Toasts that come together come out as one, and Settings, which you can search, can keep only the
important ones. When you need to concentrate, focus keeps wild mons and story battles away for
30, 60, or 120 minutes, the pane quiet the while: its buttons as icons, the Today strip down to
Today and its ▾, and the minutes left over the 🎧. The first time you focus, Professor Oak
explains what it does.
When the Desktop app is too busy to draw the mod's buttons, a bold ⏳ line atop the pane and each
tab says they're paused, and they come back on their own a few seconds later.

### Autopilot

Auto catch, hatch, open, feed, and pet do the chores for you, each switched on its own in
Settings: off except in Cozy mode, which has them on and keeps its own choices of them. Feeding and
petting stop at half the meter, so the rest of caring for your mon stays yours; in Cozy mode
they stop a berry and a pet short of full, the last one yours to give. Evolving on its own is
off but in Cozy mode, and an evolution always plays out on the scene in front of you.

### In Polish

The mod speaks English or Polish: a new save starts in your system's language, and you can
switch in Settings, with `/pokemon language pl`, or from the corner of Professor Oak's welcome.
The Polish follows the anime's Polish dub where it has words of its own, Zespół R, Centrum
Pokémon, the Elitarna Czwórka, and Jessie and James's motto, and the types, the holidays, and a
few key items speak Polish too, while mons, moves, and places keep their names.

## Commands

Every command starts with `/pokemon`, like `/pokemon feed`. `/pokemon help` lists the ones to
start with, and `/pokemon help all` every one, a 🔒 on those your Trainer level still keeps shut.
On the desktop most of them also have a tab or a button. For the fine print, see
[every command in detail](docs/HOW-IT-WORKS.md#every-command-in-detail).

### Your mon

| Command | What it does |
| --- | --- |
| `choose <mon>` | Choose your partner while a new save has none yet: Bulbasaur, Charmander, or Squirtle, or in Free and Cozy mode any of the 151, like `/pokemon choose eevee`; `/pokemon mode free` or `cozy` meanwhile makes it the welcome's way to play |
| `<mon>` | Show a mon from your box, like `/pokemon charmander`, or in Free and Cozy mode any mon, one not caught as a guest |
| `shiny`, `default` | Show its shiny or its default colors |
| `pet [buddy]`, `feed [buddy]` | Pet it, or toss it a berry; a buddy named gets it instead |
| `sleep` | Tuck it in so its meters drain slower, or wake it |
| `stats` | Its level, XP, evolution, meters, and friendship, and once found its favorite berry and tricks |
| `nickname <name>` | Give it a nickname |
| `buddy <mon>`, `buddy off [mon]` | Show a mon of Lv. 30+ beside yours in the Pokémon pane, one of your party's five, or put one or all away. Professor Oak offers your first, with a button that makes it one. Buddies show and play in the pane only, never on the band. A buddy comes over to your mon's strip now and then to play a game, most often one of its type or your mon's, or one their two types make together, like a kite for Electric and Flying or a tower of stones for Rock and Ground, spar, or bring a gift, and to cheer, comfort, and greet, with auto feed on brings your mon its berry, gets the half of each berry your mon drops for it, split with another buddy out, naps under it, and cheers it on in a fight, each buddy adding 10% to its moves. With two buddies out, now and then both come together for tag, a ring dance, or a ball passed round a triangle. Every game they finish grows their bond: at 10 they dance, at 25 one gives the other a piggyback ride, and at 50 the buddy teaches your mon one of its moves now and then |
| `center` | Get its HP back at a Pokémon Center |
| `revive [mon]` | Take a fainted mon to a Pokémon Center |
| `evolve [mon]`, `stop` | Evolve with a stone, a trade, or friendship, pick what Eevee becomes, or cancel |

### Battles and gyms

| Command | What it does |
| --- | --- |
| `attack [move]` | Use a random move, or the one named |
| `moves [mon]` | The moves its level has taught it, the ones TMs taught it, and the TM it is closest to. A mon knows its first two moves from the start and learns the rest as it grows, all before it evolves |
| `catch` | Throw your ball at the wild mon |
| `run` | Send the wild mon away, or give up a gym battle |
| `gym` | Challenge the next gym's leader with a mon of your box, never a guest; each badge brings their TM |
| `gyms` | Your badges, the next gym, and your best mons for it |
| `rematch [name]` | From Trainer Lv. 10, list the rematches open today, or take one on |
| `tower`, `tower leave` | From Trainer Lv. 10, the Battle Tower's next battle, or leave the run between battles |

### Your collection

| Command | What it does |
| --- | --- |
| `box` | Every mon you've raised; on the desktop the Box tab |
| `dex [mon]` | The mons you've seen and caught, and the mon of the day |
| `research [mon]` | A kind's research tasks, each with its tiers and how far it is; with no mon named, the kinds researched, your rank, and the nearest to researched |
| `map`, `map on`, `map off` | Kanto's places, a new one each day of work, and each one's mons caught; `on` shows the map under the Pokédex tab, `off` behind a Map button there that opens it in a tab of its own; a legend under the map, folded till you open it, says what its dots and rings mean |
| `photo` | A photo of the scene as it is now, saved as a page under `~/.claude/pokemon-photos` and opened; the 📷 at the pane's foot does it too |
| `travel <place>`, `travel back` | Fast Travel, once a place you've worked a day at holds something for you, or once you've worked a day at each of the 25: a trip a day to a place worked at, for its wild Pokémon and fishing, and back to the journey |
| `bicycle on`, `bicycle off` | Ride the Bicycle once a 15-day streak brings it (on by default): wild mons every 15 to 30 minutes of work, or every 20 to 40 with it off, which also stops your trainer's afternoon ride |
| `party`, `party add <mon>`, `party remove <mon>` | Your party, up to 5, its buddies among them, the rest coming out for subagents, and who each works for; on the desktop the 👥 Party tab shows them with the mon on show, their HP, and buttons to heal, order, assign, and make one a buddy |
| `party up <mon>`, `party down <mon>`, `party auto`, `party picked` | Order the picks, or let the box's best come out again, or pick them yourself |
| `party assign <agent> <mon>`, `party unassign <agent>` | Send the same mon out for every subagent of a type, like `explore`, or stop |
| `favorite [mon]` | Pick the mon your Trainer Card shows |
| `card [name]`, `card simple`, `card png`, `card theme <color>` | Save your Trainer Card as a web page, full or simple, or the simple one as a picture to paste anywhere, its frame red, blue, yellow, gold, or default, and green, silver, and crystal from Trainer Lv. 11, 14, and 17; on the desktop the 🪪 Card tab shows it simple, offering the pick of the partner it shows while none is picked (`favorite` changes it after), every achievement, ribbon, and Type Medal with how far along it is, each kind folded under its title till you open it and marked ✨ while it holds something new, picks its frame, opens the full one, and saves either into `~/.claude/pokemon-photos/trainer-cards`, and its 📂 opens `~/.claude/pokemon-photos`, the photos and the cards together |
| `trade <mon>`, `trade import <code>` | Send a mon to a friend as a code, or bring one in; a trade evolution happens as it arrives |
| `release <mon>`, `release undo [mon]` | Release a mon, so it starts over; it waits a week to be brought back |
| `list` | Every mon name |
| `new <mon>`, `new random`, `new gen3` | In Free mode, fetch a mon from gen 2 to 5 |

### Items, Eggs, and events

| Command | What it does |
| --- | --- |
| `bag` | Your items; on the desktop the Bag tab, where a click uses one on a mon |
| `use <item> [mon]` | Use an item, like `/pokemon use rare candy pidgey` |
| `garden` | Your berry garden, watered by your work |
| `hatch` | Hatch the Egg once it is ready |
| `open` | Open a present |
| `gift [note]`, `redeem <code>` | Send a friend today's Mystery box, a note hidden in its code if you like, or open theirs, one a day |
| `friend`, `friend <code>`, `friend remove <name>` | Your friend code, add a friend's, or take one off: their partner drops by your scene once a day at most, leaving a berry or a Potion; on the desktop the 💌 Friends tab does it, and Mystery Gift, with buttons and fields |
| `thanks`, `cheer <friend>` | A thank-you for a friend's Mystery box, or a cheer for a friend, as a code they open with `redeem`: their mon warms to them twice as fast for 10 turns, and your bond grows from Acquaintance to Pal to Best Friends, the first Best Friends earning the Friendship Ribbon |
| `event` | The event on now, or the next one |
| `birthday <month-day>`, `birthday off` | Save your birthday, like `12-03`, for a party and a present, or forget it; on the desktop the Birthday section in Settings saves the first in any mode, and goes once one is saved |
| `quests`, `quests off`, `quests on` | Today's three quests, all three done worth a Rare Candy and an item, or turn them off and on |
| `pick <what>` | Pick or take what someone you helped on an errand gives, like the Helix or the Dome Fossil, or trade with a Trader, as `pick <mon> confirm` |

### Your story

| Command | What it does |
| --- | --- |
| `journal` | What happened to your mons lately, with a summary of each day and week |
| `oak` | Professor Oak's notes: everything he told you, newest first; in the terminal he tells each in a toast as it comes |
| `guess <name>` | Answer Professor Oak's weekly *Who's that Pokémon?* with one of the five names he gave |
| `today` | The day at a glance, as the desktop's Today strip: today's place, the quests, your streak, the errands and the story under way, and your next Trainer level |
| `name <name>` | Your name, for your Trainer Card, your friend codes, gifts, and trades |
| `year` | Your year so far, in review |
| `trainer` | Your Trainer level, your XP, and what each level opens |
| `look [roll\|boy\|girl]` | Make your trainer in a tab of its own on the desktop, and keep up to six looks as presets; outfits earned add choices. Elsewhere `look roll` rolls a new look of the same gender, keeping the one before as a preset while there's room, and `look boy` or `look girl` picks the gender |
| `news`, `news all` | What the latest update added, or every update, a gold line marking the version you had before; in the terminal a toast tells an update once |
| `backup`, `restore [backup]`, `check` | Back up the save into `~/.claude/pokeclaude-mod-backups`, bring a backup back, or look the save over: its mons, its Pokédex, and its backups. The Settings tab's Save section does the same with buttons, a Restore asking a Yes first, and each new version of the mod first keeps the save as it was, as `before-<version>` |

<details>
<summary>Settings</summary>

| Command | What it does |
| --- | --- |
| `settings` | Every setting; on the desktop a tab with a button for each, and in the terminal a list marking what's 🔒, what only the desktop uses, and what Cozy mode sets aside |
| `help`, `help all` | The commands to start with, or every one |
| `language en`, `language pl` | The language the mod speaks: English, or Polish |
| `toasts all`, `toasts important` | Every toast, or only the important ones: a catch, your mon's level (a buddy's or a party mon's only when it can evolve), an evolution, a badge, the story |
| `focus 30`, `focus 60`, `focus 120`, `focus off` | No wild mons, fishing, Bugs, rival, or Team Rocket, and only the important toasts, for 30, 60, or 120 minutes |
| `mode trainer`, `free`, `cozy` | How you play; see [Three ways to play](#three-ways-to-play) |
| `difficulty pallet`, `indigo` | How hard wild mons hit, and how fast your mon heals |
| `foes` | Wild mons hit back |
| `nuzlocke` | A fainted mon is lost for good: the Challenge Trainer Lv. 10 opens |
| `needs` | Food and happiness |
| `showall on\|off` | In Free and Cozy mode, open every feature at once, whatever your Trainer level; Trainer mode opens them with the level |
| `autocatch`, `autohatch`, `autoopen`, `autofeed`, `autopet` | Let the chores run themselves; feeding and petting stop at half, or a berry and a pet short of full in Cozy mode |
| `autogarden` | Plant and pick the garden for you |
| `autoevolve`, `stones` | Evolve at its level on its own, and a button for a stone's evolution |
| `bugs`, `events`, `weather` | Bugs from failed commands, the calendar's events, and the sky behind the scene |
| `wander`, `emoji`, `size`, `monsize`, `images`, `motion` | How the mon moves and how it is drawn; `monsize large\|big\|medium\|small` caps how big it grows on the desktop (medium by default) |
| `pane`, `width [n]`, `width auto` | Move the mon to a pane beside the transcript, and set its width, or let it fit the mon |
| `sync` | The same mon in every open session |
| `update`, `update check`, `updates` | Look for a new version of the mod now and install it, for the next start of Claude Code, or with `check` only look; and whether Professor Oak tells you of each new version. See [Updates](#updates) |
| Ctrl+X Ctrl+A | Collapse or expand the band (Claude Code's own binding) |

</details>

## Updates

Installed from a marketplace, the mod looks once a day for a newer version, a few minutes after
a session starts, and Professor Oak tells you of it once, with a button that installs it through
Claude Code; it comes with the next start of Claude Code, or `/reload-plugins` brings it at once,
and the What's new tab then marks with a gold line the version you had before. `/pokemon update`
looks and installs right away, `/pokemon update check` only looks, and the Settings tab's Updates
section shows the version you have, a 📰 What's new button that opens the What's new tab, a newer one with its button in gold or, with none found, a
🔍 Check now button that looks at once and gives way to the gold one when it finds one, and whether Professor Oak tells you of new versions
(`/pokemon updates`), a mod run from its own folder showing its version and What's new alone; a new player's Settings, with no mon yet, start with every section folded, each opened by its title; while one waits, with Professor Oak's notes of versions on and Claude Code not updating the mod by itself, Settings' button in the pane, or the folded ⋯, carries a (!). Professor Oak tells how an update went: that `/reload-plugins` brings it in, or, when it can't be installed, why, what mends it,
and how else to update, with a button to try again where that may help. When the `claude` command doesn't start, the desktop
app's own Claude Code steps in on Windows (the Microsoft Store's app's too), else Claude Code's installer's or npm's, and on
macOS and Linux the one your own shell finds, or where its installers put it.

Claude Code can also update the mod by itself: run `/plugin`, open Marketplaces, pick the mod's
marketplace, and choose Enable auto-update. A marketplace other than Anthropic's doesn't update
by itself unless you do; once it does, the mod leaves updating to it and Professor Oak stays
quiet. A mod run from a folder of your own, as while you work on it, is always as new as that
folder and looks for nothing.

## Requirements

- Claude Code v2.1.287 or later, in the terminal or the Desktop app's Code tab.
- In the terminal, a truecolor one, like iTerm2, Ghostty, kitty, or WezTerm. Light and dark themes both work.
- The VS Code extension and the mobile app have no band to draw in, so the mon doesn't show there.

## Learn more

- [How it works](docs/HOW-IT-WORKS.md): what the mon reacts to, how it draws, and every command
  in detail.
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
[`media/`](https://github.com/jakobhoeg/vscode-pokemon/tree/main/media) folder.

While it runs, the mod fetches from two places: the sprites of mons beyond the bundled ones
(`/pokemon new`, the gen 2 babies, and event mons like Porygon-Z) from vscode-pokemon's repository on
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
