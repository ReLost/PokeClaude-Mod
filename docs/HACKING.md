# Hack on it

How to run the mod from a clone, test it, and find your way around its files. Back to the
[README](../README.md).

```bash
git clone <this repository> pokeclaude-mod
claude plugin marketplace add ./pokeclaude-mod
claude plugin install pokeclaude-mod@local-mods
```

A local marketplace loads the mod in place, so your edits apply on `/reload-plugins`.

To call a wild mon without waiting, turn on debug mode:

1. Open the mod's store file, `~/.claude/plugins/store/pokeclaude-mod_local-mods-<hash>.json`.
2. Add `"debug": true` to the top-level object.
3. Run `/reload-plugins`.

Then `/pokemon wild`, `/pokemon wild <mon>`, `/pokemon wild <mon> shiny`, or `/pokemon wild <mon> pink`, as on Pinkan Island, calls one in
without waiting for the shared timer. `/pokemon kill` faints the mon on show, or loses it for good
with nuzlocke on. `/pokemon fish`, or `/pokemon fish old`, `good`, or `super`, hooks a bite on
the line now at the place you're at, on the rod in hand or the one named, your trainer coming
over with it; `/pokemon place <name>` tries a place to fish first. Without debug, `wild`,
`kill`, and `fish` reply as unknown options.

`/pokemon debug` turns debug on and off from a session, and while it's on a probe adds a sample to the
store every 5 s, under `probe`, the newest 120 kept: the ticks run against the ticks due, the frames
the scene put out, the draws of the pane and the band the desktop asked for, how long after a frame
its draw came, and the Clients that failed, so a desktop slow to draw can be told from a mod slow to tick.
A sample also tells the last Client that failed (`fault`: where, which, when, and why as the desktop
said it), the longest gap between two ticks (`maxGapMs`), and how long the save took to read a key
(`readMs`) and to write (`writeMs`, in the sample after the minute's write).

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
| `hooks/play/screen.js` | The band above the prompt and the mon's pane, drawn on each ui.render, hooked through `registerScreen(on)` |
| `hooks/play/bandfit.js` | The desktop band's left end: the Egg or the mon just hatched, a present, an errand's person, and an evolution's button, as many as fit beside the scene |
| `hooks/play/ticking.js` | The tick: the scene's step, and each job that runs now and then |
| `hooks/play/asks.js` | The question a tab asks before something is done for good, one a tab: asked, shown, taken back, gone with its tab closed or after five minutes, and a Yes that counts only a second after it |
| `hooks/play/` | What the hooks set going, a module a part, each function there handed `$`: `pokemon` (the command), `panes`, `paneids`, and `tabs` (the desktop's tabs and their ids), `looking` and `lookscreen` (the trainer's creator), `outfits` (what earns each outfit, and the presets built in), `trainerwalking` (the trainer's walks onto the strip), `oakreports` (Professor Oak's weekly call and Pokédex ratings), `buttons` (a press sent by its key's prefix to its part's own function, as a table of handlers taking `$` would not load), `spawning`, `battling`, `evolving`, `hatching`, `growth`, `health`, `sessions`, `switching`, `loading`, `fetching`, `saving`, `journaling`, `bag`, `using`, `buddying`, `teams`, `trainer`, `updates` (the mod's own updates), `claudecode` (Claude Code's plugin files and its command, as they need), `host` (the computer: Windows, a command's first line, and `runOnHost`, a program run from your home folder, on Windows found on the PATH alone), `gyms`, `league` (the Indigo Plateau's run and Hall of Fame), `blitting`, and `errors`. Past the hooks module the engine follows `$` only into a function declaration, so each one taking `$` is declared, never an arrow function |
| `hooks/buttons-client.js`, `hooks/name-client.js`, `hooks/touch-client.js`, `hooks/clients.js` | The desktop's Clients, its buttons, the trainer's name field, and the spots over the mons, and their keys, which change to draw them anew in a fresh frame; clients.js also draws the buttons, fields, and frames with them, as plain text under a busy line while they're down |
| `hooks/state.js` | The session's band state, shared by the modules below |
| `hooks/storekeys.js` | The mod's store keys, each under a name of its own, `DEX_KEY` for `dex`: the modules read and write the store through these, so a key mistyped is a name never declared, and a new key is added here. Keys made as they're needed stay built from their parts: `custom:` and a mon, the autos' (`autoKey`), and the daily rolls' claims (`<key>Claim`) |
| `hooks/constants.js` | The tick, and the timings and sizes the band's parts share |
| `hooks/art.js` | Pixel art for hearts, berries, bubbles, and tool icons, and the theme inks |
| `hooks/sprites.js` | Each mon's sprite measured, and its frames asleep, fainted, or resized |
| `hooks/layout.js` | The band's rows, columns, and scale, and where the mon, crew, and foe stand |
| `hooks/status.js`, `hooks/fallen.js` | Whether the mon is asleep, petted, fainted, gone, and so on, the last two in a file of their own that any module may read |
| `hooks/ranch.js` | The Ranch's mons: who is out, their turns, berries and bonds, what each kind does there, the visitors, and the meadow and the band drawn with them |
| `hooks/ranchlayout.js` | The Ranch's layout from the player's seed: the zones' ovals and how they grow, the path's bend, and the zone a point lies in |
| `hooks/ranchmeadow.js` | The Ranch's meadow behind the mons: the barn, the fence, the trails, the things and where they stand, the statues, and the ground |
| `hooks/motion.js` | Walking, hopping, eating, petting, flinching, and moves along the strip |
| `hooks/idlemoves.js` | The mon's flourish of its type now and then while it stands idle, and its pixels |
| `hooks/bubble.js` | The thought bubble, the "!", Zs, and the sweat drop |
| `hooks/scene.js` | One frame of the scene put together, party mons included |
| `hooks/paint.js` | A frame as Raster cells, an Image PNG, or an Svg, and the pixel hearts |
| `hooks/svg.js` | Pixels as SVG: a picture's pixels, or stamps laid over each other, one path of rectangles a color |
| `hooks/band.js` | The scene laid out in the band or pane with its meters |
| `hooks/surface.js` | Whether the session shows on the desktop app or in a terminal alone, and the words picked for each |
| `hooks/cells.js` | The columns text and buttons take on the desktop, for laying out what has to fit beside something else |
| `hooks/meters.js` | Food and happiness: drain, fill, park, and icons |
| `hooks/records.js` | A mon's name, level, and condition as read from its record |
| `hooks/encounter.js` | The wild mon on show as the home mon faces it |
| `hooks/team.js` | Which boxed mons work for subagents, and the crew's walk each tick |
| `hooks/texts.js` | The stats, box, Pokédex, Bag, and help replies |
| `hooks/commands.js` | The `/pokemon` options that need nothing from the engine |
| `hooks/attacks.js` | Attack registry: each move's pose, aim, and frame |
| `hooks/effects/*.js` | Attack animations, one file per family |
| `hooks/moves.js` | Each move's effect, and each mon's moveset |
| `hooks/names.js` | Display names, like `Nidoran♀` and `Mr. Mime`, and lists joined by and or by or |
| `hooks/dates.js` | A day's key, like `2026-10-28`, and dates, months, and weekdays in words |
| `hooks/levels.js` | The XP curve, and the XP a turn earns |
| `hooks/evolutions.js` | Gen 1 evolutions, gen 2's that Kanto's mons and babies take, and each mon's start level |
| `hooks/party.js` | The Poké Balls of running subagents |
| `hooks/crew.js` | The party mons out of those balls: lanes, strolling, coming out, and going back in |
| `hooks/dex.js` | The Pokédex, gen 2's numbers after gen 1's, and how rare each mon is in the wild |
| `hooks/wild.js` | A wild mon's visit: walking in, battle, throws, and fleeing |
| `hooks/zoom.js` | Shrinks the band to its size and to fit a short pane |
| `hooks/png.js` | Encodes the small band's frames as PNGs for terminals that draw images |
| `hooks/eyes.js` | Each mon's eyes on every frame, shut while it sleeps |
| `hooks/faint.js` | A fainted mon's frame, X eyes in faded colors, and the dizzy stars over it |
| `hooks/joy.js` | Nurse Joy and her sparkles while a fainted mon heals |
| `hooks/frames.js`, `hooks/frames-johto.js`, `hooks/frames-unown.js` | Generated pixel frames, gen 1's, gen 2's, and Unown's letters B to Z. Don't edit by hand |
| `hooks/unown.js`, `hooks/unown-art.js` | Unown's letters: the Ruins of Alph's panels, the letter a wild Unown comes as, the Unown Report as saved, and the name each letter is drawn by |
| `hooks/play/unown.js` | The Unown Report in play: a letter caught, the letter your Unown shows, a panel opening, and the Report full |
| `hooks/alph.js`, `hooks/alph-art.js` | Professor Elm's line to the Ruins of Alph: the riddle's name, the signal's timing, and a panel's sliding puzzle, its tiles drawn, and the Ruins' gate and columns about his tab |
| `hooks/play/alph.js` | Professor Elm's line in play: his weekly riddle and puzzle, his call about each, his thanks, the radio signal's row under the scene, and the wild Unown each brings |
| `hooks/johto.js` | Setting off for Johto as saved, Professor Elm's three, and when gen 2 and Gold and Silver's rules come: on setting off, or in Cozy mode 60 days into the journey |
| `hooks/routes-johto.js` | Johto's 26 places, Mt. Silver after them, and their roads, as `routes.js` has Kanto's |
| `hooks/gyms-johto.js` | Johto's eight gyms, the Johto League, and Red, as `gyms.js` has Kanto's |
| `hooks/play/red.js` | Red on Mt. Silver: when he waits, his win saved, and the line the Gyms tab tells |
| `hooks/play/departing.js` | Setting off for Johto, Professor Elm's starter, and his gift in Cozy mode |
| `hooks/orange.js` | The Orange Islands chapter as saved, and whether you sail, know of the islands, or hold the ticket from before |
| `hooks/routes-orange.js` | The twelve Orange Islands, appended to Kanto's places, and their sea lanes |
| `hooks/gyms-orange.js` | The Orange Crew: four trials and Drake's Orange League |
| `hooks/play/orange.js` | The chapter in play: Professor Ivy's call, each island's word on reaching it, and the trials' first parts as you work |
| `hooks/play/islands.js` | The chapter as loaded and saved, today's trial, and the Orange Crew's lines, apart from `play/orange.js` to keep out of the import cycle |
| `hooks/pairs.js` | The key a lead and its buddy's bond, or two Ranch friends', are kept under |
| `hooks/trials.js` | What each trial brings its battle, or a rematch: the hits its leader's mons take, by the first part, the sea, or the bond with the buddy |
| `hooks/play/trialpractice.js` | The tries of the trials' first parts, one a turn in the trial, all at once in a rematch |
| `hooks/play/orangenews.js` | Professor Oak's words of the Orange Islands |
| `hooks/sketch.js` | Tracey's sketchbook, from 1.5.3: whether he's at the lab, the sketches as saved, and the kind he sketches next |
| `hooks/sketch-art.js` | Tracey's pencil sketches of a sprite, each on its card of paper, and the scenes of the trials won |
| `hooks/play/sketching.js` | Tracey's sketch of the day, at an answered turn's end |
| `hooks/islandlife.js` | What the islands have besides their trials, from 1.6.3: the grove's Snorlax, the festival, and the shells, as rules over the save |
| `hooks/play/islandlife.js` | The same in play, a step at an answered turn's end, and the grove's battle ended |
| `hooks/island-art.js` | The grove, the spheres, the song's shadow, the twelve shells, and the necklace they hang on |
| `hooks/pink.js` | A sprite's colors turned to Pinkan Island's pinks |
| `hooks/glass.js` | The Crystal Onix's glass: a sprite's colors turned to pale blues, and its glint |
| `hooks/play/mapview.js` | The region the map shows, Johto's or Kanto's |
| `hooks/items-art.js` | Generated pixel art of the items, from PokéAPI's item sprites. Don't edit by hand |
| `hooks/item-icons.js` | Each item's picture for the Bag tab, the Box card's ball, and the Lab's ball registry, faded for a ball not held; the Link Cable, Kurt's balls, and the Apricorns drawn by hand |
| `hooks/garden.js`, `hooks/garden-art.js`, `hooks/gardenwork.js` | The berry garden's plots and berries, its beds and how they grow, its scene in front of the house, and its helpers' four roles, the night watch among them |
| `hooks/play/garden.js`, `hooks/play/gardenwork.js`, `hooks/play/gardenpane.js` | The garden in play: its tending, its helpers as saved and settled, and the Garden tab and `/pokemon garden` |
| `hooks/jobs.js`, `hooks/play/jobs.js`, `hooks/play/jobroles.js`, `hooks/play/jobwork.js` | What every job of the mons from your Box shares, the dig, the garden's and the incubator's roles, the Ruins' readers, the couriers in your room, Nurse Joy's helpers, the dojo's partners, the ice cream stand's servers, and Kurt's forge helpers: gifts, ranks, tiring and resting, every other job's rest eased by the Center's helper (`easeRest`), taking turns, the register, one job a mon at a time, a job's roles as its tab and its command show them, and the helpers' work saved one session at a time, a turn's work in a role (`roleWorked`), picked, and pressed for |
| `hooks/incubatorwork.js`, `hooks/play/incubatorwork.js` | The helpers at Professor Oak's incubator: its two roles' registers and what each does, and the helpers as saved and settled |
| `hooks/play/folds.js`, `hooks/play/tabfolds.js`, `hooks/play/ruinsfolds.js` | Folded sections, one open at a time in each tab, the Bag's two open till folded (`openTabFold`), and the Pokédex's, the Gyms', and the Ruins' folds; the other tabs name theirs where they're drawn |
| `hooks/ruinswork.js`, `hooks/play/ruinswork.js` | The readers at the Ruins of Alph: their register and what the one reading does to Elm's signal, riddle, puzzle, and the sky, the readers as saved and settled, their presses and `/pokemon reader` |
| `hooks/centerwork.js`, `hooks/play/centerwork.js` | Nurse Joy's helpers at the Pokémon Center: their register, the heal's pace and the rest they ease, the helpers as saved and settled, their presses and `/pokemon joy`; drawn behind Joy's counter in `hooks/joy.js` |
| `hooks/apricorns.js`, `hooks/play/apricorns.js`, `hooks/kurt-art.js` | Apricorns and Kurt's balls: the trees of Johto, the balls and what each holds best, the record as saved, the daily picking and Kurt's ball, his auto pick for the wild mons ahead, the garden's Apricorn trees, the GS Ball in his workshop while he studies it, the Slowpoke in his door, his granddaughter by the bench, the throw's spending, his living workshop in the Bag tab, and `/pokemon kurt` |
| `hooks/forgework.js`, `hooks/play/forgework.js` | The helpers at Kurt's forge: their register, the second ball made by the knacks, the helpers as saved and settled, their frame in the Bag's workshop, their presses and `/pokemon forge`; the helper is drawn at the forge by `hooks/kurt-art.js` |
| `hooks/icework.js`, `hooks/play/icework.js`, `hooks/icecart.js` | The ice cream stand on the Ranch: its servers' register, the Ice Cream made by the season and the knacks, the servers as saved and settled, the Ranch's 🍦 frame, their presses and `/pokemon icecream`, the Ice Cream a pet takes; the cart, its server, and a guest's cone |
| `hooks/dojowork.js`, `hooks/play/dojowork.js`, `hooks/dojo-art.js` | The dojo's training partners by the gym: their register, the trainee's XP and caps, the partners and trainee as saved and settled, the Gyms tab's DOJO fold, their presses and `/pokemon dojo`; the sparring scene, its round of beats picked by a seed each minute |
| `hooks/courierwork.js`, `hooks/play/courierwork.js`, `hooks/courier-art.js`, `hooks/play/roomfolds.js` | The couriers in your room: their register and what the one flying brings, Mom's parcel, an errand's step, the day's scouting, and postcards, a Sky courier's scouting for a mon you name, the couriers as saved and settled, their perch and flight, the room's folds, their presses and `/pokemon courier` |
| `hooks/trainerlevel.js`, `hooks/emblem.js` | Trainer levels and what each opens, and the emblem that grows with them |
| `hooks/trainer-art.js`, `hooks/trainerwalk.js`, `hooks/trainer-poses.js` | Your trainer in pixels, put together from parts, its walks onto the strip: a coffee, a torch, a high five, a ball raised, a hop, a cheer, a bicycle ride, a berry brought, and a fishing rod, with an umbrella in the rain, a bobble hat in Winter, a pączek on Fat Thursday, and Dyngus Day's splashes and bucket, and its gestures on the Trainer Card |
| `hooks/diary.js`, `hooks/diarywords.js`, `hooks/diary-art.js`, `hooks/play/diarypane.js` | The mon's diary, from 1.6.0: who writes a day's page and what it tells, the voices and each kind's own lines, what a page remembers and a buddy's note, the crayon drawings by how long a mon has been with you and the prints they sign with, and its tab with the stars |
| `hooks/rumours.js`, `hooks/play/rumourpane.js` | Lenny's rumours and their stamps, and his notebook's tab |
| `hooks/truck.js`, `hooks/truck-art.js` | The truck at Vermilion Harbor, its looks and Mew, and its picture |
| `hooks/binder.js`, `hooks/sandwich.js`, `hooks/dawn.js`, `hooks/play/dawn.js` | Mom's card binder, her night sandwich, and Professor Oak at dawn |
| `hooks/lorequestions.js`, `hooks/play/lorequiz.js` | Professor Oak's lore quiz: its questions and the weekly ask |
| `hooks/gardenguests.js`, `hooks/herbarium.js` | The garden's wild visitors and the Spearow, and the herbarium |
| `hooks/news.js` | What's new, newest first, as the tab lists it |
| `hooks/i18n.js` | The language picked: `t(text, vars)` puts a text in it, the English text the key, and `typeName` and `itemName` do so for the types and the few items Polish names |
| `hooks/lang/` | The Polish: `pl.js` joining the dictionaries by part (`pl-tabs`, `pl-replies`, `pl-toasts`, `pl-rest`, `pl-oak`, `pl-errands`, `pl-story`, `pl-help`, `pl-news`, `pl-lab`, `pl-calls`, `pl-contacts`, `pl-lore`, `pl-diary`, `pl-research`), and the words that change form, a trainer's title and name (`cases.js`), the types, the holidays, the items, and a count (`plural.js`) |
| `types/state.d.ts` | The mod's named values in `$.state`: the scene's frame count |
| `docs/*.svg` | The pictures in the README's Gameplay section, drawn from the mod's own pixel art |
| `docs/HOW-IT-WORKS.md`, `docs/HACKING.md` | What the mon reacts to and every command in detail, and this page |
| `tests/pokemon-1.test.ts` … `tests/pokemon-4.test.ts` | The main `claude plugin test` suite, in four files so each finishes well within the runner's 10 minutes a file |
| `tests/brokensave-1.test.ts` … `tests/brokensave-4.test.ts`, `tests/brokensave.ts` | The broken-save suite: each key the mod reads given a value of the wrong kind in turn, and a session run on it that must start, draw, and answer without failing or losing the rest of the save; `brokensave.ts` holds the keys, the save, and the test, and each file runs a quarter of the keys so the runner runs them side by side |
| `tests/helpers.ts`, `tests/kit.ts`, `tests/labscene.ts` | What those tests share, the kit's `test` with 30 s a test unless one says otherwise, and the Lab's room as the Lab's tests draw it |
| `tests/desktop.ts`, `tests/buddy.ts` | What the desktop's tests (`hooks/desktop.test.ts`, `hooks/oak.test.ts`) and the buddy's (`hooks/buddy.test.ts`, `hooks/buddygames.test.ts`, `hooks/buddytrio.test.ts`) share, each split in two files so the runner runs them side by side |

Each change moves the version in `.claude-plugin/plugin.json` on, and a change worth telling
adds an entry at the top of `hooks/news.js` (with an `icon` and a `title` for its headline, and a
`rank`: 1 for most, 2 for something big, 3 for a new adventure), which the What's new tab shows once after the
update, and a terminal's session tells in a toast, its first item and `/pokemon news` for more.
Every text the player reads, a new What's new entry among them, needs its Polish in
`hooks/lang/` too: `hooks/i18n.test.ts` checks the tables, the help, the types, the unlocks, and
every What's new item.

</details>
