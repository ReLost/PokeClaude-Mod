# How it works

The details behind the [README](../README.md): what the mon reacts to, how it draws, then
[the game in detail](#the-game-in-detail), every feature in full, and at the end
[every command in detail](#every-command-in-detail).

<details>
<summary>What the mon reacts to</summary>

| When | The mon | Driven by |
| --- | --- | --- |
| Claude works | Paces back and forth across the strip | band `isWorking` |
| Claude thinks | Shows a thought bubble with animated dots | spinner `mode === 'thinking'` |
| Claude runs a tool | Shows the tool in its bubble: a pencil for edits, a magnifier for reads and searches, `>_` for shell, a Poké Ball for subagents, a wrench for the rest | `tool.call` (main agent only) |
| A skill is used | Shows a TM disc in its bubble while a Skill call runs in any agent, and for 3 s when you type a skill as `/name`. Skills from your own files, plugins, and MCP servers count; Claude Code's built-in commands don't | `tool.call` (any agent), `command.run` |
| A tool call fails | Shakes, then holds still with a blue sweat drop. Calls you deny or interrupt don't count. It skips the flinch while a move or a "!" is showing. After 3 failed calls in a row its bubble holds a warm orange heart for 20 s, and the first call that works after them it hops with the check mark | `tool.call` (main agent only), `tool.check` |
| A test run passes | Hops with a green check mark in its bubble for 2 s, when a shell command that calls a test runner (`npm test`, `pytest`, `dotnet test`, `cargo test`, `claude plugin test`, and the like) works and its output counts no failures, so a failing run piped through `tail` doesn't cheer | `tool.call` (main agent only) |
| A commit or a push works | Hops with the same green check mark, when a shell command running `git commit` or `git push` works. A merge conflict fails its command, so the mon flinches at it as at any failed call | `tool.call` (main agent only) |
| Claude needs you | Stops, faces you, and shows a blue "?" until you answer Claude's question or its plan. If you don't reply within a minute of a turn ending, it shows a red "!" for 2 minutes | AskUserQuestion, ExitPlanMode, `turn.complete` |
| A subagent runs | Drops a Poké Ball that wobbles while the subagent works and pops when it ends, or when the agent list stops reporting it at work, as for a teammate in its own pane. Past six, the last slot shows `+n`. With other mons in your box, the ball opens and one steps out to work beside yours, showing that subagent's thinking and tools in its own bubble, flinching when its calls fail, and hopping when it finishes before it goes back in. Each agent type met is kept for the Party tab, where a mon can be tied to it | `agent.spawn`, `turn.step`, `tool.call` (that agent), `turn.complete`, `$.agent.list()` |
| A turn ends | Hops twice, unless you interrupted it | `turn.complete` (main agent only) |
| A turn ends with an answer | Earns XP, and may level up or evolve | `turn.complete` (main agent only) |
| A turn ends with an answer, now and then | Hops and digs up an item, as Pickup does in the games: one turn in 50, mostly a berry or a Potion, now and then a Sitrus Berry or a Super Potion, and one time in twenty a Rare Candy. Beside it a mound of earth comes up, clods flying, and the item rises out of it to sit there a moment, its picture in the mon's bubble the while. Once the Bag is open, and never in Cozy mode | `turn.complete` (main agent only) |
| A turn ends | Toasts, in one line, any ribbon, achievement, or Type Medal tier the Trainer Card unlocked since the last turn, whatever the toast level. The first time it only notes what is already there. Of the toasts the turn brought, the first goes out at once, the rest together as it ends | `turn.complete` (main agent only) |
| You close a tab on the desktop | Its button comes back to the pane's top row, if it stands there; one in the corner, as the Garden's, Friends', and the Lab's do by default, stays there all along. The mon's own pane, closed by hand, goes back to the band and stays there | `ui.close` |
| A wild mon is due | Walks home, and the strip widens as the foe walks in from the left | `tool.call` (main agent only), the shared `wildAt` store key |
| You point at the mon on the desktop | Shows a card with its level, the XP to the next one, and how far it is from evolving: the levels to go, the friendship it has of the 220 it needs, or the stone or trade it takes and the level its Evolve button shows from, or the Everstone holding it back. The mon on show's card also tells a Lucky Egg's and a Soothe Bell's turns left. A click on the mon pets it, as for a buddy. Pointing and clicking work anywhere along the stretch the mon walks, so the spot stays put while it moves | |
| A desktop button fails | The desktop runs every button of the mod in one frame, which a heavy load can keep from starting or drawing in time, leaving an error where a button was. The desktop tells the mod (`ui.fault`), and every button is drawn anew under new keys, in a fresh frame if need be. Faults that keep coming wait 3 s, then twice as long each time up to a minute, and a calm spell resets the wait. While they wait, a ⏳ line atop the Pokémon pane and each tab says the buttons are paused, and a shorter one atop the band while the mon is on it, its scene a row the shorter, in bold so it is the first thing seen, and the paused ones show dim with ⏳ before them; with debug on, `/pokemon fault` pauses them so, to see it | `ui.fault` |
| A session is the only one open | With no other session's mark in the save, nothing but this session writes it, so what only another session could have changed is looked for less often: the shared progress every 30 seconds and the settings every 90, not every 10 and every 30, the buddies every 10 seconds, not every 2, and the Egg's steps are saved every 30 seconds, not every 5, and still at once as a turn ends or the Egg is ready. Another session's mark is seen within 10 seconds, and all of it goes back to its usual pace. In any session the heavier checks, the Trainer level's every 30 seconds, the garden's, the research's, and the backup's, each start on a tick of their own, a little before the half minute or the minute the rest count from, so their reads never land on one tick together. A turn that called no tool leaves the tool totals unwritten | `$.clock`, `$.store` |
| Claude calls a tool, starts a turn, or runs a command | What the mod reads or saves for it, the Egg's step, a Bug, a bite, the rain's bird, Professor Oak's word of the weather, your trainer's walk, a skill's disc, goes on beside the call, begun in its order, so the call never waits for the save | `tool.call`, `turn.start`, `command.run` |
| The mon's pane fails to draw | The scene goes back to the band, as with the pane closed, the failure is logged once, and the pane is tried again 5 seconds on, so one that keeps failing never draws in a loop and the mon never vanishes with it | the pane's `ui.render` |
| A session ends | An evolution cut short gives its items back to the Bag first, then what the session counted is saved, the journal's lines still being written waited on for half of what the end has left, and the day's tally written only if counts were still gathered for it | `session.end` |
| A tab sits behind the one on screen | The 5-second refresh leaves what it shows unread, and its minute's check too, and what this session changes for it, as a mon's records, a Journal entry or the garden, draws it no more (tabsChanged); brought to the front, it's read at the next refresh and drawn again if anything changed it meanwhile, here or in another session, or at once if it was never read before. While one behind has a change of this session waiting, which tabs are behind is also asked every 3 seconds between refreshes (drawFronted), so it draws within 3 seconds of coming to the front; with none waiting, as with a single tab open, nothing more is asked. |
| The desktop app is slow to draw | The mod sends the scene's next frame only once the app drew the last one, or a second on, so a busy app is never sent frames faster than it draws them and always gets the newest. `/pokemon debug`'s probe, a sample every 5 seconds saved a minute's worth at a time, as a write is the whole save's, counts the frames held back; debug turned off clears its samples from the save, which every write would carry on | `$.state`, the pane's and the band's `ui.render` |
| Days of work in a row | Each day with an answered turn carries your streak on, weekdays one after another, while a weekend counts when you work and never breaks it when you don't. Once a run is on, Professor Oak tells you so once (`loreTold`), and the Today strip's lines, `/pokemon today`, and the Trainer Card's streak say it too. 5 days in a row bring a Lucky Egg, 10 a Soothe Bell, 20 a Rare Candy, 40 a Link Cable, and 100 make the next Egg you find shiny, each the first time a run reaches it (a run started over brings them again only past your best, and a last day kept further ahead than tomorrow, as a clock set wrong once leaves, starts a new run); one that comes before the Bag opens is owed (`itemsOwed`, as a berry for Professor Oak's quiz is) and handed over once it does. `/pokemon quests` and the Trainer Card show the run, the card with your best, and the year in review counts its runs the same way | `turn.complete`, the shared `streak` store key |
| Once a week, the week's 11th to 15th answered turn | Professor Oak asks *Who's that Pokémon?*: a mon the Pokédex has seen, once five are, as a dark shadow in his row with five names to pick from, the same in every session (`oakQuiz`); a right guess gets a berry, and his next news shows the mon either way, as the next day does for a guess not made. In a terminal `/pokemon guess <name>` answers. Cozy mode sets it aside | `turn.complete` |
| Once a week, from Wednesday, the 5th to 9th answered turn since | Professor Oak's type quiz, from Trainer Lv. 4: which of four types is super effective against one, by the mod's gen 1 type chart, Gold and Silver's once Johto opens, the same in every session (`typeQuiz`, with the chart it was asked under, so one asked before Gold and Silver's rules came is asked anew under them); a right pick gets a berry, and his next news tells the answer either way, as the next day does for a pick not made. In a terminal `/pokemon guess <type>` answers. Cozy mode sets it aside | `turn.complete` |
| Once a week, from Friday, the 3rd to 7th answered turn since Friday's first | Professor Oak's lore quiz, from Trainer Lv. 4: a question on the history of Pokémon, from how it was made to Gold and Silver and the anime, with three answers, each of the 40 questions once before any comes again, the same in every session (`loreQuiz`, the question by its id in hooks/lorequestions.js and the order its answers are shown in); a right pick gets a berry, and his next news tells the answer either way, as the next day does for a pick not made; each week's goes on the 📚 Lore quiz shelf in the Lab (`loreQuizShelf`). While Who's that Pokémon? or the type quiz is asked and waits for its answer, it waits a turn after that one is done; a row of theirs left with no quiz behind it, as a backup put back may leave, holds it back none. On the desktop his row says to pick below; in a terminal it lists a), b) and c) apart by semicolons, and `/pokemon guess a`, `b` or `c` answers. A button left from a question gone answers nothing and takes its row away, and `/pokemon guess` with no lore quiz waiting takes away a row of one left. An answer and the telling of a missed one run one after the other in a session. Cozy mode sets it aside | `turn.complete` |
| The answered turn after a Marill or a Raichu is first in the Pokédex, caught, hatched, or evolved, or for a save with one | Professor Oak takes a Marill for the blue Pikachu of the rumours, Pikablu, and a Raichu for one that evolves once more, into Gorochu, and at his next news owns up: a Marill is a water mouse, which fans who saw it in the 1998 short Pikachu's Vacation called Pikablu; Gorochu was planned as Raichu's evolution and turns up in a 1997 test version of Gold and Silver, but was cut. Once each, one at a time, in Cozy mode too, by one session (`oakSlips`: { pikablu, gorochu } as 'slip' or 'sorry', kept on a restore). Their Pokédex entries say 🔵 and ⚡ so | `rumourSlips` in play/mixups.js |
| The 3rd answered turn of a night, from midnight to 6:00 | Mom leaves a sandwich and her note on your desk, once a night, and none more while one waits uneaten, each turn counted by one session; with the do-not-disturb sign up, her toast says she left them by your door (`momSandwich`: the night's day, its turns, when it was left and eaten, whether her call asked, and an earlier one eaten she hasn't asked of yet; kept on a restore). Once the night has nothing more to count, a session reads it no more till the next. On the night of a birthday or Fat Thursday, the cake or the plate of pączki on the desk make way for it, their click with them. The room draws it on its plate in the cookies' place, a click reads her note. The first look at your room from 6:00, the tab drawn on show (not one behind another), in a terminal too, or `/pokemon room`, finds it eaten, however many nights later: 8 food for your mon, as Mom's cookies give. Her next call once it's eaten asks how it was, a new night, and a new sandwich left, keeping that question till she has asked it; her call writes that she asked by one session. Cozy mode sets it aside | `nightTurn` in play/roompane.js |
| The night worked through: an answered turn from midnight to 3:00, another from 3:00 to 6:00, then one from 6:00 to noon the same day | Professor Oak's next news asks whether you've been here since yesterday, and the Journal notes the night, once a day, by one session, a word of his from an earlier dawn still unread giving way to it; one up early, with no turn past midnight, or asleep till noon, never hears it (`oakDawn`: the day of the last turn past midnight, of the last in the small hours, and the day he asked; kept on a restore). Each part of the night once marked, a session reads it no more till the next, and from noon not at all. Cozy mode sets it aside | `dawnTurn` in play/dawn.js |
| Once a month, the month's 20th to 39th answered turn | Professor Oak gets a name wrong, calling you Blue, his grandson, or your mon by another kind of its type, and his next news owns up to it (`oakMixup`). Cozy mode sets it aside | `turn.complete` |
| Now and then while Claude works, about once in 90 beats | A mon of your team with a gag of its own, not on show and not out as a buddy, walks in beside your mon, which greets it with a heart, then a "?", and walks off after 12 s, one of the Psychic type teleporting in and out where it stands instead: a ring of light rising from its feet shows it, and sinking from over its head hides it, all of it above the ring gone; a kind with no gag never comes, having nothing to show. The gags: Gastly's line hides and pops up at your mon's side, leaving it puzzled; Voltorb's line sits as a Poké Ball till it sparks; Magikarp splashes; Ditto turns into your mon and back; Abra's line teleports; Psyduck's line wobbles, sweating; Snorlax yawns, and your mon yawns too; Machop's line flexes; Jigglypuff's line sings your mon to sleep; Slowpoke's line fishes with its tail; Mr. Mime feels along a wall that isn't there; Meowth's line finds a coin and drops it at your mon's feet; Onix draws itself up, too long for the strip; Exeggcute's heads fall out of line; Porygon tears and snaps back; Farfetch'd swings its leek; and Clefairy's line dances in a ring of stars. Cozy mode has it too. With debug on, `/pokemon teamvisit [mon]` brings one now | the beat |
| Once a day, a few minutes after a session starts, for a mod installed from a marketplace | The mod reads the newest version its marketplace has: a folder's or a file's marketplace from its folder, a git clone's (a `github` or `git` source) from its remote (`git fetch` of the clone's branch, then its listing and plugin.json from `FETCH_HEAD`, git run from the folder holding the clones and kept to the clone, no submodule fetched, asking for no credentials, SSH in batch mode, the player's own OpenSSH command from `GIT_SSH_COMMAND` or `core.sshCommand` with batch mode added, `GIT_SSH` or another SSH program of theirs left as it is), plugin.json's version else the listing entry's `version`. A clone pinned to a tag or a commit, a source with no clone (a web address, npm), or a plugin with no version to read is a look of kind `unknown`, which Settings and `/pokemon update` say the mod can't read, with `/plugin` to update it. One session looks a day (`updateCheck`, claimed under `updateCheckClaim`, which another session's claim of the last 10 minutes holds back, marked `started` while it looks so another session takes over one left 10 minutes unfinished); one that failed offline, slow or on a held folder or git lock is looked again an hour after (`at`), any other kind the next day, and a time the clock has in the future, as after a time zone change, counts as waited. A look that fails after another session's look of today ended well leaves that one as it is. An install the player's organization manages (scope `managed`) is never looked for nor updated, Settings saying the organization updates it. A version newer than the one running and than one Claude Code already installed for the next start (its own record, `plugins/installed_plugins.json`) has Professor Oak tell it once (`updateTold`), with a ⬇ button running `/pokemon update`, unless `/pokemon updates` turned him off or Claude Code updates the marketplace by itself (the environment's `DISABLE_AUTOUPDATER`, `DISABLE_UPDATES` or `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` turning that off, then the settings' `extraKnownMarketplaces` word, then `known_marketplaces.json`), in which case it doesn't look at all. Each minute every session catches up with the others' look, setting, and Claude Code's record. A mod run from its own folder looks for nothing. With debug on, `/pokemon installed <folder>` takes the mod as installed there, for a sandbox | the minute's job |
| A session starts after 3 days with none open | The mon hops and keeps a heart over it for 15 s, and Professor Oak says how many days it was and how many berries ripened meanwhile. From `seenAt`, the mark every session rewrites every 30 s, read before this one writes its own; told once a day (`awayTold`) by one session (`awayClaim`). Cozy mode has it | the save loading |
| An errand's giver met 90 days ago or more | They drop by over the scene, two lines: where and when you met, and your badges now. The oldest meeting goes first, each giver comes once (`remembered`), and no sooner than 30 days after the last of them. Never while someone else is over. Cozy mode has it | an answered turn |
| A count says when it began | The Work rhythm section and the trophy case each say from when they count, but only while that is worth reading: the journey must have begun before the count did, so something is really missing, and the count must be under 90 days old. After that the numbers stand for themselves and the line goes | the Trainer Card drawn |
| Every turn and tool call | Counted for the Trainer Card's Work rhythm section from 0.88.0 on: the hour and the day of the week a turn is answered in (`hours`, `weekdays`), how each turn ended (`ends`: answered, stopped by you, refused, or dead on an API error, counted for every turn rather than the answered alone), what became of each main-loop tool call (`calls`: done, failed, stopped, turned down, or refused, gathered and written in bursts as they come by the hundred, with the turn's own tally or, while it runs, a minute on), the runs of calls (the most in a row that went through, `bestOkRun`, and that failed, `bestFailRun`, a call you turned down or stopped ending neither, the runs going on kept under `callRuns` by the session's own id once a turn, as each session is a line of work of its own: a session reloaded carries its own run on, and a new one takes up the run of the session that ended a turn last among those no longer open, never one still going on) and the time of work without a failed call (`bestCleanMs`, from the turns that had none, started over by one that had, counted in this session alone), each a best a day keeps as the highest it reached and a period as the highest of its days, and the tokens and the model the API reported (`tokensIn`, `tokensOut`, `tokensCache`, `tokensCacheWrite`, `models`), for every turn, a stopped one too, with the effort level the turn's first request asked of a model that takes one (`efforts`, kept as `model effort`), shown beside the model most used as the share of its turns at each level, the three most used of 1% or more. The section reads them over the years and the day at hand, never the archive's months beside them, which hold the same days and would count each twice. The pace is over the finished days alone, so the day at hand never pulls it down in the morning. Its hours are the working window: the fewest hours side by side, round past midnight, that hold 80% of the turns, said once there are 20; its day of the week is said once four of them have work on them | an answered turn, a tool call |
| A month ends | Its tally goes into the archive and the Journal sums it up, like "Oct in review: 18 days, 1240 turns, 9 caught, 42 h", a month with no turn in it passing without a word. Cozy mode hears nothing of it | a finished day folded |
| A year since a Trainer level was reached | Professor Oak says so once, the highest such level if two fall together, from the day the archive wrote down (`reached`); told once a year under `levelYears`, by one session. Not in Cozy mode | the day's first anniversary step |
| A mon is released | What it was stays on the Trainer Card under Bonds: its kind and nickname, the days it was really out with you, its level and the day it went, under `keepsakes`, 12 kept, newest first. Taking it back out of the bin takes its keepsake with it, so only a parting that stands is remembered | `/pokemon release` |
| The first focus of a save | Professor Oak tells what focus does, once, kept in his notes (`lore:focus`), in every mode, as focus works in all of them | `/pokemon focus` |
| You see your first legend, and as you catch each | Lenny, a boy writing a book on the legends, drops by over the scene with his notebook, never telling where or how they come, and the Journal notes it (`legendFan`). Cozy mode sets him aside | `turn.complete` |
| Lenny met, his first two rumours; then one a week while fewer than two wait, Johto's only once Johto is open, the truck's once Lt. Surge is beaten; and one you have looked into | Lenny drops by with the rumour, or stamps the one looked into TRUE, MYTH, or UNSETTLED, and the Journal notes it; one that turns out otherwise later he stamps again, crossing the old stamp out. His notebook keeps them (`rumours`: when each was brought, checked, and stamped again, and when he last brought one) | `turn.complete` |
| A Kadabra in the Pokédex, caught, hatched, or evolved, or for a save with one, as Mom's news looks in on the room (every 30 seconds), out of Cozy mode | Mom sends a card binder (📒 toast and a Journal line): it stands at the right end of the bookcase's lower shelf, and a click shows its page, Abra's line, a pocket each: Abra's and Alakazam's filled once caught, Kadabra's empty, its card withdrawn long ago. 20 days on Kadabra's card comes by itself in Mom's parcel (📦 toast and a Journal line), she found it after all these years, and she asks on her next call whether it reached you. Kept under `kadabraBinder` as { sent, card, told }, kept on a restore; of two sessions one sends each, and one writes that she asked; a binder dated over a day ahead, as a clock once set wrong leaves, is dated anew from now, its 20 days counted from then | `tendBinder` in play/roompane.js, hooks/binder.js |
| The first Porygon caught, hatched, or traded in, or, for a save with one, as it loads | Professor Oak tells, gently and once, of the 1997 TV episode Porygon is known for, never shown again, and that it wasn't Porygon's fault (`lore:porygon-episode`), in Cozy mode too. Its Pokédex entry says 📺 the episode was never shown again | `keepCaught`, `applyMode` |
| A day at Vermilion Harbor, the journey's or a trip's, once Lt. Surge is beaten | The truck by the S.S. Anne's pier stands under the scene, with 🔍 Look under the truck: the first look finds a rusty bolt; 1500 answered turns on it stands there again, something pink glimmering under it, and the look finds Mew, the look's words a toast (`truck`: when it was first looked under, the answered turns then, and when Mew was found). Cozy mode sets it aside | a button press |
| Once a month, the month's 25th to 44th answered turn | The postman drops a letter somewhere along the journey, the Journal telling where; two days later your mon finds it, and the Journal keeps what it says (`lostLetter`). Cozy mode sets it aside | `turn.complete` |
| January 21 or 22, Grandparents' Day | An elderly couple, Ruth and Walter, drop by over the scene and ask you to take their Pokémon, an absolute sweetheart, they say: a Machoke at Lv. 30 comes out and joins your box, or a Rare Candy if you have one already. Once a year (`grandparents`). Cozy mode sets it aside. With debug on, `/pokemon grandparents` plays it now | `turn.complete` |
| A year from the first mon you met | Your journey's anniversary, once a year and by one session, the day kept under `journeyStart` (the earliest day you met a mon, written once): a buddy brings a cake, Professor Oak looks back at all of it (answered turns, kinds caught, badges, times in the Hall of Fame, legends caught, the Trainer level), the Journal notes it, and three Rare Candies go in the Bag, Cozy mode leaving them out. With debug on, `/pokemon anniversary journey` shows it | the daily anniversary check |
| The session's context fills up | Past 60% it yawns now and then, eyes shut and a wavy line in its bubble, past 80% it walks and rests at half pace, and past 95% it dozes whenever Claude isn't working, saying once that /compact would refresh it. It's only how it looks: meters, sleep, and XP go on as ever. The context emptying, by a compact or a /clear, wakes it with a hop, refreshed (after a compact, once the next turn ends and the new size shows), and well rested it earns half again the XP for its next answered turns, 5, 10, or 15 as it was past 60%, 80%, or 95%, a 💤 with the turns left under its level, as a Lucky Egg's 🥚 and a Soothe Bell's 🔔 show theirs (those two paused in Cozy mode), each with a green ↑ by it to say it's a boost. The mon's card and `/pokemon stats` say how tired it is and how full the context is, like "Sleepy, context 77% full" (the card to the nearest 10%, like "~80%", so the desktop draws it again only now and then) | `$.session.usage()` every 5 s |
| Two friendly buddies are out together | With both at a friendship of 150 or more, every 20 answered turns they spend together while no Egg is carried, the Day Care pair finds an Egg: the first of one of their families, shiny 1 time in 32, or 4 in 32 when one of them came in a trade from another trainer (the Masuda method; your own code doesn't count). A legendary never breeds. `/pokemon stats` says when the pair is getting along | `turn.complete`, the shared `daycareTurns` store key |
| 40 turns are answered with no Egg carried | The mon finds an Egg, a gen 1 base form or a gen 2 baby you haven't caught (any once you've caught them all, never a legendary), shiny 1 time in 64. The babies, Pichu, Cleffa, Igglybuff, Togepi, Smoochum, Elekid, Magby, and Tyrogue, are uncommon entries of their own, drawn like Onix or Jynx here, in Professor Oak's gift, in his incubator, and in a Mystery box, but only once Johto has opened (you set off, or in Cozy mode Johto opens there; `eggsFor` in hooks/egg.js), so no Egg tells of it before, and an Egg of Pikachu hatches a Pikachu; Professor Elm's Togepi Egg still comes after the Hall of Fame, and a baby you have at the Day Care still finds an Egg of its own kind. A save's first baby is the first caught at all, so a save with babies caught before hears nothing of it. Professor Elm tells of them once as you set off, or as the save of a trainer who set off before loads or Cozy mode ends (lore `johto-babies`); from then on, out of Cozy mode, the Pokédex entry of a Kanto kind with a baby says 🥚 Its baby Pichu hatches from Eggs (hooks/dexinfo.js `babyLine`); and a save's first baby hatched says so in its Journal line, Elm calling of it (`first-baby`). An uncommon or rare Egg given while one is carried, Professor Oak's uncommon one as Eggs open at Trainer Lv. 4 or a present's, waits in line and starts as soon as the one carried hatches, rare ones first, then the oldest; the mon's own Egg and the Day Care's come only while none is carried, and never wait. It lies left of the mon's home and hatches after 300, 500, or 800 steps for a common, uncommon, or rare mon, a step for each tool call of yours that works. What's inside stays a secret until it hatches, so no step counts are ever shown. On the desktop it gets a row of its own under the buddies when the pane has room, with a bar and words on how close it is. The Egg is drawn big there: it sways, more often near the end, a crack runs down its shell a pixel at a time with its steps, it glows from inside close to hatching, and it hops with sparkles for each step, and a burst of shell and light as it hatches, after which the new mon shows in the row a moment. Without the room, or in the terminal, it lies in the scene beside the mon; on the desktop's band it stands small at the band's left end, and the mon just hatched stands there a moment after, its name under it. Either way the mon joins your box as a catch would, and `/pokemon stats` and the mon's card say how close the Egg is; how many more wait in line the Bag tells, its tab and `/pokemon bag`, the next starting as soon as the one carried hatches | `turn.complete`, `tool.call` (main agent only), the shared `egg` and `eggsWaiting` store keys |
| A command fails | A third of the time, at most every 10 minutes, a wild Bug-type mon crawls out of it. While it stands in battle, each tool call that works hits it like a move, and each command that fails again heals it. Worn out, it's yours to catch | `tool.call` (Bash, main agent only) |
| Claude works during a battle | Banks a move per tool call and answered turn, and fires one at the foe every 6 to 8 s | `tool.call` (any agent), `turn.complete` |
| You're idle | Strolls to random spots, resting 3 to 8 s between walks. With wandering off, it walks home and bobs. Every 1 to 2 minutes it stands idle, it plays a 3-second flourish of one of its types: embers, rising bubbles, a drifting leaf, crackles, a Ghost fading to half, a shimmer ring, snowflakes, a popping bubble, a dust puff, a feather, buzzing dots, an aura, a heart or a note, or a quick punch-shake; never while it walks, eats, fights, sleeps, or evolves, nor with a buddy, a friend's partner, or your trainer over; Cozy mode and focus keep them | |
| A mighty mon walks | The last of a family of three (two forms before it, an Egg's baby leading into its family counted too, so Raichu, Clefable, and Wigglytuff count) from Lv. 50 (MIGHTY_LEVEL), or a legend at any level, leaves a speck of its types, by turns, just past the edge of its walking body it walks away from, a step of a column a speck, a jump (a move landing, a mon sent home or to the Pokémon Center, a new size) none, a pixel to three over the ground (hooks/trail.js, stepTrail), another mon put in its place starting afresh: each lasts TRAIL_TICKS (1.5 s), bright then dimmer, thinning out pixel by pixel over its last quarter, a type's specks rising (Fire, Ice, Poison, Flying, Psychic, Ghost), flickering three ticks on and three off (Electric, Dragon), or lying where they fell (the rest), a speck a tick at most, so 30 at once at most. The mon on show's (`trail`) and each buddy's are stepped every tick (stepTrails) and drawn behind them, behind what lies on the ground and the balls, in front of the scenery, on a shrunk band as blocks the shrink keeps, still behind the mon, the near-white ones (Normal, Flying, Ice, Electric) darker on a light theme, each turned as it's drawn, so one backing up for a move leaves its speck past the edge it backs from, and a buddy's fading in its row once it's gone over to your mon; a mon of the Ranch's in stepRanch, on the meadow at its feet and on the Ranch's band row just past its mon's edge there, a meadow drawn at a new size starting them afresh. Cozy mode alike | — |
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

- The meters drain at a quarter speed while Claude Code is closed.
- Only the mons on show drain, so the others in your box keep their meters until you pick them again.
- Each open session shows its own mon, but level, meters, nickname, and sleep belong to the mon, so sessions showing the same one share them.
- Asleep with `/pokemon sleep`, food drains at half speed and happiness at a quarter.
- A new mon starts at 80%.
- The meters scale the XP a turn earns, from half when both are empty to one and a half when both are full.
- `/pokemon needs` turns them off, and XP then ignores them.

</details>

<details>
<summary>Your party and subagents</summary>

- Each subagent Claude starts drops a Poké Ball on the left of the strip, from 1.4.5 drawn in the colors of the ball the mon out of it keeps.
- The first one a party mon comes out for, in any mode, Professor Oak says how it goes once (`party-ball` under `loreTold`): its ball drops in, the mon steps out once the pane has room and waits in it on a narrow one, and the Party tab or `/pokemon party` picks who comes.
- If your box holds other mons than the one on show, the subagent gets the next one free, highest level first, in the variant and nickname it was saved with.
- `/pokemon party add <mon>` and `/pokemon party remove <mon>` pick the party yourself, and then mons come out in their order, which `/pokemon party up <mon>` and `party down <mon>` change; `party auto` lets the box's best come out again, and `party picked` keeps the party as it stands to pick from.
- Buddies show and play in the Pokémon pane alone, the desktop's tab or the terminal's `/pokemon pane`, each in a row under the scene; the band above the prompt shows the mon on show by itself, and while it does, `/pokemon buddy <mon>` and the list of buddies say they're out in the Pokémon pane.
- As the scene moves between the pane and the band, a buddy's visit under way or still to set off, two together's too, ends as one cut short, nothing paid or told, a berry it carried falling from the sky; a foe in a buddy's row walks off, a toast saying why; and a friend's partner whose spot the new strip no longer reaches goes.
- A buddy is one of the party's five, walking beside the mon on show rather than working: `/pokemon buddy <mon>` brings it into the party, added to the picks when you pick them, or, a party you pick being full, says so;
  - a party picking itself makes room by its last, and a mon at work for a subagent becomes a buddy once it's done, and one taken out of the party goes back in its ball, one of the Psychic type teleporting out of its row in a sinking ring of light.
- A buddy keeps the mon on show company, Cozy mode too: after about 10 minutes, give or take 3, of the mon free and awake, a buddy small enough for the mon's strip walks off its row to the left, into the strip as a friend's partner visits, to a spot left of the mon, which goes home for it;
  - hearts rise over both as it gets there, they kick a ball to each other for 10 seconds, each hopping as it kicks, and it walks back out and comes out of its ball in its own row, 5 happiness each.
- The game is drawn at random among ball, the games of the buddy's and the mon's types, and those their two types make together, a game of their types coming up three times as often as ball or a bond's: a ball floating between them for Psychic, hide-and-seek for Ghost, the buddy hiding and popping up nearer every other time, the mon starting with a "!", splashed drops for Water, a spark at each high five for Electric.

- Two types together play their own game, one type each: steam for Fire and Water, a little storm for Electric and Water, a flower for Grass and Water, smoke rings drifting over a campfire for Fire and Grass, a ball and a spoon floating and swapping places between them in a faint glow for Ghost and Psychic, and a kite flying high over their heads, tugged up on its line, sparks running up it, for Electric and Flying, the band growing for it, or ball in a pane too short;
  - a slide of ice along the ground past them both, the whole strip, the two sliding on it in turn, out to the strip's end behind it, back across to a couple of columns short of the other, and walking back, the mon drawn standing as it glides, for Ice and Water;
  - a tower of six stones at most, grey and brown in turn, each darker underneath, stacked between them a stone a turn for Rock and Ground, the Rock one's first, that topples at its fourth, fifth, or sixth stone to a side picked at random, the stones lying along the ground that way a column apart, and the one who didn't place that stone hopping as the winner;
  - a flower with a butterfly circling it and landing at each turn for Bug and Grass;
  - and a play fight for Fighting and Normal, the buddy tumbling into the mon in a cloud of dust, stars popping round it, no hits taken.
- The rest play ball, headed over them when they stand too close to kick it.

- With two buddies out and free to come, and room left of the mon for both their bodies, one play in 4 is a game of three instead: both walk off their rows, set off once both are ready, and walk in one right behind the other, the nearer one first, to two spots left of the mon, and play one picked at random: tag: one is "it" and chases another, who runs away from it, or back past it when there's no room behind, both stopping clear of the third, the two running drawn in front of it;
  - the mon plays too, standing still while it doesn't run;
  - a star shows where one is tagged, and the one tagged is "it" next, so each is "it" once;
  - a ring dance, the three hopping in turn left to right and turning about, a note rising over each, or beside its head with no room over them;
  - or a ball with a red top passed round a triangle, kicked up from the far buddy to the near one, headed on by it to the mon, and lobbed back over its head to the far one.
- Each of the three gets 5 happiness, each buddy's bond with the mon grows by one, and the journal tells of it once a day for each game, the buddies first.
- A friend's partner dropping by while they're still on their way calls it off; once they're over, a foe, either buddy put away, or either one's row lost from the pane ends it for both, nothing paid, as it ends a visit of one.

- One play in 4 is a friendly spar instead, lunges and sparks, each earning a hundredth of a level; and once a day, the Bag open, the buddy brings a berry or a Potion for the Bag.
- The buddy comes over too, Claude working or not, to cheer when the mon grows a level, a catch is made, or a badge won, watching an evolution to its end;
  - to keep the mon company, a heart in its bubble, as a run of failed calls begins or after a faint, as long as it lasts, 30 s at most;
  - and to greet you as a session starts or 30 minutes after the last turn ended;
  - and, with auto feed on, to bring a hungry mon its berry in place of one tossed, held up over its head as it walks in, or in front of its body with no room over their heads, and put down in front of the mon about half a second after it gets there, the mon going home for it and then eating it;
  - a visit cut short lets the berry fall from the sky instead, a buddy still on its way, out of sight as the pane is left, staying in its row with no berry to bring, so the feed is never lost.
- Each kind of visit is noted in the journal once a day, in every session, under Growth, and a gift as an item found.
- A buddy set to come over while your trainer is on the mon's strip waits at its row's end till your trainer has walked out.
- A visit takes one buddy at a time, or two for a game of three, out of its ball, awake, not fainted or healing, with room for its body left of the mon's, and ends early, nothing paid for it, when a foe comes, or when the buddy is put away or reset.
- Cozy mode leaves spars and gifts out.
- With debug, `/pokemon play [kind|game]` calls one now, and `play tag`, `circle`, or `triangle` two;
  - with a buddy out, the mon eats a berry counted as a feed from its edges in, half, and the middle half drops into each buddy's row out, awake, and with no berry of its own, which walks over and eats it, the half split among them: half the berry's food and happiness for one buddy, a quarter each for two;
  - not counted as a feed of its own;
  - a mon already full, which would just nibble it, nibbles half and drops the rest all the same;
  - asleep with the mon, it walks home under it before it naps;
  - and while the mon fights a foe in its own strip, each buddy out and awake hops to cheer it on, named in the foe's toast, and lends a Helping Hand: 10% more to each of the mon's hits.
- On the desktop the 👥 Party tab, a button along the pane's top, shows the mon on show and the party, its buddies ☆ among it.
  - Each with its picture, level, HP bar, and what it's up to: free, working with the tool its subagent runs or its thinking (the line drawn again as the tool changes while the tab is open), a ☆ buddy beside the mon on show, fainted, at the Pokémon Center, and the agent types it comes out for.
  - Its buttons show a mon, heal it with the Bag's Potion, Super Potion, or Revive, and send the mon on show to the Center.
  - The small ▲ ▼ ✕ in front of a pick, apart from its buttons, order it and take it out; the buttons also add the box's best, choose Auto or Picked, make a mon of Lv. 30 or more a ☆ Buddy or put one away, take a fainted one to the 🏥 Center, and tie a mon to an agent type from those met so far.
- Each mon there tells how far it is from evolving (levels to go, friendship as X/220, or the stone, the Link Cable, or the Link Cable and the item a trade has it hold, and whether the Bag holds them), and its ⚔ opens its moves, the next TM its tool calls bring, and a button for each TM in the Bag it doesn't know yet.
- On the Indigo Plateau it says whether the team is ready.
- The Box marks a pick ⚑, and a mon's card there has a Party button.
- Cozy mode sets the Party tab aside.
- `/pokemon party assign <agent> <mon>` ties a mon to an agent type, matched by the Agent tool's `subagent_type` without minding case, so an `explore` subagent always comes out as the same mon and the others never do.
- Once the ball lands it opens in a flash, and the mon hops out of it to work beside yours while the subagent runs, one mon at a time when several balls land together.
- It strolls about on its own, rests 3 to 8 s between walks, and shares the room with the other party mons, stepping aside when a neighbor's bubble needs it.
- Its bubble shows its own subagent's thinking dots and tools, a sweat drop shows when one of that subagent's calls fails, it hops along whenever your mon hops, jumps when a wild mon walks in behind it, and hops when the subagent finishes.
- Then it turns red, goes back into its ball in a flash, and the ball pops.
- `/pokemon party` lists the party and the subagent each one works for.
- When its subagent finishes, the party mon earns XP as an answered turn of its own that long would, `10 + 2 × level`, growing with the turn's length up to double at two minutes, and grows a level as it reaches one.

- Party mons stand as tall as your mon and never shrink to fit.
- While one is out, the strip grows to the whole band, the same way it grows for a wild mon, and the party gets the room left of your mon's own 40 columns.
- As many come out as fit there side by side, each mon's width plus a gap, so an 80 column band fits one or two and a 160 column one up to five.
- The rest keep their balls closed and wobbling, with `+n` past six as before, and step out when room frees up.
- A wild mon gets its room first, so a party mon it crowds out goes back into its ball until the foe leaves.
- The strip shrinks back once the last party mon's ball pops.
- `/pokemon pane` follows the same rule in the pane's width.

</details>

<details>
<summary>Fainting, running away, and nuzlocke</summary>

- A mon left with both meters empty for 3 hours of open session time faints, 2 hours on the Indigo League difficulty.
- Time with Claude Code closed or the laptop asleep never counts, and each session gives the mon 10 minutes from when it first shows it before the clock runs, so a mon you come back to after a weekend is hungry but still yours to feed.
- Feeding or petting it before then stops the clock.

- A fainted mon lies still with X eyes in faded colors while dizzy stars circle over its head.
- It doesn't move, earn XP, sleep, or evolve, wild mons stay away, and a foe on stage flees.
- `/pokemon revive` takes it to a Pokémon Center, as on the desktop does the 🏥 Center button where Catch and Attack stand out of a battle, for the mon on show, but for one Nuzlocke keeps down, nor while a wild mon at a buddy's row has the buttons under it (hooks/play/buttons.js `battleButtons`): it turns red and goes into its ball, and the band shows Nurse Joy, as she looks in FireRed and LeafGreen, behind her counter with the ball in the healing machine, flashing to its jingle.
- After a minute of open time, 10 minutes on the Indigo League difficulty, she bows, and the mon bursts back out of its ball at 50% food and 30% happiness. A stay set to end later than the longest of these, as a clock put back leaves one, is over at once.
- You can switch to another mon meanwhile, and the fainted one stays fainted in your box.
- In Cozy mode no mon faints, and one that fainted in another mode goes to a Pokémon Center on its own, unless nuzlocke is on, which keeps it as it is for the other modes.

- Left fainted for 24 hours of open session time, it runs away.
- Its record stays in your box, marked "ran away", with its level, XP, and nickname, and the band shows your highest level mon instead, or a line saying it ran away.
- The first wild encounter at least 30 minutes later is that mon, at its own level and variant, and after that it's one encounter in four until you catch it.
- It's a tier tougher and breaks out of the ball more often, even worn out.
- Catching it brings it back with 50% food and 30% happiness.
- With no mon in your box left standing, as a save whose only mon ran away, no wild mon comes for it to come back as, so the one gone longest walks back on its own 30 minutes after it left, with 50% food and 30% happiness, and goes on show.
- A box whose mons all fainted for good under nuzlocke gets a new partner from Professor Oak in Trainer mode (Free mode shows any mon as a guest): the welcome's starters, with no way back to its other steps, chosen as a new save's is, its tutorial not started again (`S.partnerAgain`).

- `/pokemon nuzlocke` makes fainting final.
- A mon that faints is lost: its level, XP, and meters are gone, it leaves your box, and the Pokédex marks its species with †.
- `/pokemon dex` lists the mons you lost with their level and the date.
- The species can only be raised again by catching a new one in the wild, which joins at the level it was met at.
- A mon fainted already when you turn nuzlocke on is lost at the next check, unless it's being healed.
- Turning nuzlocke off brings no one back.

| State | Starts after | Ends with |
| --- | --- | --- |
| Fainted | 3 h of open time at empty meters (2 h on Indigo League), past a session's first 10 min | `/pokemon revive`, 1 min (10 min on Indigo League) |
| Ran away | 24 h of open time fainted | Catching it in the wild, first encounter 30 min on, then one in four |
| Lost (nuzlocke) | The moment it would faint | Catching a new one, at the level it was met at |

</details>

<details>
<summary>Levels and evolution</summary>

- Each answered turn of the main agent earns `10 + 2 × level` XP, growing with the turn's length up to double for turns of two minutes or more, and scaled by the meters.
- Levels follow the games' medium fast curve, where level L takes L³ XP.
- A new mon starts at 5, or at the level it evolves at, so Charmeleon starts at 16; a caught mon starts at the level it was met at.
- With 30 s turns and full meters, 5 to 16 takes about 66 turns.

- When the mon reaches its evolution level from Red and Blue, it's ready to evolve, and does when you run `/pokemon evolve` or press the ✨ button under its meters.
- It glows, flickers between its two shapes, and flashes into its new form.
- `/pokemon stop` cancels, and the next level-up tries again.
- Level, XP, and meters carry over.
- With `/pokemon autoevolve` on, it evolves on its own once idle as it reaches the level.

The 23 mons that evolve with a stone or a trade, like Pikachu, Eevee, and Kadabra, use
`/pokemon evolve`. Eevee needs a pick, like `/pokemon evolve jolteon`.

</details>

<details>
<summary>Attacks</summary>

- A move takes over the mon's body.
- For a move aimed ahead, the mon turns toward the roomier side, backs up to the far edge, and then winds up, lunges, or leaps as the effect plays across the strip.
- A move on itself, like Harden or Recover, plays in place, and the mon braces, shrinks, glows, or falls asleep.
- Teleport moves it to a random spot, Dig tunnels it forward, Transform borrows another mon's sprite, and Splash does nothing at all.

- `hooks/moves.js` holds two tables.
- `MOVE_FX` maps each move to an effect, with an optional `color`, a `power` of 1 or 2, and a `text` line.
- `MOVES` lists each mon's moves.
- An entry can be `{ name, from: 'top' }` to launch from the top of the sprite, like Vine Whip from Bulbasaur's bulb, or `{ name, from: 'body' }` to pour from the whole body, like Koffing's Smog.
- An unknown effect plays `impact`.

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

- About every 20 to 40 minutes of work, a wild mon walks in from the left.
- Open sessions share one timer, so running several brings no more, and the first one comes about 5 minutes into your work;
  - till your first wild catch, about a minute in, so the first longer turn brings it, and plain: one of the place's own, never a legend, an event's, or a moment's mon, nor a Ditto in disguise, though the story due at today's place still meets you, and one of yours that ran away still comes back.
- Once it's caught, the next comes at the usual pace, and the moments' mons held back till then wait as long, so none walks in over the catch's Lv. 2.
- Base forms turn up most.
- Evolved mons, fossils, and the likes of Lapras and Snorlax are rarer, the five legendaries rarest, and 1 in 128 is shiny.
- A middle form, like Ivysaur or Kadabra, comes wild only once you have caught its first form, and Mr. Mime, Jynx, Lickitung, Hitmonlee, and Hitmonchan never do: they are given or traded.
- Unown comes wild only at the Ruins of Alph, a day there or a trip (anywhere in Johto's wild in Cozy mode, which sets the routes aside), and Hitmontop only of a Tyrogue: at Lv. 20 one Tyrogue in three, of balanced strength by the moment it was met, becomes Hitmontop, the rest Hitmonlee by day and Hitmonchan by night, so every one of Johto's 100 can be caught.
- Unown's letters (hooks/unown.js, hooks/unown-art.js, hooks/play/unown.js): each wild Unown comes as one letter, picked by its seed from those the Ruins of Alph's panels have opened, as in Gold and Silver: catching Kabuto opens A to K, Omastar L to R (an Omanyte raised to it, one step further), Aerodactyl S to W, and Ho-Oh X to Z, and before any of them an Unown is an A. A wild one is drawn by its letter's own unlisted name (`unown_q`), with its eye, so it shows its letter whichever one your Unown shows. Each letter caught first goes in the Unown Report (`unown`: `caught`, the time of each letter's first catch, `shown`, `fullAt`, and `shiny`, the time each letter was first caught shiny, marked ✨ in the Report and shown in its shiny colors), a new one told in place of the Box knowing Unown; the first is the one shown, and Professor Elm tells of the Report and the panels once, as a riddle: three ancient Pokémon and a rainbow bird carved on them, with a nudge as far as you've come (the rocks; the fossils and the Cinnabar Lab once you hold one or have an ancient mon; three panels awake). A panel's mon caught once the hunt began is told with a toast, the panel woken. Under the Report each panel is a clue till its mon is caught (texts.js `panelWords`): the mon carved on it, plainer with its fossil in your Bag, another ancient mon caught, or Ho-Oh seen in your Pokédex, and once caught, the panel awake with its letters. The Report shows under Unown's entry in the Pokédex, every letter in a grid, those caught in their colors and the rest in shadow, with the panels under it; a click on a letter caught, or `/pokemon unown <letter>`, puts it on your Unown, its sprite swapped and the pictures drawn from the old one forgotten, and `/pokemon dex unown` lists the Report. All 26 bring Professor Elm's word and a Journal line, a Master Ball, 50 Trainer XP as becoming Champion does, a ✓ on the Report's row of the Trainer Card, and the Report in a gold frame on the wall under your room's shelf. With them in, ! and ? join the Report (`SIGNS`), 28 cells seven a row in place of 26 nine a row, its counts out of 28, the ✓ staying from the 26 on; one Unown met in 20 at the Ruins, or anywhere in Cozy mode, where Unown come with the rest, comes as one of them (`/pokemon wild unown !` too only then, while debug is on), and Elm's radio signal brings them (see below), the Master Ball, the XP and the frame staying the 26's. `/pokemon unown <letter>` takes `!` and `?` too. Cozy mode has the letters too; there, where Ho-Oh never comes, its panel wakes once every other letter is caught, told as any panel waking, its clue saying so till then (hooks/unown.js `panelOpen`). While debug is on, `/pokemon unown preview` shows a Report of a dozen letters in the Pokédex, `full` all 26 and the room's frame, `whole` all 28 with a shiny K and the postcard, for that session alone (`S.unownPreview`), nothing saved; `off` ends it.
- Professor Elm's line (hooks/alph.js, hooks/alph-art.js, hooks/play/alph.js), out of Cozy mode, once you're in Johto with an Unown letter caught, while the panels awake hold another to catch: as the week's first answered turn ends, Elm rings on the phone (hooks/play/calling.js, by day, as Kurt does: Ring ring! in the row under the scene, while the pane is in sight; a terminal hears it as a toast with how to read it, once a week) asking your help from the Ruins of Alph, in one of six ways, each saying so and that it takes two minutes at most, answered on the call with I'll help, which opens his tab, or Not this week, or taken on by reading it, with a name or without; a call let ring, or turned away while it rings, rings again the next day, and none rings again the day one was let ring (`rang`, the day it last rang; `told`, rung off the desktop, where it rings no more that week). The riddle is a name the Pokédex has seen that holds a letter still to catch of the panels open, 3 to 5 letters long while the Report holds under 9, 5 to 7 under 18, and 7 or more after, saved under `alphRiddle` (`week`, `mon`, `letter`, `ask`, `taken`, `rang`, `tries`, `missed`, the last wrong reading, `solved`, `closed`); three readings a week, in his tab's field or with `/pokemon unown read <name>`, a right one bringing a wild Unown of that letter, or of another still to catch once that one was caught since, a wrong one said back by Elm in his tab till the next, warning with one left that the Ruins fall silent, the third wrong one its answer, the Unown on the walls gone still and Elm telling the days the Ruins stay silent till Monday's riddle, and his tab his thanks or the answer with 👋 Bye, Professor!, which closes them (`closed`). One is taken on at a time: taking on the riddle or the puzzle lets go of the other of the week taken on before, as Not this week does, its thanks closed. From Thursday to Sunday, on the desktop, he rings the same way, five minutes at most, once the riddle's call is answered and while the Ruins aren't silent for the week, of a panel with a letter still to catch as a 3 by 3 sliding puzzle of its mon, the picture whole beside its tiles as wide as their grid where the tab has room for both and at about half their size under them where it hasn't, shuffled by moves from whole so it can always be solved (`alphPuzzle`: `week`, `panel`, `ask`, `taken`, `rang`, `tiles`, `moves`, `solved`, `picked`, `closed`); taken on and slid whole, it notes a Journal line, and the letter picked of its panel comes as a wild Unown, his thanks in the tab till closed, and slid whole with every letter of its panel caught meanwhile, his thanks alone. The strange radio signal (`alphSignal`: `at`, the next due, `on`, when it began, `missed`, whether the last one was) begins once due while a turn runs, out of Focus mode and the past, one session claiming it, toasts, and shows a row with 📻 Tune in under the scene for 15 minutes; tuned in with its button or `/pokemon radio`, it brings a wild Unown of a letter still to catch, with all 26 in the ! and then the ?, and comes again a week on, give or take half a day, and missed, once more in one to two days, missed again a week on. With all 28 in, a signal due airs one time in four, by when it's due, else waits a week more (`silent`, the weeks so far), never more than six weeks running, one missed coming back as ever, its toast and row glittering, and tuned in it brings a shiny Unown of a letter not yet caught shiny, any once all are (`alphDue` marks it `✨` after its letter). His tab, `elm`, the Ruins of Alph (see below), opens as you take one on, his riddle and puzzle under the Ruins' own section, and its 🗿 Ruins button shows (!) while one waits in it. An Unown earned is saved under `alphDue` till it comes, at once if a scene in sight has room for its letter, else as soon as one has while a turn runs, one that leaves uncaught, however it leaves, or is still on the scene as its session ends, saved again first in line, at your mon or a buddy, brought by one session, the first with room, one of a letter caught meanwhile coming as another still to catch, marked `called`, staying as long as a rare one, and auto catch never leaves it be for a chain. His tab's presses and the radio's go one after another, so a double click earns one Unown. In Cozy mode `/pokemon unown read` and `/pokemon radio` say the line is set aside, and an Unown earned waits for Cozy to end. While debug is on, `/pokemon alph riddle|puzzle|signal` brings each now, in place of the week's own (the signal marked `debug`, the real one's schedule kept as it was, tuned in or gone by), the session it was tried in letting him call in Johto or not and by night too, the riddle and the puzzle with his call ringing, and says whether he rang, or what keeps him from it.
- The Ruins of Alph (hooks/ruins.js, hooks/ruins-art.js, hooks/play/ruinspane.js, hooks/play/ruinswords.js), Professor Elm's tab, `elm`, titled Ruins of Alph, open for good from your first Unown letter caught, out of Cozy mode, which sets them aside, their tab closing, through 🗿 Ruins in the pane's corner (placed as any corner button, framed in gold till the tab first shows on the desktop, `tab:ruins` in `optionsSeen`). Atop it a scene as big as the Lab's, smaller in a narrow pane: the sky with the hour and the weather, grass and paths, the Research Center with Elm at its door and its windows lit at night, the dig site, rubble, and four chambers carved with Kabuto, Omastar, Aerodactyl and Ho-Oh, each dark till its panel wakes and lit after, its door glowing at dusk and night, a gold mark in its niche once its word is read; up to 8 of the letters you caught float over the grass, each drawn whole, bobbing, or now and then spell a word in the sky (see the notebook below), another 8 every 10 minutes once there are more. It moves on a frame every 2 seconds while the tab is open on the desktop, the picture alone drawn again and only once it changed, a frame not drawn yet holding the next back, the save read again only as the tab draws for another reason, as the Lab's. Under it, in its own section, how far the Ruins are read (letters, chambers awake, words read), a button for each chamber in its frame, the one picked in a gold one, and the chamber picked, by its button or by a click on its door in the scene, again to hide it: its wall with its word carved in Unown, the letters you caught lit, the word as read so far, and sealed (its panel wakes with its mon caught), filling, or read. Below them, and below Elm's riddle and puzzle while one waits, lies the Unown Report, folded under its head till clicked open, for that session, as it shows in the Pokédex, a click on a letter caught putting it on your Unown, the panels' clues read only while it's open. Its folds open one at a time (hooks/play/ruinsfolds.js), as every tab's do from 1.3.1: the Report, the diggers' and the readers' registers, the ornaments, the mosaic, and the notebook's dictionary. The words are ESCAPE (Kabuto), WATER (Omastar), LIGHT (Aerodactyl) and HO-OH (Ho-Oh); a word reads itself once its chamber is awake and every letter of it is caught, looked at once a minute (a letter or a chamber's mon caught, a save loaded, another session's catch), claimed for good under its own key (`alphWordClaim:<word>`, when) by the one session that gives its niche, saved under `alphWords` (each word and when; a word claimed but missing there, as two sessions' writes crossed, saved again as claimed, nothing given), with a Journal line, and a toast of its own while its find is owed, and its niche gives once: ESCAPE an Old Amber, WATER a Water Stone, LIGHT a Sun Stone, as items found (owed till the Bag opens), and HO-OH three Rare Candy and a stone tablet carved with Ho-Oh on your room's wall under the shelf, beside the Report's frame, its section telling when it was read. In a terminal the tab says the same in words. All of it is extra: wild Unown, Elm's riddle and puzzle, and the radio bring every letter without it.
- The inner chamber at the Ruins of Alph (hooks/ruins.js `innerState`, hooks/ruins-art.js, hooks/play/ruinspane.js): its entrance lies in the grass between the paths, a stone frame sealed by a slab with Unown's eye carved in it till all 26 letters are in, then open, the slab laid aside and steps going down into the dark, glowing up them at night, and once ! and ? are in too, gold at their foot; two of the floating letters' places moved up into the sky to leave it clear. A click on it, or the Inner chamber button once it's open (on a row of its own under the four, framed in its own color between ✨ 🏆 and 🏆 ✨, the reward it is), shows its section: sealed, a line on the slab that won't budge; open, its wall, two niches over a stone sealed with Unown's eye, the ! and the ? each lit in its niche once caught, and with both in, the stone gone and the relief behind it, a southern land between two seas, Groudon on the land with its volcano, Kyogre rising from the sea, Rayquaza above them, each carved in its own color from gen 3's sprites, the frame gold. The 26th letter, out of Cozy mode, adds a Journal line and a toast of the slab sliding aside, once (`innerChamberTold`, kept when a backup is put back), told as the save loads or Cozy ends if the 26 came before; both signs bring a Journal line and Professor Elm's call, once (`hoenn` in `loreTold`, told as Cozy ends if the Report was made whole in it), of Professor Birch's letter from Hoenn and a postcard pinned up over your room's shelf, its section telling who sent it. In a terminal the Ruins' words add the inner chamber's niches once it's open. Cozy mode keeps it all aside, ! and ? coming only wild there.
- The dig site at the Ruins of Alph (hooks/ruinsdig.js, hooks/play/ruinsdig.js), open with the Ruins, while the Bag is open: as each answered turn ends, its work's time digs on (`alphDig`: `worked`, the work since the last find, `helper`, the mon picked, `finds`, the last 20, each `item`, `ornament` or `letter` with `at`, `found`, all it ever found, at least the finds kept, so a dig saved before it was counted starts from those, `auto`, whether the helpers take turns by themselves, true unless set false, `helpers`, each helper's `dug`, its work dug since it last rested, `at`, when it last dug, and `total`, all the work it ever dug, and `mosaic`, the pieces of the ancient floor's mosaic uncovered, each `piece` with `at`, in the order they came), one session of those ending turns at once claiming it (`alphDigClaim`) with the dig still as read, and every 20 hours of work, about three days of it, something turns up, saved as found before it's given; a turn finds one thing at most, the work past it carried on to the next. A Ground or Rock mon of your Box out of your party, off the show here and, while another session is open, in the one that picked last (`mon`), not kept on the Ranch, neither given to an agent type nor out working for a subagent, neither fainted nor healing, and neither asked for nor away at Professor Oak's Lab, can help, each of the 34 Ground or Rock kinds of gens 1 and 2 with gifts of its own out of 5 (`DIGGERS`): power, the dig going 1.25 + 0.15 × power times as fast; stamina, digging 4 + 2 × stamina hours of your work before it tires, a turn past its strength going on at your own pace and only the hours it dug counting; rest, resting 36 − 6 × rest hours from its last dig; and a knack, stones (Everstones with them, from 1.4.5), fossils (Old Amber with them), ornaments, or Rare Candy, which weighs twice in the find it turns up. Its `total` raises its rank, Novice, Digger from 20 hours and Archaeologist from 60, a Digger a tenth faster than a Novice and an Archaeologist a fifth, a rank reached told in the journal; one picked by hand that can't dig now (in the party, on show, asked for or away at the Lab, kept on the Ranch, or down) stays picked and helps again once it can, the tab saying so, one picked by hand that left your Box for good (released, traded, lost) has the helpers take turns again, as at every job; a button for a mon that can't help any more, or `manual` with none that may, changes nothing; one evolved digs on as what it became, its hours and its pick with it, unless its new kind already dug more on its own, and the one digging stays off the Ranch and Professor Oak's specimens. A helper spent rests out its rest from its last dig, and its rest gone by without digging brings back its strength whole, as does a last dig ahead of the clock, set wrong once; with `auto`, at a turn's start and end, with no helper, one gone, or one resting, the rested one that digs fastest steps in, then the one with the most strength left, the one resting staying while none is rested; without it the dig goes at its own pace till the helper picked is rested. None of this shows in numbers: the tab tells only who digs, with a short bar of its strength, and who rests. What it finds is rolled from the time it's found, by weight out of 95: an evolution stone 6 (each of the six 1; 51 before 1.4.5), Rare Candy 18, a Helix or a Dome Fossil 6 each, an ancient ornament 14 while one of the eight is missing, Old Amber 3, an Everstone 20, a Revive 20, and a letter stone 2 while the panels awake hold a letter still to catch and not already on its way; one that can't come is weighed in among the rest. The pit goes down through four layers (`LAYERS`) as finds come up, the layer dug the one `found` reached: sand from the start, stones and Rare Candy weighing 1.5 times and ornaments half; clay from 3 found, the weights as they are; bedrock from 9, the fossils and Old Amber twice; and the ancient floor from 19, ornaments, letter stones, and Old Amber twice, each on top of a helper's knack; a layer reached is told in the journal with what it turns up more often, no toast. Each find dug on the ancient floor, the find that reaches it not yet, uncovers a piece of its mosaic too (`MOSAIC_PIECES`, 12, six across and two down, 7 by 5 pixels each, of an Unown eye between waves with a sun at each end and a gold band above and below), picked at random by the time it's found among those still hidden, so every pit fills in an order of its own; once all 12 are in, none comes, and nothing tells a piece but the notebook. An evolution stone, an Everstone, a Revive, Rare Candy, and the fossils go in the Bag with no word; Old Amber is found with its toast and Journal line as any item; an ornament (a clay pot, a stone tablet, a bronze bell, a stone mask, a jade Kabuto, a clay bowl, a golden Unown idol, a golden feather; `alphOrnaments`, each and when) is told with a toast and a Journal line and stands in a glass case on your room's right wall by the wardrobe, two a shelf, its section listing each and when; and a letter stone calls a wild Unown of a letter still to catch, as Elm's line does, with a toast and a Journal line. It never ends; once every ornament is had, none comes. Under the chamber's wall in the Ruins tab, the dig's section: how far to the next find as a bar, full while the work carried past a find is more than the way to the next, how the helpers are picked with radio buttons (🔄 Take turns by themselves, ✋ Picked by hand, the one picked kept, away or not, else the next rested, else the first, which shows a radio button for each mon that may help, 😴 by one resting, and 🚫 No helper, `auto` false with no `helper`), the layer dug under how far, `🟫 Layer 2/4: Clay · next, Bedrock, after 3 more finds`, or the deepest, and dim under it what the layer turns up more often, the one digging with its strength as a bar of five, the one picked resting or away, every one resting, or what could help, the latest 5 finds; from the ancient floor reached, under the ornaments, the mosaic in a frame of its own, folded under its head, `▸ 🧩 Ancient mosaic n/12` (`ruinsMosaicOpen`, this session's), which unfolds into the mosaic big, 6 CSS pixels a pixel at most, the pieces uncovered in their colors and the rest in shadow, with a line under it, the frame gold with ✓ once it's whole, and `/pokemon dig` and the terminal tell its head too; from the first ornament found, under the dig, a gallery of them in a frame of its own, folded under its head, `▸ 🏺 Ancient ornaments n/8` (`ruinsOrnamentsOpen`, this session's), which unfolds into the eight, four a row, each found in its colors with its name and each still to find in shadow with a ?, the frame gold with ✓ once all are found; and under the Unown Report the diggers' register in a frame of its own, as the Report's, folded under its head, `▸ 📒 Diggers' register n/34`, with ✓ and a gold frame once every kind is in it, which unfolds (`ruinsDiggersOpen`, this session's) into radio buttons sorting it (`ruinsDiggersSort`, this session's, 📖 Pokédex at first: ⛏️ Power, 💪 Stamina, and 😴 Rest the most dots first, 🎯 Knack each knack's kinds together, and 🏅 Rank the most hours dug first, kinds alike in the Pokédex's order, a pick drawing the tab alone) and each kind of your Box that digs, in the order picked, the one digging in a frame of its own, its rank and ⛏️ digging, 😴 resting, or away from the dig, and its gifts as five dots each and its knack, then how many kinds are still to find; a pick draws the tab alone. With a helper the scene shows it at the dig site as a picture of its own between the back and the front, moving by itself in the desktop, an 8-second loop begun where the clock has it as the tab's data is read, the same picture kept through the scene's frames so they never start it over: 4 seconds of digging, dirt flying off to either side, then sinking into the ground, a mound running along under the pit and back, and up again with a hop. The pit in the scene is as deep as the layer dug: its rim lit, a band on its back wall for each layer dug through, three pixels each, the floor the layer's own, bedrock cracked and the ancient floor tiled with gold marks; a ladder goes down into it from the bedrock on, and a lantern stands on a post by it on the ancient floor, lit over the night's light, the mosaic's pieces uncovered laid on its floor. In a terminal the Ruins' words end with the dig's, and `/pokemon dig` tells it, `/pokemon dig <mon>` picks a helper by hand, `/pokemon dig none` digs alone, `/pokemon dig auto` has the helpers take turns, `/pokemon dig manual` keeps the one digging, picked by hand, and `/pokemon dig list [power|stamina|rest|knack|rank]` tells the register, sorted by the word after it, any other word naming those it sorts by. Who digs is settled again each second while the Ruins are open, from the dig as last read, the tab drawn again as it changes, so a helper kept on the Ranch, put in the party, or shown leaves the dig at once and comes on the Ranch, and every 10 seconds the dig is read again, so a helper another session picked or turned to is off the Ranch and the Lab here too.
- One fold open at a time in each tab, from 1.3.1 (hooks/play/folds.js `openOnly`, `flipFold`): a folded section opened shuts the others of its tab, as a tab with all of them open could draw past the 100,000 characters a drawing may hold. Each tab's folds are named by the module that draws it, the Pokédex's and the Gyms' in hooks/play/tabfolds.js, the Lab's sections and the incubator's registers in hooks/play/labpane.js, the garden's registers and herbarium in hooks/play/gardenpane.js, the Ruins' in hooks/play/ruinsfolds.js, your room's in hooks/play/roomfolds.js (setting it up and the couriers' register), the Ranch's in hooks/play/ranch.js, the Trainer Card's in hooks/play/cardpane.js, and Settings' sections in hooks/play/settings.js; those kept for every session (`dexTypesOpen`, `dexLegendsOpen`, `mapLegendOpen`, `tabsOpen`, `cardOpen`, `settingsFolded`, `ranchFolded`, `roomSetupOpen`) are read again before the others are shut, as another session may have changed them, and saved. A fold within another's section, as the backups within Save, shuts none. Folds opened before 1.3.1 stay so till one of their tab is opened, so no save is changed by the update. A button that leads to a section, as 📜 Notes or Professor Oak's word of the rematches, opens it alone. From 1.4.5 the Bag's 🗝 and 🧭 sections are open till folded, kept for every session under `tabsFolded`, and shut none, nor does another shut them.
- The jobs of the mons from your Box (hooks/jobs.js, hooks/play/jobs.js, hooks/play/jobroles.js, hooks/play/jobwork.js): what the dig, the garden's roles, the incubator's, the Ruins' readers, the couriers, Nurse Joy's helpers, the dojo's partners, the ice cream stand's servers, and Kurt's forge's helpers share, and a job's roles as its tab and its command show them (a turn's work counting an hour at most for them, as a question left open overnight would make it more, `LONGEST_TURN_MS`, the year's work time too), a job made by `jobOf` from its kinds with their gifts, its ranks, and how its pace, stamina, and rest come of the gifts, kept as `{ helper, auto, helpers }`, each helper's work since it last rested, when it last worked, and all it ever did (a last work up to 10 minutes ahead of now, as another session's clock runs, counts as now, so it still tires it; further ahead, as a clock set wrong, it is rested); who may help, the next to step in taking turns, a helper tiring and resting, the register, and the radio buttons' modes, the same for every job; the garden's, the incubator's, the readers', the couriers', Nurse Joy's helpers', the dojo's, the ice cream stand's, and the forge's work is saved by one session at a time under its claim, only by mons of your Box as saved, so one evolved in another session meanwhile works no more under its old name, a helper picked, their modes set, and their presses in a tab all through hooks/play/jobwork.js. A mon works one job at a time (`S.jobWorkers`, this session's): the one working at a job, or picked by hand for it and resting, is no helper at the others, nor taken to the Ranch or for Professor Oak's specimens, till it stops; a job shut, the Ruins, the garden, the incubator, the dojo, the ice cream stand, or Kurt's forge, holds none, nor a role with no work, as the incubator's while it has none for them.
- The readers at the Ruins of Alph (hooks/ruinswork.js, hooks/play/ruinswork.js), from 1.3.1, out of Cozy mode with the Ruins: a Psychic mon of your Box out of your party reads with you, a job as the dig's, one role, `psychic`, its 23 kinds the Psychic ones of gens 1 and 2 but Unown, each with its insight, focus, and rest out of 5 and a knack, 📻 signal, 🔤 riddle, 🧩 puzzle, or 🌌 sky, which weighs twice; it reads 1.25 + 0.15 × insight times as fast as you alone, tires after 4 + 2 × focus hours of your work, rests 36 − 6 × rest hours, and rises to Translator at 20 hours read and Ruin scholar at 60, each a little faster. Saved apart (`ruinsWork`: `roles.psychic`, the job's `{ helper, auto, helpers }`, and `riddle`, the week's riddle as read, `{ week, worked, places }`, the places in its name read, in turn), one session writing it at once (`ruinsWorkClaim`) with it still as read. The one reading makes Professor Elm's strange signal last 5 minutes longer a point of insight, twice that with the signal knack (saved with the signal as `ms`, its toasts saying how long), and one missed comes back in half the usual wait; once his riddle is taken on from his call, every 6 hours of its work at its pace it reads a letter of it still in shadow, at most half its insight rounded up a week, one more with the riddle knack and one more as a Ruin scholar, and never more than half the letters in shadow, so the name is never given away, the letters read picked in an order the week sets and kept, a letter caught since showing itself, lit and framed in his tab and shown in `/pokemon unown read`, each told in the Journal; on his puzzle the next tile on a shortest way back to whole is framed, two with the puzzle knack (hooks/alph.js `slidesAhead`); and the letters spell a word in the sky a tenth more often a point of insight, a fifth with the sky knack, a word seen staying to its period's end though the reader goes. Once one has read, the researchers' notebook has three theories more about them (hooks/ruinsnotes.js, `reader`). In the scene it floats on the grass between the path and the Ho-Oh chamber, rising and sinking in a purple aura over a ring with Unown's eye, the first two floating letters circling it, passing behind it on the far side, and the letter in their way floating in the sky instead, the reader stepping out while two rows of letters span the sky, a picture of its own with the digger, moving by SMIL (hooks/ruins-art.js `movingSvg`). The Ruins' tab has its section under the dig, its modes as radio buttons and its register folded under it (`ruins-reader-…`); `/pokemon reader` tells and picks it.
- The couriers in your room (hooks/courierwork.js, hooks/play/courierwork.js, hooks/courier-art.js), from 1.3.2, once the phone is open, as they bring what it does, and out of Cozy mode with your room: a Flying mon of your Box out of your party flies errands for you, a job as the readers', one role, `flying`, its 37 kinds the Flying ones of gens 1 and 2 but Gyarados, each with its speed, wings, and rest out of 5 and a knack, 📦 parcels, 🗺️ errands, 🌅 scouting, or ✉️ postcards, which weighs twice; it flies 1.25 + 0.15 × speed times as fast as you alone, tires after 4 + 2 × wings hours of your work, rests 36 − 6 × rest hours, and rises to Courier at 20 hours flown and Sky courier at 60, each a little faster. Saved apart (`courierWork`: `roles.flying`, the job's `{ helper, auto, helpers }`; `legs`, the work flown toward the next errand and postcard; `day`, today's `{ key, flown, parcel, mon, by, delivered }`; and `scout`, the day's `{ key, mon, by, came }`), one session writing it at once (`courierWorkClaim`) with it still as read. On the day's first turn with one flying it scouts today's place, picking a kind of it still to catch if any, no legend, told in the Journal, and that kind comes in place of one by chance 5% and 2% more a point of speed of the time that day while it is one of the place's at any time of day, as the courier leads it your way (a trip's), twice that with the scouting knack (hooks/play/spawning.js, after the mon of the day). Once it flew an hour that day it brings Mom's parcel without a call, as her first call would, claimed as hers is (`momParcelClaim`), a tenth a point of speed of the time, a fifth with the parcel knack, two picked and the rarer sent (hooks/play/calling.js `parcelFlown`); her call that day sends none. Every 4 hours flown, twice as fast with the errand knack, it runs a step of the running errand furthest from done, no trade, a tenth of its goal, a turn running no more steps than the running errands still take (hooks/errands.js `errandsHelped`, `errandStepsLeft`), each told in the Journal by the errand it stepped; every 12 hours, twice as fast with the postcard knack, it brings a postcard from one of the people met on errands, with a berry, a Potion, or now and then a Rare Candy; with nothing to bring, its leg waits just short of done. A courier of the top rank may be sent once a day to find a mon of today's place you name, no legend, by its button under the couriers' section or `/pokemon courier scout <mon>`: that mon is the next wild mon to come while it is one of the place's, at any time of day (after the story's ghost and a pick claimed already, before a mon a moment brings, your rival, and every other pick; at the Pokémon Tower without the Silph Scope its ghosts are never offered), staying as long as a rare one and spared by auto catch's chain. Its scout is marked come as the mon shows, by one session, told in the Journal, so one claimed that never shows still comes later, and one too big for the band waits for room while the others come, specials and the story's mons among them. A courier picked by hand that evolves into a kind that can't fly errands leaves the others to take turns; its day's scouting brings no more, and a mon it was sent to find still comes, led by what it became. A scouted mon picked just before midnight still comes after it. A day saved later than today, as a clock set back has it, is the day still: no second scouting, scout, or parcel. While debug's `/pokemon place` tries another place, none is scouted. With the phone still shut, `/pokemon courier` tells when it opens. A restore keeps the later day's scouting and scout (hooks/backups.js). In the room a perch stands by the bed's foot once a Flying mon is in your Box, the phone open and out of Cozy mode, a mailbox on its post, its flag up once one brought something that day, Mom's parcel only as she hadn't sent it; the one flying sits on it, flies out of the window, and comes back with a letter it posts, in a 24-second loop over the room's front (`above` in hooks/play/panes.js `roomLayers`). A click on the perch, the mailbox, or the one sitting there (hooks/courier-art.js `perchBoxes`) opens the perch's section: who flies from it, what the couriers do, and the mailbox's flag. The room's tab has its section above setting up your room, which stands in a frame of its own, its modes as radio buttons, its register folded under it (`room-courier-…`), and under that, titled Scouting for a mon, the scouting's line framed with a framed button for each mon; `/pokemon courier` tells and picks it.
- Nurse Joy's helpers at the Pokémon Center (hooks/centerwork.js, hooks/play/centerwork.js, hooks/joy.js), from 1.3.3, once the Party tab is open and out of Cozy mode: a healing mon of your Box out of your party helps Nurse Joy, a job as the couriers', one role, `normal`, its 11 kinds the healers of gens 1 and 2 (Clefairy, Clefable, Jigglypuff, Wigglytuff, Chansey, Cleffa, Igglybuff, Snubbull, Granbull, Miltank, Blissey), each with its care, patience, and rest out of 5 and a knack, 🏥 healing or 💤 helpers' rest; it helps at 1.2 + 0.1 × care times as fast, tires after 4 + 2 × patience hours of your work, rests 36 − 6 × rest hours, and rises to Center aide at 20 hours and Center healer at 60, each a little faster. Saved apart (`centerWork`: `roles.normal`, the job's `{ helper, auto, helpers }`), one session writing it at once (`centerWorkClaim`). While one helps, a mon taken to the Center (`/pokemon revive`, `/pokemon center`) stays its difficulty's time divided by the helper's pace, a quarter more with the healing knack, the reply telling the minutes, or less than a minute; and every other job's helpers rest as many times as fast as 1 and half its pace past one, all of it with the rest knack (hooks/jobs.js `easeRest`, set as the helpers settle, each session by its own one helping, and settled before the other jobs; the Center's own helpers rest as ever, `eased: false`). The ease is no one's to keep: as the Center's helper stops, tired, picked out, or with Cozy mode, every other helper's rest counts as long as ever again, so one rested only by the ease rests on till its full rest is up. `/pokemon party` tells them under the party too, once a mon of your Box could help or one is picked; the Party tab looks again at their work once a minute, as the room does the couriers'. In the band the helper stands behind Joy's counter, 16 columns longer, in the middle between the machine and her, behind both, while the lead's strip, right of the party mons, has the room (hooks/joy.js `centerSpan`, `centerStamps`' `helper`). The Party tab has its section under the party and buddies, titled Pokémon Center, its modes as radio buttons, its register folded under it (`party-joy-…`); `/pokemon joy` tells and picks it.
- The dojo's training partners (hooks/dojowork.js, hooks/play/dojowork.js, hooks/dojo-art.js), from 1.3.5, once the Gyms tab is open and out of Cozy mode: a Fighting mon of your Box out of your party spars by the gym, a job as Nurse Joy's helpers', one role, `fighting`, its 11 kinds Mankey, Primeape, Poliwrath, Machop, Machoke, Machamp, Hitmonlee, Hitmonchan, Heracross, Tyrogue, and Hitmontop, each with its strength, stamina, and rest out of 5 and a knack, 🔥 intense or 🤝 friendly; its trainee gains 1.2 + 0.1 × strength times as much, it tires after 4 + 2 × stamina hours of your work, rests 36 − 6 × rest hours (eased by Nurse Joy's helper as every job's), and rises to Sparring partner at 20 hours and Sensei at 60, each a little faster. Its trainee is a mon of your Box that may help at a job, of any kind, picked by hand (`trainee`, the Gyms tab's radio buttons or `/pokemon dojo train <mon>`) or, with none picked, the lowest level one first; while the one picked can't train, at its cap or away, the lowest level one trains meanwhile, and one gone for good leaves the lowest level first. The one picked by hand spars only when no other partner could, or when it's the partner picked by hand too, the lowest level one training meanwhile; while it trains it's at work, off the Ranch and out of Professor Oak's study, and held from another job's turns as one picked by hand for a job is. A mon on show in another session open now never trains, as each session's mark under `sessions` carries its mon on show; the one training is the one the turn began with, never the partner itself. Each turn one spars, the trainee gains a twentieth of the XP that turn gives a mon on show at its level (hooks/levels.js `turnXp`, no care), times the part of the turn the partner sparred before tiring and its pace, half again with the intense knack, at least 1, never past the last XP of its cap's level: a level short of its first evolution by level, and no higher than the mon on show's level. With the friendly knack it gains a point of friendship a turn too; that and its levels' friendship are kept a point short of an evolution by friendship, its own kind's or one it becomes later (Zubat's Golbat), an event's boost too, before its words and tricks are told. Its levels are told small, its moves and milestones as ever, and no evolution comes due by them (hooks/play/growth.js `trainedXp`); one at its cap stops training, and the lowest level one under its cap steps in. Saved apart (`dojoWork`: `roles.fighting`, the job's `{ helper, auto, helpers }`, and `trainee`), one session writing it at once (`dojoWorkClaim`). The Gyms tab's 🥊 DOJO fold, last, draws the gym and its field under the sky of the hour, the partner left and the trainee right, sparring through a round of 6 beats (jab, kick, dodge, counter, flurry, block, and a breather, never first nor twice running) picked by a seed of the minute, each beat with its own particles: an impact star, sparks, dust, speed lines, a guard, sweat, and a heart on a breather with the friendly knack; folded, it keeps the trainee's line in view. The Gyms tab looks again at their work once a minute.
- Apricorns and Kurt's balls (hooks/apricorns.js, hooks/play/apricorns.js, hooks/kurt-art.js), from 1.4.0, out of Cozy mode, once the Bag is open and you have toured Azalea Town: at each turn's end your mon picks one Apricorn, or two one time in three, from the tree of each of today's Johto places that has one, once a day a tree (Route 29 and Ilex Forest Green, Route 30 Blue, Route 31 and Blackthorn City Black, Ruins of Alph Yellow, Azalea Town White, National Park and Mahogany Town Red, Ecruteak City Pink), drawn in the place's scenery, a day saved being today still while it is today or tomorrow (`dayStill` in hooks/workdays.js), so a clock set back picks no tree again, while one set far ahead once holds back no tree, nor Kurt's ball, a garden tree's fruit, or the forge's ball; Kurt gives you his box on that first turn, told with a small toast and a Journal line; he makes one ball a day, of the color picked by hand while one is held (`/pokemon kurt <color>` or the radio buttons under 🔨 KURT'S WORKSHOP in the Bag tab) or else, from 1.4.2, the one the wild mons ahead want most (`kurtAhead` in hooks/play/apricorns.js, `suitedColor` in hooks/apricorns.js: the wild mons of the journey's next three places, today's first, that a catch would make new in your Box, a Water one where a rod fishes as hooked, at the middle of the levels they are met at; each wants the ball of Kurt's that would be thrown at it were every one held, the Friend Ball among them, and a color held counts the wants for its ball less the balls of it held and the one Kurt is making, the most held first on a tie), and with every want met the one held most, given the next day with a Journal line, the forge's balls picked the same way: Red a Level Ball (from 1.4.2 three times as good when your fighting mon's level is twice the wild one's or more, twice when it is any higher, giving way on a tie to a ball made for the mon, as its old four times, with wild mons met far below your mon's level, beat every other ball), Blue a Lure Ball (three times on a mon hooked by a rod), Yellow a Moon Ball (four times on the Moon Stone's families, six under a full moon), Green a Friend Ball (no better, but the mon it holds starts at a friendship of 200), Pink a Love Ball (four times on the family of your fighting mon), Black a Heavy Ball (three times on a mon over 100 kg), White a Fast Ball (four times on a quick mon, the roaming legends among them); a throw takes the one held that holds the wild mon best when it beats the badges' ball, else a Friend Ball at a mon that evolves by friendship, only at a kind a catch makes new in your Box (none, or a guest's, or a lost one's), or, from 1.4.8, one of your Box still in a plain ball (see below), never at your own mon come back nor at one still at full HP, and at one with no HP left, which any ball holds and auto catch throws at, from 1.4.8 the one suiting it best all the same (before, only a Friend Ball), so the mons auto catch brings in live in Kurt's balls, the Master Ball first as ever; the ball is spent as thrown, from this session's copy at once and from the save at the turn's end or the session's, one at a time; a restore brings Kurt's box and the day's picked trees along, so neither is told or picked again; Kurt's workshop shows in the Bag once he has given you the box, folded under its title till opened, its picture, from 1.4.2, living: Kurt hammering the ball he is making today on an anvil before him, in its colors, or dozing with Zs when he has no Apricorn and nothing to make, the hearth's glow wider and the planks darker at night (by the hour's redraw), and each ball he ever made on the shelf, seven places for the Ball Maker, and, from 1.4.4, while Kurt studies the GS Ball (see Celebi below), that ball on the anvil in place of his hammering or his Zs, the day's ball made as ever, and a line of his on the study first among his lines; from 1.4.5 a door at its left, shut but, every other day once Team Rocket is beaten at the Slowpoke Well (the `slowpoke` story beat won), open, a Slowpoke dozing in it, too big for it and partly hidden by its frame, its Zs small and big in turn, and a line of Kurt's on it after the study's, one a visit in turn (`SLOWPOKE_LINES`); from 1.4.6, while Kurt dozes with no Apricorn or studies the GS Ball, his granddaughter stands by the bench, polishing a ball of his in her hands with a glint on it here and then there, or holding out a cup of tea to him, its steam rising, and her line of the day, one of three for each in turn, and one of her own once his study is done till he calls (`GRANDDAUGHTER_LINES`), comes first under the picture and in `/pokemon kurt`, none while he works; from 1.4.8 her dozing lines take in her pride once a mon of your Box rests in one of his balls (`PROUD_LINES`): two of a mon of them picked by the day, with its ball, one of how many once more than one, and one of Professor Oak's rack once all seven hold one; and the picture is as held: the basket's fruit up to four of the Apricorns in your box, each color once before any twice, the most held first (`basketOf`), none with none, the next ball half made in the vice in its colors, none with nothing to make it of, and the season outside: the open door's grass and its flowers, leaves, or snow, and outside summer petals, leaves, or snow on the floor before the door and on the shut door's window; from 1.4.3 Apricorn trees grow in your garden (`orchardDay` in hooks/apricorns.js, kept in the record as `garden`, `[{ color, water, picked }]`, a later version's colors kept and left as they are, a 1.4.2 keeping it as saved): out of Cozy mode with the garden open, a turn's end plants one by itself of a color held 5 times or more that no tree has, the one held most, the first in the box's order on a tie, its Apricorn spent, the first once Kurt gave the box and each next once the last bears fruit, three at most; each grows with the tool calls that worked while one grows and Kurt's box is yours (`S.orchardWater`, counted with the garden's water, taken at a turn's end once 100 have gathered, so the record is written no more often for them, and at the session's end however few, kept while it isn't written, none going into a save a restore brought back), as many times more as the season, the weather and the garden's waterer give a bed's (`bedMore` in hooks/play/gardenwork.js), 2,500 of them to bear, then gives an Apricorn a day at the first turn's end of each day, wherever you are, before Kurt picks his next color; the Journal tells each planted, the first fruit, and the day's picking in one line, the Garden tab and `/pokemon garden` list each tree's water or that it bears fruit, and the garden's picture shows each in the line of trees over the fence, a sapling, a young tree, in flower, then with fruit of its color, a Green one's lighter, snowed on in winter; the Apricorns and the balls are kept under their own key, apart from the bag (as a 1.0.0 drops items it doesn't know), shown in the Bag under Apricorns and Balls; every mon caught from 1.4.0 keeps its ball, told on its Box card with the ball's picture (from 1.4.5 one from before told as a Poké Ball, as its party ball shows, and kept so once in the party), from 1.4.5 the ball of its kind's latest catch till it joins the party (picked, a buddy, on show, or out for a subagent), from 1.4.7 one of Kurt's or a Master Ball kept by a later catch too (`PRIZED_BALLS`), and from 1.4.8 a plain ball (Poké, Great, Ultra, or none noted) kept by a later plain catch, risen only to a prized one (texts.js `ballMayRise`, `withBallRisen`), Kurt's balls thrown at such a kind of your Box too, never joined to the party nor on show here or in another session, only one made for the mon (the general Level Ball kept for kinds new to your Box), an evolution taking the ball along with the record and, as two records of the kind meet, the one kept taking the other's prized ball over a plain one of its own, and the party and the mon on show kept so at every turn's end too, as auto mode's party changes with levels, the party read again first as another session may have picked it, then for good (`ballKept` in its record; play/battling.js `renewedBall`, play/saving.js `keepBalls`; the mon on show and the party as a session starts kept so too, those in it from before the update with them, as is the party `/pokemon party picked` makes), and a party ball a mon comes out of drawn in that ball's colors; Kurt making all seven balls earns the Ball Maker achievement. With debug on, from 1.4.5, `/pokemon kurt preview [slowpoke] [study] [night] [doze] [a season]` shows the workshop in the Bag, unfolded, as though his box were yours, with a few Apricorns, a Level Ball on the anvil, four balls on the shelf and a Magnemite at the fire, or the forge's own helper while one works, the Slowpoke, the GS Ball, the night, or (from 1.4.6) Kurt dozing with nothing held as asked, for that session alone (`S.kurtPreview`): its color picks change the preview alone, nothing of Kurt's is saved (the workshop's fold opens, as a press would), and `off`, debug turned off, or a pick once another session turned debug off, ends it.
- The forge's helpers (hooks/forgework.js, hooks/play/forgework.js), from 1.4.1, once Kurt's workshop shows in the Bag, out of Cozy mode: a Steel mon of your Box out of your party works the fire at Kurt's forge, a job as the stand's, one role, `steel`, its 9 kinds Magnemite, Magneton, Onix, Scyther, Pineco, Forretress, Steelix, Scizor, and Skarmory, each with its strength, stamina, and rest out of 5 and a knack, ⚡ quick or 🍑 thrifty; it works 1.2 + 0.1 × strength times as fast, 4 + 2 × stamina hours before it tires, and rests 36 − 6 × rest hours (eased by Nurse Joy's helper, as every job's), its ranks Apprentice, Smith at 20 hours, and Master smith at 60, each a tenth faster. Each 6 hours of work at its pace, done a quarter faster when quick, Kurt makes a second ball at once, of the color his next would be of (`forgedBall` in hooks/apricorns.js), at most one a day, none with no Apricorn held (read from the save, as another session may have spent the last), the work then waiting a moment short of it, the workshop telling once it does that it waits for one; a thrifty helper spares its Apricorn one time in three. Saved apart (`forgeWork`: `roles.steel`, a job's `{ helper, auto, helpers }`, and `made`, `{ progress, total, day }`), one session writing it at once (`forgeWorkClaim`); the ball goes into the Apricorns' record after the turn's Apricorns, told in the Journal, the first with a small toast; a ball counted that could not be made, its Apricorn gone or its record not written, is given back to the forge's work, the day and count as they were, so it comes at the next turn it can, unless another session counted one since (a ball that went wrong only as it was told counts as made). A restore keeps the higher of the two counts of the forge's balls and the later day of its last. The helper is drawn before the hearth in the workshop's picture, facing the fire and bobbing a pixel; its frame, as the other jobs', stands under Kurt's lines in the workshop fold, the Bag drawing again once a minute as it changes; opening the workshop shuts an item's card in the Bag, and opening a card shuts the workshop, as both at once could draw past what a drawing may hold; a card is not drawn while the workshop is open, as another session may have opened it.
- The ice cream stand's servers (hooks/icework.js, hooks/play/icework.js, hooks/icecart.js), from 1.3.6, once the Ranch and the Bag are open, out of Cozy mode: an Ice mon of your Box out of your party serves at a cart on the Ranch's meadow, a job as the dojo's, one role, `ice`, its 12 kinds Seel, Dewgong, Shellder, Cloyster, Jynx, Lapras, Articuno, Sneasel, Swinub, Piloswine, Delibird, and Smoochum, each with its frost, chill, and rest out of 5 and a knack, ⚡ brisk or 🍨 generous; it serves 1.2 + 0.1 × frost times your work's own time, the stand making nothing while none serves, tires after 4 + 2 × chill hours of your work, rests 36 − 6 × rest hours (eased by Nurse Joy's helper as every job's), and rises to Scooper at 20 hours and Gelato master at 60, each a little faster. Every 4 hours of its work at its pace it makes an Ice Cream for the Bag, a third more of its work counting in summer and a third less in winter, a quarter more with the brisk knack, the generous knack making two at once one time in 4; none past 5 in the Bag, its work held a moment short of the next meanwhile. Each is told with a Journal line, the stand's first ever with a small toast too. The next pet you give the mon on show, awake and not as happy as can be, takes one from the Bag first, auto pet never: it fills twice a pet's happiness and grows 2 friendship more, told in the pet's reply; a second pet while the first one's hearts float takes none (`S.pettingTreat`). Saved apart (`iceWork`: `roles.ice`, the job's `{ helper, auto, helpers }`, and `made`, `{ progress, total }`, the work toward the next and all it ever made), one session writing it at once (`iceWorkClaim`). The Ice Cream held is kept under `iceCream` as `{ count }`, apart from the bag, as the juice is, since 1.0.0 drops an item it doesn't know from the bag it writes, one session writing it at once (`iceCreamClaim`; hooks/play/saving.js `changeApart`, the juice's too), and shown among the Bag's items and on the Trainer Card; Ice Cream in the bag itself, as the stand first put it there or a backup from then brings back, is moved apart as a session starts and at each turn's end, taken from the bag first and put back in it if it could not be moved. On the meadow the cart stands while a server could serve, none picked aside, in a room kept for it after what the levels bring, so none of them moves for it, clear of the beds and the water, off the Hall of Fame's avenue of statues, so they never move for it, a tree or a tuft there giving way to it, and a puddle, the birthday cake, your trainer, or Professor Oak never standing in it; it has a pink and white parasol on its pole, snowed on in winter or as it snows, over a counter of tubs with a cone painted on its front, the one serving behind it, only its upper part showing, down to a row past its eyes (hooks/eyes.js `eyesBottomOf`, the lowest of its idle frames, so the parasol never jumps with them), the parasol standing as much higher over the cart's room, as the meadow always has room above it; one with no eyes marked sinking further the taller it is, its head under the parasol; Seel, Swinub, and Piloswine stand two rows higher still (hooks/icecart.js `SERVER_LIFTS`), Seel's snout coming under its eyes and the others' eyes hidden in fur. The parasol rises at most 11 rows over the cart's room (`CART_RISE_MOST`), a taller server sinking behind the counter as far, or only as far as the beds over it leave clear, so it hides no sleeper. Pointing at the cart in the tab shows the stand's card (hooks/play/ranch.js `standCard`: who serves, resting, or none, what it makes and gives, the next Ice Cream by the Bag as last read), and a click on it opens the stand's frame, or shuts it while open. It is drawn among the mons by its base. By day, out of the rain, while one serves, a mon on the meadow now and then walks to stand beside it, a cone in its hand a while, one either side and no more than two at once, off again as no one serves. A meadow too small for its room has no cart, the stand serving all the same. The Ranch's title row has its 🍦 button while the stand is open, framed gold while its frame is open over the meadow, as 🧺 Extras is, the two never open at once, its modes as radio buttons, its register folded under it (`ranch-ice-…`), and the next Ice Cream's line; `/pokemon icecream` tells and picks it.
- The garden's helpers (hooks/gardenwork.js, hooks/play/gardenwork.js, hooks/play/gardenpane.js), out of Cozy mode once the garden opens: saved apart from the plots (`gardenWork`: `picked`, the berries ever picked, and `roles`, `water`, `grass`, `bug`, and `night`, each a job's `{ helper, auto, helpers }`), one session writing it at once (`gardenWorkClaim`) with it still as read, only when it changed, and none while a backup is being written back. The waterings are worked through by the one working in each role, the roles in turn, so Paras and Parasect, in two registers, work the first only (the seed picker's role only while auto garden is on, waiting without it, its helper held by no role then): a session saves them once 10 are due, or any are and 5 minutes passed, and every one due as it ends, so a busy session doesn't write the helpers' work at every tending, the one working in each role watering meanwhile as it last stood; a helper risen in rank is told in the Journal; a helper's stamina is 300 + 100 × stamina waterings and its rest 36 − 6 × rest hours. Each watering gives a plot 1.1 + 0.02 × power waterings with a waterer, a quarter of one more on its favorite; a seed is picked by weight twice as often for a picker's favorite and the rarer berries 1 + 0.15 × power times as often; and a ripe plot gives twice with a chance of 0.02 × power + 0.1, half again on a pollinator's favorite; a Gardener's pace is a twentieth more and a Master gardener's a tenth, in every role. Waterings a tending couldn't give the plots, another session's pick holding them off, water them at the next, the helpers working them through once; berries picked whose count couldn't be saved count at the next. Of two jobs wanting one mon, the one that picked it by hand keeps it over one taking turns, else the one it last worked at, by its work as saved, whichever settled first. The plots (`gardenPlots`) keep `units`, 4, the waterings' measure since they grew fourfold; with none saved, the garden is read from `garden`, where a version before kept its three, its water taken four times over, and an older session still open writes there, never over today's. `picked`, with none saved or none sound, is what the garden as saved needs for its plots, 60 for a version before's three, so it starts with four plots, and a garden saved since, its plots; a ripe or empty plot auto garden tends is written only where another session left it as found, its berries picked once; and the plots are never fewer than the save has, whatever `picked` says. Who works is settled again each second with the dig's, the party worked out once for every job, the tab drawn again as it changes, a helper rests, or the rain starts or stops, and the helpers' moving picture, an 8-second loop, kept while the same ones work over as many plots.
- The researchers' notebook and the words in the sky at the Ruins of Alph (hooks/ruinsnotes.js, hooks/ruinssky.js, hooks/play/ruinsnotes.js), out of Cozy mode with the Ruins: in about one of the floating letters' 10-minute periods in 12, by the period's seed, the same in every session, the letters line up into a word in the sky instead, still, a pixel apart, each on the row's middle: a word of the mod's language (`SKY_WORDS`, over 100 each for English and Polish, the Polish without letters with diacritics, ! or ? ending some), 10 letters at most, every letter of it caught, none while none can be spelled. On the day of an event the mod knows, your birthday too, the word is one of the day's (`OCCASION_WORDS`, by the event's name, English and Polish), any of the usual if none of them can be spelled; after midnight, till 5, a sleepy one (`NIGHT_WORDS`), after the day's. A commit or a push that works, or tests that pass, as the mon's cheer tells them, has the first word period after the current one spell `commit`, or `test` (in Polish `testy`), in that session (`skyCue`, the latest work's), ahead of the day's word. About one word in 50, by the period's seed, comes in the letters' shiny colors, noted with ✨. Once ever, 5 words seen in and with P, O, K, E, C, L, A, U and D caught, a word's period shows two rows instead, POKE in the sky and CLAUDE under the buildings, ahead of all of these and never shiny, in a period not noted yet. The word is noted once a minute while the Ruins are open and the scene was drawn on the desktop, or the Ruins' words in a terminal, since the period began and within the minute, not while a debug word stands in for it, nor for a period begun before the last entry ended; once noted, the period's word stays what was noted, a letter caught then changing nothing (`alphNotebook`: `seen`, each `words` with its `period`; `spelled`, how many ever; `once`, the period POKE and CLAUDE came in, noted apart from the words; `dictionary`, every word ever seen, in any language). The notebook begins the first minute the Ruins are open (`since`, the first entry's start if it's lost), and each Monday, a day or more after the last entry ended (a trip west writes no entry hours long), its entry is written by one session, once a restore has settled (`alphNotebookClaim`, the notebook still as read), from where the last ended to the week's Monday at midnight, a gap of weeks one entry, nothing written for before it began: the dig's finds then (of its last 20), the letters first caught or caught shiny then, the words seen then, each once, and a theory, one of 23, Hoenn's 4 only once all 28 are in, none again till each open one was told (`theories`); 52 entries are kept (`entries`, each `from`, `to`, `finds`, `letters`, `words`, `theory`), the notebook kept as it is when a backup is put back, unless the save lacks it or the backup's holds more entries, as after a lost save begun anew; one begun or written up to days ahead of the clock begins again from now, its entries before then kept. Under the dig in the Ruins tab its section, `📓 Researchers' notebook` in a frame, shows the 4 latest, newest first, each with its days, ⛏️ the finds, the rare first, each named once with ×n, 🔤 the letters, ✨ by a shiny one, 🌌 the words, 10 at most and how many more, or a quiet week's line (a quiet stretch's, longer than 8 days), and 💭 its theory, dim, the entry of the days POKE and CLAUDE came in with a gold line for them first; once a word of the mod's language is seen, under its head `▸ 📖 Unown dictionary, words seen: n` folds open (`ruinsDictionaryOpen`, this session's) on the words of the mod's language seen, a to z, in capitals, never telling how many the sky can spell, and before then there's no dictionary; Older entries (n) ▸ and ◂ Newer entries page through them four at a time (`ruinsNotebookPage`, this session's), and before the first entry it says when it comes. Neither brings a toast. In a terminal the Ruins' words add the word in the sky and end with the latest entry and, once a word is seen, the dictionary's count. An entry tells too how many pieces of the dig's mosaic came in its days (`pieces`), and the one whose days made it whole has a gold line for it first (`mosaicDone`). On a night of the full moon, as the moon's age tells it, the same nights Clefairy and Jigglypuff come out more, the scene's floating letters give way to a parade: a big moon in its halo high in the middle of the sky, the halo cut at the sky's foot, and the letters, up to 8, evenly apart across the sky in a wave, each with a pale edge of moonlight, kept in the sky off the chambers' roofs as far as its height lets it, 4 pixels left a frame, out of sight whole and in again from the right, passing behind the moon, the scene's front kept in 48 frames round; a word in the sky still takes their place, moon and all. While debug is on, `/pokemon unown spell <word> [word]` has the letters spell a word, or two in two rows, for 10 minutes in that session, and `/pokemon alph notebook` writes the entry up to now.

- Each day of work takes you to the next of 25 places of Kanto, in the order Red and Blue go, from Route 1 through Viridian Forest and Mt. Moon to Cerulean Cave, then round again.
- The first answered turn of the day moves you on and says where, every session takes the same place, and the band shows its scenery behind the mon: grass, a forest's trees, a cave's rocks, or the sea's waves, and so do your buddies' rows on the desktop, an event's decorations and the sky with it;
  - on the desktop's band all of it runs on behind the band's left side up to the scene.
- About half the wild mons that come by chance are ones found there in Red and Blue.
- The Pokédex tab tells today's place and its mons not caught yet, `/pokemon map` lists the places, each one's mons caught, and today's, and `/pokemon map on`, or the World section of Settings, shows a map of them under the Pokédex tab; off, the default, a Map button there opens it in a tab of its own.
- A legend under the map, folded under its title till a click opens it, kept as any session last left it, says what each mark means: a dot grey, gold, or green by how many of the place's mons you've caught, faint and under fog for a place not worked at yet, its name ??? until the journey or a trip reaches it, and a road between two such places faint too, today's place ringed in red and the next day's in a dashed ring, the place picked ringed in white, and a blue speech bubble where someone waits for you.
- Pointing at a place's dot names it, and a click on it shows its card under the map, the dot ringed in white: its mons caught and, apart, those missing, seen ones named and the rest ???, when the journey comes there, and a hint of who waits there, never named;
  - one under fog keeps its name and mons to itself, its card saying only how many days of work till the journey comes.
- Under it is Fast Travel, which opens the first time a place you've worked a day at, other than today's, holds something for you: someone of an errand to meet there, a stop of the story waiting there, or a place a key item opens to you (the Silph Scope the Tower, the Safari Pass the Safari Zone), told in a toast saying what calls you back and by Professor Oak under the scene;
  - it opens too once you've worked a day at each of the 25 places.
- One trip a day, to a place clicked on the map that you've worked a day at, the others faint on it till the journey comes there, `/pokemon travel <place>` too, brings that place's wild mons, fishing, and scenery till the day ends or you go back, ↩ or `/pokemon travel back`, and the story's stops and the errands' people waiting there meet you there too.
- The journey stays where it is, and so do Snorlax, Pickup's finds, the tour, and the day's tallies, and the legends but once the story is won and you are in the Hall of Fame, when a trip brings the place's legend too.
- The Tower's mons come as ghosts wherever you are at the Tower, a trip there too, until the Silph Scope.
- Cozy mode stays where it is, with no scenery, map, or Fast Travel.
- A mon's Pokédex entry tells the places it's found at.
- Four places have their legendary mon: Zapdos at the Power Plant, Articuno at Seafoam Islands, Moltres on Victory Road, and, after the Hall of Fame, Mewtwo in Cerulean Cave, each one wild mon in 8 that come by chance on its day until caught, one in 12 once you have caught a legendary mon other than Mew.
- In Johto two more, at Lv. 70 and one in 12 from the first: Lugia at Whirl Islands once the Silver Wing is in the Bag, and Ho-Oh at the Bell Tower once the Rainbow Wing is. They share Kanto's rest and pity, come on trips there once Johto's story is won and its Hall of Fame reached, and the Legend Radar tells of them once you set off, its map marking their places on Johto's (a rumor of Johto at first, then the place and the wing it waits on). Kanto's trophies, the Legend Hunter goal and Lenny's notebook among them, stay Kanto's five. On the band they are drawn smaller, no foe standing taller than 32 pixels there, while a picture filling the pane shows them whole.
- Raikou, Entei, and Suicune wake once the Johto journey has worked a day at the Burned Tower, Professor Oak telling of it once (hooks/roaming.js). Each roams Johto after, a place of its own each day, picked by the day so every session agrees, never Mt. Silver, and comes at Lv. 60 when the journey's place is its own that day (a trip's too, once Johto's story is won and its Hall of Fame reached), one in 12 of the wild mons that come by chance, with no pity. The first meeting with each flees at once, seen in the Pokédex, resting no legend; after that it stays to be caught. The Legend Radar tells of them as asleep under the Burned Tower, then roaming, then, once met, by name with today's place, marked on Johto's map, ahead of the legend of a place it roams to, and in the Today strip when one is near where legends come, a trip's place too. They share the legends' rest, and Cozy mode sets them aside.
- Celebi (hooks/celebi.js, hooks/play/celebi.js): once you are Johto's Champion, Kurt calls by day, not at night nor in Cozy mode, about a GS Ball no one can open (`celebi.kurtAt`), and, from 1.4.4, while it is his, his workshop in the Bag, once the workshop shows there, has the ball on the anvil, gold over silver, glinting in turn, in place of his hammering or his Zs (the day's ball still made), and the workshop and `/pokemon kurt` tell a line of his on each of the study's 3 days and one once it is done (`studyDay`); 3 days on he calls again, sending it to you for the shrine in Ilex Forest (`celebi.ballAt`, a key item in the Bag); a call of his rung out unanswered, or put off with Not now, leaves his words in a toast, and two sessions ringing it at once move the story on once. A turn of a day the journey's places, a trip's too, take in Ilex Forest, one session (`celebiClaim`) has the ball tremble there and Professor Oak show Celebi coming out (`celebi.metAt`); Cozy mode, with no Kurt or shrine, opens it 150 days into the journey, as a parcel from Kurt. On a later day Celebi takes you back to your first week, never on Lapras's Friday, while a legend or a roaming beast may come at the place, or while one of the day's quests waits on a wild mon or the day's quests are yet to be rolled: the scene in sepia, with Route 1's scenery, the trainer as you look, your first partner as it was at Lv. 5 at Route 1, and the mons seen that week, up to 12, drifting by one at a time as echoes, half there, for 2 minutes in every 9, only to watch, your mon keeping to their right. Wild mons and trainers walking by stay away meanwhile, and a row under the scene's corner tells of the day. After 8 hours Celebi circles you restless, and 🍃 Back to today, or `/pokemon back`, brings you home, Celebi joining you at Lv. 65 (`celebi.joinedAt`). After that, once a month, on the same day of the month or later, it takes you to the latest day the time capsule kept a month or more before that it hasn't shown yet (`celebi.visits`), the trainer and mon as they were, the place's scenery, the sentence of that day's work, and its catches as echoes, for 4 hours before it offers to go back. A day in the past stays till you go back, Celebi offering at once on a later day; its offer is told once, by one session (`celebiBackTold`), Celebi is given by one alone (`celebiGiven`), and the other sessions follow within 10 seconds. Once Celebi is caught, a sepia photo stands at the end of your room's shelf.
- The time capsule (hooks/capsule.js, hooks/play/capsule.js): each month one day of work, picked by the month among its weekdays but its last 5, the first worked on or after it kept (`capsule.days`, the last 24): the place, the mon on show and its level, your look, and the kinds caught then. At its 5th and 25th turns each session asks its own conversation, as a fork of it, for its topic in a short phrase (up to 80 characters, by session). A turn of a later day, one session (`capsuleClaim`) reads the day's catches off the Pokédex (up to 12), and, apart from the turn, one session a day (`capsuleSentenceTry`) asks Haiku to make the day's phrases one sentence in the mod's language, keeping only the sentence and letting the phrases go; a sentence not had within 7 days is let go too. `/pokemon capsule` (Settings' World section, `capsuleTopics`) turns the asking off, the day kept without a sentence. Prompts are not kept, and the phrases only till the sentence is made.
- Away from their places, till caught, the day's first rain (not Winter's snow) brings Zapdos one time in 4, the day's heat wave Moltres one time in 4, and the day's first focus session of an hour or more run to its end Articuno one time in 8, each rolled once a day across the sessions (`rainDay`, `heatDay`, `focusDay`, claimed so two sessions roll once);
  - a bird won waits under `birdsDue` for the first check for a wild mon that can show it, taken by one session alone, and is spent if the legends are asleep or resting then, or it's caught or held back.
- Cozy mode sets the birds aside with the rest of the legends, Mew aside: it rolls none, and a bird due waits for it to end.
- None of these, nor Mewtwo for a Pokédex all but complete, till the journey has first worked a day at a legend's place, Mew alone coming of its turns before;
  - and once any legend comes, Mew too, the others rest 5 whole days of the journey after (`legendRest`, a day counted once however many sessions move on to it, the day it came not at all, read as saved at each look for a wild mon so another session's legend keeps them away at once, and a legend this session claimed giving way to it; Cozy mode, with no journey, counting it down by each day a turn is answered on), Mew due meanwhile waiting it out, so no two legends ever come close together, its days counting no pity, the Today strip's ⚡ and Oak's word of tomorrow's legend quiet meanwhile.
- A place legend's pity starts over as it walks in, on the journey's day.
- Nothing says so.
- A hidden pity raises those odds by half for each day of the journey at a legend's place it didn't come on (counted once a day under `legendLuck`, never for a day the legends come on a trip elsewhere, as they do once the story is won and the Hall of Fame reached), three times them at most, a day it comes starting it over.
- In the first round of Kanto, till every place is worked a day at, two of the three birds can be caught: the third comes no way, its place's, the rain's, the heat's, or a focus session's, till the round is done, and its days count no pity meanwhile; nothing says so.
- The day before the journey reaches a legend's place, Professor Oak says so once (`legendHinted`), naming the legend once seen.
- The Legend Radar, a key item with the first legend met (Mew too), told by Oak on its own, tells more of each legend as you learn more: a rumor at first (❔ ???, Mewtwo's that it shows itself only to the very best trainers, Mew's that it visits only the most persistent);
  - its place once on the trail, as the journey reaches the place or Oak tells of it the day before (`legendTrail`, Mewtwo's only after the Hall of Fame), with its place's day;
  - and once met its name and the weather or the days it comes with too, Mew's turns told only as many.
- A place on the trail has a diamond on the map, grey till met, in the legend's color once seen, ticked once caught, and a line on the place's card;
  - the Pokédex tab's Legends section, folded under its title (`dexLegendsOpen`), lists the five as known, as `/pokemon dex` does in a terminal;
  - and the Today strip's ⚡ shows while the journey is at an uncaught legend's place.
- A legend coming, however it came, flashes the scene to white and shakes it for a moment, sparkles in its color (the map's, Mew's pink) twinkling round it for 2 s, its toast "⚡ A legendary …"; the first time each comes at its place Professor Oak says a word of it (`legend:` under `loreTold`), Mew and the weather's legends keeping their own word.
- The Trainer Card's Legends section, folded as its other sections, lists the five: once caught the day and the place it was met, once seen its name, else ???; and the Legendary Birds and Legend Hunter ribbons come with the three birds and all five.
- Its Trophies section is the trophy case: the Hall of Fame's count with its first and last day, the Elite Four and the Champion beaten on the Plateau, both Kanto's and, once won there, Johto's, the rematches won and the last day, the Battle Tower's best streak and runs, the longest run of trainer battles won and its day, and Team Rocket stopped for good, also on the card's full page.
- What the save kept before 0.87.0 shows at once; the Plateau's wins, the rematches' days, and the run of wins count from then on, under `trophies`, a battle lost ending the run and one given up counting neither way.
- Lv. 2 waits for the first wild mon caught, in every mode, whatever the XP: the catch saves its time under `wildCaught` and counts the level at once, the levels after it opening by XP as before; a save with a level past 1 saved, or a Pokédex counting a catch past its first mon's, as a save from before the gate has, counts as having caught one.
- Till then `/pokemon trainer` says a wild mon is to be caught for Lv. 2, the Trainer Card's and Settings' bar stands empty with the same words, and the Today strip names Lv. 2 with the first wild catch, wild mons turning up while Claude works.
- A save the welcome started has its first steps there too, as 👣 1/3 on the line and ticked one by one behind it: the partner petted and given a berry, a wild mon caught, the Pokédex looked into, gone once all three are. In Cozy mode, whose autos pet and feed up to a pet and a berry short, the step is that last pet and berry given by hand, and the Box looked into is a fourth step, below Trainer Lv. 5 alone; the strip, with nothing to unfold there, shows them whole while they wait.
- Till then the strip starts unfolded, focus mode aside, the steps bright among its dim lines under a bold heading, unless you fold it by hand, which holds for good (`todayOpen`, left unset till then); once they are done, a strip never folded or unfolded goes back to folded.
- The Trainer Card under your level and Settings under its own show the way to the next as a bar of ten, the XP left, and what it brings.
- Trainer levels 11 to 20 (1700, 2300, 3000, 3800, 4700, 5700, 6800, 8000, 9500, and 12000 XP) bring looks: the Green, Silver, and Crystal card themes (11, 14, 17; `/pokemon card theme` turns down one still to come), the emblem's gold rim, halo, and wreath gems (12, 15, 18), lime, magenta, and cyan clothes (13), a Master Ball pin (16), mint, lavender, and peach (19), and at 20 rainbow sparkles and the Pokémon Master title.
- Levels reached together are told in one toast and one word from Oak (`rewards:` news), their outfits with them rather than on their own.
- Pickup finds the place's item one time in three where it has one: a Moon Stone at Mt. Moon, a Thunder Stone at the Power Plant, a Water Stone at Seafoam, a Fire Stone at Cinnabar, any stone in Celadon; and from 1.4.5 in Johto a Leaf Stone in Ilex Forest, a Sun Stone in the National Park, a Fire Stone at the Burned Tower, a Thunder Stone in Olivine City, a Water Stone at the Whirl Islands, and a Moon Stone in Mt. Mortar. From 1.4.5 an evolution stone is rare: kept one time in six of those (routes.js `STONE_KEPT`), the find otherwise Pickup's common one, and no catch, Bug, Egg, unlock, quest, gym, or research tier gives one any more, but an uncommon Egg's shell one time in ten (items.js `STONE_DROPS`); an event's present still may, as the Ruins' words WATER and LIGHT do once each, and the Ranch from Lv. 9 and the dig site rarely.
- At Vermilion Harbor, Route 21, and Seafoam, a tool call of Claude's running a minute or more casts a line, its bobber floating on the band, and as the calls end something may bite, as often as the rod in hand lets it, at most once in ten minutes: a wild Water-type mon of the place, or the rod's own catch, unless one came meanwhile, your trainer coming over with a rod through the bite, as `/pokemon look` tells.
- A question waiting on your answer casts no line.
- Some places have a mood, drawn with the weather: the night sky over Mt. Moon and the Pokémon Tower all day, snow at Seafoam, embers at Cinnabar, sparks at the Power Plant.
- A day's work at each of the 25 places earns the Kanto Tour Ribbon on the Trainer Card.
- **Passes of the map**: that tour is the first pass of the whole map, and each time every place has a day's work again another pass is made (`tourLaps`, `{ done, places }`, read from the tour for a save from before it), told in a small toast and the Journal; the Journey's Kanto bar shows the pass under way as its round, like *Kanto ×2*.
- **Fully evolved mons in the wild**: once a pass is made, a wild mon that comes by chance is now and then the last form of its line instead, as Raticate for a Rattata or Pidgeot for a Pidgey, one of several alike, as Eevee's, met at least at the level it evolves at. How often goes by the mon it comes in place of, as a share of that mon's own chance: the last forms of lines of two 10% after the first pass, 30% after the second, and 75% from the third, their ceiling; those of lines of three from the second pass, 10%, then 30%, 50%, and 75% from the fifth. A form a line has past the 151, as Crobat, doesn't count, and a mon alone in its line never changes.
- The night sky shows the moon in its real phase, lit on the right as it waxes and on the left as it wanes (moon.js).
- Within a day of a full moon, at night, one wild mon in four that would come is Clefairy or Jigglypuff instead, of those that come in the wild for you yet, and the Journal tells the night once (🌕, under Catches; the store's `fullMoon` keeps the night told).
- It comes in Cozy mode too.
- Snorlax, until you catch it, sleeps across Route 12 and Cycling Road as the first wild mon of their day, once a day across your sessions, until /compact or the Poké Flute wakes it, or half an hour on it wanders off.
- It doesn't walk in: it lies there already, its Zs rising, and once woken hops up with a "!" before the fight.
- Porygon, which the first use of a new MCP tool or skill brings, comes once a day at most, as Abra does, however many new tools a day brings.
- A sleeping foe in battle has a Poké Flute button beside Catch and Attack while the Bag holds one.
- At the Pokémon Tower its own mons come as a Ghost until the Rocket Hideout gives the Silph Scope: a grey shape no one can tell, hit, or catch, which never fights and fades away.
- The rod in hand grows with the badges: the Old Rod bites one time in three, two bites in three a Magikarp; the Good Rod, with the third badge, one time in two; the Super Rod, with the sixth, two times in three, one bite in eight a Dratini.
- The Bag shows the rod in hand and when the next comes, and the Today strip names it on a day to fish.
- The day's summary in the journal tells the place worked at the most that day, a mon's Box card its favorite place, the one it spent the most time at, and the Trainer Card shows Kanto: each place's icon, bright once worked a day at, and the four legends, bright once caught.
- Cozy mode sets all of it aside but the card's Kanto.

- Key items come with your progress and are never used up, but for the Master Ball.
- The ball you throw is a Poké Ball, a Great Ball with the second badge, holding a mon half again as well, and an Ultra Ball with the fifth, twice as well.
- A Master Ball comes from Silph Co., another with the Hall of Fame, and a third from Professor Elm with the Unown Report full, each kept for Mewtwo, Mew, and Johto's legends (Raikou, Entei, Suicune, Lugia, Ho-Oh, and Celebi), whom it holds for sure, once.
- HM Surf, with the fifth badge, brings three wild mons in four of a place with water's own, and now and then a Lapras; HM Flash, at 10 species caught (or from Professor Oak, kept as `flashGift`, once Erika's gate waited a week), lights Rock Tunnel on the way to Erika and does the same in caves.
- Bill's S.S.
- Ticket lets your rival's S.S.
- Anne stop come; its captain's HM Cut clears the tree before Lt. Surge's gym and finds an item behind a bush once a day of work at a grassy place; the Secret Key, from Cinnabar Mansion, opens Blaine's gym.
- The ticket and the key are no longer listed as to come once the ship or Blaine is behind you.
- The Itemfinder, at 30 species, makes Pickup find something every 30 turns, a place's own item one time in two, an evolution stone of it still kept one time in six.
- The Super Repel, at 50 species, passes over a wild mon of a species you have caught one time in two, picking another, so new ones come more.
- The Safari Pass, with the fifth badge, lets the Safari Zone's rarest come on its days.
- The Bicycle, at a 15-day streak, brings wild mons every 15 to 30 minutes of work, unless /pokemon bicycle off puts it away;
  - Professor Oak tells it on its own as it comes, what it does and that Settings (in a terminal, /pokemon bicycle off) puts it away, his button opening Settings at its World section, unfolded, and the bike helmet only once it's told (the outfit waits for `keysTold` to hold it).
- The Bag lists the ones held, each with its picture, and the ones still to come.
- Each one, and each rod past the Old Rod, is told as it comes: a toast saying when it came and what it does, several at once named together, a note in the Journal, and Professor Oak under the scene, with a button opening the Bag once it's open.
- What a save already held as this came is told already.
- Cozy mode keeps the balls and sets the rest aside, telling only the balls; the rest are told once it ends.

- Professor Oak stands right under the scene of the Pokémon tab, ahead of the buddies' rows and the Egg's and a present's, so the band's 💬 leads to him in view.
  - He tells what you've won as it comes: each Trainer level and what it opens, Fast Travel opening, key items, each gym's badge with its TM, the story's rewards of items (Mr. Fuji's, the Hideout's, and Silph Co.'s), the first Hall of Fame, and each outfit earned.
  - To a save from before your trainer, he tells of the trainer to make.
  - Each comes with a button to the tab it's about, and Got it.
  - A turn of the story comes in a gold bubble: the Hall of Fame, Kanto's and Johto's, Professor Ivy's call and the Orange League won, Johto waiting, and Professor Elm's three Pokémon.
  - A level that opens more than one tab, Lv. 2 (the Box, whose card trades a mon away as a code too, the Pokédex, and the Party) and Lv. 3, tells each with its own button.
- In Cozy mode, which asks nothing of you, each news goes on its own once it has shown 3 minutes, kept in his notes like everything he tells, and the next comes; Got it still sends it sooner.
- His news waits its turn, up to eight, Got it bringing the next, each Trainer level reached at once told in its turn, and with more waiting his row says how many, ✔ Got all done with every one this session knows of at once (what Cozy mode sets aside waiting on);
  - while the desktop's band shows the mon, a 💬 and how many wait sits beside its ⇧ Pane, a press on either moving the mon to the pane, where he tells them.
- He also tells, once a save, what a happening means the first time it comes:
  - the rain, a downpour, a rainbow;
  - a Bug, Pickup's find, a bite on the line, the Day Care pair's Egg;
  - the mon tiring as the context fills and waking refreshed, a faint;
  - a wild mon's first hit on yours (HP, how it comes back, the Pokémon Center, and a Potion);
  - the story's first battle with your rival or Team Rocket;
  - a mon reaching a buddy's level while none is picked, a buddy's first game, its bond's steps, its Helping Hand, its share of a berry, and its gift;
  - a mon on show that evolves other than by level, a favorite berry, a trick, a shiny, a Ditto unmasked, the mon of the day;
  - and each special mon, Abra, Dratini, the legendary birds, and the rest, with how it comes.
- Cozy mode hears only of what it has.

- Once the Pokédex is open he calls early each week, on one of the week's first five answered turns, the same one in every session and told by one of them, its turn picked by the week: the kinds you first caught the week before, the Pokédex's count, and the type with the most kinds still to catch in the wild with a place of the journey one of them is found at (no place in Cozy mode, which sets the journey aside), or a word on a quiet week.
- As the kinds caught pass 10, 25, 50, 75, 100, 125, and 151 he rates the Pokédex, once each, with the same kind of hint, a save meeting the ratings past some of them hearing the highest alone (`dexRated`).
- A call and a rating keep the facts they were told with, so his words stay as he said them, and count as milestones in his queue.
- Everything he tells is kept the first time he tells it, the newest 30 under `oakNotes`: his Lab lists them all, the 📜 Notes beside his buttons opening it while the Lab is open (not in Cozy mode, which sets it aside), the Journal shows them among its entries and under its Oak filter, and `/pokemon oak` lists the newest ten.

- A terminal's session with no desktop has no row under the scene, so Professor Oak speaks in toasts instead, `🧑‍🔬 Professor Oak: …`, once the session has settled, 30 seconds after it starts, as the desktop app may yet join it by then.
- A session counts as a terminal's only once a terminal is seen drawing it, and the desktop never: one nobody sees, as a `-p` run, or the desktop app's before it joins, has the desktop's words and leaves Oak's news, What's new, and the look to the desktop.
- In a terminal's session: the oldest news waiting first, each leaving the queue as it's told and kept in his notes, the next one 15 seconds after, so a level opening three things never floods the screen, and none once the desktop comes, each claimed from the queue as read again just before it's written, so two terminals never both tell one.
- His notes keep both his words, the desktop's and a terminal's where they differ, each surface reading its own.
- His words there name the commands where the desktop's name a tab or a button, like `/pokemon gyms` for the Gyms tab, and each tab's first look is said once ahead of the first reply of its command, like `/pokemon box`.
- A Trainer level reached names its commands in its toast there, like `Try /pokemon bag, /pokemon use.`, but for the levels whose commands Oak's word after it names (Lv. 2, 3, 4, 8, 9, and 10), and so do the toasts of a gym opening, a Plateau run, an errand's pick, a present, an Egg ready, a key item, and a wild mon in a new trainer's first battles, till four kinds are caught.
- A hungry or lonely mon on show whose auto feed or auto pet is off says so once in a toast, naming the button there is on the desktop, the command, and the auto, and again only once that meter is back over 30, the dips told kept under `needsWarned` for every session, so a second session or the next says nothing more of one;
  - never in Cozy mode, nor while it's down or asleep, nor with a berry or a pet on its way, nor in a session nobody sees.

- The desktop's Pokémon tab has the Today strip at its top: today's place, the day's quests done, your streak of workdays, and the first errand running, in one line (`/pokemon today` says it in words), the Egg keeping its own row, a click anywhere on the line, or its ▾, lit as the pointer comes over the line, showing the quests still to do, the errands, the story's next steps, and what Team Rocket holds under it.
- While focus is on the strip says Today alone, the day behind ▾, the minutes left over the 🎧 in the corner.
- Under it, in any mode, a line says what another of your sessions has on its strip worth a look, with its folder: a wild mon that walked in of a kind not caught yet, a legend, a shiny, or one of the story's (no Bug and no bite), or a battle with a trainer, Jessie and James's motto included.
- That session keeps it under `elsewhere` in the store, written again every 5 seconds while it lasts, while another session is open, and taken away as it ends; the others trust it 15 seconds, so a session closed mid-battle leaves no line behind, and tell it once in a small toast, but in Cozy mode.
- While a trip is still to take today, a ✈ Trip in the strip opens the map.
- On the Indigo League a wild battle takes its line while it lasts: the foe, its level and types, and how the mon facing it fares by type.
- Cozy mode leaves the strip out.
- The Settings tab has a search field that filters the settings as you type, and each section's title folds it away, as last left in any session.
- **Buttons**, a section of its own in Settings, folded at first for a new player, places each of the pane's buttons shown now:
  - on the top row, with its name and its marks (Journal (3), Box (✨2), Gyms (!), Settings (!)), 10 at most there;
  - or in the corner at the pane's foot, as its icon with its marks short beside it (📓3, 📦✨2, 🏟!, ⚙!), its name told over the corner under the pointer; the corner wraps onto more lines as it fills, the scene giving up its rows;
  - the Ranch, the Lab, your room, Friends, and the photo can be off, the Box still opening the Ranch, the Pokédex the Lab, `/pokemon room` the room, and `/pokemon photo` taking the photo; Settings, the way in to this section, can't;
  - with 10 on the top row, Top is greyed for the rest, and more than 10 saved there stand in the corner past the tenth, Settings never among them;
  - listed in three groups a row apart, the top row's, the corner's, and those off, each in its order; ▲ and ▼ trade a button's place with the one before or after it in its group, dim at the ends, and a button moved to another place goes last there;
  - by default the tabs stand on the top row, the Garden and Friends aside, which stand in the corner left of the 🏡, 🧪, 📞, 📷, and 🎧; a new one keeps its gold frame wherever it stands;
  - saved under `buttonPlaces` and `buttonOrder`, kept when a backup is put back and taken in by every open session; Cozy mode lists only the buttons it shows.

- The story runs alongside the journey, once the gyms open with the Trainer Card.
- Your rival Blue waits at six stops: Route 22 from the start, Route 24 with one badge, Vermilion Harbor's S.S.
- Anne with two and the S.S.
- Ticket (from Bill, an errand on Route 24 after the stop there; a save whose rival won that stop before tickets needs none), its captain giving HM Cut, the Pokémon Tower with three, Silph Co.
- (on Route 5, at Saffron's gate) with five, and Route 22 again with all eight, on its next day, whether or not you've been to the Plateau yet.
- His starter is the one that beats yours, growing as he does.
- In Johto, once Professor Elm's pick is made, Silver, the red-haired boy who ran off with the one strong against yours, waits at five stops by Johto's badges, as in Gold and Silver: Cherrygrove City from the start (`silver1`, his name `???` till you beat him there), Azalea Town with one badge, the Burned Tower with three, Goldenrod City with seven, and Blackthorn City with all eight. His team grows from that one mon (Lv. 55) to six (Lv. 67 to 70), Gastly, Zubat, Magnemite, Sneasel, and Kadabra joining, the one he took evolving on the way; picked in another session, his team follows. Each stop is a story beat as Blue's are, 10 Trainer XP, counted in the Trainer Card's Johto story bar.
- Team Rocket's plot runs from a grunt after the fossils at Mt. Moon (one badge) to the Rocket Hideout under Celadon's Game Corner (four badges: two grunts, then Giovanni), the Pokémon Tower where they hold Mr. Fuji (three grunts, once Marowak's ghost there is at rest), and Silph Co.
- (five badges: two grunts, then Giovanni again).
- With the Silph Scope, Marowak's ghost blocks the Tower first: it can't be caught, but worn out it rests, and the Channeler gives you its Cubone at Lv. 25; run from, it waits at the Tower for your next day there.
- Each stop comes on its place's day once the one before it is done, instead of a wild mon, and your work battles it as it does a gym's leader, a stop of several trainers bringing the next with each encounter until done.
- A trainer battle, a gym's, the Plateau's, a rematch, the Battle Tower's, or the story's, is kept under `battleOn` as it starts and as each of the trainer's mons goes down, so a session closed or restarted mid-fight, `/reload-plugins` too, picks it up as it starts again within an hour: the trainer sends out the mon they had out, at full HP, and a toast says the battle goes on.
- A session still open keeps its own, and one killed outright, its mark left behind, hands the battle over as soon as that mark goes stale, a minute and a half on; one older than the hour is let go, never as a loss.
- Lost or run from, a stop comes again the next day, wherever you are, and one missed at its place, as on a short day with no encounter, comes on the next day of work.
- The places move on only with days you work, so a weekend or a holiday skips nothing.
- Each trainer beaten gives an item, and each stop won Trainer XP; the Hideout a Rare Candy and the Silph Scope, Mr. Fuji a Soothe Bell and a Poké Flute, your rival's S.S.
- Anne stop the captain's HM Cut, and Silph Co. a Lapras at Lv. 15 and a Master Ball.
- A stop waiting at a place you take a Fast Travel trip to comes there too.
- All six of your rival's stops won give the Rival Ribbon, Silph Co. the Rocket Buster Ribbon.
- Once you are in the Hall of Fame, with Silph Co. won, Team Rocket returns in three stops, each on its place's day: two grunts in Celadon City's Game Corner (a Rare Candy), a grunt and the Rocket Executive Archer in Cinnabar Mansion (a Max Revive and a Rare Candy), and Giovanni alone on Route 23, his team up to Lv. 65, who leaves a Lucky Egg once beaten.
- The journey's Story bar counts them from the Hall of Fame on; legends come on trips once the story before it is won.
- Your rival writes once a week, from the week you first beat him, the Journal open and out of Cozy mode, which sets his letters aside with the story: on the week's 6th to 10th answered turn, the same in every session and told by one (`rivalLetter`, kept on a restore), a letter goes into the Journal under its Letters filter with a small toast, and he drops by with it, his picture, an envelope, and the letter over the scene for 12 s, unless a battle is on, telling how he trains and what he caught, on the road to the Plateau, as the Champion's rival once you are, or with Team Rocket back.
- With debug on, `/pokemon letter` has him write one now.
- Jessie and James, with Meowth, come now and then once a week, their mons growing with your badges.
- Before their first mon comes out they say their motto over the scene, a beat at a time, no wild mon, Bug, or bite coming meanwhile and no mode switched: the first time the whole of it, about 30 seconds, Jessie and James alone taking turns, James with a rose, then Jessie naming herself, James beside her with a rose, their last line together, and Meowth popping up between them, saved as said under `rocketMotto` once it ends;
  - every time after from their names on, about 11 seconds.
- The band's narrow row cuts a long line short.
- A terminal's session hears it in one toast.
- `/pokemon story jjmotto`, with debug on, brings them with the whole motto again.
- On the Indigo League a Rocket who beats you steals an item from the Bag, never a key item or a TM, and beating Team Rocket gives back all they hold; the Bag lists it.
- The Bag, the Today strip, and the map tell where your rival and Team Rocket wait next.
- Cozy mode sets the story aside, as it does the gyms.

- Errands are asked by people met on their place's day, and their task then moves on with your work on any day.
- At Mt. Moon, Super Nerd Miguel digs with you for 25 turns, and you pick the Helix or the Dome Fossil; the other comes out with 25 more on a later visit.
- After Brock's badge, the Pewter Museum's scientist on Route 3 gives the Old Amber for 3 Rock-type mons caught.
- On a Cinnabar Mansion day the Lab takes the fossils in the bag and, in 3 hours of your work, brings them all back as Omanyte, Kabuto, and Aerodactyl, taken with one button that says so (🎁 Take both, 🎁 Take all 3) under their pictures and told in one toast, one already in the box as its Rare Candy.
- A girl in Celadon City gives her Eevee for 10 pets and feeds of your mons;
  - after Sabrina's badge the Saffron Dojo's Karate Master, met on Route 5, gives Hitmonlee or Hitmonchan for 10 wild mons worn out before they land a hit, counted only while wild mons hit back, and harder on the Indigo League, where they hit every 25 s rather than 45;
  - and the Magikarp salesman on Route 4 gives his Magikarp at once.
- The starters come as in Yellow: a girl on Route 4 gives Bulbasaur for 15 pets and feeds, a trainer on Route 24 his Charmander at once, and Officer Jenny at Vermilion Harbor Squirtle after Lt. Surge's badge, each at Lv. 10.
- Bill, on Route 24 once your rival's stop there is won and till the S.S.
- Anne's, hands over the S.S.
- Ticket, a scientist in Cinnabar Mansion the Secret Key after Sabrina's badge and till Blaine's, and Mr. Psychic on Route 5, once Silph Co. is freed, TM29 Psychic, once the Bag is open.
- Traders make the trades of Red and Blue, each your mon for theirs at your mon's level: an Abra for Mr. Mime on Route 2, a Poliwhirl for Jynx on Route 24, a Spearow for Farfetch'd at Vermilion Harbor, a Nidorino for Nidorina on Route 11, a Slowbro for Lickitung on Cycling Road, and at Cinnabar Mansion a Raichu for Electrode, a Ponyta for Seel, and a Venonat for Tangela.
- A trade asks first, backs the save up, and waits while a mon of the kind they give is in your box, one that ran away too; the Bag tells of one only once you can make it. A guest shown in Free or Cozy mode is none of yours to a Trader, neither the mon they want nor one like theirs.
- **The truck**: once Lt. Surge is beaten, on any day at Vermilion Harbor, the journey's or a Fast Travel trip's, an old truck stands by the S.S. Anne's pier, under the scene below whoever else is there, and alone on the band when nobody is (hooks/truck.js, its picture in truck-art.js). 🔍 Look under the truck finds a rusty bolt the first time, and Lenny stamps his truck rumour a MYTH. 1500 answered turns later it stands there again with a pink glimmer under it, and the look finds Mew: in your box at Lv. 30 if none of yours is there (one that ran away comes back, and one only shown as a guest in Free or Cozy mode gives the found one its place), or, with one, at play with your mon a while, leaving 3 Rare Candy. Either way Mom hangs a photo of the truck among your room's posters, first of them, and Lenny crosses MYTH out, stamping it TRUE, in one stamp if Mew was found before he stamped the bolt. Then the truck is gone for good. A look is claimed (`truckClaim`), so two sessions never take one twice, and waits while a backup is being restored, saying so. The truck is read again at each sync while it may stand (not in Cozy mode, before Lt. Surge's badge, or once Mew is found), and a count of turns begun past the save's own, as a backup restored leaves it, or a look with none, as a broken save may hold, begins again from the save's, written under the same claim. A restore whose box has no Mew of yours brings the truck back as the backup had it, so Mew can be found there again. A look runs once at a time in a session, so a double press takes one; the save's count of answered turns is read for the truck apart from the turn's own. In the terminal, where it isn't drawn, `/pokemon truck` looks under it and says what it found, and Lenny's hint there names `/pokemon travel` and `/pokemon truck`. Cozy mode sets it aside.
- Meanwhile on their place's day the Trader stands under the scene with no Trade button, saying kindly that you have one of your own and to take good care of it, as they say when you meet them too, never what they want then.
- The mons come at the games' levels: the fossils' at 30, Eevee at 25, Hitmonlee and Hitmonchan at 30, Magikarp at 5; one of a kind already in your box comes as a Rare Candy instead once the Bag is open, and before that is only marked in the Pokédex.
- A task done, the museum's, the girls', Miguel's, or the Lab's, waits for you to take what it gives, wherever you are: the person stands under the scene with its picture and a 🎁 Take button, or `/pokemon pick` takes it.
- The fossil errands wait for the Bag to open, the gifts for the Box.
- On the desktop the person stands under the scene of the Pokémon tab with their picture, what they say, and their task's bar: on their place's day, for a while after they speak, and until you pick what they offer, with a button for each, or /pokemon pick, what they say in a speech bubble.
- The Bag lists the errands running, and who still waits, unnamed: where, and in how many days of work, or after which badge; the Today strip names who is at today's place, and /pokemon map and the map of Kanto mark their places with 💬.
- The desktop's band has them at its left end, small, beside the Egg: their short name, the task's count and a short bar, or the pick's buttons.
- A ✕ by the person's name, under the scene or on the band, sends them off till tomorrow, in every session, as the shared `errandsHidden` store key keeps it; while they hold a pick or a reward for you it asks first, ✕ Send off and Cancel in the place of their pick's choices. What they hold still waits for `/pokemon pick`, and the Bag lists them with their 🎁 Take, or ↩ Call them back, which brings them back under the scene today. Professor Oak's row is not one of theirs.
- A Trader says what they want in a speech bubble, and under it stand the two mons, You give over yours and You get over theirs, an arrow between, and 🔁 Make the trade under them, which asks first, its Yes and Cancel side by side; on the band, with no pictures, the button names both, 🔁 Poliwhirl ➜ Jynx. While the mon they want isn't in your box, it stands grey, as the Pokédex shows one seen, with a line in the place of the button saying to catch one and come back, and the band has no button for it. While debug is on, `/pokemon errand try <trade>`, like `tradeJynx`, shows that Trader under the scene in this session alone as if you had the mon they want and not theirs, their buttons asking as a trade does but trading nothing, the save left as it is; `/pokemon errand try off`, or debug off, ends it.
- Pointing at the person, on the band or under the scene, shows what their task asks and what it gives, like the dojo's wild mons to wear out and Hitmonlee or Hitmonchan in return, how to take, pick, or trade what's done, or why a trade waits, in a card the desktop reveals by itself, nothing moving.
- Cozy mode sets them aside, their progress kept.

The Shiny Charm comes with every mon of the Pokédex caught but Mew, as the games give it,
told once: shiny wild mons and Eggs then come three times as often.

- A shiny chain, as Let's Go's catch combo, is the wild mons of one species caught one after another, saved under `catchChain` as `{ key, n }` for every session.
- A catch of another species starts a new chain of one, and one of the chain's own getting away, left uncaught for its stay or its turns, or run from, ends it, said once it was 2 or more;
  - one that leaves for another reason, as your mon dozing off or fainting, a buddy's row the band can't draw, a switch of the mon on show, or a restore, leaves it be, and so does a Ditto in its shape.
- From 2 in a row its species takes a quarter of the encounters left after the mon of the day's, half from 5 on, at a place where it comes wild, the journey's or the day's trip's, anywhere it comes wild in Cozy mode, a Repel turning it away half the time as any kind caught, in its female form as often as the pool has it, and from 5, 10, and 20 its shinies come two, three, and four times as often, each told as it is reached and kept in the journal.
- A chain is only of a kind that comes wild, so a catch of an event's or a reason's alone, as Porygon, Lapras, or Delibird, leaves it as it is.
- From 2 on auto catch leaves a plain wild mon of any other species be: a kind in your box that no quest of the day (while quests are on) and no running errand wants, as one to catch any wild mon, one of a type, or the Museum's Rock types, never a kind still to catch or let go, a shiny, a legend, the mon of the day, an event's or the full moon's, a Bug a failed command called, a Ditto in disguise, one of the story's or a reason's, your own come back, or one fished, a catch of which leaves the chain as it is.
- Its worn out toast says so, and `/pokemon catch` still throws a ball, which ends the chain.
- From 5 on, as its shinies come more often, the Today strip and `/pokemon today` count it, like 🔗 12× Pidgey ✨3×, with a line behind the strip on what it gives and what ends it; Cozy mode has it too, its strip showing the count beside a new trainer's next step.

Each day one wild species not caught before that day is the mon of the day, the same in
every session. Once the Pokédex is open, it takes one encounter in eight until it is caught,
says so as it walks in, and its catch goes in the journal. The Pokédex and `/pokemon dex`
name it, and caught it shows ✓ for the rest of the day.

Your work does the fighting. Each tool call and each answered turn banks a move, two at
most, and the mon spends one every 6 to 8 s on a random move aimed at the foe. Each hit
shrinks the HP bar over the foe's head. A common foe takes about 3 hits, a legendary about 10.
A small toast names each move till four species are caught, and after that only a battle's
first on each side.

- A wild mon is met at your Trainer level and 5, up to 3 levels more by chance (Lv. 15 to 18 at Trainer Lv. 10, the levels past it bringing looks alone, so no higher), never under its own first level, as a Pidgeotto comes at 18, and under the level it evolves at, so Caterpie and Weedle stay under 7 and Metapod and Kakuna under 10.
- A legend or a mon an event brings comes at its own level if higher.
- Caught, a mon joins your box at the level it was met at; one of yours that comes back keeps its own.

`/pokemon catch` throws your ball, a Poké Ball, or a Great or Ultra Ball as the badges bring
them. The odds rise as HP falls. At full HP any but the Master Ball breaks free, and a worn
out foe at 0 HP is a sure catch. The ball rocks once per shake
before it clicks shut or the foe breaks out.

- A wild Abra or Kadabra seen off teleports away where it stood, in the same ring, rather than walking off.
- The foe leaves after 4 minutes without a hit, 90 s after it's worn out, after 4 turns end without a catch, when the mon falls asleep, or on `/pokemon run`.
- One worth the catch stays longer, each of the three times so many times over, the most of what it is: a legend three times, a shiny twice, and half again a kind still to catch or not in the box, the mon of the day, one of the story's or a reason's, an event's, or the full moon's, Cozy mode too.
- `/pokemon feed` waits until it's gone, and so does an evolution that comes due.

- The Pokédex counts wild mons only, seen when one shows up and caught when you catch it.
- A caught species joins your box at the level it was met at, unless it's there already, and its line in `/pokemon box` shows ◓.
- `/pokemon <mon>` still picks any mon, and a mon evolved from a caught one keeps its ◓.
- Releasing a mon keeps it in the dex, and raising that species again shows ◓ too.

- Each species of the 151 has research tasks (`research.js`), shown from Trainer Lv. 4 and never in Cozy mode, which asks no reading of it, though they count all along;
  - saved under `research`, one entry a species: its counts by event, the best each task read from the save reached, the places it was caught at, and the day an event counted once a day last counted.
- What happens is noted as it happens and saved once a minute (`RESEARCH_TICKS`) and as the session ends, read with the save as any session last left it just before it's written, a session's saves one after another; a restore under way, or landed since the read, has nothing written over it.
- The Pokédex tab draws again only as a ★, a ⭐, or the mon opened changed, and under its grid the entry, the research, the types, and the legends stand each in a frame, the research's dots and the types' bars each starting at one place.
- The tasks and their tiers: seen (1);
  - caught (1, 3, 5, 10 for a kind that comes wild, else 1, by the Pokédex's catches);
  - caught at night (22:00 to 6:00) and in the rain (1 each, a kind that comes wild only, the rain while the weather is on);
  - caught at different places (3);
  - petted (5, 15, 30: a pet on the scene or of a buddy, and one on the Ranch once a turn's time per mon across the sessions (`ranchPets`), as its friendship has it);
  - its favorite berry eaten (1, 5, 15, on the scene or the Ranch);
  - the level reached (25, 50, the best record of the kind or a form of it);
  - seen evolving (1, a kind that evolves, by the evolutions saved);
  - days together (3, 10, 30, the best record's);
  - days out on the Ranch (1, 5, 15, counted once a day while its tab shows it by day, the band being to look at);
  - battles won with it in your team, the mon on show and the buddies out (1, 5, 15, a trainer's battle);
  - and seen using its signature move (1, 5, 15), by your mon, a buddy, a wild or trainer's foe, or the Card's partner.
- The signature moves are one of each kind's own moves, in `SIGNATURE_MOVES`.
- One more task follows the first type (1, 5, 15): a Grass, Water, Electric, Fire, Rock, or Ground mon's chore started, a Fighting one's sparring or tree punching, a Psychic one's teleport, a ghost's fading, the chores as the Ranch gives them;
  - a flier perches instead;
  - and one with none of its own makes friends (1, 3, 5), read from the friendships the Ranch saved under `ranchPals`, those made before the research too.
- Twelve groups of favorites have one more of their own: Magikarp's leaps (10, 25, 50), Slowpoke's and Slowbro's fishing, Snorlax's naps across the path, Jigglypuff's lullaby, Ditto turning into your trainer, Eevee's evolutions caught (1, 2, 3), Drowzee and Hypno's pendulum, the Nidoran families keeping close to their mate, the diggers digging, the ghosts startling a sleeper, Zubat and Golbat hanging under the eaves, and the Squirtle line squirting a fire friend.
- An event counts no more once every task counting it has its last tier, so a night owl's ways on the Ranch leave the save as it is.
- The signature move, the type's task, a favorite's own, and the days on the Ranch count once a day (`daily`), the day kept in the entry's `days` under the task's key; counts saved before a task was daily, as its day unsaved tells, are cut to one (`dailyTrimmed`), a ⭐ resting on them worked out anew, what was told and given staying so.
- Every tier reached is a point, 15 make a species researched (`RESEARCHED_AT`), and every tier of every task its gold ⭐.
- The rain's task, set aside with the weather off, keeps the points it has, and a ⭐ asks nothing of it while it's aside.
- A kind's ★ and ⭐ are told once each, marked in its entry as told; one reached while the research doesn't show is told when it next does, more than three at once in one toast and one line of the Journal, their items given together, owed as one till the Bag opens.
- As a session ends, its research is saved with none told, the next session telling and rewarding it, so the little time an end has never cuts a reward short.
- A session saves the research only as it read it, else works it out anew from what another saved meanwhile, so none is told twice.
- What a task reads from the save is kept at its best, so a mon let go or raised again keeps its research, and the first save of the research reads the whole save at once, telling none of it.
- A species becoming researched, or reaching every tier, is told in a toast and the Journal (`research`, under Catches).
- No task asks for a shiny: the research brings them, a species researched getting one more roll at a shiny as it comes wild, fished, or crawls out of a command as a Bug, and one with every tier three (`RESEARCH_ROLLS`), each another 1 in 128 on top of the Shiny Charm's and a chain's;
  - none while the research doesn't show, before Trainer Lv. 4 or in Cozy mode.
- A special mon (Snorlax, Lapras, Abra, Porygon, Dratini, the fossils, Ditto, Gyarados, and the legends), never shiny of its own as it comes of itself, at its place, on the road, surfing, in a downpour, or by the Super Rod, gets those rolls alone, without the Charm's or its own (`shinyRoll`), one an event or the full moon brings rolling as any other, and the Old Rod's Magikarp its own;
  - Ditto, only ever in another's guise, none;
  - a kind that comes only by evolving or as a gift gets nothing of them, and its toasts say none.
- A ⭐ once reached is kept in its entry, so a mode bringing a task back never takes it away nor gives it again.
- A species researched brings a Rare Candy, and every tier of it another Rare Candy (a random evolution stone before 1.4.5), owed till the Bag opens as Professor Oak's quiz's are; the first save's are given none.
- Each tier reached is also a point of Trainer XP (`RESEARCH_XP`) from Trainer Lv. 4, those of the tasks set aside too, none while Cozy mode is on and all of them once another mode is back.
- Under the Pokédex's goals the research shows its count as a bar, and its filters the kinds still to research or researched.
- A kind opened shows the task nearest its next tier, and by its level (`REVEALS`) its favorite berry from 3, its signature move from 5 with a ▶ playing it in the entry, a field note from 7, the newest English entry of PokéAPI's saying other than the Pokédex's, read with its entry and kept under `dexNote`, an empty one for a kind with none, so it's never asked for again, and its shiny colors once researched;
  - the cells' ★ and ⭐ as saved, so none shows before it's told.
- The ranks' perks (`PERKS`): from 25 kinds researched the three nearest their ★ named under the goals; from 50 a wild kind seen, picked by the first session to ask that day and kept under `shinyDay`, so it stays the same all day in every session, getting a shiny roll more that day, Professor Oak saying which; from 100 a catch of the chain's own counting two, a count stepped over told all the same.
- Professor Oak drops by the Ranch with its tab open, by day and dry, about once in 90 minutes, never with your trainer or a wild visitor there, nor staying as the meadow is resized, walking up beside a mon out, picked by the minute, which stands and waits for him till he leaves, to a spot dry and in front of the barn for a person his size, on the shore by one in the water, or with none to a spot in front of the barn, his notebook out for half a minute, then off the way he came.
- As he gets to the mon, a "!" over him and the mon looking up, its kind is observed for its research, the task "Observed by Professor Oak" (3, 6, 10), and a line of what he wrote of it goes in the Journal under `research`, no toast, from `oaknotes.js` (a favorite's own, its first type's, or any mon's);
  - both once across the sessions, the visit's minute claimed under `ranchOak`, as every session with the tab open sees the same visit.
- Professor Oak tells of the research the first time a mon is opened in the Pokédex or `/pokemon research` is asked, and speaks again as 10, 25, 50, 100, and 151 are researched, each once.
- The ranks on the Trainer Card: Research Assistant from 1, Field Researcher from 10, Senior Researcher from 25, Lead Researcher from 50, Professor Oak's Right Hand from 100, and Pokédex Scholar at 151;
  - its records count the kinds researched, and 25 of them earn the field coat, a top in khaki with its tails to the knees, 50 round glasses (`specs`), their rims in a color of your own (`specsColor`, the clothes' colors, those earned too, offered only while they're worn, gold to start), 100 a magnifying glass by the right hand (`lens`), and 151 Professor Oak's lab coat over a red shirt (`oakcoat`), with the Oval Charm, a key item that counts every other step of an Egg twice;
  - the research's settling keeps the count of kinds researched in `S.researchedCount` for it.
- The Pokédex lists by research too (`researchOrder`): those seen short of their ★, most points first, then those researched, then those with every tier, then those not seen, each by number, the order shown only while the research does; a kind with every tier has its entry framed in gold and a gold spark drawn into its picture's top right corner.

A band too short even for a shrunk mon is a line of its name, level, and meters, naming the foe
it faces in a battle, like "· vs. wild Rattata", or a trainer's mon as theirs, and on the
desktop with the Catch and Attack buttons after them.

- On the desktop's band the mon's level and meters keep a column as wide as Catch and Attack, so the mon stays put as a battle or a meter's button comes and goes, and its picture stands on the band's floor, its ground in line with the decorations running on beside it.
- Pointing at the mon shows its card there as one line, its name, level, and HP, standing over the picture's top.
- The Egg, or the mon just hatched for a moment after, a present, the person of an errand, and an evolution's button stand at the band's left end, as many as fit beside the scene and its meters without running under them: a narrow band lets the person go first, then the present, then the Egg, the present and the Egg going back into the scene as in the terminal, but a person waiting on your pick stays past the present, and the evolution's button names the form alone.
- The band is as tall as they are, and the mon's card keeps clear of them, left out in a band too narrow for it.

- The battle needs a wider strip than the mon alone.
- A band 80 columns wide fits every pair, a narrower one only the smaller foes, and under about 40 columns no encounter comes.
- The desktop's pane draws the scene as a picture that fills its width, so there every battle fits, the picture scaling down for a big foe.
- It grows with the pane only up to 7.92 CSS pixels a pixel; past that the scene widens on its left instead, its ground, scenery, and decorations running on, and a wild mon takes longer strides to come in as soon as before.
- The pane's top buttons wrap onto a second line when their names don't fit on one, and go as their icons only once two lines aren't enough, or while focus is on; an icon names its tab in a chip to its left as you point at it, nothing in the row moving.
- Under 48 columns the pane draws compact: the Today strip as icons and numbers, and the big rows' pictures smaller.
- The frames, the speech bubbles, and the bars take their colors from the app's theme, light or dark, and with debug on a small DEBUG sits in the pane's bottom left corner, and in every other tab's.
- With more Claude sessions than this one open on the save, a dim 🔗 and their count sits there too, pointing at it naming their projects; each session keeps a mark in the store, rewritten every 30 s and gone 90 s after its last, one dated ahead of the clock, as a clock set wrong once leaves, counting as no session.

</details>

<details>
<summary>Sprites and sizing</summary>

All 151 gen 1 Pokémon are included, plus `pikachu_female` and `venusaur_female`. Names
match the source folders, so use `mrmime`, `farfetchd`, `nidoran_female`, and
`nidoran_male`. Gen 2's 100 come too, in `hooks/frames-johto.js`, built from their GIFs
(Unown as its A, its other 25 letters and ! and ? in `hooks/frames-unown.js`, and no female forms); till Johto opens, only the ones Kanto leads to show:
the gen 2 evolutions of Kanto's mons and the babies an Egg holds. The rest stay out of
`/pokemon list`, the guests, and Transform till then, unless `/pokemon new` asks for one.

- Each terminal cell holds two pixels with `▀`/`▄` half blocks, and the mon paces inside a 40 column strip, a big mon's at full size as wide as it takes for your trainer to walk in beside it, up to 49 for the widest, where the band has the room.
- The Desktop app has no cell grid to paint, so it draws the same pixels as an SVG, 4 px per pixel, with the level and meters beside it as text, each run of a color repeated down the rows sent as one rectangle, its start written as a move from the last one's end where that's shorter, and the colors painted one over another, the one with the most pixels first, so a run reaches under the pixels of the colors painted after it.
- How often the frame is looked at, and sent or drawn when it changed, is `/pokemon motion`'s, and a picture is made at most once a tick: the draw after a look takes the picture that look made, as late as a second after, rather than making it again.
- A new frame draws again only the pane or band showing the scene, which read its count from `$.state` as they draw, not the mod's tabs, which draw again only when what they show changed, as another session's save is checked every 5 s, so a turn's streaming reply isn't kept waiting behind them;
  - and only a subagent's model steps pass through the mod, for its party mon's thinking dots.
- The build crops each 32x32 GIF to the smallest box that fits all its frames, so the band height depends on the mon.
- Diglett is the smallest at 7 rows.
- Fearow, Gyarados, and Pidgeot are the tallest at 17.

- `/pokemon size small` draws the band at half size, laid out just like the full-size one. kitty and Ghostty draw the small band as a real image, so every pixel stays. iTerm2 3.7 and older can't, because of an iTerm2 bug that freezes the image on its first frame.
- Newer iTerm2 builds, nightlies from 2026-09-18 on included, draw the image once you set `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1`, for example in the `env` block of `~/.claude/settings.json`.
- Every other terminal gets half blocks, because many of them, like the xterm.js ones in VS Code, Cursor, and Obsidian, print the image as rows of boxes.
- That flag makes Claude Code send images to every terminal and report them drawn, so the mod can't tell, and it goes by the terminal's name instead.
- `/pokemon images on` or `off` overrides that guess.
- Inside tmux the mod sees only tmux, so it draws half blocks unless you turn images on.
- In half blocks the small band shrinks no shorter than a full-size Diglett, since a half-size mon in half blocks is too small to read.
- In a small band a wild mon stands as tall as it would as your mon on show, so a wild Snorlax beside a small Jigglypuff is a small Snorlax, and the band grows taller to fit it while your mon keeps its size.
- At any size, a band too short for a big wild mon, as in the Desktop app, shrinks the wild mon to fit rather than your mon with it.

- When the pane is too short, the whole scene shrinks to fit in half blocks, and so does the small band in other terminals.
- Each shrunk pixel takes the most common color of its block.
- Ties go to the color at the middle of the block, so lines stay unbroken, and then to the darker color, so outlines survive.
- Each eye shrinks to one dot of its pupil, its darkest color or on a dark face its brightest, with the rest of the eye painted over as skin, so a shrunk mon never loses its eyes and both come out alike.
- An eye drawn as a line keeps the middle of the line.
- A mon whose eyes facing you are all bigger than a 2×2 dot, like Machoke or Jigglypuff, shrinks its eyes with the rest of it instead, so they keep their shape.
- The thought bubble, the Zs, and the berry aren't shrunk with the scene, as they'd break into specks: a shrunk band draws them from smaller art of its own: a smaller round bubble with 3 px icons and a pixel of room around them, 3 px Zs, and a 3 px berry.
- Below 4 rows it shows a line of text instead, like `Pikachu Lv 12 ●●●●○ ♥♥♥♥♡`, or `Abra Lv 35 fainted ○○○○○ ♡♡♡♡♡` for a fainted mon.

</details>

## The game in detail

Everything the README sums up, feature by feature, in full: each point one thing the mod does.

### Your first day

- Professor Oak welcomes you in the mon's pane and asks how you'd like to play.
- In Trainer and Free mode he then asks your name (in Free mode first whether everything opens at once or a step at a time), lets you make your trainer, has you pick a difficulty, and has you pick your partner: Bulbasaur, Charmander, or Squirtle, each showing off its move in turn in Trainer mode.
- In Free mode any of the 151 may be your partner, legends too: under the three the welcome lists them all, as the Pokédex does, and the one you click stands in a gold frame with its button to choose it. ◂ Back in the top left corner takes you a step back, keeping what you picked, and on the desktop his first page has a ▶ Pokémon Intro button, the theme to play in the background, with another take on it beside.
- Once your partner is chosen, his last word fits the way you play, and says what happens from then on: while Claude works, your mon grows and wild mons turn up.
- Cozy mode's welcome is short: from Oak's greeting straight to your partner, any of the 151 as in Free mode, your trainer's look rolled for you, and no name, difficulty, or birthday asked, each yours to set later with `/pokemon name`, `/pokemon look`, and the Birthday section in Settings or `/pokemon birthday`, as a birthday skipped in any mode is.
- In the terminal the welcome comes a line at a time: how to play, in Free mode `/pokemon showall on` to open everything at once, the difficulty and your name but in Cozy mode, and your partner, `/pokemon choose eevee` taking any mon in Free and Cozy mode.
- `/pokemon mode free` or `/pokemon mode cozy` switches the welcome's way to play as it goes.
- Your trainer gets a look rolled at random, `/pokemon look roll` rolling another of the same gender, the one before kept as a preset.

### Your trainer

- Make your trainer as you start, and change the look any time with 🎨 on the Trainer Card or `/pokemon look`: pick each part or roll the dice, and keep your favorite looks as presets.
- Your trainer stands on your Trainer Card and now and then walks over to your mon: with a coffee in the morning, to celebrate a badge, or to cheer through a battle.
- They ride by on a bicycle for a Fast Travel trip, raise the ball over a special catch, the one they caught it in, with a shower of sparkles for a legend, hop at a new Trainer level, now and then bring the berry over when you feed your mon or a buddy, putting it down in front of them, at most once an hour, and reel in a bite with a fishing rod.
- They wear a bobble hat in Winter and hold an umbrella in the rain, eat a pączek on Fat Thursday, splash and get splashed on Dyngus Day, and gesture when clicked on the card, which says so till your first click, and where a click on your partner has it hop with a flourish of its type: embers for a Fire, bubbles for a Water, and so on, a mon of two types taking them in turn, and the next shows off its signature move, the one its kind is best known for, like Pikachu's Thunderbolt or Meowth's Pay Day.
- Cozy mode keeps your trainer off the strip, so the scene is your mons' alone.
- New clothes, hairstyles, and accessories come as you play: from Trainer levels, gym leaders, the story, your Pokédex and its research, the journey, the year's holidays, and friends.
- Professor Oak tells you of each, the creator marks each new choice with a ✨ till you wear it, or till ✔ Mark all as seen clears them all at once, and it shows what's nearest to earn next.

### Three ways to play

- Pick one as you start, and switch any time in Settings or with `/pokemon mode`.
- Switching loses nothing: what one mode sets aside waits for you in the others, and Professor Oak tells you what changes.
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
| Professor Oak's Lab | From Trainer Lv. 4 | Same | Set aside, with Oak's 📜 Notes |
| Buddy visits | Yes | Yes | Yes, without spars, gifts, or a growing bond |
| Autos (catch, hatch, open, feed, pet) | Off until you turn them on; feed and pet up to half | Same | On, Cozy keeping its own choices; feed and pet up to a berry and a pet short of full |
| Evolving on its own | Off until you turn it on | Same | On |
| Toasts | Everything, or the important ones | Everything, or the important ones | Only the big moments, What's new among them |
| Professor Oak's news | Waits for Got it | Same | Moves on by itself after a while |

### Your mon

- Your mon walks beside the transcript and acts out what Claude does.
- Its buddies show and play in rows under it in the Pokémon pane, on the desktop or with `/pokemon pane`; the band above the prompt shows your mon alone.
- Pet it and feed it now and then, and it grows with every answered turn, until one day it evolves.
- Each kind has a favorite berry for you to find, a pet brings one of many reactions, some its types' or its own kind's, a mon fond of you learns tricks to play as you pet it, and every year to the day after you met, a buddy brings it a cake.
- Your journey has its day too, a year from the first mon you met: a cake, Professor Oak's look back at all of it, and a gift.
- Standing idle, it now and then shows off its type: embers for Fire, rising bubbles for Water, a Ghost fading to half, snowflakes for Ice.

### Trainer levels

- A new save starts with your mon alone.
- Your first wild mon caught brings Lv. 2 at once, with the Box and the Pokédex, and the Party outside Cozy mode; no number of turns brings it.
- Right after your partner, Professor Oak asks your birthday (not in Cozy mode), and answered or skipped, the first wild mon comes at once, a plain one of where you are; otherwise it comes about a minute into the work.
- Till you've petted and fed your partner, caught that mon, and looked into the Pokédex, the Today strip lists them as your first steps, ticked one by one, unfolded to start with until you fold it. In Cozy mode, for a new trainer below Lv. 5, they are the last pet and berry given by hand, the first catch, and the Pokédex and the Box looked into.
- From there everything you do earns Trainer XP, and each level opens something new, with an emblem that grows along.
- `/pokemon trainer` lists every level and what it opens, and the Today strip, or `/pokemon today`, names what the next one brings, as a bar on the Trainer Card and in Settings does with the XP left.
- On the desktop what a level opens stands in a gold frame until you first see it: a tab's button until you open the tab, and a setting, marked ✨ New, until you close Settings with it in view, as one a search or a folded section hid stays new.
- What one session has seen, the others have seen too.
- Lv. 10 opens the Challenge.
- The leaders you've beaten take a rematch once a day each, and the Elite Four and the Champion too once you're Champion, their mons fully evolved at five levels over your best mon, each win bringing an item, and a win against every one the Rematch Master Ribbon.
- The Battle Tower runs battle after battle till one is lost, each trainer a level stronger than the last: faces you know for the first seven, the Tower's own six trainers for the next seven, then anyone of them, an item every seven wins, and your best streak on the Trainer Card with a ribbon at 10, 25, and 50.
- The card's Work rhythm section reads back how your work spreads over time: this month against the one before, the turns of each month as a row of bars and the best of them, the hours of the day you mostly work between and the day of the week, the hours a day of work comes to, how the tool calls and the turns went, the longest stretch without a failed call and the most failed calls in a row, the tokens and the model with the effort levels its turns asked, the day you reached each Trainer level, and the busiest day of all.
- Each month gone by is summed up in the Journal too, as a week and a year already are.
- Cozy mode, which sets the journey's reckoning aside, leaves all of it out.
- The card's Bonds fold names the mons you have worked beside the longest, counted by the days they were really out with you, and under them the ones you let go for good, each with its days and the day it went.
- The card's trophy case keeps it all: the Hall of Fame, the Elite Four beaten, rematches, the Tower, and your longest run of wins.
- Both wait in the Gyms tab, its button marked (!) while a Tower run goes on, and between a run's battles the next one, with your streak and best under it, a Potion, and a way out wait over the scene, as at the Plateau.
- Cozy mode sets them aside with the gyms.
- Past the Challenge, Trainer levels go on to 20, each bringing a look rather than a feature: the Green, Silver, and Crystal card themes at 11, 14, and 17, a gold rim, a halo, and gems for your emblem at 12, 15, and 18, neon clothes at 13, a Master Ball pin at 16, pastels at 19, and at 20 the Pokémon Master emblem, rainbow sparkles round it, and the title on your Trainer Card.
- Levels reached together are told together, in one toast and one word from Professor Oak, and wild mons grow no stronger past Lv. 10.

### Professor Oak

- Professor Oak stands under the scene of the Pokémon tab with news as it comes: each Trainer level and each tab it opens, Fast Travel, each key item, rod, and badge with its TM, the story's rewards, and the Hall of Fame, each with a button to the tab it's about.
- His news waits its turn right under your mon, Got it bringing the next; while your mon is on the desktop's band, a 💬 beside its ⇧ counts what waits.
- The first time something happens, like the rain, a Bug, a bite on the line, a wild mon's first hit, your rival's first battle, or a mon ready to be a buddy, he tells you once what it means, and each tab greets a new trainer with a word on what it's for, the Ranch's naming its ⓘ and the Lab's what it holds first, the day's assignment and what to catch next.
- In Cozy mode his news moves on by itself after a few minutes.
- With more news waiting, his row says how many, and ✔ Got all is done with them at once.
- Early each week he calls about the week gone by: the kinds you caught, your Pokédex's count, and a hint of what's still missing and where to look.
- As your Pokédex passes 10, 25, 50, 75, 100, 125, and 151 kinds, he rates it, and every one of the 151 caught earns his diploma, framed in gold at the top of the Pokédex, the Pokédex Master Ribbon, and a Trainer Card framed in double gold.
- Everything he tells is kept as his notes, in his Lab, which 📜 Notes beside his buttons opens, in the Journal's Oak filter, and with `/pokemon oak`.
- In the terminal, with no row under the scene, he tells his news in toasts instead, one at a time, naming the commands where the desktop has a tab or a button, and the tips, a Trainer level's toast, and a new trainer's first wild battles name them too.
- Come back after a few days away and your mon has a heart over its head for you, while he says how long it was and what ripened in your garden meanwhile.
- Once a week he asks *Who's that Pokémon?*: a shadow in his row and five names to pick from, a berry for a right guess, and the answer either way once a day has gone since he asked, on another day, or before next week's comes.
- From Wednesday, once a week, his type quiz: which of four types, buttons in his row, is super effective against one; a berry for the right one, and the answer either way once a day has gone since he asked, on another day, or before next week's comes.
- From Friday, once a week, his lore quiz: a question on the history of Pokémon, three answers as buttons in his row; a berry for the right one, and the answer either way once a day has gone since he asked, on another day, or before next week's comes.
- And now and then, being an old professor, he gets a name wrong, and owns up to it the next time he speaks.

### Professor Oak's Lab

- Trainer Lv. 4 opens a Lab tab: the 🧪, by default at the Pokémon tab's foot, left of the 📞, and framed in gold till the tab first shows, and a 🧪 button under the Pokédex's goals open it, so the top row stays as it was (Settings' Buttons section can move the 🧪 to the top row or turn it off). Cozy mode sets the Lab aside, and `/pokemon lab` says so there.
- At its top his lab as a room seen from above and in front, as the Ranch is, 160×96 pixels drawn a whole number of CSS pixels a pixel, up to 4, in layers: the back wall with its window, his research map, the posters, the corkboard, and the bookshelf; the floor with the table of three Poké Balls and his desk with a PC and a mug of coffee; and over them Oak, a visitor, the incubator, and the examination table. While the tab is open on the desktop the room moves on a frame every 2 seconds, Oak walking up to 4 pixels a frame from station to station and staying 20 to 48 seconds at each: his desk, the Poké Balls, the corkboard, and the incubator, the examination table, the aquarium, the terrarium, and the telescope while the room has them. He blinks one frame in seven, steam rises off the mug, and the PC's screen flickers. Your shiny mons show shiny on the corkboard, in the tanks, and visiting. The room is drawn again only when it changes, and a frame not drawn yet holds the next back.
- **Day and night**: the window shows the sky of the hour, dawn, day, dusk, or night with stars, and once the telescope is in the moon and a shooting star now and then on a clear night; and the rain while it rains; a warm light at dawn and dusk and a dark one at night lie over the room. From midnight till 6:00 Oak walks to his desk and naps there, Z's over him.
- **Visitors**: about once in 5 minutes Daisy, Mom, or a mon of your team, not on show, a buddy, or away, walks in by the left, stays 40 seconds with a line under the room, and walks out, a mon put on show, picked as a buddy, or away meanwhile gone at once; a mon watches the fish once there is an aquarium.
- **Growth**: the room grows with the research: at 20 kinds researched an aquarium with up to 3 of your caught Water kinds, at 40 a terrarium with up to 3 Grass kinds, both changing by the day, and at 75 a telescope, the moon and shooting stars in its window at night.
- **A closer look**: on the desktop a region over the room (touch-client.js, Client `lab-spots`) shows a card at its top while the pointer rests on a thing of it, those in front first (hooks/lab-art.js `labSpots`): Oak, what he's doing at his station, on his way, or dozing, and a visitor, Daisy, Mom, or a mon of your team, with what they say; each photo on the corkboard its mon, the day, his note and its kind's research level, its click (`lab-photo:<i>:<mon>`) opening the Pokédex in front on that kind's entry; the telescope, the incubator, the examination table with its mon, the aquarium and the terrarium with their kinds, his desk (the day's assignment and the research desk's lines), the table of Poké Balls (what to catch next), the bookshelf (the tip of the day), his map and posters (a pin for every 6 kinds researched, and the rating), and the rest of the corkboard, each card wrapped at 44 columns; a click on any but a photo (`lab-spot:<thing>`) does nothing and draws nothing again.
- **Studied mons**: each mon back from a day of study is kept with its day and a note of his (`specimens`, the last 200, by the day it was due back, so once though a backup put back sends it again, and kept when one is): the newest 8 as photos pinned to the corkboard, and from Lv. 6 the Lab's 📌 Studied mons section, each with its day and note, the rest counted. Out of Cozy mode, a kind's entry in the desktop's Pokédex tab ends with his latest study of it, 📌 its day and note.
- **Today's assignment**: picked once a day (`labTask`) among your Box's kinds the research knows and hasn't finished: the task counting what you do nearest its next tier, a catch's night and rain and Oak's own observations left to chance, and a task counted once a day only when one more, not counted today yet, reaches its tier; the nearest of several by the day. It's done as the research is saved with it reached, or at a turn's end, told once across the sessions, and pays a thing from his bag: an Oran or Pecha Berry, a Potion, a Super Potion, or now and then a Rare Candy.
- **What to catch next**, a short line each: the kinds at today's place still to catch, up to 6; up to 3 mons of the Box at most 3 levels from evolving into a kind not owned, as *Charmander +2 → Charmeleon*; and up to 3 stones a mon waits for, ✓ for one the Bag holds.
- **Research map**: on the picture, a map of Kanto with a pin, place by place in the journey's order, for every 6 kinds researched; and posters at 50, 100, and 151 kinds caught, and a blue one with a star at 25 kinds researched. Your trophies and his study of your week are in your room.
- **Specimen**, from Lv. 6: every 3 days he picks a spare mon of your Box of a kind the research knows, one still to research first: none on show here or in another session, a buddy, out working for a subagent, picked for the party or assigned to an agent, kept on the Ranch, digging at the Ruins of Alph, offered back to the team after a battle, or down, and none while a battle is on. It's away a day (`specimen`): off the Ranch, the subagents' party, the mon put on show in another's place, the battles' switch-ins and gym picks, and no trade, errand, or party add takes it; one evolving meanwhile stays away as what it became. It comes back with 3 of his observations for its research and a thing from his bag; put on show or picked as a buddy meanwhile, it comes back at once with neither. `/pokemon specimen ask` (Settings' Game section) has him ask first, the 🧪 marked `(!)` till the Lab's 🔍 Send or `/pokemon specimen send` sends it; an ask lapses after a day. Cozy mode sets it aside, a mon away then about as any other till Cozy ends.
- **Incubator**, from Lv. 8 (`incubator`): an Egg beside the one carried, warmed by your work's time, 4 hours for a common one and 6 for an uncommon one, a rare one only once it's upgraded for it (8 hours). It grows with the research, an upgrade at so many kinds researched, each showing on its picture: at 10 a better heater (the time ×0.75, a blue lamp), at 25 Oak's own Eggs after 25 turns (brass feet), at 50 the best heater (×0.5, a brass rim), at 100 rare Eggs (a gold star), and at 151 shinies twice as often, a second roll at an Egg's shine as it goes in (a gold dome); the Lab names its level and the next upgrade. Empty, it takes the line's first Egg it may while you carry one (with none carried the line's next is carried first), or after 40 answered turns (25 once upgraded) one of Oak's own, rare only once it takes rare ones; ready, it waits till you carry no Egg, then comes to you ready to hatch. One session at a time moves it on, reading it again first, so two sessions never lose or double an Egg. Cozy mode sets it aside.
- **Incubator helpers**, from 1.3.0: mons of your Box out of your party help at it in two roles at once, each a job of its own as the garden's are (hooks/incubatorwork.js, hooks/play/incubatorwork.js). 🔥 A Fire mon warms the Egg in it while it still warms, the work's time counting 1.3 to 1.7 times by its power, its pace +0.25 for an Egg of a mon sharing a type with it and +0.1 while an Electric mon powers beside it, a turn past its strength going on at your own pace; it tires by the hours it warms, no more than the Egg still needs, 6 to 14, and rests 6 to 30 hours; of two sessions at the incubator together, only the one that saves its turn has its helpers work. A helper that warmed an Egg you carry, evolved, is named on it as what it became. ⚡ An Electric mon powers beside a Fire mon warming, tiring a turn each turn, and powers it while it stands empty, no Egg of the line going in: an empty turn counts twice as often as its pace goes past one (30% to 70%), Oak's own Egg is, once in three, of a mon sharing a type with it, else a tier rarer as often as half that (common to uncommon, and uncommon to rare once it takes rare ones); it tires by the turns it powers, 30 to 70. The registers hold the Fire and Electric kinds of gens 1 and 2, 22 and 17, each with its gifts out of 5 (🔥 warmth and 🪵 embers, ⚡ power and 🔋 charge, 😴 rest in each) and its favorite Eggs, those of its types; ranks Novice, Lab assistant (20 hours warmed, 300 turns powered), a twentieth faster, and Lab expert (60 hours, 900 turns), a tenth faster, each told in the Journal. A role with no work, the Fire one with no Egg warming and the Electric one with the incubator neither empty nor warmed beside it, holds no helper and says it waits. Its helpers take turns, are picked by hand, or none, as in the garden, a mon working one job at a time. They stand beside the incubator in the Lab's picture, the Fire mon on its left breathing a flame at the dome, the Electric mon on its right with a spark, both behind a visitor, Oak tending it from the right, and the incubator's card names who works; the INCUBATOR section has each role in a frame of its own, as the Garden tab does, and `/pokemon incubator fire` tells a role, `auto`, `manual`, `none`, a mon named, or `list` as `/pokemon garden` has them. Up to the last three Fire mons that warmed an Egg go with it once it comes to you (`warmedBy`), and its hatch in the Journal names them. Kept under `incubatorWork` as { roles }, keeping top-level fields this version doesn't know, written under its own claim; the incubator's own record keeps its `warmers`. Cozy mode sets them aside with the Lab.
- **Tip of the day**, under its title as the sections are: one of 40, by the day's place among them, the same all day in every session, on what the mod does and on Pokémon themselves; a tip of a feature not open yet, as the Bag, the Garden, quests, or buddies, waits for it, the next open one standing in.
- **Pokédex rating**: his latest rating, as told at 10, 25, 50, 75, 100, 125, and 151 kinds caught (`dexRated`), or as the kinds caught have passed a step he hasn't told yet, and how many kinds the next one is away; before the first, when it comes.
- **Ball registry**, from 1.4.7, folded in a frame of its own under the rating (`lab-balls`): the mons of your Box (no guest, none gone) by the ball each rests in (`shownBall`, a mon with none noted, caught before 1.4.0, in a Poké Ball, as a dim line says), most first, a tie in the balls' order, each with its icon, a bar of the most and its count (`ballRegistry` in hooks/labwork.js, nothing saved); under them, once Kurt gave his box or one of his balls is in it, his seven balls, those not in your Box faded (`itemSvg(item, { faded })`), and once all seven are, a ball rack under the lab's window, his balls on it (`rack` among the lab's trophies), the frame gold and a line saying so.
- **Research desk**: the research's lines under the Pokédex's goals: how many kinds are researched, and the rank's perks, the kinds nearest their ★ and the shiny of the day, the same lines drawn in both places.
- **Studied mons, quizzes, and archive**: the studied mons in a frame under the research desk, the three quiz shelves a frame each under a Quizzes section of their own, and his notes in a frame in the archive, each folded under its title till pressed, as the tab keeps it in every session (`tabsOpen`).
- **Who's that Pokémon?**: each week's mon once shown, 12 at most with the rest counted, this week's shadow among them, its name with a ✓ for a right guess, and this week's as a shadow while it waits for one. Weeks are kept from 0.94.0 on, under `quizShelf`, kept when a backup is put back: a quiz answered or shown already goes on at the next turn, a right guess made in another session still earns its ✓, and a try-out by the debug `/pokemon quiz` stays off.
- **Type quiz**: each week's answer once given or told, the newest 4 with a ✓ for a right pick, and how many were right (`typeQuizShelf`, kept when a backup is put back).
- **Lore quiz**: each week's question once answered or told, with its answer, the newest 4 with a ✓ for a right pick, and how many were right so far (`loreQuizShelf`, kept when a backup is put back).
- **Notes**: his newest 10 notes, newest first, by day with their times, the older ones counted. 📜 Notes beside his buttons opens the Lab with them unfolded, from the Lab's own level, not in Cozy mode.
- The room alone moves on between its frames; what the tab shows is read again only as the save changes.
- A save past Lv. 4 as 0.94.1 first loads hears of the Lab's new work once (`labWorkTold`), with the specimen and the incubator as its level has them; Lv. 6's and Lv. 8's words tell of them as they come.
- Level 4's word from Oak tells of the Lab with the Eggs, so his queue of 8 still holds all of levels 2 to 4. A save already past Lv. 4 as 0.94.0 first loads hears of the Lab once in words of its own (`labTold`, kept on restore); a Cozy save that reached Lv. 4 in Cozy hears of it with level 4's word once Cozy ends, one past Lv. 4 before 0.94.0 in its own words at the first load after Cozy ends, and neither again; a save whose level 4 word still waited keeps a note of the Lab's own words too.

### Your room

- From the start, but in Cozy mode, which sets it aside with its button, its tab, `/pokemon room`, and its news, the 🏠 first in the pane's corner, a button newer than an order saved in Settings standing where it starts (Settings' Buttons can move it to the top row or turn it off) and `/pokemon room` open your room in Pallet Town, a tab drawn as the Lab is, 160×96 pixels in layers, from the parts the two share (rooms.js): the door to the stairs, the window with the hour, the weather, the stars and the moon by night, the posters, a shelf of plushes, a wardrobe, the TV on its cabinet, the PC on its desk, the bed, and a rug.
- While the tab is open on the desktop it moves on a frame every 2 seconds: your trainer, in your look, stands by the TV, by the PC while Claude works, and from midnight till six sleeps in bed, the head on the pillow, eyes shut; your mon on show stands about the room, a hop now and then, or sleeps on the bed with its Zs; and by day, about once in 150 frames, Mom comes to the doorway for 15 frames with a word under the room. The room is drawn again only when it changes, and a frame not drawn yet holds the next back, as the Lab's.
- **Decorations** (roomdecor.js), all earned by playing, none bought or picked:
  - a plush of each of 12 families (Pikachu, the three starters, Pidgey, Clefairy, Jigglypuff, Gastly, Eevee, Dratini, Magikarp, Snorlax) once every one of the family is caught, four on the shelf, the one of your favorite mon's family first;
  - a poster for becoming Champion, and a map of Kanto for a day's work at each of its 25 places;
  - a photo of the truck at Vermilion Harbor once Mew is found under it, unlisted till then;
  - rugs for a best run of days of work of 7, 30, and 100 days (Poké, Great, and Ultra Ball), the best one laid;
  - consoles by the TV at Trainer Lv. 3, 8, and 14 (NES, SNES, Nintendo 64), the latest standing;
  - a berry bush once the garden opens, and a cup on the shelf for 7 wins in a row in the Battle Tower;
  - bedding in a type's colors, its pattern a shade darker, for half the kinds of the type caught, as its silver Type Medal (15), the bed red till you pick one in Set up;
  - walls and floors seen on the journey, yours from the first day's work there: starry wallpaper at Mt. Moon, tatami on Route 5 (the Saffron Dojo's), striped wallpaper at Vermilion Harbor (the S.S. Anne's cabins), checkered tiles at Rock Tunnel (its Pokémon Center's), and Poké Ball wallpaper at Celadon City (its Department Store's).
- **Walls and floor** (rooms.js draws each look, a wallpaper's pattern on the side walls too, in their shade, narrower across as seen from an angle): your room's own sky blue walls and light planks at first, the Lab's cream walls and dark planks kept for him; from the start 5 colors of wall (sky blue, mint, peach, lilac, cream) and 5 floors (light and dark planks, sand, blue, and pink carpet), and those seen on the journey.
- **Set up your room**, a section folded at first (`roomSetupOpen`): a row for each part with something earned, Automatically first: the walls, the floor, and the bedding, as choices of one of those you have, without Automatically; the rug (plain or one earned), the console (none or one earned), as choices of one; the posters and the plushes, each put up or taken down, two on the wall and four on the shelf at most, one more waiting for one to come down, and Automatically showing the first two posters earned in the list's order, the truck's photo first; the bush and the cup, on or off. What you set is kept under `roomSetup`, earned ones alone shown, and Automatically gives a part back to the room.
- **Trophies**, on the picture: the badges won in a case on the back wall, each in its gym's color; the League's cup on the shelf once you are Champion; Omanyte's, Kabuto's, and Aerodactyl's fossils once caught, on the wardrobe; and a gem on the window sill for each legend caught.
- **Clicks** on the desktop (`roomSpots` in room-art.js, the boxes the things take, over the picture in a touch-client.js region as wide as it is): the pointer over a thing names it, over the box it is on where a thing has two; a click on the wardrobe opens the look's editor, on you the Trainer Card, on Mom at the door a call to her as `/pokemon call mom` places it, under the pane's scene while the pane is shown, else in a toast, as on the band or with another call ringing, a call on the line the pane shows left as it is, the pane brought to the front for the call there or one ringing at its foot, the card and the call waiting for Trainer Lv. 3 as their buttons do, a section saying so till then; on anything else its section under the room, one at a time, closed by its ✕ or a click on it again, but on your mon, the TV, the window, and the door, whose clicks do something each time (session alone, `roomDetail`), and closed once its thing is gone, as the Egg hatched or a guest left: the badges with their pictures, leaders, days won, and the mons that won them; the League's cup, the Hall of Fame and the Plateau's wins from the trophy case; the Battle Tower cup, its streaks; the fossils and the legends, the card's lines of them; the plushes, posters, rug, console, and bush, each of its kind earned or how far along, the rug with your run of days and the console with your Trainer level; your mon, its level, food, and happiness; the TV's line of the day, one of 8; the PC, your week; the window, the hour and the weather, rain after several tool calls failed close together, a heat wave after test runs passing one after another; and the bed, the hours you sleep, the same as Professor Oak's nap (rooms.js).
- Under the room: how many decorations are earned of all, and the three nearest with a bar of how far along each is and what it asks.
- **🖥️ Your week**, Professor Oak's study of it on your PC, a click away: this week's time of work and turns, and last week's up to the same weekday, from each finished day kept (`workDays`, the last 14, kept when a backup is put back) and today's tally, with a finished day still waiting for today's first turn to fold it; the hour you worked most; your 3 tools used most; your run of work days; and Oak's word on the hour you work, as a night owl, an early riser, through the afternoon, or in the evening, with more or a lighter week than the last.
- **Mom's news**: every 30 seconds, as the Trainer level is checked, a session reads what is earned against what Mom told already (`roomTold`, one session telling it as two look at once) and queues her news of each new thing with Oak's (`room:<its key>`), in her own row under the scene, her picture and name in his place, a 🏠 See your room button, and her words of how it came: a plush she sewed for a family caught whole, a League poster she framed, the map she hung, a rug she found, a console she got you, a berry bush she potted, the Tower's cup she put up, bedding she sewed, and a wall or a floor from what you told her of the place you saw it, the bedding, the wall, and the floor with Pick it in Set up your room on the desktop. A terminal hears it in a toast, 👩 Mom. Her words go in the journal, not in Oak's notes. A save's first look, as one from before the room, keeps what it earned untold, but for the looks of its journey's places, told together in one news (`room:looks:<keys>`); Cozy mode leaves it all till Cozy ends.
- Till the first click on a thing of the room, a dim 👆 line under the picture says they take clicks (`roomTapped`). The tab's first look in a save the guide started tells of the room, its trophies, and setting it up; in a terminal `/pokemon room`'s first reply starts with a word of its own.
- **Life in the room** (0.95.1):
  - the TV is on from six in the morning till midnight and off while you sleep, its words then saying so and a click turning no channel; on, it shows its show's mon on the screen, the day's show one of 8 by the day, a click on the TV showing it and each click after turning to the next (this session alone, `roomChannel`);
  - once a Porygon is caught, the TV shows, the first day it is on after (not while you sleep, when it is off; caught from 21:00, a later day you are here) and till a click that day turns to another channel, the card of the episode that will not air: Porygon asleep on a still dark blue screen under its Zs, nothing on it moving or flashing; and the first evening from the card's day on, the TV's words add a caption to watch with the lights on and sit far from the screen. Mom's news, looking in every 30 seconds, gives each its day (`porygonTv`: { card, caption }), whether or not the room is open then, so each comes once;
  - your mon moves a minute at a time (30 frames), by the minute's hash, among the rug (twice as likely), the TV, the bookcase, and the bush once it flowers; asleep on the bed from midnight till six; a click on it pets it as the scene's does (`pet-<mon>`), a dozing mon left asleep, its section staying open with its meters;
  - your party's mons not out for a subagent nor on show, two at most, rest small on the bed, or on the rug while you sleep;
  - once a day of all sessions (`roomSnack`, claim roomSnackClaim) Mom's first visit brings cookies: a plate on the desk 12 frames, your mon beside it, then 8 food, as a berry's is 20, paid as a feed's gains are;
  - after a night's 3rd answered turn, Mom's sandwich on its plate in the cookies' place, her folded note beside it (`momSandwich`), till the first look from 6:00 finds it eaten; a click on the plate or the note reads the note, its section gone with the sandwich;
  - the Pokédex's bookcase in the front left corner, a book for every 4 kinds caught in Pokédex order, in its 4th kind's first type's color, 22 on a shelf; a click says how many are caught and when the next book comes, and where Mom's binder or your herbarium stand in some books' room, that they do; once Mom sent her card binder, it stands at the lower shelf's right end, 3 books shorter, and a click on it shows its page; once your herbarium is complete, it stands there too, green, at the right end or before the binder once it's there, 3 books shorter again, and a click on it shows its cards;
  - the berry bush beside it as grown as the garden's furthest plot: bare soil, a sprout, a bush, in flower, and ripe, its berries in the ripe berry's color;
  - the calendar's happenings (events.js): Winter's tree, Halloween's pumpkins, Valentine's hearts over the window, New Year's fireworks and Programmers' Day's bits in the window, a Pikachu balloon on Pokémon Day, the posters upside down on April Fools', pączki on Fat Thursday, a bucket on Dyngus Day, toy blocks on Children's Day, and a cake on your birthday; a click on one says the event;
  - the season in the window: snowflakes December to February, blossoms March to May, falling leaves September to November, none in summer nor while it rains.
- **Your journey and the window** (0.95.2):
  - the things of your journey where they belong, as the Bag has them: the rod in hand always, by the wardrobe, its color by its tier; the Bicycle against the bed; the S.S. Ticket and the Safari Pass pinned by the wardrobe; the Secret Key on the door; on the bookcase the Silph Scope, the Legend Radar, a Master Ball while you have one, and the Oval Charm; a click on any lists them with where each came from;
  - the Egg you carry in a nest under the desk, shaking once ready to hatch; a click says how far along it is;
  - the Mystery boxes from friends Mom keeps till your Bag opens, wrapped on the floor by the rug; a click says how many (0.95.5);
  - a friend's partner visiting the scene (`S.visitor`, not a buddy's play nor your team's own visit) comes up to the room too, small, on the floor right of the rug; a click says whose it is. Your mon, your party resting, and the guest are laid one over another by depth, the nearest on top and taking the click, over you and the Egg too;
  - rain falls three or four pixels a step and the season's snowflakes, blossoms, and leaves drift down two or three pixels a step, swaying, all off the window's bars and the sill's gems, drawn in front (the window's own rain left out), a whole round in 24 frames so the last step leads on to the first; a step every third frame, on the frames a hop draws the room anew anyway, your mon's or your party's resting, as each change sends the desktop the whole tab (measured: 30 tab sends a minute down to 20, 11.9 down to 7.8 KB/s with the room open); the PC's screen while you work, a ready Egg's shake, and the Zs step with it (measured with you at the desk: 30 down to 20, 11.7 down to 7.8 KB/s);
  - at dawn and dusk, curtains open and no rain, two warm shafts of the low sun run from the window across the floor in the light layer;
  - curtains gathered at the window's sides, drawn over it by a click on the window (`roomCurtains`, every session), the room dimmed a little and the window's weather, its happenings' sparks, and the sill's gems with their clicks hidden;
  - a click on the door hangs a do not disturb sign on its knob (`roomQuiet`, every session): Mom doesn't come up, and one at the door goes back down at once, her snack uneaten, so no cookies, no friend's partner shows, and your mon stays on the rug; a click again takes it down;
  - 📷 in the tab's bottom corner, as the Ranch's, "Photo of your room" over it while the pointer is, saves the room, its light too, as a page, as the Ranch's photo does.
- Mom tells of more than 3 things come at once in one word (`room:many:<keys>`), as an update bringing more to earn would, several of a kind counted ("14 new beddings").
- The bed's section tells the beddings earned in one line and the two nearest; the bookcase's says when it is full.
- A press in the room, but a pet of your mon and what opens another tab, draws the room alone, not every tab, and what it saved isn't drawn again as the next refresh finds it changed; the garden's water doesn't draw it again, a bush grown a stage does, here or by another session, with the Garden tab and the Today strip, not every tab, as a plot planted or picked does; your week draws it as each turn ends; pointing at the 📷 draws it without reading the save again.
- In a terminal `/pokemon room` tells in words the decorations earned and the nearest, the TV, Mom's binder and your herbarium once they stand on your bookcase, and your week.

### The phone

- The phone opens at Trainer Lv. 3, Professor Oak telling of it with the Card, Friends, and the Gyms, and its 📞 stands framed in gold as new till first pressed (`corner:phone` under `optionsSeen`); a save past Lv. 3 sees it framed once too.
- The 📞, by default at the Pokémon tab's foot beside the 📷 and the 🎧, opens the contacts under the scene: Professor Oak and Mom, `/pokemon call oak` or `mom` calling from the terminal.
- A call rings a moment, *Calling…*, then shows in the row where Oak tells his news, in its place while it lasts: the caller's picture, their words in a bubble, and *Hang up*; left untouched 10 minutes, it hangs up by itself, so a forgotten call covers Oak's news no longer.
- Professor Oak and Mom are each free once every 6 hours, so a call before work and one at its end both go through. Under their button a line says when to try again by the part of the day, like *🕒 Try Mom in the evening* or *tomorrow morning*, never in hours.

| Contact | Called when free | Called too soon |
| --- | --- | --- |
| 👴 Professor Oak | His most useful tip, *Another topic* giving the next | His short line, with the part of the day to call back |
| 👩 Mom | Your day, today's wins, your mon, and once a day her parcel | Busy but warm: cooking, shopping, in the garden; or Mr. Mime picks up and mimes where she is |

- **Oak's tips**, most useful first, each left out without its fact:
  - a kind not caught yet that comes wild at today's place;
  - the kind nearest its ★ in the research, and its task nearest the next tier;
  - XP to the next Trainer level and what it brings;
  - the next gym or Elite Four member, and the type that does best against their team;
  - the type with the most kinds still to catch, and a place to look.
- **Mom on your day**, the first that fits: a late night (*go to bed*), a long day of 8 hours or more, a weekend at work, a streak of 5 days or more, breakfast before 10, the hours so far.
  - She praises today's biggest win: a badge, a shiny, an evolution, or a catch, named from the Journal with the count from 3 on (3 catches or more when none is named); with none she asks after your mon by its name.
  - Her parcel comes on the first call of the day: Oran or Pecha Berry, a Potion, now and then a Razz Berry, a Super Potion, or a Rare Candy. Cozy mode, which sets items aside, has none.
  - Now and then she reminds you to change your underwear every day.
  - Once Kadabra's card came, on her next call she asks whether her parcel reached you; and on a quarter of her calls, with a Kadabra on show or in your party, she finds all her spoons bent again. Cozy mode has neither.
- **Small talk** takes about one call in four, for both: Oak's lab, his grandson, his poems; Mom's garden, the neighbor, Mr. Mime polishing the kitchen. Oak's topics stay a press away.
- **Calls coming in** are rare, each rung by the session whose turn just ended, a 📳 where the 📞 stands and a toast, none while a wild mon is out or a visit is on:
  - Oak is out in the field about one call in six, and calls back 20 to 60 minutes later;
  - Mom rings on your birthday, once a year, and deep in a night of work, between 1 and 4 at night after 10 turns since midnight, once a night;
  - Professor Elm rings by day with his riddle or puzzle at the Ruins of Alph, once you're in Johto with an Unown letter caught (see Johto above), and on the desktop waits for the pane in sight rather than coming as a toast;
  - *Answer* or the 📞 picks up, *Not now* lets it go, and unanswered it stops after 3 minutes;
  - while a call is on the line, or during Focus, a call coming in waits for a later turn's end, and a session no surface draws rings no one;
  - in the terminal, with the pane out of sight, or while you are placing a call, the words come as a toast, one Cozy mode and quiet toasts let through, Oak's call back counted as his call once heard;
  - Mom's birthday call comes on the day itself, a 29 February one on 1 March in other years, as the Ranch's cake does, whether events are on or off;
  - while a call rings, `/pokemon call` asks you to answer it first.
- **Other contacts**, met through the story, each with their own picture in the call:

| Contact | Met | They talk of |
| --- | --- | --- |
| 👤 The people of the errands: Miguel, the Museum, the Cinnabar Lab, the Celadon and Cerulean girls, the Karate Master, the Salesman, the Nugget Bridge trainer, Jenny, Bill, the Mansion scientist, Mr. Psychic | Once their errand has given what it gives; the Cinnabar Lab once a fossil lives | Their place, the mon they gave you, a tip |
| 🏟 Each gym leader | Once their badge is won | Their type and how to beat it; from Lv. 10 a rematch at their gym |
| 🆚 Blue | Once you beat him on Route 22 | Taunts |
| 👤 Nurse Joy | The next time a mon of yours goes to a Pokémon Center from 0.93.0 on, by `/pokemon center`, `/pokemon revive`, or Cozy mode's own trip | Your team's health, rest and care; the first call after a Porygon is caught, once, a December evening long ago when many little patients came in after watching TV, all of whom went home well (`joyPorygon` in `calls`) |

  - Of those met, up to 4 can be reached each day: picked by the day, the same in every session, and topped up as you meet more that day;
  - each takes one call, with no 6-hour wait, and is gone from the phone till the next day's few;
  - they never ring you, and Cozy mode keeps only Mom and Oak.
- **Little touches**:
  - every 30th call dialed to Oak or Mom is a wrong number: Jessie, James, or Meowth of Team Rocket picks up, in turn, and nothing else is saved;
  - on Oak's calls, the 5th of every 10 dialed, Blue picks up first and shouts for Grandpa a few seconds, and then Oak comes on, his grandson's name escaping him a moment; on the 8th, but in Cozy mode, his granddaughter Daisy fetches him, with a word for your mon when you have one out;
  - between 1:00 and 4:00 at night Oak is asleep and says only that there is a time and place for everything, but not now: nothing is saved, and he is free again by day; a call back he owes waits till then too;
  - one of Oak's small talk lines is about his grandson, whose name he again can't recall at first;
  - on a quarter of Mom's calls, with a mon out and about (not fainted, nor at the Pokémon Center), it calls out a hello on the line and she greets it, in place of asking after it; Daisy's word for your mon waits for it the same way;
  - once you have beaten your rival since her last call, Mom says she heard and asks you to be nice to him;
  - after she left a sandwich on your desk on a late night, her next call once it's eaten asks how it was, once a sandwich, out of Cozy mode (`told` in `momSandwich`);
  - in her small talk, a third of the time (less while your Ranch has mons, as her word on it comes first half the time), she has a word for the season by the month: a scarf in winter, fresh air in spring, water in summer, a jacket in autumn;
  - Mom's very first call opens with her relief that you finally called;
  - Mom remembers finding you up late: called late again she says so, called by day she asks whether you rested;
  - she names the mon you caught last today, from the Journal, asks about the rain while it rains (weather on), and in her small talk now and then asks about your Ranch and how many mons are there;
  - on the calendar's events (New Year, Halloween, Winter, Pokémon Day, April Fools, Fat Thursday, Dyngus Day; events on) Mom and Oak each have a word for the day;
  - on your birthday Oak and the day's contacts start with their wishes, and Mom too when you call her;
  - a leader, half the time, speaks of your strongest mon against their type: worried when it hits their type twice as hard or more, keen when it hits it less, else impressed;
  - once a day, while the Bag is open, Mom's call has a 🍓 button that sends her the berry you have most of; she thanks you then and on her next call; Cozy mode, which sets items aside, has none;
  - the Trainer Card's ribbons Phone Pal, Chatterbox, and Hotline come at 10, 50, and 100 calls talked: Oak and Mom picked up, the day's contacts, and calls coming in answered, but not a busy Mom, Oak too soon or out, nor a wrong number.
- The calls are saved under `calls` and kept when a backup is put back, so a restore never brings another parcel; the day's contacts and who was called are kept there too, as `today`, with `momLate`, the berry `sent`, the calls talked (`count`) and dialed (`dialed`), and whether you have met Nurse Joy (`joy`).

### Gyms

- Eight gym leaders wait along the way, each once your mons are strong enough and, as in FireRed, the way to them is open: Team Rocket driven out of Mt.
- Moon for Misty, HM Cut from the S.S.
- Anne's captain for Lt. Surge (Bill, past Nugget Bridge, has your ticket), HM Flash for Erika, the Poké Flute from Mr. Fuji for Koga, Silph Co. freed for Sabrina, and the Secret Key from Cinnabar Mansion for Blaine.
- A shut door has a few words on why, a riddle more than a recipe, Professor Oak drops a hint of who and where, and after a week of work waiting, it comes to you wherever you work.
- Their mons come out one by one and your work fights them, so the right type matters, and the Gyms tab tells you who to bring.
- Mid-battle on the desktop your Party's mons wait under the scene to switch in, the super effective ones framed in gold with a ⭐ (with less room as a row of buttons by name, and with none, a button switches in the mon of your Party with the edge), and once the battle is over another brings back the one you had on show, and a buddy that stepped in.
- Each badge comes with the leader's TM.
- And past the last badge, someone waits at the top.
- In Johto eight more leaders wait, from Falkner to Clair, at levels past Kanto's League, with their own gates as in Gold and Silver, then the Johto League, and past it, at the top of Mt. Silver, someone silent.

### A journey through Kanto

- Each day of work takes you to the next of Kanto's 25 places, from Route 1 to Cerulean Cave.
- Its scenery stands behind your mon and its buddies, its wild mons turn up more often, and some places have more: a legend, water to fish in, a night sky of their own, or someone blocking the road.
- Days off skip nothing, as only the days you work move you on.
- Along the way, key items come with your badges, the species you catch, the story, and your streak of work: better balls, rods, HMs, a Bicycle, and a Legend Radar, each told by Professor Oak as it comes, the Bicycle with what it does and how Settings puts it away, its helmet after.
- Oak tells you the day before the journey reaches a legend's place, and a legend comes in a flash and a shake, sparkles in its color around it.
- The Trainer Card keeps a Legends section, each with the day it was caught and where, and a ribbon for the three birds and one for all five.
- The Legend Radar, with your first legend met, tells more as you learn more: a rumor of each legend at first, then its place on the map and in the Pokédex once the journey reaches it or Oak tells of it, then its name and every way it comes once you meet it, and the Today strip tells when one is near.
- `/pokemon map` lists the places, and a map of Kanto shows in the Pokédex or its own Map tab, a place you haven't worked a day at yet under fog, its name and its mons unknown, its card telling only how many days of work till the journey reaches it.
- The night sky has the moon in its real phase, and under a full moon Clefairy and Jigglypuff come out more, the Journal telling the night.
- The first time a place you've worked a day at holds something for you, someone to meet, the story, or a place the Silph Scope or the Safari Pass opens, Fast Travel takes you on a trip a day to any place you've worked at, for its wild Pokémon and fishing, and the story and the errands waiting there.

### The Orange Islands

- From 1.5.0, once you are Kanto's Champion and before you set off for Johto, Professor Oak tells of Professor Ivy's call (`orangeTold`, once a save), and with the next day of work the journey sails from wherever it is in Kanto to Valencia Island, south of Kanto. The call waits till today's place is kept, so today's Kanto place is never skipped. The chapter's step runs as soon as it is due, so a short session still hears the call and each island's word.
- Twelve islands (hooks/routes-orange.js) follow one another, a day of work at each, appended to Kanto's places with an `orange` flag: left out of what counts Kanto's 25 (the tour, laps, Fast Travel's opening, the Kanto Tour Ribbon, the explorer's hat), and unknown anywhere, the map, `/pokemon map`, the Pokédex's places, and the rods' places included, until you set sail; the map then grows taller to hold them under the coast, joined by sea lanes, and an island worked a day at stays open to Fast Travel's trips after the chapter.
- Each island has a beach for scenery, gen 1 mons, some fished, and its word the first day there (hooks/play/orange.js): Valencia's Professor Ivy gives the GS Ball, to take to Kurt in Azalea Town, which the Bag keeps till Kurt has it and which he speaks of on his first call.
- On Tangelo Island Jessie and James are after a young Lapras, and on Mandarin Island North Butch and Cassidy hypnotize the island's mons, both story beats of their own, open on a trip there too if missed; from Mikan Island on, on reaching a new island your mon rides Lapras's back over the sea for a minute, the band growing to hold them; Lapras shows only then and in Rudy's trial on the water (from 1.5.3 it no longer waits at the shore all day).
- From 1.5.2, a Crystal Onix waits on Sunburst Island, a story beat of its own (`crystal`, kind `crystal`, told as 💎 Something glittering, and on the map card as something glittering among the rocks) met as a story's spirit is, like Marowak's ghost: while it is due at one of today's places it is every wild encounter, Lv. 50 and drawn in glass (hooks/glass.js, its colors turned to pale blues by how light they are, a glint sweeping across it every few seconds), no ball holds it, and worn out it slips back into the rocks, the beat won, with no mon given; one that gets away comes again at the next encounter that day, and once the island's day is over it waits for a trip back, told as 💎 Something glittering waiting there. Once it's worn out, a glass figurine of it stands atop the bookshelf in Oak's Lab, its words under the pointer. Each spirit's words are its beat's own (`blocks`, `about`, `uncaught`, `rests`, `fades`, `noted`).
- From 1.5.3, once you're the Orange League's Champion, Tracey stays on at Oak's Lab (never in Cozy mode, which has no islands). At the end of the first answered turn of each day of work he sketches one of your caught kinds (hooks/play/sketching.js): those first caught since Drake's defeat first, then the rest by when they were first caught, one a day till every kind is sketched. The sketches are saved under `sketches` as `{ drawn: [{ key, day }] }`, each kind once. A sketch is the kind's sprite in pencil (hooks/sketch-art.js): its outline a hard line, darker parts hatched, lighter ones left as the paper. Tracey stands at his easel by the Lab's back wall, his latest sketch on it, and the Lab tab's ✏️ Tracey's sketchbook fold shows the newest twelve, each on its card with its mon and day, and how many of your kinds are sketched. From 1.6.2 the fold starts with a scene of each of the Orange Crew's trials you won, with the mon that won it, at Luana's the buddy beside it, Danny's with sleds once his race was run, made from the chapter as saved with nothing saved of its own.
- The Orange Crew (hooks/gyms-orange.js) hold four trials, Cissy on Mikan, Danny on Navel, Rudy on Trovita, and Luana on Kumquat, then Drake's Orange League on Pummelo: the journey stays on a trial's island until it is won, its leader taking the Challenge button's place as Red does on Mt. Silver, from the Gyms tab's 🍊 Orange Crew section (🏝️ Take the trial, or 🏆 Face Drake) or `/pokemon gym`, once a mon of yours is at Lv. 55; a run of the Indigo Plateau under way goes first.
- Each trial won gives its badge and a Rare Candy; Drake's six give the Winner's Trophy, Lapras joining your Box at Lv. 40 unless a Lapras of yours is there already, Oak's word, and the S.S. Aqua Ticket told as a key item, the journey coming home to Route 1 the next day. A Champion told of Johto before 1.5.0 keeps the ticket, but sets off only once the islands are behind them (`/pokemon johto` says so).
- Each trial has its own way (1.5.1), told under the Orange Crew in the Gyms tab; from 1.6.1 the battle starts with what it brings the mon on show, as Cissy's targets hit or Rudy's water, and the ends of the practice, the climb, and the race go into the Journal:
  - Cissy: target practice first. Each answered turn on Mikan, once its word is told, your best Water mon fit for it (not fainted, healing, or at Oak's Lab; Lapras at Lv. 40 with none) shoots one of five buoys, hitting more often the higher its level; the battle opens after the fifth shot, and each hit takes 6% off the hits her mons take.
  - Danny: the climb first, a step up Navel's peak with each answered turn once its word is told, ten to the summit, drawn as the peak with its path lit as far as you've come. From 1.6.2 the next answered turn has your best Ice mon freeze the geyser there (Lapras with none), its ice making two sleds, and the five after it are a race down, a stretch each, won more often the happier the mon on show (35% at its saddest, 90% at its happiest). The band shows a snowy slope then, your mon on its sled, Danny's behind it or ahead by the stretches won, and a flag a stretch, gold won and grey lost; a foe on the strip has the island's beach back till it is gone. The battle opens after the fifth stretch, each one won taking 6% off the hits his mons take. A save at the top from before finds the geyser next, and a trial won stays won.
  - Rudy: fought out at sea, your mon on Lapras's back; Electric and Grass mons take his mons down in 20% fewer hits, Fire ones in 25% more, each of a mon's types counted.
  - Luana: a double battle. It needs a buddy fit to fight, and the buddy helping joins every move of your mon as a combo, told once; her next mon waits left of the one out, the battle's strip widened for it. The foes still come one at a time. From 1.6.2 each game your mon and that buddy finished together, their bond as the Party tab tells it, takes 1% off the hits her mons take, 30% at most (hooks/trials.js).
  - Drake: your side is fixed as his battle starts (or goes on after a restart): the mon on show and your Party after it, buddies aside, six at most. When your mon can't fight on, it stays at 1 HP and the next of that side not yet down steps in; Drake's row shows your side as balls. The battle is lost only when none is left.
- The chapter is saved under `orange` as `{ set, ivy, arrived, crew, stages }`: the day you set sail, when Ivy gave the GS Ball, the islands reached, each trial won with when and by which mon, and from 1.5.1 the trials' first parts, Cissy's `{ shots, hits }` and Danny's `{ steps }`, with from 1.6.2 `{ ice, runs, wins }` for his geyser and race, a save from before them starting at nothing; and from 1.6.2 `bests`, the most targets hit and stretches won in a rematch, by leader, and the `buddy` that fought at Luana's with her trial won.
- From 1.6.2, once Drake is beaten, all five take rematches with the rest (`/pokemon rematch`), each trial its own way: Cissy's shots and the race with Danny are thrown all at once as the rematch starts, the best kept and told under the Orange Crew in the Gyms tab, Rudy's is out on the water wherever you are, Luana's needs a buddy, and Drake faces your Party, each with words of their own for it. The Battle Tower's faces and the Rematch Master Ribbon stay without them.
- From 1.6.3 some islands have something of their own (hooks/islandlife.js), Professor Oak telling of it in a bubble as you reach eleven of the twelve, ahead of the rest he has to tell and in place of the last island's; one reached before 1.6.3 has his word at an answered turn there while something of it waits:
  - Pinkan: while it's one of today's places, the mon on show, the crew, buddies, visitors, and the wild mons are drawn in pinks by how light their colors are (hooks/pink.js), the diary's drawing of that day too. A wild mon by chance comes `pink`: protected by Officer Jenny, a ball at it flies back unspent with her words, and worn out it goes home at once, so Auto catch never throws at one, counting for the day's quests as worn out and as caught. A shiny, or one a reason brings (the mon of the day, an event, a Bug), came from elsewhere in its own colors and can be caught. A shiny chain waits meanwhile, a courier scouts none of the island's, and neither the Lab's advice, Oak on the phone, nor Kurt's picks count them as still to catch. The Pokédex marks the island as protected where it says a kind is found, and a trip there says so.
  - Grapefruit: a Snorlax sleeps in the grove by six fruits and eats one at the end of each answered turn there; after the last it's the next wild encounter, awake, whether or not you have one. Caught, or gone, it's over for good: one that got away, had no room for its battle, or whose session closed on it over an hour ago has the islanders give 2 Sitrus Berries and 2 Oran Berries. A session that draws no strip leaves it to one that does.
  - Shamouti: the first three answered turns find the spheres of fire, ice, and lightning, drawn in the sky. At the first answered turn from 18:00 there, or on any island from the next day on, notes drift over the strip and a great shadow rises for a moment, once a save, waiting for a strip that shows the beach: no foe on it, and your mon off Lapras.
  - Shells: each island reached gives one at the end of an answered turn, those behind you all at once. They hang on the necklace on your room's door, whose section names where each is from; the Do not disturb sign over it still takes its own click.
  - What's left unfinished waits for a trip back, and the map's card of the place says so. Saved under `orange` as `snorlax` `{ eaten, met, end }`, `festival` `{ spheres, day, seen }`, `shells`, how many were found, and `told`, the islands Professor Oak told of; a save from before starts at nothing.
- Cozy mode sets the islands aside, as it does Johto.

### People along the way

- At some places someone asks for a hand: fossils to dig out, a few rocks to find, mons to care for, a clean fight to prove yourself.
- They stand under your mon with what they say, and their task moves on with your work, on any day.
- Point at them on the desktop to see what they ask and what they give for it.
- They thank you with a fossil to bring back to life (the Cinnabar Lab revives every fossil you leave with it, all taken with one 🎁 Take both, a kind you have already coming as a Rare Candy), or a mon of their own, which waits under your mon for 🎁 Take or `/pokemon pick`.
- Bill gives you the S.S.
- Ticket, a scientist in Cinnabar Mansion the Secret Key, and Mr. Psychic, on Route 5 at Saffron's gate, his TM29 Psychic; with the captain's HM Cut, once a day of work at a grassy place your mon cuts down a bush and finds an item behind it.
- Traders at a few places swap a mon of theirs for one of yours, as in Red and Blue, asking first, and one whose mon you have already only tells you to take good care of yours.
- As in Yellow the three starters come as gifts along the way.
- The ✕ by someone's name sends them off till tomorrow, in every session, asking first while they hold something for you; the Bag takes what they hold, or calls them back.
- The Bag tells who still waits, and where.
- Some come to you instead.
- Lenny, a boy writing a book on the legendary Pokémon, drops by once you've seen one, and again for each one you catch.
- The postman loses a letter now and then, and a couple of days later your mon finds it.
- And on Grandparents' Day an elderly couple ask you to take their Pokémon on your adventure; it's an absolute sweetheart, they say.
- The mons of your team with a trick of their own drop by the scene too while you work, your mon greeting each with a heart and a puzzled "?": Gengar's prank, Voltorb posing as a Poké Ball, Magikarp's Splash, Ditto's copy, Abra's teleports, Psyduck's headache, Snorlax's yawn, Machop's flex, Jigglypuff's lullaby, Slowpoke fishing with its tail, Mr. Mime's invisible wall, Meowth's coin, Onix too long for the strip, Exeggcute's heads falling out of line, Porygon's glitch, Farfetch'd's leek, and Clefairy's dance.

### Your rival and Team Rocket

- Your rival waits at a few stops along the journey, always a step ahead, his team growing with yours.
- Team Rocket has plans of its own, from Mt.
- Moon's fossils to Silph Co.
- Both come in place of a wild mon, and your work battles them as it does a gym's leader.
- Miss one on a short day, or lose, and they're back on your next day of work.
- On the Indigo League a Rocket who beats you takes an item from your Bag, until you beat them back.
- Once the Silph Scope is yours, Marowak's ghost haunts the Pokémon Tower until your work lays it to rest.
- And now and then, a certain duo turns up with a motto, the first time one of them at a time, before they name themselves side by side and Meowth pops up between them.
- Once you're the Champion, Team Rocket returns for one last plot, its boss waiting for you at the end.
- Your rival also drops by once a week with a letter, read out over the scene and kept in the Journal: how he trains, what he caught, and what he plans next.

### Wild mons and the Pokédex

- Now and then a wild mon walks in.
- Your work fights it for you, and once it's worn out, a Poké Ball catches it.
- A few mons come only for a reason of their own.
- The Pokédex keeps track of the 151, showing all of them, only those still to catch, or only those caught, by number or, on the desktop, by habitat as FireRed sorts them (Grassland, Forest, Cave, and the rest), each drawn as a strip of its scenery over its mons, framed in its color, each habitat complete bringing Professor Oak's word and a Rare Candy, and each day one you haven't caught yet is the mon of the day, turning up more often.
- Catch one species again and again for a shiny chain: from 2 in a row it comes more often where it lives, its shinies twice as often from 5 in a row, three times from 10, and four times from 20, counted on the Today strip from 5, and auto catch leaves other plain wild mons be to keep it going.
- A mighty mon leaves a trail: the last of a family of three from Lv. 50, like Charizard, Gengar, or Alakazam, and a legend at any level, leave specks of their types behind them as they walk (embers, drops, leaves, sparks, wisps), on the scene, in a buddy's row, and on the Ranch.
- A middle form, like Ivysaur or Kadabra, comes wild only once you've caught its first form.
- The wild mons grow with you: the higher your Trainer level, the stronger the ones you meet, up to Lv. 15 to 18 from Trainer Lv. 10 on, and they join your box at the level you met them.
- A kind's entry says where you first met it, under the day it was first seen, for the kinds you meet from 0.88.0 on: one your save already knew keeps no place of its own, rather than being given today's for a meeting long past.

### The Ranch

- The Box's button counts the mons in it that can evolve now, like 📦 Box (✨2).
- From 20 species caught its 🏡 Ranch button opens a meadow seen from a little above.
  - Till then it reads 🔒 with your count, and Professor Oak tells it as it opens.
  - In Cozy mode, or with every feature shown in Free mode, it opens with the Box, Professor Oak telling it in Cozy mode too, in its own words.
- A few of your box's mons live there at a time, taking turns, each in the area of its habitat: the forest, the meadow, the pond, or the rocks, laid out for you alone and blending into each other at their edges.
- It has a fence, a barn they take turns in, paths and trails, trees, flowers, and a pond with reeds.
- They wander every which way, stand about, nap, play their gags on each other, eat the berries that drop now and then, visit each other, and sleep together by the barn at night.
- Point at one for its card, and click it to pet it.
- Time there, a berry, and a pet make them fonder of you, the grass turns up an item now and then, and two fond of you that spend a while side by side may find an Egg, as a Day Care pair does (Cozy mode has the friendship alone).
- The Ranch levels up as it's kept, from Lv. 1 to 10.
  - Time with its tab open, berries, pets, finds, Eggs, and each kind that lives there for the first time count; its minutes count by day alone, as they all sleep at night.
  - Each level brings some of these: more mons out at once, more berries, more and likelier finds (a rare evolution stone among them from Lv. 9), and a thing on its meadow (a flower bed, a bench, a berry bush, a campfire, a well, a beehive, a scarecrow, a windmill).
  - At Lv. 5 it brings a mon you keep there for good, and at Lv. 8 berries worth twice the friendship.
  - Cozy mode, without finds and Eggs, has the rest.
- Its barn grows with it, bigger at Lv. 4, a silo beside it at Lv. 7 and a weathervane at Lv. 10, and once the gyms are open a case on its wall either side of the door holds the eight badges, each won in its color, as the pointer over it lists them, and the team of your first Hall of Fame stands in stone along the path, an avenue of statues, a card naming them and the day (Cozy mode, with no gyms nor League, has neither).
- Everything the Ranch earned comes out by itself.
- Its 🧺 Extras button lists it over the meadow, compact, in two sections each folded by a click on its title, 🌷 Decorations and 🗺️ Biomes, each on or off, so what you change shows on the meadow at once, and for the statues a choice of the mons that won the League's battles, the whole team (kept from 0.91 on), or none.
- Its land grows with your Pokédex, by itself.
  - The forest, the rocks, and the pond grow a step at half their kinds caught and another at most of them.
  - Snow (ice types), a volcano (fire types), a beach (sea mons), and a corner of a city (city mons) can come once a quarter of their kinds are caught (two at least), one at each of the Ranch's Lv. 3, 5, 7, and 9, off at first until you turn it on in Extras.
  - They grow a step at 60% and another at most of them, never every kind, so the snow's last step doesn't wait on Articuno.
  - Each grows as far as the meadow's edge, the path, and the barn let it, over its neighbors where they meet, the smaller on top.
  - The beach is a bay by the bottom edge, its sea a flat strip along it, and their mons move in.
- Extras sets a biome back to its start size, or a new one off, or, outside Cozy mode, sets the biomes' sizes by hand: the steps the Pokédex grew them make a pool of points to share out among them, a − and + beside each, up to four steps, a catch bringing a point rather than growing one.
- Its tab keeps to its title, its level, and two lines, a long one wrapping: what the next level brings, or, looked at again after a while, what happened since (the points, berries eaten, finds, Eggs, and new kinds).
- Its ⓘ button shows the rest in the meadow's place, as a table: what it gives, what earns points, and who comes out of the barn next, the mons out longest ago coming out first, and no turns at night, when all sleep.
- Under it a folded list of what the levels hold, those reached said and those ahead only hinted at.
- The pointer over a mon shows its zone too, how long till it goes into the barn or that it's kept there, and ❤ once it grew fonder of you there today.
- Two mons that spend a while side by side there become friends, told in a small toast (left out in Cozy mode, as small toasts are) and the Journal, and seek each other out after, the pointer over one naming its friends.
- One that evolves keeps them.
- Each mon takes on a chore by its first type, said on its card, a small sign over it now and then as it stands: a grass mon tends the berries, so they come sooner.
- A water one waters the meadow, so a berry brings a friendship point more.
- An electric one powers the barn, a point more every other minute.
- A fighting, rock, or ground one moves the rocks, so finds turn up more often (not in Cozy mode, which has no finds).
- From Lv. 5, a fire one lights the campfire by the barn at night, but in the rain or snow, the bigger the further it evolved and the higher its level, and warms the night, so the sleepers grow fonder of you then too, while you look at the Ranch, the campfire not put away in Extras and the night dry.
- Now and then each goes off to do its chore where it's done, by the berry bush (or the flower bed), the well, the windmill (or the barn's door), a boulder, or the campfire, falling leaves, drops, sparks, a kicked pebble, or smoke showing it.
- With its tab open, by day and dry, a wild mon of one of its zones, never a legend, drops by now and then, never with your trainer or Professor Oak there, at most one each half hour, to wander a while and go, told in a small toast and the Journal, a card as you point at it.
- The scene's weather falls over the meadow too, rain or snow, heat haze, and a rainbow, unless /pokemon weather is off, and in the rain or snow all but the water mons shelter by the barn, the water ones playing in it, hopping and splashing, and a wild visitor but a water one goes home.
- Friends sleep side by side.
- Of an evening, from 21:00, with a fire mon out, the campfire not put away, and no rain or snow, the mons gather round it, lit for them, before bed, one after another, the friends in pairs, or all at once, as the evening has it, sparks rising over a big fire.
- Each mon has a favorite spot it goes back to now and then, its card saying where (under a tree, by the pond, by the well…).
- About half the wild visitors, leaving by day, leave a berry where they stood, in front of the barn, unless one lies there already.
- Looked at again after a while, the tab tells the friendships made and the visitors too, and ⓘ lists the friends on the Ranch.
- The ghosts and the bats stay up all night about the meadow, napping more by day.
- Of a morning each mon wakes at a time of its own between 6:00 and a quarter past, the sleepyheads (Snorlax, Slowpoke, Slowbro) twenty minutes on, yawning as it stretches.
- An Egg two find lies a while on the grass between them.
- A mon runs to its favorite berry from wherever it is, twice as fast, and hops for joy eating it.
- The rain leaves puddles for two minutes after it, the water mons now and then standing by one.
- The mons notice things: those standing turn to a berry lying, a visitor, or the campfire lit, those near a berry dropped or a visitor come looking up with a "!".
- One come out of the barn by day is welcomed by two others, its friend first, the two glad of each other.
- Two friends passing stop face to face a moment, a heart between them, and two near each other now and then play tag a while, the one caught running after the other next.
- The rain over, the mons it caught shake the drops off.
- A sleeper now and then dreams, of a friend or of its favorite berry.
- The flying mons (Doduo, Dodrio, Gyarados, Butterfree, and Scyther aside) fly up as they go, a shadow under them, and perch on the barn's roof or a treetop.
- Diglett, Dugtrio, Sandshrew, and Sandslash go underground and come up elsewhere, leaving a mound.
- Gastly, Haunter, and Gengar fade away and back somewhere else, at night now and then beside a sleeper, which wakes with a start.
- Rings spread on the pond, and a mon in its water leaps out now and then, Magikarp most often, splashing one close by.
- Of a snowy day two mons build a snowman, which stands till midnight.
- The mons have ways of their own too: the bats now and then nap by day hanging upside down under the barn's eaves.
- Abra and the other Psychic ones now and then teleport where they're going.
- Ditto turns into the mon nearest it a few minutes, in lavender.
- Snorlax lies down across the path for a long nap, snoring, and the others walk round it.
- Slowpoke and Slowbro fish with their tails by the pond, a "!" over them only a while after a bite.
- The fighting ones spar with another near or punch a tree, its leaves falling.
- The grass ones bask in the midday sun, their eyes shut.
- The younger of a family follow the one further evolved in a line.
- A friend near now and then goes along to share a berry, fond of it too.
- One now and then starts a game of hide-and-seek, the others hiding behind the trees and peeking out.
- In the snow they leave paw prints, shaking the flakes off once it stops, the ice ones aside.
- By the campfire of an evening the mons now and then sing, notes rising by them.
- Some evenings, with Jigglypuff among them, it sings its lullaby a while after the last has come, and all by the fire fall asleep there, each waking at a time of its own, five to forty minutes on, to go to its bed.
- Every other such evening Jigglypuff, cross that they slept through its song, goes round with a marker and scribbles a mustache and a line across the brow on each sleeper's face, in a color that stands out from its own, there till it wakes of a morning.
- The fire ones glow by night, so where they sleep shows.
- Drowzee and Hypno now and then swing a pendulum before one standing near, which sways and drops off to sleep, and of a night walk in their sleep a little way from their beds and back.
- The water ones blow bubbles, one close by hopping after them, and squirt a fire friend, steam rising off it.
- A Nidoran pair (their evolutions too) keeps together, the other following, hearts between them.
- Your trainer drops by now and then with the tab open, in the look you made, the mons gathering round glad of it.
- On your birthday a cake stands on the meadow, confetti falling, the mons partying round it.
- Every event of the calendar dresses the meadow as it does the scene, its things on the grass, its hat on each mon, its motes in the air, Programmers' Day's bits falling, and New Year's fireworks at midnight waking the sleepers to watch.
- Ditto, one visit in two, turns into your trainer as it gathers round, in lavender.
- Now and then by day a gust blows across the meadow, leaves and petals along it and the hats tugged its way.
- By night the moon shines on the pond in tonight's phase, the night owls now and then going to its shore to look at it.
- Night darkens the meadow, fireflies over it, and dusk and dawn warm it.
- A level reached throws confetti over it, and the thing it brought shines for a day.
- Its 📷 button saves a photo of the meadow, as the scene's does, and once the Ranch is open a 🏡 beside the pane's 🧪, 📞, 📷, and 🎧 opens its tab.
- On the desktop its 📌 button puts the Ranch's mons on the band, in a row, while your mon is in the pane, just to look at and pet: its gifts come while its tab is open, though a pet there still makes a mon fonder of you and counts toward the level, and its time counts a quarter as fast.

### Research tasks

- From Trainer Lv. 4, as in Legends: Arceus, each kind in the Pokédex has research tasks, each counted on its own as it happens, with no button to press: seen, caught (up to 10 times, once for a kind that never comes wild), at night, in the rain, and at three places, petted, fed its favorite berry, the level it reached, seen evolving, days together and days out on the Ranch, battles won with it in your team, and seen using its signature move, by a mon of yours, a wild one, a trainer's, or your partner on the Trainer Card.
- One more task follows its first type's way on the Ranch: the grass, water, electric, fire (once the campfire is there and not put away), rock, and ground ones' chores, the fighting ones' sparring, the Psychic ones' teleporting, the ghosts' fading, the fliers' perching, and making friends for the rest, the friendships made before counted too; and some favorites have their own, like Magikarp's leaps, Slowpoke's fishing, Snorlax's naps across the path, or Jigglypuff's lullaby.
- The signature move seen, the ways on the Ranch, and a favorite's own count once a day, so their tiers tell days, not how busy one day was.
- Each tier reached is a point: 15 points make the kind researched, a ★ on its cell in the Pokédex, and every tier of every task a gold ⭐; a task counts no more past its last tier, and one the weather turned off sets aside keeps the points it has.
- What your save already knew, its catches, levels, days together, and evolutions, counts from the start, and a mon let go keeps the research it brought.
- The research counts all along, quietly before Lv. 4 and in Cozy mode, which leaves it out as asking too much reading, and what it reached meanwhile is told, and rewarded, once it shows again.
- The Pokédex counts the kinds researched as a bar under its own, its filters show the kinds still to research or those researched, and it can list them by research, those nearest their ★ first.
- A mon opened in it shows its research under its entry, in a frame: a bar of its level, each task with its tiers as dots, and the task nearest its next tier; and as its research grows, more of it: its favorite berry from Lv. 3, its signature move from Lv. 5 with a ▶ that plays it there, a field note from Lv. 7, a second entry read from PokéAPI where it has one, and its shiny colors once researched; one with every tier has its entry framed in gold and a gold spark on its picture.
- `/pokemon research <mon>` tells its tasks too.
- A kind researched is told in a toast and the Journal, more than three at once in one toast and one line, Professor Oak speaks up at 10, 25, 50, 100, and all 151, the Trainer Card names your rank, from Research Assistant to Pokédex Scholar, and counts the kinds researched, and 25 of them earn your trainer a researcher's field coat, 50 round glasses, their rims in a color you pick, 100 a magnifying glass, and all 151 Professor Oak's own lab coat, with the Oval Charm, Eggs hatching half again as fast.
- A rank brings more: from 25 kinds the Pokédex names the three nearest their ★, from 50 Professor Oak tells of a wild kind seen that comes shiny twice as often that day, and from 100 a chain of catches grows two a catch.
- Now and then by day Professor Oak himself drops by the Ranch with his notebook, going up to one of the mons, which waits for him, to observe it a while, from the shore for one in the water, a task of its research of his own: a point after 3 times, then at 6 and 10; what he writes of it, a line like "Pikachu yawns after every berry", goes quietly in the Journal.
- No task asks for a shiny: the research brings them instead, as in Legends: Arceus.
- A kind researched gets a roll more at a shiny, 1 in 128, in the wild, by the rod, or as a Bug, and one with every tier three, on top of the Shiny Charm and a chain: twice and four times as often in the wild.
- A special one, like Snorlax, Lapras, Dratini by the Super Rod, or a legend, coming of itself is never shiny of its own, the Shiny Charm's rolls none (one an event or the full moon brings rolls as any other), may come shiny once researched, three times as likely with every tier; Ditto, only ever in another's guise, never.
- A ⭐ once reached stays.
- A kind researched also brings a Rare Candy, every tier of it another Rare Candy, kept for you till the Bag opens, those of many at once together, and each tier reached a point of Trainer XP.

### Eggs

- Your mon finds an Egg now and then, and every tool call that works is a step toward hatching it.
- What's inside stays a secret until it does, but the shell tells how rare it is, and the rarer ones are yours to discover.
- An uncommon or rare Egg given while you carry one, by Professor Oak or in a present, waits in line, told in the Bag, and starts as soon as yours hatches.
- On the desktop the Egg and the mon just out of it stand at the band's left end, beside a present and the person of an errand while the band is wide enough for them all, someone waiting on your pick staying longer than a present.
- Once you enter the Hall of Fame, Professor Elm from the region to the west sends a mysterious Egg of his own the next day.

### The Bag

- Items turn up as you play, from catches and much else.
- Some evolve a mon, some help it grow, and some heal it.
- A click on one in the Bag shows which of your mons it works on.

### The berry garden

- Berries grow in front of your house, watered by your work, in two plots at first and a plot more as you pick them, up to six, and the ones you pick feed your mon better than any other.
- Mons from your Box help in the garden, each in its role: Water mons water it, Grass mons pick the seeds auto garden plants, Bug mons pollinate, and Ghost or Dark mons keep the night watch.
- The garden lives with the year and the weather: it blossoms in spring, gives more in autumn, slows in winter till its greenhouse works, the rain waters it, and your mon sits on its bench.
- Wild mons visit its plots in flower, the day's first following you out into the wild, and a Spearow snatches a berry now and then.
- A Shuckle in your Box makes Berry Juice of an Oran Berry once a day.
- Apricorn trees, from 1.4.3, grow behind the fence once Kurt has given you his box, each giving an Apricorn a day.
- A herbarium keeps a card for each kind of berry you pick, gold at 100 picked; complete, it stands on your bookcase.

### Events and presents

- Holidays through the year (Poland's Fat Thursday, Dyngus Day, and Children's Day among them) and your birthday change the wild mons and dress the scene, and each brings a present once a year; a birthday on New Year's days leaves New Year's fireworks, its present, and Oak's and Mom's New Year words coming too.
- Once a day you can also send a friend a Mystery box, and any time trade them a mon as a code, which evolves on arrival if it's one that evolves by trade.

### Keeping it calm

- The Today strip at the top of the desktop's Pokémon tab tells the day at a glance: where you are, the day's quests, your streak, the errand under way, and what the next Trainer level opens.
- With more than one session open, a line under it says what another one has worth a look: a wild mon of a kind you haven't caught, a legend, a shiny, one of the story's, or a trainer's battle, with a toast the first time (none in Cozy mode).
- Toasts that come together come out as one, and Settings, which you can search, can keep only the important ones.
- A button that does something for good, as Release, Restore or removing a friend, asks first. Its question goes once its tab closes, or after five minutes (a Restore's after 30 seconds), and a Yes pressed in the second after it does nothing, so a double click can't answer it.
- When you need to concentrate, focus keeps wild mons and story battles away for 30, 60, or 120 minutes, the pane quiet the while: its buttons as icons, the Today strip down to Today and its ▾, and the minutes left over the 🎧.
- The first time you focus, Professor Oak explains what it does.
- When the Desktop app is too busy to draw the mod's buttons, a bold ⏳ line atop the pane, each tab, and the band says they're paused, and they come back on their own a few seconds later.

### Autopilot

- Auto catch, hatch, open, feed, and pet do the chores for you, each switched on its own in Settings: off except in Cozy mode, which has them on and keeps its own choices of them.
- Feeding and petting stop at half the meter, so the rest of caring for your mon stays yours; in Cozy mode they stop a berry and a pet short of full, the last one yours to give.
- Evolving on its own is off but in Cozy mode, and an evolution always plays out on the scene in front of you.

### In Polish

- The mod speaks English or Polish: a new save starts in your system's language, and you can switch in Settings, with `/pokemon language pl`, or from the corner of Professor Oak's welcome.
- The Polish follows the anime's Polish dub where it has words of its own, Zespół R, Centrum Pokémon, the Elitarna Czwórka, and Jessie and James's motto, and the types, the holidays, and a few key items speak Polish too, while mons, moves, and places keep their names.

### Updates

- Installed from a marketplace, the mod looks once a day for a newer version, a few minutes after a session starts, and Professor Oak tells you of it once, with a button that installs it through Claude Code; it comes with the next start of Claude Code, or `/reload-plugins` brings it at once, and the What's new tab then marks with a gold line the version you had before.
- `/pokemon update` looks and installs right away, and `/pokemon update check` only looks.
- The Settings tab's Updates section shows:
  - the version you have, and a 📰 What's new button that opens the What's new tab;
  - a newer one with its button in gold, or with none found a 🔍 Check now button that looks at once and gives way to the gold one when it finds one;
  - and whether Professor Oak tells you of new versions (`/pokemon updates`).
  - A mod run from its own folder shows its version and What's new alone.
- A new player's Settings, with no mon yet, start with every section folded, each opened by its title.
- While one waits, with Professor Oak's notes of versions on and Claude Code not updating the mod by itself, Settings' button in the pane, or the folded ⋯, carries a (!).
- Professor Oak tells how an update went: that `/reload-plugins` brings it in, or, when it can't be installed, why, what mends it, and how else to update, with a button to try again where that may help.
- When the `claude` command doesn't start, the desktop app's own Claude Code steps in on Windows (the Microsoft Store's app's too), else Claude Code's installer's or npm's, and on macOS and Linux the one your own shell finds, or where its installers put it.
- Claude Code can also update the mod by itself: run `/plugin`, open Marketplaces, pick the mod's marketplace, and choose Enable auto-update.
- A marketplace other than Anthropic's doesn't update by itself unless you do; once it does, the mod leaves updating to it and Professor Oak stays quiet.
- A look that failed while you were offline is tried again an hour on, and Settings show only today's failed look; an install your organization manages is left to it.
- A mod run from a folder of your own, as while you work on it, is always as new as that folder and looks for nothing.

## Every command in detail

### `/pokemon`

Show the active mon, its variant, level, and meters, and that `/pokemon help` tells a new trainer where to start; an option it doesn't know points at `/pokemon help` and `help all`, and one it knows typed without what it takes answers with its usage, like `Usage: /pokemon use <item> [mon].` with what it does

- A toggle takes `on` or `off` after it, as Settings lists it, `/pokemon autofeed on` turning it on and saying so when it is on already, the bare word flipping it as before.

### `/pokemon <mon>`

- Pick the mon for this session, from your box in Trainer mode, or for every open session with `/pokemon sync` on.
- A new session starts with the one picked last.
- In Free and Cozy mode any mon goes on show, and a Show button on the Pokédex entry of a mon seen does the same.
- One you haven't caught, hatched, or raised comes as a guest, the reply saying so.
  - It levels, eats, and is petted like any mon, its record marked `guest`.
  - It stays out of the box and all the box counts: the Trainer XP, the gyms' and the Plateau's levels, the party, buddies, trades, the favorite, the release bin, and the Pokédex's marks among them.
  - It never challenges a gym or the Plateau (`/pokemon gym` saying to catch one first), and never faints from neglect, runs away, or is lost under Nuzlocke.
  - Trainer mode never shows it.
- A session never saves a guest over a box mon another session saved meanwhile.
- A mon of its kind caught, hatched, or given takes its place in the box, and a box mon evolving into its kind takes its record over

### `/pokemon choose <mon>`

- A save with no mon yet starts by choosing a partner, in Trainer mode unless the welcome's first step or `/pokemon mode` meanwhile picks Free or Cozy, saved with the partner as the welcome goes on (Cozy mode's welcome going from Oak's greeting straight to it: no name, no look step, a look rolled and kept as the partner is chosen, with no word from Oak of it, and no birthday asked): Bulbasaur, Charmander, or Squirtle, or in Free and Cozy mode any gen 1 mon, legends and evolved forms too, the choose line saying so (`/pokemon choose eevee`) and `/pokemon list` naming them.
- Until then the game waits, and every option but `choose`, `birthday`, `mode`, `difficulty`, `showall`, `settings`, `help`, `list`, `language`, and `name` says how to choose.
- In the terminal the band, or the terminal's pane, says it a line each: the welcome, the way to play with `/pokemon mode cozy`, the difficulty with `/pokemon difficulty indigo`, changed any time after (no line in Cozy mode), your name with `/pokemon name Ash` and the other language with `/pokemon language`, and `/pokemon choose`;
  - a terminal's session with no desktop rolls your trainer's look at random as the partner is chosen, so your trainer walks on there too, and Professor Oak's words on it say `/pokemon look` rolls another.
- On the desktop Professor Oak welcomes you in the mon's pane a step at a time, each with a Next button: his greeting with how you would like to play, Trainer, Free, or Cozy, compared side by side, your name for the Trainer Card (Enter saves it, or Skip), your trainer's look (see `/pokemon look`), the difficulty to pick, Pallet Town or Indigo League with what each means, then the three starters breathing in their idle frames, every 2 seconds the next one showing off its move, Vine Whip, Ember, or Water Gun, named under its picture in Trainer mode, a click on one or its button choosing it.
- In Free and Cozy mode the three stand still, with no move named, Oak's words there saying any mon may be your partner, and under them, past a rule and 📖 OR ANY MON, every gen 1 mon is listed in its colors in Pokédex order, its name under it, a page at a time as the Pokédex turns them (up to 40, as many as the draw limit leaves room for, about 30, with room kept for the biggest picture framed), ◀ and ▶ going round the pages;
  - a click on one frames it in gold under the page, big, with its number and types and a ✔ Choose button, kept framed as the pages turn.
- A mon picked so is let go once Trainer mode is the way to play, from the welcome's first step or `/pokemon mode trainer`, and Trainer mode shows the three again.
- Every step after his greeting has ◂ Back in the top left corner, going back over the steps the way to play leaves out, what was picked kept; his greeting has the theme to play in the background, a ▶ Pokémon Intro button in a frame and beside it ▶ Another take, a version a little different, each a different video for each language.
- Once the partner is chosen he says a last word, once a save, for the way to play: in Trainer mode that each level opens something new and he tells of each, in Free mode that any mon can go on show and how the features open, and in Cozy mode that you needn't do a thing.
- Then he asks your birthday in a gold frame, with buttons for the month and the day, Save, and Skip, and answered or skipped it brings the first wild mon at once, a plain one of today's place, so a new trainer's start runs partner, birthday, first catch, and the catch's Lv. 2 with its new tabs;
  - a band too narrow for the battle leaves it to the first encounter, a minute into the work.
- A save started so hears a tip, once each, the first time something comes up, naming the buttons on the desktop and the commands in a terminal (the meters, food and happiness, filled by `/pokemon feed` and `/pokemon pet`): petting and feeding, a wild mon, and, in a save started from 0.77.0 on, a catch, a level, an evolution, an Egg, a present, an errand, and a buddy;
  - the first wild mon's, the Egg's, and the present's tips name auto catch, auto hatch, and auto open too, and in Cozy mode the care tip says the autos feed and pet it, up to a berry and a pet short of full.
- In Free mode a step after his greeting asks, radio style, whether the features open step by step with your Trainer level, as in Trainer mode, or all at once, saved as `showAll` with the partner; in the terminal the welcome's lines name `/pokemon showall on` for it, which answers while choosing too.
- The partner's reply in Free and Cozy mode says `/pokemon <mon>` shows any mon as a guest.
- In the terminal the partner's reply asks it, and `/pokemon birthday 07-29` or `/pokemon birthday skip` does the same.
- The partner joins your box as a catch would, at its first level: Lv. 5, or the level an evolved form evolves at, like Charizard's 36

### `/pokemon mode`, `/pokemon mode trainer`, `/pokemon mode free`, `/pokemon mode cozy`

- Trainer mode (on by default, saved): you show only the mons in your box, caught, hatched, evolved, or raised; `/pokemon new` fetches none; and a mon shows shiny only once one of its kind was caught or hatched shiny.
- A session showing a mon not in the box, a guest of another mode's among them, shows the highest level one that is, as does switching to Trainer mode.
- Every feature opens with the Trainer level there, `/pokemon showall` left out of its help and Settings and answering that it opens with the level, a choice saved in another mode kept for it.
- Free mode shows any mon, one not caught as a guest (see `/pokemon <mon>`), lets `/pokemon new` fetch more, and opens the features with the Trainer level as Trainer mode does, or all at once with `/pokemon showall on` (`off` back to the level), as its welcome asks; with all of them open a level's toast names its number alone, Professor Oak telling nothing of what it opened.
- Cozy mode shows any mon too, and wild mons still come to be caught, but they never hit back, no mon faints, however hungry and lonely, and items, the Bag, Eggs, presents, Mystery boxes, quests, gyms, the garden, trades, the routes, the map and Fast Travel, the errands, the story, the Ruins of Alph, and the Party, Trainer Card, and Friends tabs, and thanks and cheers, are set aside: their commands say so, but for `/pokemon party`, `/pokemon card`, and `/pokemon friend`, which still work, and Settings leaves out the difficulty, fights, nuzlocke, quests, autohatch, autoopen, autogarden, the map, and the Bicycle.
- Mons still evolve: one that a stone or a trade evolves does so with `/pokemon evolve` and no item, while an Everstone held still holds it back, as an evolution can't be taken back.
- To keep it quiet the pane's top row keeps only the Pokédex, Box, and Settings, and only the big moments toast: a legend, a shiny, the mon of the day, or a mon of the story arriving, a new species caught, an evolution, a fainted mon taken to a Pokémon Center, and What's new, the small toasts of a plain wild mon arriving or one caught again staying quiet; only a save the welcome started, from 0.77.0 on, hears tips.
- It turns the autos and auto evolve on too, keeping its own choices of them under `cozyAutos`, so turning one off in another mode never reaches it, nor one turned off in it the others;
  - its auto feed and auto pet fill a meter up to a berry's or a pet's worth short of full, feeding a berry whenever there's room for a whole one, so the last is yours to give.
- A mon that fainted in another mode goes to a Pokémon Center on its own.
- A Trainer level reached tells its toast and a Journal line only for what Cozy has, the Box and the Pokédex and the buddies, the rest told by Professor Oak once Cozy ends, unless every feature is open at once then, a level that opened nothing of Cozy's getting its Journal line then; his news goes on its own after 3 minutes; and What's new comes as a toast, not a tab opening in front.
- The Journal is set aside, its entries still kept.
- `/pokemon difficulty` and `/pokemon nuzlocke` are set aside too.
- `/pokemon stop` holding an evolution back is remembered on the record, so Cozy mode coming on doesn't owe it again, and a level's evolution due in Cozy mode waits again once a mode with auto evolve off comes on.
- `/pokemon mode` while a partner is still to be chosen makes that mode the welcome's, saved with the partner, and the welcome goes on.
- It only sets them aside while it is on: nothing saved changes, and another mode finds them all as they were.
- In Settings the three are compared side by side, or, in a pane too narrow for that, listed under each row.
- The welcome and Settings compare the three in a table, its first row the type of play: full story, sandbox, or idle.
- A mode switched to, but for a save still choosing its partner, has Professor Oak tell what changes: to Cozy mode what it does for you and sets aside, to Free mode that any mon can go on show, to Trainer mode that only the box's mons do and the features open with the level alone, and from Cozy mode that what it set aside is back as left, with your own autos;
  - a switch's news still waiting goes as the next comes, so only the latest is told

### `/pokemon showall`, `/pokemon showall on`, `/pokemon showall off`

In Free and Cozy mode, `on` opens every feature at once whatever your Trainer level and `off` opens them with the level again, `showall` alone switching between the two; saved, and while the partner is still to be chosen it is the welcome's choice, saved with the partner. In Trainer mode it answers that every feature opens with your Trainer level, and help and Settings leave it out.

### `/pokemon list`

List every mon name

### `/pokemon help`, `/pokemon help all`

- The options to start with, sixteen: pet, feed, sleep, attack, catch, run, evolve, today, dex, box, pane, trainer, oak, name, mode, and language, or while the partner is still to be chosen choose, mode, difficulty, name, language, and birthday;
  - `help all` lists every option and what it does, with each toggle's setting in a column past the longest of them, 🔒 Lv. N on an option the Trainer level still keeps shut, and in a terminal (desktop) on one only the desktop uses: `monsize`, `stones`, and `map on`/`off`

### `/pokemon name <name>`

Your name, up to 24 characters, saved for the Trainer Card, your friend codes, gifts, and trades, as the welcome's name step and the Trainer Card tab's field on the desktop save it (the field set aside in Cozy mode); open while choosing your partner too. Bare, it says the name you have

### `/pokemon today`

The day at a glance, as the desktop's Today strip has it: today's place, the day's quests done, your streak, the first errand running, the next Trainer level and what it opens till the Trainer Card opens, then the quests still to do, the errands, the story's next steps, and what Team Rocket holds; in Cozy mode the next level alone

### `/pokemon news`, `/pokemon news all`

- What the updates since your previous version added (the latest alone when none came since), or every update; on the desktop it opens the What's new tab too.
- Every update has a headline, its icon and title (`icon`, `title` in `hooks/news.js`), a few words on what it brought, framed under its version in the tab by its `rank`: 1, most updates, in gray with its words in the usual color; 2, one that brought something big, in blue; 3, one that opened a new adventure, as 0.96.0 did Johto, in a double gold frame. The terminal puts it in brackets under the version, as `[🗿 Unown letters]`.
  - An update that brought more than one thing has the others under `more`, each a group with its own icon, title, rank and items (news.js `groupsOf`): each group's headline is framed by its own rank, its items under it, the groups one after another under the version, in the tab and the terminal alike.
- After an update a terminal's session with no desktop, and a session in Cozy mode, hears of it once in a toast, its first item and, on the desktop, that What's new has more, in a terminal `/pokemon news`.
- The version you had before the update (the version last run, kept as `versionBefore` when a new one first starts, else the news last seen) is kept as `newsBefore` till the next update: the tab shows only the updates since it, ten at most, with a gold line and "Your version before: X" under them, and under the line the whole minor series you had, from its x.y.0 up to X (the line and the series left out when more than ten came since, as the line would not sit right under the last shown), and the latest update alone when there is none since or no version before, and a 📜 Show every update button under them lists them all for as long as the session lasts, as many as fit in 90,000 characters of the drawn tab (a drawn tree holds 100,000 at most), with a note under them that /pokemon news all lists the older ones

### `/pokemon update`

- For a mod installed from a marketplace: look for its newest version now, and install a newer one through Claude Code, `claude plugin marketplace update <marketplace> --json` then `claude plugin update <plugin>@<marketplace> --scope <scope> --json`, in the install's project for a project's install, the reason a failure gives read from the JSON result's `message`, else its first line.
  - The install's scope is found by its folder in Claude Code's record, and as one version's folder serves every scope that has it, of several there the one for the session's project (`projectPath` holding its folder), else the one for no project.
  - A project's install whose folder is gone says so and runs nothing.
  - One session updates at a time: the session updating holds `updateInstallClaim`, renewed at each of its two steps (ten minutes past the last at most, as one closed while updating would), and gives back only its own; another session's Update or Check now says it is under way there, and no day's look runs meanwhile.
  - On Windows cmd runs by its full path (`ComSpec`) with `NoDefaultCurrentDirectoryInExePath`, so it finds `claude` on the PATH alone, never a `claude.cmd` a project folder holds; a name with a character cmd takes as a command of its own (`& | < > ^ % ! " ( )`) is never run. The Microsoft Store's Claude app is known by Anthropic's publisher id in its package name. On macOS and Linux the player's shell is asked with an empty stdin, from your home folder. Every program the mod runs but the claude and git above, as the git log for a file's old moment, the Card's picture, and opening a folder, runs from your home folder, on Windows found on the PATH alone (hooks/play/host.js `runOnHost`).
  - A project's folder that can't be asked after, as a network share's, is taken as there.
  - A marketplace asking for a command of its own to install (Claude Code's `shownCommand`) is never accepted unseen (no `-y`): the reply and Professor Oak say Claude Code shows it in `/plugin`, with no ✨ Try again.
- On Windows it runs through `cmd`, and when no `claude` a terminal finds, or one that doesn't start (as an update of it left half done leaves it), the desktop app's own `claude.exe` runs it (under `%LOCALAPPDATA%\Claude-Data`, or the Microsoft Store app's under `%LOCALAPPDATA%\Packages\Claude…\LocalCache\Local`), else Claude Code's own installer's `%USERPROFILE%\.local\bin\claude.exe`, else npm's `%APPDATA%\npm\claude.cmd` through cmd, the reply with none of them found saying it looked there;
  - on macOS and Linux such a `claude` gives way to the one your own shell finds, asked as a terminal opens it (`$SHELL -ilc 'command -v claude'`, its profile and rc files read, fish too, 15 s at most), the PATH an app opened from the Dock misses, and else to the first of `~/.local/bin/claude`, `~/.claude/local/claude`, `/opt/homebrew/bin/claude`, and `/usr/local/bin/claude` there is;
  - and a command that met a folder Windows held for a moment (a clone it couldn't move into place, `EBUSY`, a file in use, as an antivirus scanning it does) runs once more 3 s on, if it failed within 30 s.
- Claude Code's record then says what was installed, as it ends a skipped update well too, and an update that failed here may have been installed another way meanwhile: the reply says the version is installed for the next start (or at once with `/reload-plugins`), or that Claude Code kept the one you have, and why.
- It says when it starts, a second press meanwhile waits for the first, it passes while the mon eats or is petted, and a failure says why, as Claude Code's or git's words tell it, with what to do: Claude Code's command missing, not starting, or too old for `--json` (installing Claude Code again mends one left half updated), no git for a clone, a folder still held at the second try, SSH not knowing GitHub's host key (`ssh -T git@github.com` asks once), GitHub not letting git in (a private repository needs the GitHub login once, which `git ls-remote` with its address asks for), a certificate git can't trust (a company's proxy or an antivirus, mended by adding it with `http.sslCAInfo`; a handshake cut short or a revocation list out of reach is told as being offline), no connection, or a wait past 3 minutes;
  - then every other way: `/pokemon update` again, `/plugin`'s Marketplaces and Update marketplace, or `claude plugin update` in a terminal where Claude Code's command isn't what failed.
- Professor Oak tells how it ended too, Cozy mode alike and whether or not he tells of new versions: installed, that `/reload-plugins` brings it now or the next start does (`updated:<version>`, gone once it runs);
  - failed, why, what mends it, and the ways from Claude Code itself, with ✨ Try again where trying again may work, not for a `claude` missing or broken, a marketplace's own command, nor a name cmd would take as a command of its own (`updatefail:` and a JSON of the version, the kind, and Claude Code's words cut to 160 characters, gone once the version is installed by any way, or once he tells of a newer version, his word of an older one going then too);
  - kept as it was, that a newer Claude Code may be what it needs.
- A daily look that failed is kept in `updateCheck` with its reason and when (`at`), and Settings' Updates section says so that day, unless Claude Code updates the mod by itself.
- A mod run from its own folder answers that it is always as new as that folder, its Updates section showing its version and the 📰 What's new button alone, which opens the What's new tab, as it does in a marketplace install's Updates section too.
- A save with no `settingsFolded` yet starts with every Settings section folded (FOLDED_AT_START), so a new player sees the titles alone; one folded or opened since keeps its own.
- `/pokemon update check`, and Settings' 🔍 Check now button standing in the Updates section while no newer version waits nor one is installed, only look (kept as today's look, `updateCheck`), installing nothing: a newer version is said, told by Professor Oak as a day's look would, and the gold ✨ Update to {version} button takes the Check now one's place;
  - the button reads 🔍 Looking… while it looks;
  - one look runs at a time, the day's, Check now's, or an update's, any other asked meanwhile waiting on it, and Check now pressed during an update says the update is under way

### `/pokemon shiny`, `/pokemon default`

Pick a variant, saved across sessions. In Trainer mode shiny only for a mon of a kind caught or hatched shiny

### `/pokemon wander`

Toggle idle wandering (on by default)

### `/pokemon pet`

Pet the mon, which answers with one of its lines (hooks/petlines.js): any mon's, a sleeping mon's, its types', or, for 123 mons, evolution lines sharing theirs, its own, all drawn from as one with its own counting three times, and never the line it said last. A sleeping mon stays asleep. Counts pets across sessions

### `/pokemon feed`

Toss it a random oran 🫐, pecha 🍑, razz 🍓, or sitrus 🍋 berry; with buddies out it eats the edges and drops the middle to them, full or not

### `/pokemon attack`

Use a random move from the mon's moveset

### `/pokemon attack <move>`

Use a named move, ignoring case, spaces, and dashes

### `/pokemon moves`, `/pokemon attack list`

- List the active mon's moves, the ones TMs taught it marked (TM), and the TM it's closest to.
- A gym leader's TM in the bag teaches its move to any mon that doesn't know it: `/pokemon use tm34 bide pikachu`, or its button in the Bag tab.
- The mon on show learns a move from the tools Claude calls: at 50 calls of one it learns that tool's move for good, as a TM teaches one in the games.
- Grep and Glob teach Supersonic, Read Psychic, Edit Cut, Write Swift, Bash Thunderbolt, an agent Double Team, a web search or fetch Fly, the todo list Focus Energy, a question for you Sing, a skill Transform, and an MCP tool Tri Attack.
- Each mon counts its own calls, while it's on show

### `/pokemon moves <mon>`

List another mon's moves

### `/pokemon evolve`

- Evolve with a stone or a trade.
- Your box holds one mon of each kind, a mon that ran away counting since catching its kind brings it back, so a mon never evolves into a kind held already: its card says so, and no button or level starts it.
- Also evolves a mon at its level with autoevolve off, and restarts an evolution you cancelled.
- Golbat becomes Crobat and Chansey Blissey with a friendship of 220, and Eevee Espeon by day (6:00 to 18:00) or Umbreon by night.
- As in Gold and Silver, Gloom becomes Bellossom with a Sun Stone, and a trade evolves Poliwhirl into Politoed and Slowpoke into Slowking holding a King's Rock, Onix into Steelix and Scyther into Scizor holding a Metal Coat, Seadra into Kingdra holding a Dragon Scale, and Porygon into Porygon2 holding an Up-Grade. `/pokemon evolve` spends the Link Cable and the item, and gives both back if the evolution stops.
- The items are found at Celadon City and, in Johto, the National Park (Sun Stone), Vermilion Harbor (Metal Coat), the Seafoam Islands (King's Rock), Cinnabar Mansion (Up-Grade), and Victory Road (Dragon Scale), and turn up as other items do, the Sun Stone wherever stones do and the rest wherever the Link Cable does.
- In Cozy mode, which needs no items, these evolutions wait for 60 days of the journey, counted from `journeyStart`.
- Kanto's own rules, which mons come wild, how rare each is, what research counts as evolving, and the fully evolved mon the Elite Four ask for, still go by gen 1's evolutions alone, so Onix, Scyther, and Porygon stay as they were.
- Gen 2's mons are part of the mod, so no evolution or Egg waits for a download

### `/pokemon evolve <mon>`

Pick what Eevee becomes, like `/pokemon evolve jolteon`

### `/pokemon stop`

Cancel an evolution, as ✋ Stop does on the desktop where the evolution's button stands while one plays, or is due to a mon on its feet (out of Cozy mode). The items it took go back in the Bag, the item a mon that came in a trade holds too, as does trading or releasing that mon before it evolves, or its evolving another way. Evolved by hand meanwhile, it spends nothing more, and in Cozy mode it evolves even before Gold and Silver's evolutions come.

### `/pokemon revive`, `/pokemon revive <mon>`

Take a fainted mon to a Pokémon Center. Nurse Joy heals it in a minute in Pallet Town or 10 in Indigo League, sooner with a helper of hers, and it stands up at full HP, 50% food, and 30% happiness

### `/pokemon joy [mon|none|auto|manual|list]`

Nurse Joy's helpers at the Pokémon Center once the Party tab is open: the one helping, resting, or none, and how they're picked; `auto` has the healing mons of your Box out of your party take turns, a mon named or `manual` picks one by hand, `none` does without, and `list` tells the healers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank` when one follows it. In Cozy mode they're set aside.

### `/pokemon dojo [mon|none|auto|manual|list|train [mon|auto]]`

The dojo's training partners by the gym once the Gyms tab is open: the one sparring, resting, or none, how they're picked, and the trainee; `auto` has the Fighting mons of your Box out of your party take turns, a mon named or `manual` picks one by hand, `none` does without, `list` tells the sparring partners' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank` when one follows it, and `train <mon>` picks the trainee, `train auto` the lowest level one first, `train` alone tells it. In Cozy mode it's set aside.

### `/pokemon kurt [color|auto]`

Kurt's work in Azalea Town once the Bag is open and you have toured it, out of Cozy mode: the ball he is making, ready the next day, and the next one's Apricorn; a color (`red`, `blue`, `yellow`, `green`, `pink`, `black`, `white`) or a ball's name picks the color of his next ball while one is held, and `auto` goes back to his own pick, the ball the wild mons ahead want most, else the color held most, its line saying which; a color picked that you hold none of waits, Kurt picking himself till then. On the desktop the Bag tab shows his workshop with the same choice as radio buttons.

### `/pokemon forge [mon|none|auto|manual|list]`

Kurt's forge in Azalea Town once he has given you his box for Apricorns: the one at the fire, resting, or none, how they're picked, and how far the next second ball is, that today's is made, or that it waits for an Apricorn; `auto` has the Steel mons of your Box out of your party take turns, a mon named or `manual` picks one by hand, `none` does without, and `list` tells the forge helpers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank` when one follows it. In Cozy mode it's set aside.

### `/pokemon icecream [mon|none|auto|manual|list]`

The ice cream stand on the Ranch once the Ranch and the Bag are open: the one serving, resting, or none, how they're picked, and how far the next Ice Cream is; `auto` has the Ice mons of your Box out of your party take turns, a mon named or `manual` picks one by hand, `none` does without, and `list` tells the servers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank` when one follows it. In Cozy mode it's set aside.

### `/pokemon center`

Take the mon on show to a Pokémon Center to get its HP back while it's on its feet: it goes into its ball, away as long as a revive takes, and comes back at full HP with its meters as they were

### `/pokemon difficulty`, `/pokemon difficulty pallet`, `/pokemon difficulty indigo`

- The difficulty, saved, Pallet Town unless you pick one as a save starts.
- Pallet Town: wild mons hit softly and only now and then, HP comes back within half an hour, the Pokémon Center heals in a minute, and neglect makes a mon faint after 3 hours.
- Indigo League: wild mons hit hard and often, harder still when they outlevel yours, HP takes 3 hours to come back, the Center takes 10 minutes, and neglect makes a mon faint after 2 hours.
- The welcome and Settings compare the two in a table, how hard wild mons hit and how often, every 45 s or every 25 s, rows of their own

### `/pokemon foes`

- Toggle wild mons hitting back (on by default, saved, any time from the start; and the first hit a wild mon lands on yours has Professor Oak tell what HP is, how it comes back, and the Pokémon Center and Potions that heal it).
- In a battle a wild mon plays one of its own moves now and then, with its animation, at your mon in the home strip or at the buddy whose row it came to, which flinches and loses HP; with none left it faints, or under nuzlocke is lost, and the foe leaves.
- Both HP bars show over the mons while they fight

### `/pokemon settings`

- List every setting with its value.
- On the desktop it opens a Settings tab, also behind the ⚙ Settings button along the top of the mon's pane, in sections (Game, Care, Auto, World, Display, Performance, Sessions) under a search field that filters them as you type, focus under Game, toasts under Display, and evolving and the garden on their own under Auto, each setting with its icon: each setting with what it does, its value, and a button for each choice, the difficulty with what both mean.
- Over them, the Trainer section folds like the rest, a new save's starting folded, its title keeping your level and XP in view while folded: your level, its emblem, and what each level opens, which with Free mode's features all open at once marks open all but the levels' rewards.
- A Birthday section, in every mode, saves one with the month's and the day's arrows and Save; once one is saved the section goes, `/pokemon birthday` changing or forgetting it from then on, and it comes back once forgotten.
- A setting a Trainer level or a key item opened stands in a gold frame marked ✨ New, its section's title marked ✨ too, until the Settings tab closes with it drawn (one a search or a folded section kept out of sight stays new); a tab's button a level opens stands in one (in gold, as an icon) until that tab opens.
- What has been seen is kept under `optionsSeen`, a save meeting it for the first time counting all it shows as seen, each session taking in what another has seen as it syncs, and nothing is new while Free or Cozy mode opens every feature at once.
- In the terminal's list, Cozy mode marks the settings it sets aside

### `/pokemon nuzlocke`

Toggle nuzlocke (off by default, saved across sessions), opened by Trainer Lv. 10's ⚔️ Challenge, with the rematches and the Battle Tower. On, a mon that faints is gone for good

- Turned on with mons fainted already, which it would lose for good, it asks first, naming them: on the desktop under its row in Settings, with 💀 Yes, turn it on and Cancel (closing Settings cancels too), in a terminal `/pokemon nuzlocke confirm` turns it on.

### `/pokemon sleep`

Tuck the mon in, so its meters drain slower until Claude starts working in a session showing it. Run it again to wake it

### `/pokemon needs`

Toggle food and happiness (on by default). Off, the faint and runaway clocks stop too

### `/pokemon updates`

- Toggle Professor Oak's word on each new version of the mod (on by default, saved, every session catching up within a minute); off, a notice already waiting goes too.
- Settings' Updates section, at its end for a mod installed from a marketplace, shows the version you have, a newer one with its ✨ Update to {version} button in a gold frame or the one installed for the next start, whether Claude Code updates the mod by itself or how to have it do so, and this setting.
- While a newer version waits, with Professor Oak's notes of versions on and Claude Code not updating the mod by itself, the pane's Settings button, the folded ⋯, and the Updates section's title while folded carry a (!)

### `/pokemon sync`

Toggle syncing the mon across sessions (off by default, saved across sessions). On, every open session switches to the mon picked last in any of them, fetched mons included. Off, each session keeps its own. Open sessions take each other's feeds, XP, and the Egg's steps within 2 seconds, and sync or nuzlocke turned on in another within 10 seconds. Alone, a session looks for no records of another's; it finds one open by its mark under `sessions` within 10 seconds of that session's start, and reads them from then on.

### `/pokemon autogarden`

Turn auto garden on or off (on by default, saved): the garden plants its empty plots, picking a berry by how common it is, the rarer more often with a Grass helper picking the seeds, and picks the ripe ones for you. Off, the Garden tab has buttons to plant and to pick

### `/pokemon autocatch`, `autohatch`, `autoopen`, `autofeed`, `autopet`

- Turn an auto on or off, saved: auto catch throws a ball at a wild mon worn out to 0 HP, a sure catch;
  - auto hatch hatches the Egg once it is ready;
  - auto open opens a present as it comes;
  - auto feed feeds a hungry mon, under 30% food, a berry, and auto pet pets a lonely one, under 30% happiness, its buddies as well, each filling the meter no higher than half, so the rest is yours to give, and a plain berry, the garden's kept for your own feeds.
- An auto never set is off in Trainer and Free mode, and once set it stays as you set it in both.
- Once two worn out wild mons got away uncaught, all told (`wornFled` counts them), not counting one a shiny chain leaves be, as Auto catch would too, while Auto catch is off and was never set, Professor Oak offers it once, his button turning it on; turned on before he tells it, it's no news. Cozy mode has it on already.
- Once the desktop's pane first shows 12 of its buttons (BUTTONS_TIP, of 16), Professor Oak tells once, in every session, of Settings' Buttons section: the top row with names, the corner with icons, the order by ▲▼, and the Ranch, the Lab, Friends, the photo, and your room that can be off. His ⚙ Arrange buttons opens Settings with that section unfolded, for every session. Checked with the Trainer level, every 30 seconds; a terminal has no buttons, and Cozy mode, which has few, leaves it be.
- What Auto catch catches out of your sight is kept under `awayCatches` and told by Professor Oak as you come back, each kind with how many, a shiny marked ✨, a kind its first catch made new to the Pokédex marked 🆕 at its first mention (kept as `+` after the name, after a shiny's `*`) with a line saying what 🆕 means, and the Box a button away; a word of them still waiting unread takes the new ones in. Out of sight is the mon's pane open but not the one shown (another tab in front, or the desktop gone), or ten minutes with no prompt of yours (typed at the keys, sent from the desktop app, or over Remote Control, but not an event the desktop app sends by itself, its words in a tag of their own), no `/pokemon` command, no typing, and no press in any session, each session sharing when it last saw you under `youSeenAt` at most once a minute, as the app never says whether its window has the focus; you're back once neither holds. A session checks every 5 seconds while it kept a catch, else once a minute, and takes off only the catches it told, so one another session keeps meanwhile waits for its own telling. Cozy mode leaves it be.
- Cozy mode keeps its own, on until turned off there, under `cozyAutos`, a choice in one never reaching the other; there auto feed feeds a berry whenever the food has room for a whole one under 80%, and auto pet pets whenever the happiness has room for a whole pet under 75%, a berry's and a pet's worth short of full.
- Settings lists them under Auto, auto hatch from Trainer Lv. 4 and auto open from Lv. 5, and leaves those two out in Cozy mode, which sets Eggs and presents aside

### `/pokemon autoevolve`

- Toggle level evolutions starting on their own once idle, the evolution playing out over the scene as ever (off by default; on by default in Cozy mode, which keeps its own choice of it, and a mon waiting at its level evolves once Cozy mode is on).
- Off, the mon waits for `/pokemon evolve`, or on the desktop a ✨ button naming the form under the mon's meters, which shows once it reaches its level or friendship

### `/pokemon stones`

- Turn the stone evolution button on or off (on by default, saved).
- On the desktop a ✨ button naming the form, under the mon's meters, evolves the mon on show with a stone, the Link Cable, or the Link Cable and the item a trade has it hold, once it has them and reaches Lv. 30, or Lv. 40 for a family's third form, a baby counting for none; in Cozy mode it needs no item. /pokemon evolve and the Bag evolve at any level

### `/pokemon bugs`

Toggle wild Bugs crawling out of failed commands (on by default, saved across sessions)

### `/pokemon events`

- Toggle the calendar's events (on by default, saved across sessions):

| Event | When | What it brings | How it dresses the scene |
| --- | --- | --- | --- |
| 🎃 Halloween | Oct 24 to Nov 1 | Gastly, Haunter, Zubat, Golbat, Cubone, and Drowzee take half the encounters; shiny Ghosts come twice as often; an orange moon and bats fill the sky | Pumpkins on the ground and will-o'-wisps in the air, a witch's hat on the mon |
| ❄️ Winter | Dec 20 to 31 | Seel, Shellder, Jynx, Lapras, and Delibird, kept in the Box and shown like any mon even before Johto; the rain falls as snow | A snowman, a few falling flakes, and a Santa hat |
| 🎆 New Year | Dec 31 to Jan 1 | Fire types; fireworks from 23:00 to 1:00 | Confetti, a spark now and then, a party hat |
| 💝 Valentine's Day | Feb 14 | Clefairy, Jigglypuff, Chansey, and the Nidoran; friendship grows twice as fast | A rose, rising hearts, and a bow |
| 🎮 Pokémon Day | Feb 27, the day Red and Green came out | Pikachu and the Kanto starters | A Poké Ball, confetti, and a trainer's cap |
| 🤡 April Fools | Apr 1 | Ditto hides as every third wild mon; the wild mons come in the wrong colors | Dark glasses over the mon's eyes |
| 🍩 Fat Thursday | The Thursday 52 days before Easter | Slowpoke, Jigglypuff, Chansey, Exeggcute, and Rattata; every feed tosses a pączek that fills twice as much as a berry, the garden's berries kept for another day | Pączki and a chef's hat |
| 💦 Dyngus Day | Easter Monday | Squirtle, Psyduck, Poliwag, Horsea, Staryu, and Goldeen; shiny Water types twice as often | A bucket, a puddle, water splashing across the scene, and a rain hat |
| 🧸 Children's Day | Jun 1 | The first forms of the families that evolve; each step of an Egg counts twice; its present is always an Egg holding a gen 2 baby once Johto has opened, one of its items before | A beach ball, a toy boat, balloons, and a paper hat |
| 💻 Programmers' Day | The year's 256th day, Sep 13, or Sep 12 in a leap year | Porygon, Porygon2, and Porygon-Z, the last fetched from gen 4, their shinies twice as often; zeros and ones falling down the sky all day; its present is a Link Cable or a Rare Candy | |
| 🎂 Your birthday | As `/pokemon birthday` saves it | | A cake, balloons, and a party hat |

- On a day two events share, one wins: New Year over Winter on Dec 31, and Valentine's Day, Pokémon Day, or April Fools over Fat Thursday or Dyngus Day, which skip that year.
- Each event gives a present once a year, the first session during it, which waits wrapped until you open it: half the time an Egg holding one of its mons (a rare one on your birthday: Hitmonlee, Hitmonchan, Chansey, Kangaskhan, Scyther, Pinsir, Tauros, or Eevee, one you haven't caught first), which with an Egg carried waits in line if it's uncommon or rare and is one of its items if it's common, and otherwise one of its items, like a Rare Candy, a Moon Stone, or a Revive at Halloween.
- All day long an event also dresses the scene, as the table's last column has it.
- The mon's tab and the Trainer Card wear the event's icon.
- A session starting during one, or open as one begins, says so once, and the journal notes it

### `/pokemon event`

Tell the event on now and until when, or the next one

### `/pokemon birthday <month-day>`

Save your birthday, month first, like `/pokemon birthday 12-03`. From the day before to the day after it's an event of its own, ahead of any other: a cake, balloons, and a party hat in the scene, and a present, once a year. `/pokemon birthday` tells the day saved, and `off` forgets it

### `/pokemon pick <what>`, `/pokemon pick <mon> confirm`

Pick what someone you helped on an errand gives, like `helix`, `dome`, `hitmonlee`, or `hitmonchan`, or take what a task done gives; or trade a Trader the mon they want, like `abra`, asked first and made with `confirm`

### `/pokemon quests`

- Today's three quests, picked at random as the day's first event comes, shared by every session: like "Catch a Water type", "Finish 5 turns in a row with no failed call", "Pet 3 different mons", "Fix a Bug", or "Wear out a wild mon in battle".
- Each one done gets a word in the journal, and all three done give a Rare Candy and an item besides, one alone nothing.
- A clock set back a day goes on with the later day's quests, paid once; quests saved further ahead than tomorrow are rolled anew for today.
- On the desktop the Today strip's ▾ lists them.
- `/pokemon quests off` turns them off, and `on` back on

### `/pokemon look`

- Make your trainer, on the desktop in a Your Trainer tab of its own, Professor Oak above: the trainer big, a row of radio buttons for each part, in the sections below, each saved as picked under `trainerLook`, 🎲 Random rolling a whole new look, 💾 Keep as preset keeping the look worn among up to 6 presets under `lookPresets`, beside one always there, first, with no ✕: Ash as the show first had him (black spiky hair, the red cap with its white front, a blue jacket, jeans, and a green backpack), each shown small with ✔ Wear (● Worn on the one worn) and ✕, and ✔ Done closing the tab.
- A new save makes it in the welcome after its name, starting from a look at random;
  - a save from before hears Professor Oak ask once, his 🎨 button opening the creator, and the gold button in the Trainer Card's top right corner, 🎨 Make your trainer till a look is made and 🎨 Change look after, opens it any time;
  - in Cozy mode, which sets the card aside, `/pokemon look` does.
- A look rolled to start from is saved as the creator opens, so closing it untouched keeps it.
- Each press reads the look and its presets again as saved, so another session's changes are kept, and a restore keeps the look, its presets, and the outfits told and tried as they are.
- Outfits earned add choices, each told by Oak once with a button to try it on and marked with a ✨ in a gold frame in the creator till first worn (saved under `looksTried`), or till the tab's ✔ Mark all as seen, shown with how many are new while any are, counts every one tried, and kept once told (under `outfitsTold`), Cozy mode too: Trainer Lv. 2 the Messy and Braids hairstyles, Lv. 4 pink, teal, and grey, Lv. 6 sunglasses, Lv. 8 a scarf in the cap's color, Lv. 10 gold and silver;
  - each gym's leader a part of their look and their look as a preset built in, named, with no ✕ (Brock's squint, Misty's side ponytail and suspenders, Lt. Surge's camo, Erika's kimono and headband, Koga's ninja mask, Sabrina's straight hair, Blaine's bald head and moustache, Giovanni's suit);
  - the story goggles at Mt. Moon, a Team Rocket uniform from the Hideout, a medium's robe from the Pokémon Tower, a lab coat from Silph Co., your rival's sweater and look as a preset for beating him at the last stop, and the Champion's cap and cape with the Hall of Fame;
  - the Safari helmet and khaki with the Safari Pass;
  - Pokédex patches for the backpack at 50, 100, and 151 kinds caught;
  - a cap in a shiny's colors for the first shiny;
  - a type's color for each gold Type Medal;
  - a bike helmet with the Bicycle, a fisher's bucket hat with the Super Rod at six badges, an explorer's hat and a map with the Kanto Tour, and an Ace Trainer's uniform and look at a 30-day streak;
  - a witch's hat while Halloween is on, a bobble hat and mittens in winter, a party hat on your birthday, each kept after;
  - a Poké Ball pin once a mon's anniversary comes, or a year after you met your first;
  - a heart pin with your first Best Friend;
  - and a Link Cable with your first trade.
- A save from before the outfits hears Oak once for all those it earned already.
- Under the presets, Next to earn names the four outfits nearest their goals, most of the way first, each with its goal and a bar of how far along it is, like a bike helmet for a 15-day streak at 9/15; Cozy mode leaves out what it can't earn there: the gyms', the story's, the Safari outfit, the fisher's hat, the Kanto Tour's, and the Link Cable.
- The parts, in sections: Body (Gender, Skin, Eyes), Hair (its style and color), Cap (its style, and its color while a cap, a scarf, or mittens wear it), Clothes (Top, the jacket or the cut earned, its color, and Legs), Backpack (its color, and what it carries), and Extras (Extra and Pin), a part with one choice open left out.
- Your trainer stands beside the emblem on the Trainer Card and the saved card, and walks onto the mon's strip twice a day, once each day saved under `trainerWalks`: the first turn from 6 am till noon with a steaming coffee, and from 8 pm till midnight with a torch, standing beside the mon about 30 seconds and walking back out, the mon standing where it is meanwhile, neither strolling nor pacing, so it never walks over your trainer;
  - after a badge won for a high five, the mon hopping as it lands;
  - raising the ball it was caught in overhead about 5 seconds for a catch of a rare mon, a shiny, a species never caught before, or a legend (Articuno, Zapdos, Moltres, Mewtwo, Mew), a legend's with sparkles all around, and for one a buddy caught in its row, in that row, grown as tall as your trainer when the pane has the rows for it, a buddy over in the mon's strip meanwhile neither waiting nor sending your trainer off;
  - hopping twice with sparkles at each Trainer level reached;
  - riding across the strip on a bicycle, left to right and off without stopping, as a Fast Travel trip starts and as `travel back` ends it, and with the Bicycle earned and on once an afternoon, the first turn from noon till 8 pm, saved under `trainerWalks` with the day's walks;
  - and through a battle with a trainer, a gym's leader, the Plateau's, or the story's, standing half behind the mon, past its right as the foe takes its left, cheering, a hand up, till it ends;
  - after a feed you start, your mon's or a buddy's, from a Feed button or `/pokemon feed` (`/pokemon feed <buddy>` for a buddy) but never auto feed nor a buddy's half of the mon's berry, one time in three and at most once an hour in a session, the hour shared by the mon and the buddies, and only with no other walk on, walking in with the berry, small in the right hand, no berry falling from the sky that time, putting it down in front of the one fed as they arrive, and standing beside it about 8 seconds as it eats;
  - for a buddy in the buddy's own row, grown as tall as your trainer for the walk when the pane has the rows for it;
  - a walk sent off or dropped before it arrives, or one that can't start after all, lets the berry fall from the sky instead, so the feed is never lost;
  - and through a bite on the line in the mon's strip, standing left of the hooked mon, reeling it in:
    - the rod's line reaching the water just in front of it, or as near the strip's left edge as that goes, the rod then behind the hooked mon, and not at all where more than a quarter of your trainer would be behind it;
    - holding a fishing rod up with its reel at the grip, the Old Rod a plain cane, in the colors of the rod in hand (the Old Rod brown, the Good Rod blue, the Super Rod gold with a red grip);
    - its line hanging to the water past you, a red and white float bobbing on it, the rod, line, and float drawn in front of the mons so a big one hooked never hides them;
    - a red "!" over the rod's tip as you arrive and the rod jerked up, the float pulled under, as you arrive and every 5 seconds after, till the hooked mon is caught or walks off;
  - never while focus is on, nor before your partner is chosen, nor in Cozy mode, whose strip is the mons' alone: a walk under way as it comes on ends, and the calls waiting go.
- A walk comes only where the band draws your trainer whole: never in a band too short for the rows of the mon, your trainer, and any party mon out, which shrinks to fit, nor in a small band drawn in half blocks, so the call waits there as it waits for a busy strip, and the day's walk is claimed, saved under `trainerWalks`, only by a session whose band draws it.
- For a big mon the band's strip grows past its 40 columns, as far as the band has room, to leave your trainer room on the mon's left, so a walk comes for Snorlax, Charizard, or Gyarados too; a small band keeps its 40.
- A walk under way as the scene moves between the pane and the band ends there, a berry it brought falling from the sky, the calls still waiting keeping their turn.
- Walks called while the strip is busy wait their turn, the rod first of all through its bite, then a high five, a ball, a hop, or a trip's ride, the day's walk only within its hours, the rod only while its bite lasts, and the others no more than two minutes.
- While it rains a yellow umbrella in the left hand takes the place of the coffee or the torch, a berry brought still carried with it, and comes along while you fish, the rod in the right, and while the Winter event is on a bobble hat takes the place of the cap on the strip.
- On Fat Thursday the coffee and the torch give way to a pączek, raised to the mouth for a bite every 7.5 seconds as you stand, a column of it gone with each, the third finishing it, and a feed walk brings a pączek, as the day's berries are.
- On Dyngus Day, on the coffee's and the torch's walks, a buddy out throws water from its row below onto your trainer every 3 seconds, your trainer flinching a pixel aside as it lands;
  - with no buddy out a bucket takes the place of the coffee or the torch, swung up as its water is thrown as often in an arc over the mon's head to land at its feet on the far side.
- A click on your trainer on the Trainer Card plays the next of five gestures in turn: a wave, a clap, a jump, a tip of the cap, and a Poké Ball raised.
- A click on your partner there has it hop and plays a flourish of its type around it for three seconds, the idle move the scene plays for that type (embers, bubbles, leaves, crackles, a Ghost fading, a Fighting's punches, and the rest), a mon of two types taking them in turn;
  - the click after plays its signature move, the first of its moveset (Pikachu's Thunderbolt, Charizard's Flamethrower, Gengar's Night Shade), side on and to the right, as the welcome shows a starter's, the two taking turns.
- The partner is drawn with room to spare around it, still or not, to its left and above for the flourish and ahead for the move, so the card holds still.
- Away from the desktop, which has the creator, `/pokemon look` says how looks are made, and `/pokemon look roll` rolls a new look at random, outfits earned among its choices, the gender kept, and the look before kept among the presets while there's room (said when they're full and it's replaced);
  - `/pokemon look boy` or `girl` picks the gender anywhere, the rest kept.
- A terminal's session settled with no look saved rolls one too, read again in its turn so a look another session saved stays, so your trainer walks on there as well; an outfit Oak tells of says `/pokemon look roll` may bring it

### `/pokemon trainer`

Your Trainer level and XP, and what each level opens

### `/pokemon oak`

Professor Oak's notes: everything he told you, newest first; on the desktop his Lab shows them all, and the Journal too

### `/pokemon lab`

Professor Oak's Lab, from Trainer Lv. 4: his tip of the day, his rating of your Pokédex with the next one, the research desk, the incubator and its helpers, and how full his quiz shelf is. On the desktop it also opens the Lab tab, with the picture of his lab, the shelf, and his notes. Cozy mode sets it aside.

### `/pokemon specimen auto`, `/pokemon specimen ask`, `/pokemon specimen send`

From Trainer Lv. 6, every 3 days Professor Oak borrows a spare mon of your Box for a day of study, sending it back with 3 of his observations for its research and a thing from his bag (see the Lab's **Specimen** above). `auto`, the default, saved, has him take it by himself; `ask` has him ask first, the request lapsing after a day; `send` sends the mon he asked for while it's still free, as the Lab's 🔍 Send does, or says he asks for none or that it's busy. Cozy mode sets it aside.

### `/pokemon guess <name>`, `/pokemon guess <type>`, `/pokemon guess a|b|c`

Answer Professor Oak's quizzes in words, as the buttons in his row do: a, b, or c his lore quiz, a type his type quiz, and anything else his *Who's that Pokémon?*, one of the five names he gave. A right answer brings a berry, owed till the Bag opens, and either way his row tells the answer; with no quiz of that kind waiting, or a pick not among his choices, it says so. Cozy mode sets the quizzes aside.

### `/pokemon room`

Your room in Pallet Town: the decorations earned and the three nearest, what is on TV, and your week. On the desktop it also opens the room's tab, with its picture to click and Set up your room. Cozy mode sets it aside.

### `/pokemon call [who]`

Call Professor Oak (`oak`) for his most useful tip, or Mom (`mom`) for a chat about your day and, on the first call of the day, her parcel, each once every 6 hours; or one of the day's other contacts by name, like `bill` or `misty`, once a day. Alone it lists who can be called today, and one not around today says so. The 📞 button does the same, from Trainer Lv. 3. What was said comes as the reply.

### `/pokemon weather`

- Toggle the sky behind the scene: stars and the moon in its real phase at night, warm clouds at dawn and dusk by the computer's clock, rain after three failed tool calls within five minutes, a rainbow when a test run passes again, and a heat haze for 10 minutes, once a day, after 20 test runs passing in a row in a session, none failing between.
- Only drawn, it changes nothing the mon does, though with it off no rain brings Zapdos or Gyarados, nor heat Moltres, either (on by default, saved across sessions)

### `/pokemon emoji`

Toggle emoji meters, 🍓 and 💗 instead of ● and ♥ (off by default, saved across sessions)

### `/pokemon size small`, `/pokemon size large`

Draw the band at half size or full size (large by default, saved across sessions). A short pane still shrinks it further. See Sprites and sizing above for crisp small mons in iTerm2

### `/pokemon images auto`, `on`, `off`

Draw the small band and the hearts as pixel images, or in half blocks and text (auto by default, saved across sessions). `auto` uses images only in kitty, Ghostty, and iTerm2 builds that draw them. `off` fixes a terminal that shows boxes, and `on` tries images in a terminal not on that list

### `/pokemon motion smooth`, `balanced`, `saver`

- How often the scene's frame is looked at and drawn: smooth up to 10 times a second on the desktop and 20 in the terminal, balanced, the default, a little under 7 and 10, saver 4 and 5, for the least work.
- Saved.
- On the desktop it's under Performance in the Settings tab, which leaves out the settings only the terminal heeds, `/pokemon images` and `/pokemon width`

### `/pokemon pane`

- Move the mon out of the band into a pane half the terminal wide, docked beside the transcript in the fullscreen layout so Claude's replies keep the left half.
- Run it again, or close the pane, to bring it back to the band (saved across sessions).
- On the main screen the pane sits above the prompt instead.
- On the desktop only the mon's tab opens as a session starts, with a row of buttons along its top for the Pokédex, Box, Party, Bag, Garden, Gyms, Journal, Settings, Trainer Card, and Friends tabs as each opens, each button standing in its place while its tab is open and bringing that tab to the front, and ⇩ Band to move the mon to the band; there a ⇧ Pane button moves it back.
- The row starts unfolded, so a new trainer sees the tabs' buttons, ⌃ folds it under a ⋯ in the pane's corner, and ⋯ unfolds it again, as you last left it (`paneButtons`)

### `/pokemon width <n>`, `/pokemon width auto`

The pane's width in columns, or `auto` to fit the mon

### `/pokemon monsize large`, `big`, `medium`, `small`

How big the mon grows at most on the desktop as the pane widens, medium by default; desktop only. Past that size a wider pane widens the scene, the mon walking all of it while no party mon or friend's partner stands on its left. The pane counts the rows its scene and buddies take at that size (layout.js paneRows), so a smaller size leaves more room under them for a trainer's big row and the Party's pictures, and large keeps more for them

### `/pokemon stats`

- Show the level, XP to the next one, how it evolves, the meters, its friendship, and your pets and feeds.
- Friendship (0 to 255) grows 3 a pet, 2 a feed, 1 a turn answered with both meters at half or more, and 2 a level, and drops 10 when the mon faints and to 0 when it runs away.
- A mon raised before friendship was counted starts at 70 plus its level, at most 150

### `/pokemon box`

- List every mon you've raised, highest level first.
- On the desktop it also opens the Box, a tab the 📦 Box button along the top of the mon's pane opens too, with the Box at Trainer Lv. 2 and in Cozy mode too: your mons as a grid with their levels, friendship hearts, and marks (★ on show, ☆ buddy, ◆ holds an Everstone, ✨ can evolve now, by its level, its friendship, or a stone or trade the Evolve button would offer; the 📦 Box button counts them, the mon on show aside, like 📦 Box (✨2)).
- Three labelled radio rows above the grid, Order:, Filter:, and Type:, order it by level, Pokédex number, friendship, or newest catch, show all or only the mons that can evolve now, and all types or one.
- Click one for its card and buttons to put it on show or make it a buddy, one that can evolve now its ✨ Evolve into first, which puts it on show and starts its evolution there, the Pokémon tab in front, and once the Trainer Card is open, outside Cozy mode, ⭐ Make Card partner to have the card show it (the one it shows saying ⭐ Card partner in a line over its buttons, with ★ On show and ☆ Buddy as they are true).
- The card ends with the mon's time with you: when you met (for a mon from before 0.64, its kind's first catch in the Pokédex) and the time, days, and turns you have worked together, counted from each answered turn it was on show or a buddy for. From 1.4.5 the Box tab lays the card out in two titled columns side by side, 📊 State (HP, XP, evolution, friendship) and 📖 Together (the diary, its favorite place and ribbons, a first catch's story), one under the other once the pane is too narrow, under the mon's name and level with the ball it was caught in (play/tabs.js `boxCardBody`).
- 10, 50, and 100 hours together earn it the Work, Partner, and Best Friends Ribbons, each toasted and written in the journal once, and the week's summary in the journal names the mon of the week, the one you spent the most time with.
- Cozy mode leaves the ribbons and the mon of the week out.
- Under the card, the mons released in the last week, a click bringing one back.
- Its 🏡 Ranch button opens the Ranch (hooks/ranch.js, hooks/ranchlayout.js, hooks/ranchmeadow.js, play/ranch.js), from RANCH_SPECIES = 20 species caught, a goal of its own past the Box: till then the button reads 🔒 Ranch with the count, like 🔒 Ranch · 8/20 species, and a press says in a toast how far off it is;
  - the catch that reaches it writes a Journal line and has Professor Oak tell it once (`ranch` under `loreTold`, his 🏡 Open the Ranch button with it);
  - Cozy mode, with no goals to chase, and show-all open it with the Box, Professor Oak telling Cozy mode of it once the Box is open, in words without its finds and Eggs (`ranchCozy`, looked for every 10 seconds till the Box is open, once a save is loaded, and never told to one Professor Oak told of the Ranch at its count, its 🏡 Open the Ranch button with it).
  - It shows a meadow seen from a little above, filling the tab under its two rows of words, all the rows they leave, at least the band row's 40 pixels.
    - Always two rows, a long line wrapping and cut past them, so the meadow keeps its size and its things where they stand, the busy line pushing it down rather than shrinking it.
    - For two minutes after the meadow itself is looked at again on the desktop (its last draw over 30 seconds before, the Extras and ⓘ's words looking at nothing), they tell what happened since the meadow was last looked at in any session.
      - An entry is merged only past that look, `ranchLooked`, saved once a minute while it's looked at, else in the last 12 hours.
      - The entries come from `ranchDigest`: the points, berries eaten, finds, Eggs, and new kinds, noted only while this session's meadow isn't looked at, a quarter hour's in one, 200 kept over two days at most.
      - They're written one at a time and after what they tell of, so one failing costs nothing else, a line still on show staying its while.
    - Else they tell what the next level brings, or that all are reached.
  - Its ⓘ button, for the session, shows in the meadow's place, as 🧺 Extras does, the two asked to draw again every 10 seconds so a tab out of sight on them counts as the band does.
    - It shows a table of a label and what it says: what the next level brings in full, what it is and gives (Cozy mode's the friendship alone), what earns points short of Lv. 10 as a table of its own, each source and its points (Cozy mode's without the finds and Eggs it leaves out), who comes out of the barn next, what the band shows of it, and at night that they sleep till 6:00.
    - Under it, a list folded till asked for (`ranchLevelsOpen`) of each level: those reached saying what they brought and the place for a new biome they gave, those ahead only a hint, Cozy mode's without the finds.
  - The hour's light lies over it (ranchLight): from 22:00 to 6:00 a dark blue with fireflies blinking over it, the tab drawn again as they do, and at dusk, 19:00 to 22:00, and at 6:00 a warm orange.
  - It's drawn as it moves while its tab is open, in two layers: its ground and things (ranchBackSvg, the same picture frame after frame) and over it its mons (ranchSvg), so a frame sends the mons alone.
    - Its mons are drawn nearest last over the ones behind, and their spots a click lands on span a share of its height too, nearest first (touch-client.js's spots take a top and bottom given the region's rows).
  - Who may be out and whose turn it is is kept up every tick it is open, drawn or not, on a draw count of its own so the Pokémon pane stays as it is.
    - Only once a second while its tab is out of sight, as one the desktop stops drawing.
    - A frame asked for and not drawn yet holds the next back for a second at most, as the scene's does.
  - As many of the box's mons are out at once as the ranch's level has room for.
    - Never the one on show nor a buddy, none fainted, healing, or gone.
    - More out than that go into the barn one at a time, the one out longest first, with none in their place.
  - Each lives in the zone of its habitat: the forest, the rocks (cave, mountain, and rough terrain), the pond (waters-edge and sea), and the meadow (grassland, urban, and rare) in what they leave, as the Ranch starts, before its terrain grows (see below).
  - Each player's is laid out from a seed of their own (`ranchSeed`; layoutOf).
    - The seed is picked the first time the ranch shows and kept for every session, one gone wrong picked anew, the tab and the band asking at once sharing the one pick, and a save that fails to answer leaving it for the next draw.
    - The forest, the rocks, and the pond are each an oval somewhere on the meadow, of a size of its own and bulging and dipping round its edge, clear of the barn and the path down from it and of each other, the pond's water whole on the meadow; the first layout comes should no pick fit.
    - With debug on, the tab's 🎲 New layout and ↩ First layout buttons lay it out from a new seed or as it was first (FIRST_SEED = 0).
    - Its mons go off to spots of their own in it.
  - Each zone has a muted ground of its own.
    - The borders between them wind, from a noise of the seed, in bays and points and ragged bits.
    - The two grounds mix pixel by pixel over the few either side (SPILL = 14, groundRows).
  - The meadow's things lie over it, scattered from a seed of its size and layout so they stand where they stood (decorOf), each zone's a little past its edges too:
    - a fence along the back and down the sides;
    - the barn at the back a little off the middle, the meadow's mons and its berries always in front of it;
    - a dirt path from its door to the front, bending off toward a bottom corner the zones leave free, clear of them, straight with neither free (the layout's `bend`; straight in the first layout);
    - trails off it, narrower and paler, each leaving it at an angle of its own, square off it, slanting, or sharply, down the path or up it, its ink mixing into the path's pixel by pixel near it, and a curve bending as the seed has it:
      - through the forest's middle and on past it, to the pond's shore;
      - and, little trodden, narrower still and broken off wherever a noise along it dips, in gaps long and short, up to the rocks;
    - forks of faint track, a pixel wide and broken off, off into the forest and the rocks from their middles;
    - every trail and fork thinning out into the ground pixel by pixel over its last END_FADE (10) pixels;
    - trees, bushes, and tufts in the forest, flowers and tufts on the meadow;
    - the pond's water with a sandy shore, reeds about it and a few further out, and lilies;
    - boulders and pebbles on the rocks;
    - none on the barn, the paths, the water, or each other.
  - All of it is drawn once a size, theme, and layout as the layer under the mons.
    - The tab dragged through one size after another keeps the one made last till a size holds half a second (SIZE_SETTLE_TICKS), the step then asking for the tab anew (groundWaiting).
    - The last four sizes' things are kept (DECORS_KEPT).
    - Its ground's noise is worked out near the borders alone, and its stamps are painted onto a grid (svg.js's stampsSvg), each over its own pixels, rather than every stamp asked for every pixel;
  - a mon behind a tree or a boulder stands hidden by it, that one thing drawn again among the mons in the frame where it stands;
  - each walks every which way to a spot of its own there, up to SPILL pixels past its edges, but never on the barn nor with a foot in the water (but for those of its own water: the pond's in the pond, the beach's in the sea);
    - or, one time in four by day, to stand beside another of the ranch, on its right, never beside one standing where it may not, as a pond mon in the water;
    - a step is a pixel across and down at once;
  - the meadow drawn at a new size takes its mons along, those by the barn heading for its door or their beds anew;
  - they stand 10 to 30 seconds (STAND_TICKS), standing about, napping now and then;
  - from 22:00 to 6:00 they sleep with the rest in front of the barn, each at a bed of its own in two rows, the first no other has taken, up and about again in the morning;
    - a bed the pond reaches is moved along its row to dry ground, so one come out of the barn at night lies down in the one left free;
    - a tall one lies further forward so all of it shows;
  - a kind with a gag (teamgags.js), done standing about, one time in three walks up beside its nearest neighbor, on its left at the same depth, and plays it there, never alone on the meadow, scene.js's teamVisit taking that neighbor as its target as it takes your mon for a team mon over;
  - by day a berry drops every so many minutes as the ranch's level has it (BERRY_EVERY_TICKS a minute), the one before eaten, and the mon nearest that is up walks over and eats it, hopping, a heart over it;
  - every RANCH_TURN_MS (10 minutes) the one out longest walks to the barn's door and goes in, and another comes out of it:
    - the one that came out longest ago, those never out first, mons alike in that in an order of the player's seed;
    - kept under `ranchLastOut`, each mon's time it came out, so those out as a session ends wait their turn in the next, the later kept for every session, the times of one batch saved in one write, read in line with the session's own points;
    - no turns taken from 22:00 to 6:00 while all sleep, the one due taken in the morning;
    - the mon kept on the ranch (`ranchKept`, from its card's 🏡 Keep on the Ranch button in the Box, from Lv. 5, its 🏡 Back to taking turns sending it back to them) never taking its turn, and the first out while it isn't;
    - the ranch kept in the session alone, not saved;
  - the pointer over a mon shows its card (texts.js's shortCard):
    - its name and level, and its friendship;
    - then the zone it lives in, how long till it goes into the barn, its place in the turns counted, that it stays out while none of the box waits in the barn, that it's on its way in (the queue counted without it), asleep there till 6:00 at night, or that it's kept there;
    - and ❤ once its friendship rose there today, by a pet, a berry, or its time there;
  - a click pets it with one of its petting lines, or one of a sleeper's if it naps, and a heart over it;
  - the spots a click lands on are made again once a second at most, as a Client's props changing many times a second can make every Client late;
  - every FRIEND_TICKS (five minutes) the tab is open by day each mon out grows a point of friendship, the span counted once across every session under `ranchFriend`, so two sessions with the ranch open grow it no faster;
    - a berry eaten grows 1, or 2 once the berry bush has grown and 4 for the eater's favorite, and a pet 3, once every 10 minutes for each mon;
    - each is saved in its record, each event on its own so one gone wrong never drops the rest;
    - an eater turns up an item in the grass now and then (giveItem, Pickup's common drops, an evolution stone one time in 24 from Lv. 9), as often and as many a day as the level has it under `ranchFinds`, none in Cozy mode;
  - every BOND_TICKS (a minute) the two mons up that stand closest, no more than 16 pixels between them across and down the meadow, as one come to stand beside another stands, count a moment together, and EGG_BONDS (5) of them, both at Day Care friendship (150) and able to breed, bring an Egg of one of their families as a Day Care pair's, while none is carried nor waiting, once a day under `ranchEgg`, not in Cozy mode, one carried meanwhile by another session putting it in line, as givenEgg does.
- Each such moment counts toward a friendship too (ranchlife.js), that of the closest two not yet friends, once a minute across every session under `ranchPal`.
  - Moments are saved under `ranchPals` as { 'a+b': moments }, a restore landing meanwhile never written over.
  - The pairs not yet friends are kept to 1000 (ranchlife.js `keptPals`), past it those with the fewest moments let go, the oldest of them first; friends are kept for good.
  - PAL_MOMENTS (20) make them friends, told in a small toast and the Journal (`friend`), Cozy mode too (its small toasts left out).
  - A mon evolving keeps its friends under its new name, as its buddies' bonds do (renamedPairs).
  - The card names a mon's friends still in the box, three at most, and one done standing seeks a friend out twice as often as it goes to just any other.
- Each mon takes on a chore by its first type, said last on its card, a small sign over it every other SIGN_TICKS (3 seconds) as it stands with no heart over it, and one out doing it does it for the whole Ranch, one going into the barn no longer: grass tends the berries, they coming BERRY_SOONER (three quarters of the time) apart, never two sooner than that as one comes or goes;
  - water waters the meadow, a berry bringing a friendship point more;
  - electric powers the barn, the minute's event carrying it and every other minute counted a point more, the band's counted in fours;
  - fighting, rock, and ground move the rocks, finds turning up FIND_MORE (half again) as often, none in Cozy mode, which has no finds;
  - and fire, from Lv. 5 as the campfire comes, warms the night, the friendship of time grown at night too, while the tab is in sight as the minutes' points count it, so one left open overnight changes nothing a backup holds, the campfire put away in Extras or not.
- A mon with a chore goes to do it a quarter of the times it picks where to go (CHORE_ODDS), at it 10 to 20 seconds (CHORE_TICKS) where it's done, beside the thing on whichever side it may stand, else just before it, all of it on the meadow: the grass ones by the berry bush, else the flower bed, the water ones by the well, the electric ones by the windmill, else before the barn's door, the rock ones by the nearest boulder or lava rock, and the fire ones by the campfire, the ones with none of these, or it put away, right where they stand;
  - at it, leaves fall by it, drops water the grass before it, sparks flicker over it, it hops kicking a pebble, or smoke and embers rise from the campfire, its chore's sign left out meanwhile;
  - night, the evening by the fire, a berry, the meadow resized, or its land changed send it off it.
- With the tab open, by day, ⓘ's words not in the meadow's place, a minute comes with 1 in 20 odds of a wild visitor, one each half hour of the clock across every session under `ranchVisit`.
  - It's one of the kinds of the meadow or of a biome on it, none of those out nor a legend.
  - It walks in from a side to wander its zone for two minutes (VISIT_TICKS) and leaves the way it came, at once as night comes.
  - It's kept in `S.ranch.visitor`, in its own colors, hidden behind tall things as the mons are, moved with them as the meadow is resized, and gone as the tab closes.
  - None comes should the tab close or ⓘ open while its visit is claimed;
  - a small toast and the Journal (`wild`) tell it, its card says it's only dropping by, and the band neither draws nor points at it.
- The campfire's ring of stones and logs is placed last of what the levels bring, so none of the rest moves for it.
  - It lies as near where the mons sleep as there's room (nearBeds): in front of the beds, low enough that its tallest flames clear the sleepers' feet, or beside them, or else where its seed puts it off the beds.
  - It keeps clear of where each level's thing stands or will stand and of the Hall of Fame's avenue of statues down the path, so neither it nor they move.
  - At night a fire mon out lights it, among the mons by its base, flickering.
  - Its flames are 3, 5, 7, or 9 pixels high by the mightiest of them: a step for each form it evolved from and one at each of Lv. 25 and 50 (campfireSize).
- The scene's weather falls over the meadow too, with mons out on it and /pokemon weather on (weather.js's rain or snow, heat haze, and rainbow, over the mons), and in the rain or snow all but the water mons shelter by the barn, in the beds they sleep in at night, counting no moments together there, a wild visitor but a water one going home, the water ones playing in it: never napping, off again three times as soon, hopping now and then as they stand and splashing as they walk.
- Friends sleep side by side, the bed beside one whose friend is still up kept for it while others are free.
- Of an evening (fireEvening), at 21:00, the campfire lit and shown and no rain or snow falling (a shower sending those by it to shelter), there's a plan of its own each day, from a seed of the day:
  - starting 0 to 45 minutes past, the mons coming one after another, the friends in pairs, or all at once;
  - each goes to a spot round the fire by turns left and right of it, and stays there till bed;
  - the plan is made again as one comes out or goes in, each spot clear of the others', a mon's time out of the barn as it was;
  - those by it go to it anew as the meadow is resized or its land changes, the fire gone meanwhile sending them about their evening, the fire lit from 21:00;
  - over a fire of the two biggest sizes a spark or two rises.
- Each mon has a favorite spot (favoriteSpot), one of its zone from a seed of its name, where it goes a third of the times it picks a spot of its own, its card naming it by the nearest thing: what a level brought, the pond, the sea, a tree, a boulder, a house, the barn, else its zone.
- Half the visitors, by chance, leaving by day, their while up or the rain sending them home, leave a berry where they stood, if none lies on the meadow already and the spot is on the meadow in front of the barn and out of the water, its point its own as the visit is once across the sessions;
  - a berry's points otherwise come once in BERRY_SLOT_MS (45 seconds, the shortest time between berries) across the sessions under `ranchBerry`, each berry the time between them after the one before.
- The digest counts the friendships made and the visitors too, and ⓘ lists the friends.
- The night owls (NIGHT_OWLS: Gastly, Haunter, Gengar, Zubat, Golbat, Crobat) never go to bed: at night they go about the meadow, never napping, one by the fire as night comes off about its night, its card saying it's up all night, and by day they nap three times as often (OWL_NAPS).
- Of a morning each sleeper sleeps on till wakeAt: 6:00 and 0 to 15 minutes, from a seed of its name and the day, the sleepyheads (Snorlax, Slowpoke, Slowbro) twenty minutes on, then stands a moment (YAWN_TICKS) with a yawn over it.
- An Egg pairEgg hands over lies on the grass between the two for EGG_SHOW_TICKS (10 seconds).
- A berry is gone for by one that loves it, the nearest of those, from wherever it is, else by the nearest, the one that loves it running two pixels a step and hopping a pixel higher as it eats.
- The rain, not snow, leaves PUDDLES (4) on the meadow in front of the barn, out of the water and off the things the levels brought, from a seed of the meadow, while it falls and PUDDLE_TICKS (2 minutes) after, under the mons; a water mon picking where to go goes beside one half the time.
- Those standing look at what has their eye (lookAt: the one they stopped for, a berry lying, a visitor on the meadow, the campfire lit), their idle frames facing left and turned for one to their right; a berry dropped or a visitor come, those standing within ALERT_REACH (50 px) look up, a "!" over them for ALERT_TICKS.
- One come out of the barn's door by day, no rain falling, is welcomed (welcome): up to GREETERS (2) up and about, its friends first, else the nearest, walk to stand beside it as it waits at the door GREET_WAIT (30 s) looking at the first, and there both get a heart.
- Two friends up, one of them walking, within MEET_REACH (12 px) at about one depth, stop face to face MEET_TICKS (5 s), a heart between them, a pair once in MEET_AGAIN (5 minutes) at most.
- A mon deciding, a friend of its zone standing within TAG_REACH (60 px), plays tag one time in six (TAG_ODDS), none in the rain, for TAG_TICKS (30 s): the one it counts TAG_COUNT ticks (2 s), then runs after the other two pixels a step, the other fleeing a pixel a step away from it, and catching it within TAG_CATCH pixels the two swap;
  - over, both stand glad of it;
  - night, the fire, a berry, or the rain call it off.
- The rain over, the mons it caught but the water ones shake the drops off for SHAKE_TICKS (2 s), and the snow over, all but the ice ones shake the flakes off, white, the meadow stepped within SHAKE_FRESH ticks of it.
- A sleeper dreams DREAM_SHOW of every DREAM_EVERY ticks, by turns of a friend (a heart) and of its favorite berry, its z left out meanwhile.
- The fliers (flies: the Flying types but Doduo, Dodrio, Gyarados, Butterfree, and Scyther) rise a pixel every other tick to FLY_HEIGHT (8) as they go, a shadow under them, and land as they stop;
  - deciding, one in three (PERCH_ODDS) goes to a free perch, the roof's ridge over the door or a treetop, flying at its height and sitting up on it, drawn and pointed at there, one flier to a perch.
- The diggers (DIGGERS: Diglett, Dugtrio, Sandshrew, Sandslash) deciding, one in three (DIG_ODDS) sink a row a tick, go on below two pixels a step to a spot of their zone, and come up a row a tick, a mound left where each went in and came out for MOUND_TICKS (2 minutes).
- The ghosts (GHOSTS: Gastly, Haunter, Gengar) deciding, one in three (FADE_ODDS) fade away over FADE_TICKS (1 s) and back at a spot of their zone; at night one in four of those (SCARE_ODDS) beside a sleeper, which stands up with a start and a "!" for STARTLE_TICKS (2 s), the two looking at each other, then drops off again.
- On the waters RIPPLES (3) rings spread now and then, and a mon standing in its zone's water leaps up to LEAP_HIGH (7) pixels every LEAP_EVERY_ANY ticks (40 s), Magikarp every 12 seconds, a ring where it lands, splashing one standing within SPLASH_REACH (10 px), which shakes it off.
- Snow falling by day, up to SNOW_BUILDERS (2) mons up go to either side of a spot on the meadow in front of the barn, off the things the levels brought, from a seed of the day, and build a snowman over BUILD_TICKS (2 minutes), a ball, a bigger one, its head, and its hat, sheltering from none of it;
  - done, they go about the day, and it stands till midnight, one a day.
- By the campfire those standing sing SING_SHOW of every SING_EVERY ticks (5 s in 30), two notes rising by them.
- An evening with Jigglypuff out, one in two (LULLABY_ODDS), plans its lullaby LULLABY_AFTER (5 to 15) minutes after the last comes, if before 22:00: Jigglypuff by the fire sings LULLABY_TICKS (5 s), its notes pink, the others hushed, then all standing by the fire fall asleep there, itself too, each till a time of its own, LULLED_FOR (5 to 40) minutes on from a seed of its name and the day, through 22:00 if need be, and then goes to its bed, a night owl about the night instead;
  - every other lullaby, by a seed of the day (SCRIBBLE_EVERY), Jigglypuff stays up instead, cross, an angry mark over it and a marker in hand, and goes to each asleep by the fire in turn, nearest first, standing beside it SCRIBBLE_TICKS (3 s) as it scribbles a mustache and a line across the brow on its face in whichever of SCRIBBLE_INKS (red, pink, turquoise, lime) lies furthest from all its own colors, drawn over it, but while it fades, teleports, or hangs upside down, till it wakes of a morning, or 7:00 for one never gone to bed;
  - all done, it lies down there too, singing no notes the while, and called off, it stops;
  - one gone to bed of an evening sleeps on till morning, as one still in bed from a night before does not;
  - one lullaby an evening, none of them ever the one whose turn into the barn comes, as none underground, fading, or teleporting is.
- The mons have ways of their own (DOINGS, each going to a spot and staying a while once there, called off by the night, the fire, a berry, its turn into the barn, the land changing, or the meadow resized): a bat (ROOSTERS: Zubat, Golbat, Crobat) picking a nap by day goes half the time (ROOST_ODDS) to hang upside down under the barn's eaves, at a corner no other hangs at, for 1 to 2 minutes, then flies off;
  - a Psychic one, Psychic its first type (Abra, Kadabra, Alakazam, Drowzee, Hypno, Mr. Mime), deciding, one time in three (BLINK_ODDS) teleports to a spot of its zone, the scene's ring of light sinking over it for TELEPORT_TICKS (1.25 s) and rising from its feet there as long;
  - Ditto one time in three (COPY_ODDS) turns into the mon nearest it for COPY_TICKS (2 to 4 minutes), in lavender, its frames that mon's, half there COPY_PUFF ticks (1 s) as it turns and turns back;
  - Snorlax by day one time in three (PATH_NAP_ODDS) lies down across the path, in front of the barn, for 2 to 4 minutes, snoring (SNORE, a big z), its belly rising a pixel every other 1.5 s, and one walking into it, its feet within 3 rows of Snorlax's, steps round it: going to its other side in depth, out past its nearer end and on by it, else further off on the side it's on and along it, and one going where it lies waits beside it;
  - Slowpoke and Slowbro by day one time in three (FISH_ODDS) fish by the pond, on its shore with their tails over the water and their backs to it, for 1 to 2 minutes: every BITE_EVERY ticks (20 s) a bite splashes at the tail, and a "!" shows BITE_SLOW ticks (3 s) later;
  - a fighting one, Fighting its first type, by day one time in three (TRAIN_ODDS) spars with another standing within PAIR_REACH (60 px), the two face to face for SPAR_TICKS (15 to 25 s), hopping in turn, a star between them while both are at it, else punches the nearest tree within TRAIN_REACH (80 px) beside its trunk for 20 to 40 s, leaning in every 0.6 s, its leaves falling;
  - a grass one, Grass its first type, from 11:00 to 15:00 (BASK_HOURS) one time in three (BASK_ODDS) basks where it stands for BASK_TICKS (30 to 60 s), its eyes shut, a glint of sun by it, none once it rains;
  - of one family out (an Egg's baby counted), those less evolved standing within FOLLOW_REACH (60 px) of one walking off follow it one time in three (FOLLOW_ODDS), in a line, each behind the one before, the way that one is going;
  - a berry's eater has a friend standing within SHARE_REACH (50 px) of it go along half the time (SHARE_ODDS), to its side, which eats with it, glad of it, the berry's friendship its own too, the points the berry's once, waiting there up to SHARE_WAIT ticks (20 s) for it;
  - and one deciding by day, not in the rain, one time in twelve (SEEK_ODDS), starts hide-and-seek with up to SEEK_HIDERS (3) standing within SEEK_REACH (80 px):
    - each with a tall thing near to hide right behind, in its zone, a meadow one in front of the barn, and only where the one seeking can stand in front of it or beside it;
    - it counts SEEK_COUNT ticks (10 s), its eyes shut, a dot over it at a time, as they hurry there, peeking out PEEK_OUT (3) pixels now and then;
    - then it walks to each in turn, nearest first, the one found jumping out with a "!" in front of it, and all are glad of it once all are found;
  - the night, the rain, one called off, or SEEK_TICKS (2.5 minutes) end it.
- Snow falling, each mon walking, not up in the air, leaves a pair of paw prints every PRINT_EVERY (3) pixels, each PRINT_TICKS (30 s), PRINTS_MOST (80) at most.
- By night the fire ones glow (glowOf, in ranchLight's layer over the mons): two warm circles low on the body, flickering every 0.4 s.
- Drowzee and Hypno (HYPNOTISTS), deciding by day, one time in three (HYPNO_ODDS, after their teleport's chance) walk beside one standing within PAIR_REACH and swing a pendulum before it for HYPNO_TICKS (8 to 12 s), the other swaying, a swirl over it, and dropping off to sleep as it ends;
  - a water one, one time in four (SQUIRT_ODDS), squirts a fire friend standing near, an arc of drops, steam rising off the other as it hops, for SQUIRT_TICKS (8 to 12 s), the two glad of it its last 3 s;
  - two at something together keep at it only while both are (partnerOf).
- A water one standing free blows bubbles BUBBLE_SHOW of every BUBBLE_EVERY ticks (3 s in 25), three rising and popping, and one standing within BUBBLE_REACH (20 px) hops after them.
- Of the Nidoran families (MALES, FEMALES), a male and a female out keep together: one walking off, the other standing free follows it two times in three (MATE_ODDS), at the end of the line its family makes, and a heart rises between them MATE_HEART_SHOW of every MATE_HEART_EVERY ticks (2.5 s in 15) while close.
- Drowzee and Hypno asleep in bed of a night (SLEEPWALKERS) walk in their sleep one time in three at a time of their own every SLEEPWALK_EVERY ticks (2 minutes), their eyes shut, a z over them, 12 to 24 px off and back to their beds, day coming waking them from it.
- Your trainer (trainerVisit, from play/ranch.js once a minute with the tab open) drops by when a seed of the minute says, about once in TRAINER_EVERY (45) minutes, by day and dry, in the look made under Your Trainer: in from a side to a spot well in front of the barn, off the water and what the levels brought, staying TRAINER_STAY (1 minute), no wild mon dropping by meanwhile, the TRAINER_GATHER (4) nearest up running round it, hearts over them, then off the way it came;
  - the night, the rain, the meadow resized, or the tab closing (trainerGone) ends it.
- On your birthday itself (the day /pokemon birthday saved, with the events on) a cake stands on the meadow in front of the barn, confetti falls as the meadow is first seen that day, and one deciding by day goes one time in three (PARTY_ODDS) to a spot round the cake for 20 to 40 s, hopping, hearts over it.
- Every event the scene dresses (festive.js) dresses the meadow too: DRESS_PROPS (4) of its things in front of the barn from a seed of the day, off the water, what the levels brought, the cake, and the snowman, its motes over the meadow, and its hat on each mon (April Fools' glasses aside);
  - Programmers' Day's bits fall down the whole meadow, and New Year's fireworks burst over it from 23:50 to 0:10, the sleepers in bed waking to watch and dropping off again after.
- Ditto gathering round your trainer turns into it one visit in two (by a seed of the minute it came), drawn as your trainer in lavender till it goes, a heart over it as over the others.
- By day, dry, with the weather on, a gust blows for GUST_MS (8 s) about once in GUST_EVERY (15) minutes, by a seed of the minute: GUST_BITS (10) leaves, petals, and streaks blown along it one way, the event's hats tugged a pixel its way and up every other 0.15 s.
- By night the moon shines on the pond (moonOnPond) as the sky has it, its lit part only in tonight's phase (moon.js), Halloween's orange, none at a new moon, at a spot of the water of its own, its bottom row rippling every second, and a night owl deciding, one time in four (MOON_ODDS, after a ghost's fading), goes to the nearest spot within MOON_SHORE (16 px) of it where it may stand, the shore, to look at it 20 to 40 s.
- The Ranch has a level of its own (ranchlevel.js, `ranchProgress` as { points, kinds }).
  - Each write counts on from the one it read and says whose it is, so of two sessions writing from the same read the one written over adds its points anew.
  - A store read empty, as a lost file gives, puts back the points the session holds, and a restore landing meanwhile is never written over; a save loaded, as a restore loads it, reads the Ranch from scratch.
  - It's shown beside the tab's title as a bar to the next, with its points (like 120/600 pts), and under its words as what the next brings.
  - Points:
    - a point a minute with its tab open, counted once a minute across the sessions under `ranchMinute`, one a minute in four on the band alone or with its tab out of sight (asked to draw again and not drawn);
    - none at night (22:00 to 6:00) while all sleep, so an idle night changes nothing a backup holds;
    - one a berry eaten, two a pet (once every 10 minutes for each mon, RANCH_TURN_MS), five an item found, twenty-five an Egg, and four each kind that lives there for the first time (counted with the tab open);
  - Lv. 2 costs 200 points and each next level 200 more than the one before it (pointsFor), to Lv. 10 at 9,000.
- It starts plainer than it grows, at 4 mons out, a berry every other minute, and a find a day at 1 in 40, and the levels bring:

| Lv. | It brings |
| --- | --- |
| 2 | 5 mons and a flower bed |
| 3 | A bench and 2 finds a day |
| 4 | A berry bush and a berry a minute |
| 5 | A mon kept there and a campfire |
| 6 | 6 mons and a well |
| 7 | A beehive and 3 finds a day at 1 in 30 |
| 8 | The bush grown |
| 9 | 7 mons, a scarecrow, and a rare evolution stone among the finds |
| 10 | 8 mons, a windmill, and 4 finds a day |

- Cozy mode's words for them leave the finds and stones out.
- Each thing is placed on the meadow in front of the barn from a seed of its own, so the rest stays where it stood.
- The barn grows with the level (BARN_STAGES, drawn by barnRows): 26 pixels wide at Lv. 1, 32 and taller with a hayloft door at Lv. 4, a silo beside it at Lv. 7, and a weathervane over its roof at Lv. 10, in the rows above it so its base stays put, its door at the same column whatever its size;
  - the meadow is laid out from LAYOUT_BASE (the old barn's base) and keeps clear from the start of the room the biggest barn takes (BARN_ROOM), so a barn growing moves none of the paths, trails, and things on it.
- Once the gyms are open, but in Cozy mode, its windows give way to two badge cases either side of the door, four slots each in the gyms' order, a badge won in its color and the rest empty, the pointer over the barn showing a card of them (🏅 Badges: 3/8 and their names);
  - the first Hall of Fame stands down the path, as Extras sets it (`ranchStatueTeam`):
    - its winners (`league.fame[0].team`, the mon on show at each of its battles, each kind once);
    - or its whole team (`party`: the mon on show, those that won its battles, then its party as the Champion fell, six at most, kept with each entry since 0.91, the first entry that has one; till then its winners, as for a kept team with no mon to draw);
    - or none;
    - its card names the ones standing by the names you gave them, on the day of the entry they stand for;
    - from the beds down, as statues: each its first idle frame at half its size in stone, its outline darker, inside it shaded light, mid, or dark by its colors' brightness, its own dark lines carved in, its outline and lines in an ink of their own darker than a boulder's, so who it is shows, on a plinth;
    - by turns either side of the path, a pair at a time, each at the first spot down it clear of the barn, the beds, the water, the trails, and what the levels brought, a tree or a tuft standing there giving way to it;
    - the pointer over them shows the Hall of Fame's day and the team;
  - Cozy mode has none.
- Everything earned comes out by itself, and the tab's 🧺 Extras button (framed gold while open) lists it over the meadow.
  - The meadow keeps its size and moves on under it, so what a choice changes shows at once, the tab scrolling by the Extras' few rows.
  - It has two sections under titles of their own, 🌷 Decorations and 🗺️ Biomes, each with its words and folded by a click on its title for every session (`ranchFolded`).
  - Each thing earned, the statues, and each biome stands in a round frame of its own (from 1.4.5), its name over its radio buttons, a biome's frame and name in its ground's hue on the meadow, brighter on the dark theme and darker on the light so it stands out (ranchmeadow.js `groundFrame`):
    - on and off for a thing, as Settings has them;
    - winners, whole team, or off for the statues;
    - start size, grown, or off for a biome, a size offered only where its room lets it grow half a step at least;
    - the one chosen does nothing pressed again.
  - The frames of a section are all as wide as its widest, side by side in rows that wrap, so they line up in even columns (buttons-client.js's `cards`).
  - Off puts a thing away for every session (`ranchHidden`, the grown bush by the young one's name, the cases as `badges` and the statues as `statues`), its windows back on the barn for the cases.
- Its terrain grows with the Pokédex (hooks/terrain.js, the kinds caught kept as `S.caughtKinds`): each kind belongs to one biome, the first of snow (Ice type), the volcano (Fire type), the beach (sea habitat), the city (urban habitat), the pond (waters'-edge, and the sea's while the beach isn't there), the rocks (cave, mountain, rough terrain), and the forest that holds it, the meadow the rest, a new biome not on the ranch leaving its kinds to the next;
  - the forest, the rocks, and the pond grow a step at half their kinds caught and another at 85%, a step never asking for every kind of a biome;
  - each new biome is earned at a quarter of its kinds (two at least), and given a place on the Ranch at its Lv. 3, 5, 7, and 9 (BIOME_LEVELS), one a level, the one earned first (by the Pokédex's first catches) taking the next;
    - they're kept in order under `ranchBiomes` for every session; a save from before has none, so its new biomes come anew as its level allows;
    - each comes off, told in a toast and the Journal, to turn on in Extras, where one earned but given no place yet says at what level it comes;
  - each grows at 60% and 85%.
- A step grows the zone's oval 15% in place (STEP_GROWTH), as far as its room allows, worked out once for each layout so how far one grows never hangs on another (growthCaps): on the meadow as its kind keeps to it and clear of the path and the barn, but over the other zones as it may, the smaller on top where two meet (grownOvals gives the zones smallest first, so zoneIn finds it first), its ground, things, and mons there, a bigger zone's home and things stopping where a smaller lies on it and the pond's and the sea's water, reeds, and lilies left out under one;
  - the zones start clear of each other, the new biomes' places among them, which are picked from the player's seed once and for all, whether they've come or not, so nothing moves as one comes or grows;
  - each zone's small things come from a seed of their own, so only a zone that changed reshuffles its own, and what the levels bring stands clear of the barn and each other alone, on the meadow as the zones start, a tree or a tuft giving way to it (placedOf, grownOvals; a smaller oval tried, and one with no room never comes to that layout);
  - the beach is a bay cut off by the meadow's bottom edge, wider for it and tried down to half its size, its sea a flat strip along the edge under it, as deep across most of it, its ends tapering and its shore rippling, its waves in rows, where the pond is an oval with dotted glints (seaOf).
- Each new biome has its ground and things: snowy pines, a snowman, and ice; lava rocks, lava, and steam; houses, lampposts, and paving; palms, shells, and a sea by the bottom edge its mons may stand in, as the pond's do; and its scenery on the band (habitat-art.js's snow and volcano, the city's and the sea's own).
- A catch that brings one or grows one, the Ranch open before it, is told in a toast and the Journal by what that catch's write changed, Professor Oak telling of the first (`terrain`): a new one only once the layout is known and has its place, a growth only if the biome is bigger for it;
  - the mons out head for their zones anew as the terrain changes, the pond's own standing in the pond alone and the beach's in the sea;
  - Extras lists each biome with a choice, start size or grown, and a new one off too, under `ranchHidden` ('grown:<biome>' and the biome's name), Cozy mode alike;
  - outside Cozy mode its Biome sizes radio buttons, By the Pokédex or By hand, set them by hand:
    - from a pool of the steps the biomes given a place on the Ranch grew, those turned off too, so turning one off frees its points (terrain.js's sizePool);
    - shared out with a − and + beside each, a dot a step, up to four (HAND_STEPS), as far as its room allows (ranchlayout.js's stepsRoom), over the other zones as by the Pokédex, and as the pool has free, its free points said;
    - each starting as big as it stood, saved for every session under `ranchSizes` ({ manual, points });
    - more given than the pool holds, as a restore leaves, the one given the most giving a step back first;
    - a step taken back saves the sizes as shown, the changes in line with the Ranch's reads;
    - a catch that would grow one tells of a point to share instead, and By the Pokédex has them grow by themselves again, the points kept for next time.
- Each level reached throws confetti in the session that reached it, and, told once across the sessions under `ranchLevelTold`, is toasted and written in the Journal, Professor Oak telling of Lv. 2 and 3 (`ranch2`, `ranch3`), Cozy mode too, confetti falls over the meadow for six seconds, in every session that has it out, and the thing the level brought twinkles a day long (`ranchNew`).
- The 📷 in the tab's bottom corner, as the Pokémon tab's is, its words over it under the pointer, the tab as tall as its rows, saves the meadow as it's drawn, its ground and its mons, as a page among the scene's photos, captioned with the Ranch's level and the moment, and once the Ranch is open a 🏡 beside the pane's 🧪, 📞, 📷, and 🎧 opens its tab.
- Its 📌 button, beside the tab's title, puts the Ranch on the band (`ranchOnBand`, for every session; desktop only) while the mon on show is in the pane.
  - The band gives way to the scene once the mon is back there, is left as it is while the ranch is shut or the band too short for it, and what other plugins draw there is kept under it.
  - Its mons stand in a row, as the band is too short for the meadow, each as far along as it is across the meadow, the nearer over the ones behind.
  - Behind them, their zones' scenery side by side, each as wide as its share of the mons out (habitat-art.js's habitatScenery, as the Pokédex's strips).
  - Its mons are as big as the mon on show is on the band (a pixel sceneMaxPx() times the scale the band's rows and the size setting give the mon, no more than lets the row fit), on a draw count of its own (`ranchband`).
  - A click pets a mon, with no card as the band is short;
  - on the band alone it moves as in the tab but gives nothing, stepRanch's rewards off, so no time friendship, berry friendship, finds, nor moments together, a pet's friendship and points aside.

### `/pokemon party`

List your party, up to 5: its buddies first and then the box's best by level, or your picks in their order, with the subagent each one works for or, for a buddy, that it walks beside the mon on show. Fainted mons, ones that ran away, and ones lost in a nuzlocke stay out of it

### `/pokemon party add <mon>`, `/pokemon party remove <mon>`, `party up <mon>`, `party down <mon>`, `party auto`, `party picked`

Pick your party from your box, up to 5, saved across sessions, or let the box's best come out (auto). Mons come out in their order, which up and down change. The first change starts from the party as it stands, and a mon you take out while it works finishes its subagent, a buddy you take out going back in its ball, first

### `/pokemon party assign <agent> <mon>`, `/pokemon party unassign <agent>`

- Tie a mon from your box to an agent type, like `explore`, `plan`, or one of your own agents' names, so you can tell which agent is working or done by who steps out (saved across sessions).
- The mon comes out for that type alone, outside the party of 5, and a mon works for one type at a time, so assigning it again moves it.
- When it's busy with another subagent of its type, or fainted, that subagent gets the next mon from the party

### `/pokemon buddy <mon>`, `/pokemon buddy off [mon]`

- Show a mon of Lv. 30 or more under yours in the pane, more stacking below, each taking one of the party's 5 places; pet and feed it by name.
- Until the first is picked, once the buddies are open and a mon of the box other than the one on show reaches Lv. 30, Professor Oak offers it, the highest level one (the friendlier of two alike), with a ☆ button making it your buddy; told once a save, and kept for later in Cozy mode.
- `off` puts one away, or all of them.
- A buddy comes over to play, cheer, comfort, and greet, gets half your mon's berries, earns a tenth of its XP, and adds 10% to its moves in a fight

### `/pokemon new <mon>`

- In free mode, fetch a mon from any generation of the sprites in Credits (gen 1 to 5) and show it.
- It's saved in the mod's store, so it stays through plugin updates and shows up in every session.
- Moves come from its types, using gen 1 animations.
- A mon takes 3 to 16 KB of the store, which holds 4 MiB at most, so it fetches no more once the save passes 3 MiB, leaving room for the mons events fetch
- A gen 2 mon kept back till Johto opens comes from the mod itself, with no download, its name kept in the store so every session shows it

### `/pokemon new random`, `/pokemon new gen<N>`

Fetch a random mon you don't have yet, from gen 2 to 5 or from gen N

### `/pokemon nickname <name>`

Nickname the mon, up to 12 characters, as the field on a mon's card in the Box does for that mon on the desktop (set aside in Cozy mode). It keeps the name when it evolves, and its species name takes the nickname away

### `/pokemon release <mon>`

Release a mon from your box, as 🕊 Release on its card in the Box does on the desktop, framed in red beside 🔁 Trade, asking first, out of Cozy mode, none for the mon on show or a buddy. It starts over at its first level with fresh meters. The record as it was waits a week in the release bin, unless the bin holds a further grown one of its kind, as the reply says, and the Box's question asks to release it for good. A mon that ran away isn't binned: releasing it only frees its place

### `/pokemon release undo [mon]`

- List the mons released in the last week, or bring one back just as it was, its meters waiting in the box as they were, or draining again if it comes back on show.
- The bin keeps one of each kind, the further grown.
- A mon of its kind in the box keeps its place, but for a fresh one that started over in place of a released mon on show, never caught, traded, named, or shiny, as long as it has grown no further.
- A mon is named by its key or as the list writes it, like `mr. mime`.
- Set aside in Cozy mode, which still fills the bin

### `/pokemon photo`

Save a photo of the scene as it is drawn now, the mon with its foe or party and today's place, its buddies' rows under it, as a page under `~/.claude/pokemon-photos` named by the moment, with a caption, and open it in the browser; the 📷 button, by default beside the 🎧 at the Pokémon tab's foot, does the same, Cozy mode too

### `/pokemon back`

From a day in the past, go back to today with Celebi once it circles you restless, as 🍃 Back to today does; till then it wants to show you a little more of the day

### `/pokemon capsule`

Turn the time capsule's asking on or off: on, on the capsule's day each session names its topic in a short phrase and the day after they become one sentence; off, the day is kept without it

### `/pokemon map`

Kanto's 25 places, and once you set sail the twelve Orange Islands after them, a new one each day of work, the journey beginning at the first as the partner is chosen, so its scenery is there from the start, today's marked, with each one's mons caught of all of them, and today's not caught yet

### `/pokemon language en`, `/pokemon language pl`

- The language the mod speaks (a new save starts in the system's language, Polish on a Polish system and English on any other; saved, and kept through a restore): every reply, tab, toast, and Professor Oak's words, the open tabs retitled and the other sessions following within seconds. A tab title is widened with no-break spaces, on its left one a letter short of six but the first and on its right one more (Box 2 and 4, Johto 0 and 2, a longer one 0 and 1), as the desktop shows no ✕ on hover over a tab too narrow.
- Also in Settings, and in the corner of the welcome.
- Journal entries and Oak's notes keep the language they were written in

### `/pokemon toasts all`, `/pokemon toasts important`

- Which toasts show (all by default, saved): every one, or only the important ones, a mon met or caught, the level of the mon on show (a buddy's or a party mon's only when it can evolve then), an evolution, a badge, a ribbon or another Trainer Card unlock, the story's and the errands' people, what you must act on;
  - the rest, an item found, a foe's move, a tip, a quest, another session's line, is left out, the journal still noting the items found.
- Either way toasts that come within a second and a half of each other come out as one, the first at once, or as soon as the turn, command, or click that brought them ends

### `/pokemon focus 30`, `focus 60`, `focus 120`, `focus off`

- Focus for that many minutes, in every session: no wild mons, fishing, Bugs, rival, or Team Rocket, and only the important toasts, told when it is over; your mon still grows with your work.
- In Settings as radio buttons, and on the desktop a 🎧 in the Pokémon tab's bottom right corner by default, Cozy mode too, its words showing over it as you point at it, so it and the 📷 stay put, starts it for as long as last time, an hour at first, and while it lasts says the minutes left and stops it, the minutes left showing over it, so it stays put; moved to the top row, it carries them beside its icon.
- While it lasts the pane keeps quiet: the top buttons as icons, and the Today strip only Today and its ▾, the day behind it

### `/pokemon bicycle on`, `/pokemon bicycle off`

Ride the Bicycle, or put it away (on once earned, saved; shown in Settings only once earned, and not in Cozy mode): wild mons every 15 to 30 minutes of work, or every 20 to 40 with it put away, which also stops your trainer's afternoon ride

### `/pokemon travel <place>`, `/pokemon travel back`, `/pokemon travel`

- Fast Travel, once a place you've worked a day at holds something for you, or once you've worked a day at each of Kanto's 25 places: one trip a day to a place worked at other than today's, its wild Pokémon, fishing, and scenery till the day ends, and the story and the errands waiting there;
  - `back` returns to the journey, and `travel` alone says how it stands.
- Snorlax stays with the journey, and so do the legends until the story is won and you are in the Hall of Fame.
- Once you've set off for Johto, a trip goes to the other region too, any place you've worked a day at there and New Bark Town once the ship has sailed, and `travel stay <place>` moves the journey back to it for good, going on from that place the same day, the region left waiting where it was; the map's Johto and Kanto buttons do the same.
- In Johto, Fast Travel opens once you've worked a day at each of Johto's 26 places.
- Cozy mode sets it aside

### `/pokemon johto`, `/pokemon johto go`, `/pokemon johto intro`, `/pokemon johto <mon>`

- Once you're the Orange League's Champion (from 1.5.0; a Kanto Champion told of Johto before keeps it, once the islands are behind them), the S.S. Aqua Ticket is yours, and Johto is put in front of you till you set off:
  - a banner atop the Gyms tab, in a double gold frame, its title on gold and the S.S. Aqua at sea under it, rocking as its waves roll by, with Professor Elm's word and the button that opens the Johto tab;
  - a gold bar atop the desktop's pane, ⛵ beside Johto over its waiting, Elm's word wrapping beside them, or on a row of its own under them where a narrow pane leaves it under 24 columns, its ⛵ Open Johto, in a gold frame, opening the Johto tab, where you set off, as Professor Oak's word of Johto's does, till you set off or close it with its ✕, closed in every session;
  - Professor Oak's word of it, once a save, his button opening the Johto tab, where you set off.
- The Johto tab tells what Johto brings in small frames, general rather than detailed: its 100 mons to catch with how many you have, Elm's three drawn in a gold frame of their own; Dark and Steel in a table, what each hits hard, what hits it hard, and what can't touch it; the type chart's changes in a table, Kanto's and Johto's, told as what Johto's trainers know; how many Kanto mons evolve further, never into what, with one of each way told: Eevee's new evolutions, Slowpoke's different ways where it had one, and Chansey's first evolution, and many more, and that a few new babies hatch, not which; and the region, how many places it has to find (26, Mt. Silver not counted), its eight leaders, its League, and its map with every place under fog, its names not given away; and, across the tab under it, what's left to do in Kanto, in small frames two to a row, each left out with nothing in it: Your rival, his battles' places in one line, and Pokédex, the Kanto species still to catch and how many places are still under fog, first, side by side as they're short; Puzzles, the Pokémon Tower's ghost and the legends still to catch as much as the Legend Radar knows (by name and place once met, by place once on its trail, the rest as one rumor); Team Rocket, its beats told as what to do (Mr. Fuji, Silph Co., its return once you are Champion); and Trades and requests, the trades you can still make, a place's in one line with what each gives for what (none whose kind you have already, as it never comes to pass), the people still to help by name once met and someone at a place before. With nothing left, it says Kanto is all done. It stays after you set off, for the trips back. While Johto waits, its foot asks if you're sure, ⛵ Yes, set off setting off and Not yet closing it, so the banner's button only opens it. It opens by itself once a save on the desktop, once you've set off (by `johto go` too); after that, 📖 About Johto beside the Gyms tab's Johto and Kanto buttons opens it, and `johto intro` anywhere says it, opening the tab on the desktop. In Cozy mode it opens by itself once as gen 2 comes, with the mons, the types, the chart, and the evolutions alone.
- ⛵ Yes, set off in the Johto tab, or `johto go`, sets off for Johto:
  - Gold and Silver's rules start at once: their type chart (Ghost hits Psychic hard, Poison resists Bug, Poison is plain against Bug, and Fire resists Ice), Magnemite and Magneton Steel, and Dark and Steel among the types the Type Medals, the type quiz, and the Box's filter go by;
  - the S.S. Aqua sails with the next day (`johto` saying so till then), and the journey goes on at New Bark Town, a place a day through Johto's 26, each with Gold and Silver's mons there or on the routes by it, some only by day (6:00 to 18:00) and some only by night, Kanto waiting where you left it;
  - the map shows Johto, with buttons for Johto and Kanto over it once you've set off, each map showing the way to the other at its edge.
- Once the ship has sailed, Professor Oak passes on Professor Elm's call under the scene, Chikorita, Cyndaquil, and Totodile his buttons, the Gyms tab's banner holding them too, and `johto <mon>` picks one: it joins at Lv. 5, and a red-haired boy runs from the lab with the one strong against yours.
- After 4 Johto badges Professor Elm calls with an Egg of one of his other two, and after 8 with the last, so the Johto Pokédex can be filled (hooks/play/elm.js, saved as sent under `elmStarterEggs`); in Cozy mode they come 30 and 60 days after his starter joined you, each hatching as it comes.
- A day's work at every place of Johto brings the Johto Tour Ribbon, Fast Travel in Johto, and Johto's mons in the wild everywhere, Kanto too; the Journey shows a Johto bar beside Kanto's.
- The Pokédex tab has Kanto, Johto, and Kanto + Johto buttons once Johto opens, each with its own count, Johto's in its numbers' order, and Professor Elm's diploma for Johto's 100 caught.
- `johto` alone says where it stands, and `dex` counts Johto's kinds on a line of its own once Johto opens, listing them after Kanto's.
- Cozy mode has no journey there: 60 days in, gen 2's mons and Gold and Silver's rules come, and Professor Elm sends one of his three, the one of your first partner's type, or any of them for a partner of none.

### `/pokemon map on`, `/pokemon map off`

- Show the map of Kanto, and Fast Travel under it, in the Pokédex tab, or in a Map tab of its own that a button there opens (off by default, saved): the places joined by their roads, each dot green with every mon of it caught, gold with some, today's ringed and the next day's in a faint dashed ring, a blue speech bubble by a place where someone waits: a person of an errand, or your rival or Team Rocket
- Each region's map has a frame of its own, Johto's reaching further east than Kanto's so Mt. Silver and Blackthorn City's name stand within it, and its way to Kanto at its edge; the legend under each is in its map's scale.

### `/pokemon check`

- Look the save over: its mons, the Pokédex's catches, and its backups, how many and how old the newest, saying it's healthy or naming what's wrong, a box entry unreadable, or a backup dated a day or more ahead of the clock and a newest backup over two days old, both told when both are so.
- The Settings tab ends with a Save section saying the same, with 💾 Back up now, 📂 Open the folder, and the five newest backups, which fold away on their own, as the whole section folds like the others, each with Restore, which asks first, Cancel beside its Yes, and on its Yes brings that backup back, the save as it stands backed up before, Cozy mode too.
- A Yes counts from a second after its Restore to 30 seconds after, so a double click restores nothing and a late one has Restore asked again, and only while the slot still holds the backup it showed.
- With debug on a Drawing section follows, which times nothing till its ⏱ Measure is pressed: then for two minutes, or till ⏹ Stop, each tab's, the Pokémon tab's, and the band's draws a minute, their mean and longest milliseconds, the engine's own drawing and the reading of the frames and the backups left out, and the size of the last tree each sent, the numbers kept once the measure ends

### `/pokemon backup`

- Back up the whole save to `~/.claude/pokeclaude-mod-backups`, outside the store's own file.
- The first session of each new version of the mod also keeps the save as it stood in `before-<version>`, which no later backup writes over, and which the regular backups leave unread, the recent and daily ones telling it whether one is due.
  - Of those, the newest 10 by version stay and each session start removes the older ones (backups.js `dropOldVersions`), beside the save loading; an engine without `$.fs.remove` keeps them all, and the folders of the mod's earlier names are never touched.
- Backups kept in an earlier folder of the mod are copied there once, while it holds none.
- It also backs itself up as a session starts and every hour a session stays open (at most once an hour either way), and before a release or a nuzlocke loss;
  - one not asked for (a session starting, its hours, a release, a loss) skips a save far poorer than the newest backup, as a store file lost and written anew leaves (an empty box where the backup holds mons, or under half its Pokédex), unless a restore came since that backup, and a session finding one so says once, with `/pokemon restore` and, for a fresh start on purpose, `/pokemon backup`, which writes it all the same;
  - an hourly or starting backup skips any backup one the same as the newest (unless one asked for with no gap finds a backup dated far ahead) but for what open sessions rewrite on their own every few seconds (their marks and runs, the probe, another session's strip line, the last restore's time, the Ranch's minute and friendship span, its turns, and its meadow's look);
  - a backup asked for with no gap writes over one dated far ahead even so, and today's daily one cut short is written again.
- Of the recent and daily ones it reads when each was made off the top of its file, once a file, again only once the file has changed, kept in the folder's `heads.json` too, so a session starting reads that small file rather than every backup, and the newest's save whole, one cut short, as a write broken off leaves, counting as none and the first written over;
  - one dated more than a day ahead of the clock, as a clock set wrong once leaves, is never the newest, and the first recent slot written over once all ten are used;
  - a daily one dated so is written again, one a backup.
- The newest 10 backups are kept, plus the first of each of the last 7 days

### `/pokemon restore`, `/pokemon restore <backup>`

- List the backups, newest first, with the mon each shows, or bring one back at once.
- The save as it stands is backed up first, so a restore can be undone.
- It waits for the turn ending to save what it earned, and the other open sessions load it within seconds, before they save anything over it.
- A restore stopped partway says which backup holds the save as it was.
- While it writes the backup back, its mark under `restoredAt` names it (`{ restoring, slot }`), and nothing is saved over the save nor backed up; one left by a session closed partway, older than a minute, is finished by the next session to see it, claimed so only one does, the save loaded again in each with a toast, a backup gone since, or one that can't be read for 10 minutes, leaving the save as it stands.
- What was told and what is the trainer's own stay as they are, among them Professor Oak's notes and the things he explained once, your friends' codes and bonds, your trainer's name and look, and the language; a restore reads whole only the backup it brings back. A few of those kept are taken from the backup still where the save lacks them or is less far along, as ones begun anew after the save was lost: the researchers' notebook by its entries, Lenny's notebook by the rumours given and stamped, the mon's diary by the pages written, the lore quiz's shelf by its questions, the truck, Mom's binder and Porygon's TV by the moments they have had, Oak's slips by the slips and apologies made, and Lenny by meeting him and the legends he wrote down; Oak's three quizzes, his word at dawn, Mom's sandwich and the Trainer Card's unlocks only where the save lacks them. A slip of Oak's the backup's news brings back is left out once the save has him owning up to it. Mom's scarecrow stays as far along as either has it, the garden's visitor of the later day, followed you already if it did, the herbarium each berry's card as far along as either has it, by the berries picked, and Shuckle's juice keeps the day and how many were made, the juice held going back with the backup.
- One restore at a time across the sessions: a session's claim under `restoreClaim`, read back, holds for a minute or till its restore is done, another asked for meanwhile refused.
- A slot typed whose backup changed since this session listed it asks for `/pokemon restore <slot> confirm` first

### `/pokemon catch`

Throw your ball at the wild mon. The odds rise as its HP falls

### `/pokemon run`

Send the wild mon away, or give up a gym battle

### `/pokemon gym`

- Challenge the next gym's leader, from Trainer Lv. 3, once one of your mons is strong enough: Brock, Misty, Lt. Surge, Erika, Koga, Sabrina, Blaine, then Giovanni, one after another.
- Six of them wait on more, as FireRed has it (hooks/gates.js): Misty on Team Rocket driven out of Mt. Moon (`rocket1`), Lt. Surge on HM Cut (won with your rival's S.S.
- Anne stop), Erika on HM Flash, Koga on the Poké Flute (the Pokémon Tower's stop), Sabrina on Silph Co. freed, and Blaine on the Secret Key (an errand in Cinnabar Mansion after Sabrina's badge).
- A leader strong enough but still shut gets Professor Oak's hint once, naming who and where without the steps (`gate:<leader>` under `loreTold`), and the Gyms tab, `/pokemon gyms`, the Journey's Next and `/pokemon gym` show the gate's riddle of why the door is shut, like 🔒 A small, stubborn tree grows right in front of the gym's door…, after the level still to come when it is.
- Each new day of the journey with the leader strong enough but shut counts once under `gateWait` as `{ gym, days, day }`;
  - at 7 Oak says so (`gate-rush:<leader>`), and that gate's places come to you wherever you work: the story's stops and the errands of Mt. Moon, of Routes 22 and 24 and Vermilion Harbor, of Mt. Moon, Celadon City and the Pokémon Tower (with Route 5 for Sabrina), or Cinnabar Mansion;
  - for Erika Oak gives his own HM Flash, kept once she is beaten;
  - a gate the wait alone opened, as Morty's, Jasmine's, and Clair's in Johto, stays open as the count goes on, till its leader is beaten.
- With HM Cut, once a day of work at a grass or forest place, a turn there claims the day and the next has your mon cut a bush and dig up an item as Pickup does, a place's own now and then (`cutDay`, one session claiming the day, a turn whose Pickup dug something leaving it for the next), Oak telling it once (`cut` under `loreTold`).
- Mr. Psychic on Route 5, once Silph Co. is freed, gives TM29 Psychic, with the Bag open.
- On the desktop the Gyms tab's 🏟 Challenge button does the same, for the region the tab shows (`gym kanto`, `gym johto`), while `gym` alone takes on the region the journey works toward, Johto's once you've set off, as the toasts mean; a gym opening is told once in a toast.
- The leader sends out two or three mons in turn, and the mon on show fights them with your work as it fights a wild mon, the leader hitting back.
- Cozy mode sets the gyms aside.
- Types matter: a mon whose type hits the leader's mon hard wears it out in fewer hits, one it hits softly in more, and one it can't touch not at all, so show the right mon first.
- Mid-battle, when a mon of your Party would clearly do better against the leader's mon standing, a 🔁 Switch button under the leader sends it in, the battle going on, as `/pokemon <mon>` does.
- A desktop pane with the rows for it shows instead, under the scene, the Party's mons to switch in (🔁 Switch in from your Party), each with its picture, name, and level, framed in gold with a ⭐ where its type is super effective on the trainer's mon standing, marked ✖ where it can't hurt it, and greyed with why (fainted, healing) while it can't battle;
  - a click on one sends it in.
- With too few rows for the pictures, as a buddy's row under the scene takes them, the Party's mons fit to battle stand there under the same title as a row of buttons by name, with the same ⭐ and ✖, each framed, the ⭐ ones in gold and the rest in grey.
- With no room for that either, the one button stands in.
- With debug on, `/pokemon switchrow` has the pane show the row of buttons even where the pictures have room, and `/pokemon switchrow pictures` the pictures even where they have none, the rest squeezed, for the session; `/pokemon switchrow off` ends it.
- Once a trainer's battle is over (the run, at the Plateau, Kanto's or Johto's, or the Battle Tower) with another mon on show than as it began, or a buddy lost to stepping in, ↩ Back to that mon (or ↩ the buddy back as a buddy) and a ✕ wait under the scene for ten minutes, bringing back the mon on show and the buddies as they were, each by its command and fit to come back;
  - in a terminal a toast names the commands.
- When the pane has room under the scene, its buddies, the Egg, and a present, the leader, a rival, or Team Rocket gets a big row of their own there instead of the strip over the scene, as an errand's person does: a bigger picture, their opening words in a speech bubble through the battle and their last after it, the balls of their team left, and their buttons.
- In Indigo League the leader's mons come up to two levels short of yours, so a strong mon still finds a fight.
- Beating the last one wins the gym's badge, its TM as in Red and Blue (Brock's Bide, Misty's Bubble Beam, Lt. Surge's Thunderbolt, Erika's Mega Drain, Koga's Toxic, Sabrina's Psywave, Blaine's Fire Blast, and Giovanni's Fissure), which the winning mon learns at once, or which goes to the bag as an item when it knows the move already, an item, and 20 Trainer XP, the leader staying over the scene a moment to hand you the badge, and all eight crown your Trainer emblem.
- Badges won before the TMs bring theirs once.
- A TM that can't be given yet, the mon knowing its move and the Bag not open, waits until the Bag opens.
- With all eight badges and a mon at Lv. 55, the same command and button take on the Indigo Plateau: the Elite Four (Lorelei's Ice, Bruno's Fighting, Agatha's Ghost, and Lance's Dragon mons, three each), then Champion Blue, your rival, whose last mon is the starter that beats yours (the starter family you caught first).
- A run starts only with a ready team, the mon on show and its `/pokemon party`: every one at Lv. 30 or more, and one fully evolved, as the Gyms tab tells, listing your team with a ✅ or ❌ each and buttons that swap a mon short of it for the best spare one of your box.
- They come one after another in a run, the trainer over the scene showing which of the five they are: your mons keep their HP between battles, so switch and heal as you go, a Face button for the next one and a Potion button waiting over the scene between them, and a loss, a forfeit, or a mon that can't fight on starts the run again from Lorelei.
- Beating the Champion enters the mons that won into the Hall of Fame, on the Trainer Card and in the journal, sets fireworks off over the scene, gives a Rare Candy and a Max Revive, 50 Trainer XP the first time, and a green laurel around your Trainer emblem.
- The Plateau can be taken on again any time after.
- Losing leaves your mon on 1 HP, never fainted or lost, to try again, the leader having their say.
- A leader's mon can't be caught, and the leader waits while your mon sleeps.
- Once you've set off for Johto (hooks/gyms-johto.js), the same command and button take on Johto's eight in turn, Gold and Silver's teams cut to two or three at levels past Kanto's League: Falkner (Lv. 55), Bugsy, Whitney, Morty, Chuck, Jasmine, Pryce, and Clair (Lv. 68), each badge with its TM as in Gold and Silver (Mud-Slap, Fury Cutter, Attract, Shadow Ball, DynamicPunch, Iron Tail, Icy Wind, DragonBreath), saved under `johtoGyms` apart from Kanto's, so all that counts badges (the Trainer emblem, the story's Kanto beats) stays on Kanto's eight; each of Johto's is 20 Trainer XP as Kanto's are.
- Five wait on more, as Gold and Silver have it: Bugsy on Team Rocket driven out of the Slowpoke Well (`slowpoke`, after Falkner's badge, Kurt's Rare Candy for it), Morty on a day of work at the Burned Tower, Chuck on HM Whirlpool from the Kimono Girls, five of them danced against at Ecruteak City after four badges (`kimono`), Jasmine on the SecretPotion from Cianwood City's pharmacy (Chuck's badge and a day at Cianwood), Pryce on Team Rocket's hideout under Mahogany Town (`mahogany`, after six badges and the Well, Lance giving a Rare Candy and a Max Revive), and Clair on HM Strength (a day at Olivine City); a week of waiting brings their places to you as Kanto's do, and HM Whirlpool, the SecretPotion, and HM Strength are key items in the Bag, the last two kept once their gym's badge is won, however they came. A wait come that far stays, and what it brought with it, whatever your best mon or the Story do, till its leader is beaten.
- With seven badges and Mahogany done, Team Rocket takes Goldenrod's Radio Tower to call Giovanni back (`radio`, on a day at Goldenrod City): two grunts, then Proton, Petrel, Ariana, and Archer one after another, and the director, freed, gives the Silver Wing. The eighth badge brings the Rainbow Wing from a sage of the Bell Tower. Both are key items, told of as coming only once you set off.
- With Johto's eight badges and a mon at Lv. 70, the Johto League: Will, Koga, Bruno, Karen, and Champion Lance, a run asking a team at Lv. 55 or more with one fully evolved; beating Lance enters Johto's Hall of Fame (`johtoLeague`), with the same Rare Candy and Max Revive, 50 Trainer XP the first time as Kanto's Champion has, and puts Mt. Silver on Johto's route.
- Mt. Silver, Johto's 27th place, comes after Blackthorn City once you are Johto's Champion and is skipped till then, a trip there or the map's Next saying so; the Johto Tour Ribbon, Fast Travel, and laps count the 26 before it.
- On a day there, the journey's or a trip's, Red waits at the top for a mon at Lv. 75, his six from Pikachu (Lv. 81) to the Kanto starters: he says nothing, `gym` or 🏔️ Face Red takes him on, and beaten he nods; the first time a Rare Candy, every time a line in the Journal and his mark on the Trainer Card and in the Gyms tab, and he waits again on your next day there (`red` as `{ wins, first, day }`), lost to as often as you like that day; with no mon of yours at Lv. 75 yet, `gym` takes on the Johto League again.
- While you sail the Orange Islands, the same command, and in the Gyms tab the Orange Crew's own button, take on the trial of the island you are at, and on Pummelo Island Drake's Orange League; lost, the journey waits on the island until you win it.
- Cozy mode sets Johto's gyms, League, and Red aside, as it does Kanto's

### `/pokemon rematch`, `/pokemon rematch <name>`

- From Trainer Lv. 10's ⚔️ Challenge, and set aside in Cozy mode: list the rematches open today, or take one on by the trainer's key or name.
- A gym's leader takes one once you have their badge, and the Elite Four and the Champion once you're in the Hall of Fame.
- Their team is the one you beat, every mon fully evolved, at your best mon's level and 5 more (100 at most), drawn as them; a win, once a day each (a loss can be tried again), brings an item from the gyms' list, saved under `rematches` as `{ key: { day, wins } }`, and a win against every one of the thirteen earns the Rematch Master Ribbon.
- The badge stays as it was.
- Johto's leaders take one once you have their badge, and Johto's Elite Four and Lance once you are Johto's Champion, the Rematch Master Ribbon still counting Kanto's thirteen.
- From 1.6.2 the Orange Crew take one too, once Drake is beaten, their trials' ways kept.
- A save at Lv. 10 already as the rematches and the Tower came hears of them once from Professor Oak as it first loads (`challengesTold`); one reaching Lv. 10 later hears with the level.

### `/pokemon tower`, `/pokemon tower leave`

- From Trainer Lv. 10, and set aside in Cozy mode: the Battle Tower's next battle, a run started where none is on.
- A run's trainers start 5 levels under your best mon and come a level stronger each win;
  - the first seven are faces you know (the gyms' leaders, the Elite Four, and the Champion);
  - the next seven the Tower's own (Camper Lily, Scientist Ted, Black Belt Ken, Sailor Duncan, Witch Morgana, and Veteran Gus, each with a type they favor);
  - then anyone of them, never the same twice in a row;
  - each with three mons of their type (others filling a team their type is too small for), fully evolved from Lv. 40, picked by the run's seed so every session brings the same;
  - the trainer of the battle at hand is written down with the run as it starts and as each battle is won, so a badge won while the run is on never changes who it gives.
- Your mon's HP goes on from battle to battle, as at the Plateau.
- A loss, a battle given up, or `tower leave` between battles ends the run, its streak noted in the Journal; every 7 wins brings an item, and the best streak shows on the Trainer Card, earning the Tower Ace, Tower Master, and Tower Legend Ribbons at 10, 25, and 50.
- Saved under `tower` as `{ best, runs, run: { seed, start, streak, face } }`.
- The Gyms tab has both under the Plateau, each folded under its title till pressed: the rematches open today as buttons, counted in the title, and the Tower's next trainer with Next battle and Leave, shown folded or not while a run goes on.
- The Gyms tab shows its badges first, then the fight ahead, and folds the Plateau and Mt. Silver as well, Red's button shown folded or not on a day he waits.
- Between a run's battles the same wait over the scene, Next Tower battle in a gold frame, with a Potion for a mon short of HP, as at the Plateau, the next battle's button telling the run's streak and best under it as the pointer is over it, and the Gyms button along the pane's top is marked (!) while a run goes on, the rematches open today left unmarked as they come every day.

### `/pokemon gyms`

- Your badges and the next gym, the rest a secret, then the Indigo Plateau's run, with the types strong and weak there and your best mons for it.
- On the desktop it also opens the Gyms tab, also behind 🏟 Gyms along the top of the mon's pane:
  - the next gym's leader in pixels with a word for you, their team (a mon seen before with its level and one not yet as a shadow), and when the gym opens;
  - the types strong and weak against the leader's team, your three best mons for it, each a button that puts it on show, and how the mon on show would fare (strong, even, weak, or can't hurt them all);
  - the Challenge button once you can take it on;
  - then each gym as its leader with the badge at their feet, won ones in color and the rest in grey;
  - and under them the Indigo Plateau: its five trainers in pixels, grey until met, the run so far, and the Hall of Fame with the latest Champion team's pictures;
  - a stage done is drawn small, each named alone, so what lies ahead stands out: as many to a row as give a name a line of its own, eight at most and never fewer than before, the gyms once all eight badges are won, the Plateau's trainers and the Hall of Fame once you are Champion, the Plateau big again for a run under way;
  - its folding sections, the Plateau, Mt. Silver, the Orange Crew, the rematches, the Battle Tower, and the dojo, each stand in a frame of their own.
- With all eight badges the Plateau's next trainer leads the tab, as a gym's leader does; once you are Champion, between runs, a short gold frame takes their place, with the button to face the first of the Elite Four again, or what your team still lacks for a run and the buttons that fix it.
- While you battle a leader, the pane shows them over the scene, a ball for each of their mons, and on the desktop with the mon in the band, the band shows them at its left end, the switch button under them.
- The terminal has them in a line of words beside the scene.
- Once you've set off for Johto, the Gyms tab has Johto and Kanto radio buttons over it, Johto picked till you pick Kanto (`gymsView` for the session), wherever the journey is, as the toasts and the button's mark go by Johto's, Johto's showing its eight, the Johto League as 🏆 INDIGO PLATEAU · JOHTO, and once you are its Champion Mt. Silver, with Red's mark and the 🏔️ Face Red button on a day there; `gyms johto` and `gyms kanto` pick the same, and before setting off Johto's are turned down. While one region's Plateau run is under way the other's Challenge waits, and `gym` goes on with the run whichever region the tab shows.
- The Trainer Card, your room's badge case, and the Ranch's badges card have a row of Johto's badges under Kanto's once you've set off, the Ranch's barn keeping Kanto's eight cases

### `/pokemon dex`

- Count the wild mons you've seen and caught, and list them in Pokédex order.
- The Pokédex tab shows all, the missing, or the caught, by radio buttons over its grid labelled Filter:, kept for every session under `dexShow`, by number or by habitat in the row labelled Order: under `dexOrder`.
  - By habitat it shows the nine of FireRed and LeafGreen, from PokéAPI's pokemon-habitat: 🌾 Grassland, 🌲 Forest, 🏞 Waters-edge, 🌊 Sea, 🕳 Cave, ⛰ Mountain, 🏜 Rough terrain, 🏙 Urban, ✨ Rare.
  - Each habitat's mons are on a page of their own, the tab scrolling past its room (only all 35 of Grassland caught in color outgrow what the desktop draws at once and take two).
  - Each page is under its name and how many of it are caught, ✓ once all are.
  - A strip of its scenery two lines tall stands under the name (hooks/habitat-art.js: tufts and flowers, trees, reeds at the water, waves, a cave's rocks, snowy peaks, cacti and boulders, houses and lamps, sparkles for the rare), and its mons are framed in its color, both muted by the theme.
- A kind caught shiny has ✨ after its number on its cell (hooks/pokedex.js `entryOf`), and while its entry is open, a radio row in a gold frame atop the tab, Pikachu colors: Plain and ✨ Shiny, its picture drawn in its usual colors while Plain is picked, for that session alone (`S.dexPlain`), the ✨ staying.
- A habitat complete has Professor Oak say so once, kept in the journal, with a Rare Candy, saved under `habitatsDone`; Cozy mode, which sets items aside, has the candy wait for another mode, as one owed until the Bag opens does.
- Every one of the 151 caught, it opens with Professor Oak's diploma, dated the day the last came, which the Pokédex tab shows in a double gold frame under its head; the Pokédex Master Ribbon is earned with it, and the Trainer Card, in its tab and saved, is framed in double gold with a 🎓 Pokédex Master seal whatever its theme.
- Three ribbons count your work with Claude in the turns you answer, as `toolTotals` keeps it from 0.85.0 on: Builder for 1000 edits (Edit, Write, MultiEdit, NotebookEdit), Explorer for 1000 reads and searches (Read, Grep, Glob), and Tester for 500 test runs.
- Under its pages the Pokédex tab folds a list of each type, its species caught as a bar and a count beside its Type Medal, opened by a click on its title, Cozy mode leaving it out. ✦ marks a shiny catch, † a species lost in a nuzlocke, and the mons you lost are listed last.
- On the desktop it also opens the Pokédex in a pane of its own, a tab the 📕 Pokédex button along the top of the mon's pane opens too: the 151 mons as a grid with as many to a page as the pane has room for, caught ones in color and the rest as silhouettes, under a bar of how many are caught, how many seen are still to catch, and the mon of the day, its cell marked 🌟.
- Point at a mon for its name, and click it for its entry: when it was first seen and, for a kind first met from 0.88.0 on, the place of Kanto it was met at, kept under `at` in its Pokédex entry and never given to a kind the save already knew, first and last caught, how many times (counted from v0.13 on), and its level in your box.
- A mon seen shows its types and how to get it, like "Evolve Wartortle into Blastoise at Lv. 36"; one caught also shows its family, the ones you haven't met in it as ???, and its Pokédex entry, read from PokéAPI the first time you open it.
- Any fetch the mod makes, from PokéAPI or GitHub, gives up after 15 s with no answer, so a click on the mon tries again

### `/pokemon hatch`

- Hatch the Egg once its last step has left it ready.
- It waits for you, however much more work is done, and on the desktop its row shows a 🥚 Hatch! button, or the scene does when the Egg has no row.
- Once a save, the first day after you enter the Hall of Fame, Professor Elm of New Bark Town sends a mysterious Egg holding a Togepi (an uncommon Egg, waiting in line behind one carried), saved as sent under `elmEgg`; in Cozy mode, which sets Eggs aside, it comes 30 days after `journeyStart` and hatches as it comes, Togepi joining the box.
- Professor Elm's two other starters come as Eggs too, with his call, after 4 and 8 Johto badges, or in Cozy mode 30 and 60 days after his starter joined you, hatching as they come (see Johto).

### `/pokemon open`

Open the present an event brought. It waits wrapped in the event's colors, in a row of its own on the desktop with an 🎁 Open button, or in the scene beside the Egg and the mon; it shakes, its lid flies off, and what was inside shows

### `/pokemon gift [note]`

- Today's Mystery box code to send a friend, like `ABCD-EFGH-JKMN-PQRS`: one a day, the same all day, good for 7 days.
- It holds your trainer number and the day, so it can't be opened by you.
- Words given, up to 40 characters, the Friends tab counting them as they're typed, go with it as a note under your Trainer Card's name, hidden in the code: its UTF-8 bytes and their check, as more groups of letters after the code's 16, so the code to send grows with the note and your friend reads it only as the box opens, with 💌, kept in their journal

### `/pokemon thanks`, `/pokemon cheer <friend>`

- From Trainer Lv. 3, with the Trainer Card, and set aside in Cozy mode: a code, like `THANKS-…` or `CHEER-…`, from your trainer number to theirs on the day, for a friend to open with `/pokemon redeem`.
- A thank-you goes to the trainer whose Mystery box you opened today, a cheer to a friend whose code carries their trainer number, one a day each, as the code is the same all day.
- Opened, once each and within 7 days, only by the trainer it's for (with debug on, by anyone), it adds 10 turns of double friendship, as a Soothe Bell's, with a heart in the mon's bubble.
- A friend's visit, Mystery box, thanks, or cheer adds to your bond with them, kept under `bonds` by their trainer number: 1 for a visit or a cheer, 2 for a box or a thanks; 10 make you Pals and 30 Best Friends, a toast saying so, and the first Best Friends earn the Friendship Ribbon on the Trainer Card.
- The Friends tab shows each friend's rank, with a 📣 Cheer button, and a thank-you button under Mystery Gift once you open a box

### `/pokemon friend`, `/pokemon friend <code>`, `/pokemon friend remove <name>`

- From Trainer Lv. 3, with the Trainer Card: your friend code, like `FRND-…`, holding your trainer number, Trainer level, badges, and mons caught, shown beside your name in a friend's list, a code from before them still read, and your Trainer Card's name and your partner (the card's favorite, or the mon on show);
  - with no code it lists your friends, and a friend's code adds them, up to 10.
- Once a day at most each, while Claude works and the scene is free, a friend's partner walks into columns of its own left of your mon, the strip growing on its left for it as it does for party mons, your mon keeping clear of it, hops with a heart a while, and walks out;
  - it comes, and the day's visit is claimed, only while the band draws the scene whole and has those columns, and goes at once should the strip lose them, as a band narrower than the pane it came in can, a quiet toast saying who came and leaving one of Pickup's berries or Potions, never a Rare Candy, in your Bag once it opens (Cozy mode too);
  - not during focus.
- On the desktop the 💌 Friends tab, its button in the pane's corner by default, does it all with buttons and fields: your code with 📋 Copy, one field for anything a friend sends, which adds a `FRND-…` code as a friend and opens anything else as `/pokemon redeem` does, your friends with 📣 Cheer and ✕, which asks before taking a friend off, and Mystery Gift: today's box made, a note hidden in it, its line or code copied with 📋 Copy line and 📋 Copy code.
- Cozy mode sets the tab aside

### `/pokemon trade <mon>`, `/pokemon trade <mon> confirm`

- Trade a mon of your box away as a code to send a friend, like `PKMN-0400-…`: its species, XP, shiny colors, nickname, the moves TMs taught it, and your name and trainer number.
- The first asks, and `confirm` sends: the save is backed up, an Everstone it held goes back to the bag, the mon leaves your box for good, and the code goes on your clipboard where the surface lets it.
- Not the mon on show, a buddy, a mon that's down, or one out working for a subagent; only the 151 of gen 1.
- It leaves your party and any agent type it was tied to.
- `/pokemon trade` lists the codes you sent lately.
- On the desktop a mon's card in the Box has a 🔁 Trade button on a row of its own, framed in red, asking once more, none for the mon on show or a buddy, and the Box tab's Trades section lists the codes sent lately, a click copying one again

### `/pokemon trade import <code>`

- Bring in a mon from a trade code, your own sent back too.
- Each code comes in once, never over a mon of its kind already in your box, and not mid-battle.
- The mon joins your box with its XP, colors, nickname, and moves, at a friendship of 70, as a traded mon has in the games, and the Pokédex marks it caught; its card says who it came from.
- XP past Lv. 100's is cut to it, and the nickname and the sender's name are cleaned as the mod's own are.
- On the desktop the Box tab's Trades section has a field to paste a code in.
- Kadabra, Machoke, Graveler, and Haunter go on show and evolve as they arrive, and Poliwhirl, Slowpoke, Onix, Scyther, Seadra, and Porygon do too with the item they'd hold in the Bag, which the trade spends.
- With no server a code can't be told from one made up; its check catches typos

### `/pokemon redeem <code>`

- Open a thank-you or a cheer, as `/pokemon thanks` tells, or a friend's Mystery box code, a note hidden in it shown as it opens (with debug on, your own code opens too, to try it alone): it waits as a purple present to open with Open or `/pokemon open`, holding an everyday item, now and then a better one, or half the time an Egg of a common or uncommon base form or a gen 2 baby, an uncommon one waiting in line while an Egg is carried and a common one an item then.
- From Trainer Lv. 3, with Friends, though making a box waits for the Bag at Lv. 5: a box opened before then Mom keeps, under `heldBoxes`, its note with it, and once the Bag opens, as the level reaches it or Cozy mode ends, she hands every one over as a present, with a word in her own row; each leaves her list only once wrapped, and of two sessions at once one hands them over, one that stood back trying once more 5 seconds later. A thank-you for a box she keeps goes back at once, its button in the Friends tab's Mystery Gift too. Her reply says when a note came with the box, its words kept till it opens; till the Bag opens the Friends tab's Mystery Gift and `/pokemon room` count the boxes she keeps, and your room has them wrapped on the floor by the rug, a click saying how many (0.95.5).
- A trade code given to it says it goes in the Box's Trades section, or `/pokemon trade import`, and opens nothing.
- One a day, each code once, and none older than 7 days.
- With no server, a code carries all there is to it: its check catches typos, not a code made up, and the one a day caps what that's worth

### `/pokemon bag`

- List your items, how many of each, and what each does.
- Evolution stones (Fire, Water, Thunder, Leaf, Moon, Sun), the Link Cable, and the items a trade has a mon hold (King's Rock, Metal Coat, Dragon Scale, Up-Grade) are spent on the evolutions that call for them, which `/pokemon evolve` won't start without them.
- Rare Candy raises a mon a level at once, a Lucky Egg doubles the mon on show's XP for 20 turns, a Soothe Bell its friendship for 50, each added to the turns one used before has left, the turns left showing under its level as 🥚 20 and 🔔 50, and the Everstone, held, keeps a mon from evolving until you take it back.
- Items turn up now and then from a catch (better from rarer mons), and always from a fixed Bug, a hatched Egg (better from a rarer one), and each Trainer Card unlock.
- On the desktop it also opens the Bag tab, also behind 🎒 Bag along the top of the mon's pane: a tile for each item held, with its picture, name, and count, under its kind (Evolution, Medicine, Training, Key items), and along the top a choice of one showing all kinds or one.
- A click on one tells what it does, in a card right under its kind's grid, with a button for each mon in your box it works on now (a stone the mons it evolves, a Potion the hurt ones, a Revive the fainted ones), the mon on show first, and a press uses it.
- Under the items and Kurt's workshop, from 1.4.5, two sections in frames of their own, open till a click on the title folds one for every session (`tabsFolded`, kept on a restore, shutting no other fold nor shut by one): 🗝 EARNED AS YOU GO, the rod and the key items each with its picture and what it does, and 🧭 STILL AHEAD, shown only while it holds something, the key items still to come, the Eggs waiting, the errands running and still to meet, your rival's and Team Rocket's next stops, and what Team Rocket stole; an errand with something waiting, its Take or ↩ Call them back, stays under that title folded or not.
- The bag written keeps the items this version doesn't know, as a later version's, as they were saved.
- A stone or the Link Cable puts its mon on show first

### `/pokemon garden [water|grass|bug|night [auto|manual|none|<mon>|list [power|stamina|rest|knack|rank]]]`

- Your berry garden in front of your house: two plots at first, each growing an Oran, Pecha, Razz, or Sitrus Berry from a sprout to a ripe bush, every tool call that works watering each plot (Oran and Pecha ripen in 1,600, Razz in 2,400, Sitrus in 4,000).
- The berries you pick grow it: a third plot from 20 picked, a fourth from 60, a fifth from 120, and a sixth from 200, each told with a toast and a Journal line; the tab and the command say how many plots it has and how many berries to the next. The whole garden gives some 11 berries on a busy day of a thousand tool calls, some 16 with three helpers at work, up to 20 with the strongest, and a young one fewer.
- Ripe berries go to the bag, two or three a plot of Oran or Pecha, five or six of Razz, and nine to eleven of Sitrus, the rarer giving more for their water, and the next `/pokemon feed`, or the feed button, uses one, filling twice as much as a berry tossed from nowhere.
- Mons of your Box out of your party help in four roles at once, each a job of its own: 💧 a Water mon waters, the plots growing faster and its favorite berry faster still; 🌱 a Grass mon picks the seeds auto garden plants, its favorite twice as often and the rarer Razz and Sitrus more often by its power, waiting while you plant by hand with auto garden off; 🐝 a Bug mon pollinates, a ripe plot giving twice its berries now and then, its favorite more often; and, from 1.3.4, 🌙 a Ghost or Dark mon (Gastly, Haunter, Gengar, Umbreon, Murkrow, Misdreavus, Sneasel, Houndour, Houndoom, Tyranitar) keeps the night watch, its knack 🐦 scaring or 🌙 night mons instead of a berry: while it is at its post no Spearow snatches a berry, and with the scaring knack a Spearow coming for a ripe plot, one in 12 or one in 36 with Mom's scarecrow, drops a berry of its own as it is scared off, the plot giving one more; and by night (18:00 to 6:00) one of the night's wild kinds, those that come by night and never by day anywhere (Hoothoot, Spinarak, Murkrow, Houndour) and the Ghost and Dark ones, comes in place of one by chance its pace past one of the time, half again with the night knack, picked as one by chance is, from today's place's ones that may come now or else any wild one's (hooks/gardenwork.js `nightChance`, `scaresOff`, `NIGHT_KINDS`, hooks/play/spawning.js `nightPick` after a courier's scouted mon and the catch chain). It sits on the fence between the back row's first two beds, rising now and then, a lantern on the post beside it, lit and glowing at dusk and by night, drawn over the night's light (`lanternSvg`, the room's glow). A version before it writing the work keeps only the three roles it knows; from it on, the roles a later version adds are kept as saved. Each role's helpers take turns by themselves, one is picked by hand, or none, as at the dig, tiring by the waterings they work through, 400 to 800, and resting; a mon works one job at a time, so the one digging at the Ruins of Alph or working in another role, or picked by hand for it and resting, is no helper meanwhile, nor taken to the Ranch or Professor Oak's Lab. Each role has its register of the kinds of its type in gens 1 and 2, 50 Water, 24 Grass, 22 Bug, and 10 Ghost or Dark, each with its gifts out of 5, named for its work (💧 watering power and 🪣 water supply, 🔍 an eye for seeds and 🌿 patience, 🐝 pollinating power and 🦋 wings, 👁️ watchfulness and 🕯️ wakefulness, and 😴 rest in each), and its favorite berry, or the watch's knack, and ranks from its waterings, Novice, Gardener from 3,000 and Master gardener from 9,000, each rank told in the Journal.
- `/pokemon garden water` tells a role, `auto` has its helpers take turns, `manual` keeps the one working, picked by hand, a mon named picks that one, `none` does without, and `list` tells its register, sorted by the word after it.
- On the desktop `/pokemon garden` also opens the Garden tab, which the 🌱 Garden button in the corner of the mon's pane, by default, opens too: the garden seen from above and in front as the Ruins of Alph and the Lab are, the house and its fence, a glasshouse, its plots as many as it has grown, the sky of the hour, and each helper at work, moving by itself, the waterer by the front row's left plot, the seed picker in front between two, the pollinator over the back row or, with only the front one, over it, sparkles over the plots while all three work; under it the plots in words, after a line each on what the season and the weather do, planting and picking with auto garden off, and each role in a frame of its own, with radio buttons for how its helpers are picked and its register in a frame of its own within, folded under its head, the one working in a frame of its own within it, gold once every kind is in it.
- The season and the weather grow it too: in spring (March to May) the plots grow a tenth faster; in autumn (September to November) each ripe plot gives a berry more; in winter (December to February) they grow a quarter slower, but not once the garden has its six plots, when the greenhouse works, seedlings on its shelf, glowing warm in winter; the rain, from failed tool calls, as over the mon's scene, grows them half again as fast, falling as snow while the band's does, in the winter event; and in a heat wave, from tests passing, the beds' soil cracks and the waterer at work does twice its extra, a garden with none losing nothing. The tab and the command say what the season and the weather do now, and the picture shows it: blossom and flowers, red leaves on the trees and the grass, or snow on the ground, the roof, and the beds' boards.
- Once the garden has four plots Mom sends a scarecrow, told with a toast and a Journal line, that stands by the back row from then on, and asks of it on her next call; a garden that has them already as it updates gets it at its first tending.
- While a backup is being restored nothing of the garden is written, neither its plots nor the bag, by a tending, a pick, or a plant, the water counted meanwhile waiting for the save it brings back; a save loaded, as a restore loads it, starts the water and the berries counted toward the next bed anew, theirs gone with the save they were for. A tending cut short by a hitch keeps its water for the next, and the session's last tending puts its water in even while another session picks, nothing picked.
- Wild mons visit the garden while a plot is in flower or ripe: about one quarter of an hour in three, picked by a mix of its time so the kinds come in no set turn, for its first six minutes, a visitor stands by the first such plot, at its full size, or hovers over it, the same in every session. The season and the hour pick its kind: Caterpie, Butterfree, and Bellsprout by day in spring and summer, Oddish by night from spring to autumn, Venonat by night in summer and autumn, Paras in autumn, and Pidgey by day all year; once you set off for Johto also Hoppip and Ledyba by day in spring and summer, Sunkern and Yanma by day in summer, Spinarak by night in summer and autumn, Pineco in autumn and winter, Swinub in winter, and Sneasel on winter nights. The tab and the command name it, and it counts as seen in the Pokédex as the Garden tab, open, or `/pokemon garden` shows it, with no place of the journey's. The day's first visitor follows you: the next wild mon that comes by chance, after the story's, a legend's, an event's, and the like, is that kind, once a day, told with a toast as it comes, and marked come only as it shows, so one another session claimed but never showed still comes, the mark undone should a battle or a Bug take the band as it's made; one too big for the band waits for room, the day's other mons coming meanwhile, none in Cozy mode, and one that waits on its first form being caught comes only after.
- With a Shuckle in your Box, held or in the party, not run away, and an Oran Berry in the Bag, Shuckle makes Berry Juice from the berry once a day while the garden is open, Cozy mode setting it aside, a try that missed, as to another session's claim or a restore landing, tried again a minute later. Each is told with a Journal line, the first also with a toast and Professor Oak's word. The juice is kept under `berryJuice` as { count, day, made }, apart from the bag, which a version before it would drop it from, and shown among the Bag's berries and on the Trainer Card; the day is claimed before the berry is taken, so of two sessions only one makes it, and given back if no Oran was left; a restore landing in between leaves the berry be. The next feed by hand takes the juice before any garden berry: it fills three times as much as a berry tossed from nowhere, the garden's berries twice, and gives back 20 HP.
- The helpers' work written keeps its own top-level fields this version doesn't know, as a later version's, as they were saved, and so does the juice.
- As its ripe plots are picked, a Spearow snatches a berry from one now and then, one in 12, told with the pick and a Journal line, and circles the garden a couple of minutes; with Mom's scarecrow standing, one in 36; with the night watch at its post, never.
- The herbarium (hooks/herbarium.js), from 1.2.4: a card for each of the four berries, stamped as it is first picked, with the day of that pick, how many were picked in all, and the most at once, gold at 100 picked; counted from the update, with the berries each pick puts in the bag, after a Spearow's snatch and with a pollinator's twice. It is kept with the helpers' work, under `herbarium`, by berry, as { first, total, best }, written with the berries picked toward the next bed, each pick dated by when it was made, should its write wait for a later one; a restore keeps the backup's herbarium, each berry's card the save's where that one has more picked, dated from the earlier first pick. A first card is told with a Journal line, a gold one with a small toast too, unless that pick completes the herbarium, and the herbarium complete, told after any new bed, every card gold, with a toast, a Journal line, and Professor Oak's word, standing on your bookcase from then on, and the Trainer Card's Botanist achievement counting its gold cards, its unlock going into the Journal alone, as the herbarium complete was told already. A card past gold reads its count ticked, as 153 picked ✓. The Garden tab has it folded under its head, 🌿 Herbarium · 2/4 gold, framed gold once complete, a card for each berry with its picture, framed grey till picked, green once stamped, and gold at 100, as many across as the tab has room for inside the section's frame; `/pokemon garden` lists it in words. An open Trainer Card and room in other sessions see a card gone gold within a minute.
- Your mon sits on the bench by the house while no wild mon is out, bobbing now and then, and asleep there with its Zs from midnight to six, as in your room.
- A garden saved before it grew keeps its three plots as far along, its water taken four times over, and counts as 60 berries picked, so it starts with four plots.
- Cozy mode sets it aside, the plots and the helpers waiting as they were

### `/pokemon use <item> [mon]`

- Use an item from the bag on the mon on show, or on another in your box you name: `/pokemon use rare candy pidgey`.
- A stone or the Link Cable evolves the mon on show if it's one it evolves.
- The Everstone used on a mon holding it comes back to the bag.
- A Potion gives back 20 HP and a Super Potion 60; a Revive wakes a fainted mon at once with half its HP, and a Max Revive with all of it, no Pokémon Center needed

### `/pokemon journal`

- Set aside in Cozy mode, its button with it, though its entries are still kept for the other modes.
- List the latest 20 entries of your journal by day: Eggs found and hatched, catches (shiny ones too), wild mons that showed up or fled, Bugs and Bugs fixed, every 10th level and a mon ready to evolve, evolutions, friendship passing into other words, Trainer Card unlocks, a refreshed wake, faints, runaways, and losses.
- It keeps the latest 150, and a save from before it starts it with the first catch of each species in the Pokédex.
- On the desktop it opens the Journal in a pane of its own too, a tab the 📓 Journal button along the top of the mon's pane opens too, counting the new entries: the entries by day with each mon's picture, a page at a time, and the count of new ones on its tab until you look.
- Buttons filter it to Eggs, Catches, Growth, Unlocks, or Days, and the first answered turn of a day writes the day before's summary, like "Day: 120 turns, 3 caught.
- Dragonair +2 lv", and the first of a week the week before's, like "Week: 5 days, 640 turns, 9 caught, 3 mons of the day.
- Dragonair +3 lv", with the badges won and a 🏆 Hall of Fame entry among them

### `/pokemon diary`

- The mon's diary, from 1.6.0: a page for each day of work, told and drawn where the day was spent, on a trip its place, written with the first answered turn of the next one, as the day's summary goes into the Journal, and counted on the Journal's tab as an entry is.
- The mon on show for the most answered turns that day writes it, one that evolved along the way as what it became; a day counted before 1.6.0 is written by the mon that worked the longest.
- A page has how the day begins, where it was spent while there is room for it, up to three things that happened, and how it ends. The rare come first: a Champion's title, the writer's own evolution, a badge or a trial won, a shiny, a battle lost to a leader, at a trial, or in a League, one of its own line new in the Box, an Egg hatched, another's evolution, a new kind in the Box, its own faint. It never tells of itself as of another, and a trainer beaten the same day is only beaten. Then the everyday ones, taking turns from page to page: levels grown, a game it played with a buddy, work past midnight, Bugs fixed, and five or more caught.
- Six voices, merry, sleepy, proud, sly, gentle, and wise, go by the kind or by its first type, and some 70 kinds have lines or a signature of their own. A mon writes in the present and never says whether it's a he or a she.
- It never names a project or tells what you typed: a page is made of the day's tally alone, with its moments, a map under `moments` in the day's tally like `lead:doduo`, `new:haunter`, `play:hide:gengar:doduo`, `badge:Misty`, `lost:Misty`, or `title:Drake`, which no week, month, or year folds in.
- From 1.6.1 a page may look back, in one line at most: at a trainer beaten who won the last time, at what a page tells from a month, half a year, or a year to the day before (a Champion's title, a badge, a shiny, an Egg, but none of its own line), the older ones on pages you kept, at its writer's last page when that was 7 days ago or more, or at its writer's run of 3, 5, 10, 20 and so on pages in a row. It remembers by a page's `marks`, like `lost:Misty`, so pages from before 1.6.1 are looked back at only by who wrote them. All but the days to the date go by the last 90 pages.
- Every other page has a buddy's note in the margin: the buddy out the longest with you that day, those out as long taking turns. A badge, a title, or a loss is spoken to first; else it's the game they played, family, an old rival, the late hour, or a word on the page, by turns.
- The drawing's hand goes by its writer's hours with you, as its ribbons do: a scribble in one pencil, from 10 h crayon, from 50 h a steady hand with flowers, and from 100 h full colors, a heart, and your desk. A page keeps the hand it was drawn in; those from before 1.6.1 stay in crayon.
- Each page has the mon's drawing in crayon, itself and a mon of the day under a sun, or a moon when most of the day's turns were from 20:00 to 6:00, on the ground of the place; it signs with its name and a print.
- The last 90 pages are kept, and beside them up to 50 with a star, which ☆ Keep this page under a page gives and takes; with one kept, All pages and ⭐ Kept ones choose which to show. A star taken off an old page lets it go as the next page is written. They are under `diary` as `{ written, pages }`, each in the language it was written in; a restore keeps them, unless the backup has more written.
- On the desktop it opens in a tab of its own, which the 📔 The mon's diary button beside the Journal's count opens too, a page at a time, the newest first. Cozy mode sets it aside, and no page is written for a day folded in it.

### `/pokemon rumours`

- Lenny's notebook: the rumours Lenny the legend fan brought, newest first, each with its stamp: ❓ To check, 🟢 TRUE, 🔴 MYTH, or 🟡 UNSETTLED.
- One waiting says where to look; one looked into has Professor Oak's note on what really happened in the games and the anime.
- It counts the rumours checked, never how many there are. Before Lenny drops by it says when he comes.
- Looked into means: a Raichu caught and Professor Oak owning up to his slip over Gorochu (Gorochu), the Magikarp salesman met, a look under the truck at Vermilion Harbor (Mew under the truck: a MYTH at the bolt, stamped again TRUE once Mew is found there, or TRUE at once, with nothing crossed out, if Mew was found before he stamped the bolt), a Porygon caught (the episode no one saw again), Kadabra's card come in Mom's parcel (the card no one printed), an answered turn within a day of a full moon (the Clefairy dance), Bill met (a save past your rival's third battle without him isn't brought that one, and one holding it has it checked), a Ditto and a Mew caught, and in Johto a Marill caught and Oak owning up to his slip over it (Pikablu), Team Rocket beaten at the Slowpoke Well and in Mahogany Town (the red Gyarados), and Ho-Oh seen.
- On the desktop it opens in a tab of its own too, which the 📓 Lenny's rumours button beside the Journal's count opens once he has brought one. Cozy mode sets the tab and its button aside; `/pokemon rumours` still reads the notebook.

### `/pokemon truck`

- Looks under the old truck by the S.S. Anne's pier at Vermilion Harbor, as its 🔍 does on the desktop: there once Lt. Surge is beaten, on a day you're at Vermilion Harbor, the journey's or a trip's. It answers what was under it, or that no truck is there to look under today. Cozy mode sets it aside.

### `/pokemon year`

- Your year in review so far: mons caught, new species, shinies, Eggs hatched, evolutions, and the mon that grew the most; turns and hours with Claude over how many days, the longest run of days in a row and the busiest day; the top three tools and projects; the mons that came for a reason; rains and Bugs fixed.
- Each finished day's tally is added to the year's, and to the month's, which keep more than they tell: how long each mon was with you and where you walked, which the week alone used to keep;
  - the hours of the day you answered turns in;
  - what the journal wrote about, by kind, however far its own 150 entries have left it behind;
  - and the trainer battles won and lost.
- So counting began with v0.34, and the catches of the year before that come from the Pokédex.
- On the desktop it opens a tab of its own with pictures of the year's favorite and new species, which also opens by itself behind the mon's pane in the first session from Dec 31 on.
- The Trainer Card shows the same numbers but the projects, as a card is made to be shared, and as the year ends the journal sums it up in one entry, like "2026 in review: 120 caught, 30 new species.
- 2,400 turns over 200 days, 300 h with Claude.
- Favorite: Gengar, +40 levels".
- Only names and counts are kept, never what you wrote.
- The year gone by, which `lastYear` alone used to keep until the next one took its place, is kept for good in the archive as well, and so is each finished month, tallied the same way, under `month` while it runs.
- The archive, under `archive` as `{ since, years, months, marks, reached }`, is the save's own history for whatever the mod counts later: nothing of it is shown anywhere yet, `marks` holds the first and last day of the things the save counts without dates, like pets and feeds, written once a day at most, `reached` the day each Trainer level was first reached, and three years of months and twenty years are as far back as it goes, some 66 KB at the most.
- The months count from `since`, the day the archive began, as no month before it was ever tallied.
- A restore from a backup made before it leaves the archive as it is, so history is never thrown away.
- A day keyed to another month ends the month running, whichever way the clock moved, as it has always done for the year: a clock set back across a month boundary puts the month away early

### `/pokemon dex <mon>`

Show one mon's Pokédex number, how rare it is, and whether you've seen or caught it

### `/pokemon unown <letter>`

Your Unown shows a letter you caught, as a click on it in the Unown Report does; `/pokemon dex unown` lists the Report: the letters caught, a dot for each still to catch, and each panel's clue.

### `/pokemon unown read [name]`

Professor Elm's riddle of the week, once you're in Johto with a letter caught: with no name, the name in Unown, the letters you caught shown and a dot for the rest, and his clue; with a name, your reading of it, three a week. Reading it takes it on, as I'll help on his call does.

### `/pokemon radio`

Tune in to the strange signal while it crackles, a quarter of an hour once a week, longer with a reader at the Ruins, and a wild Unown of a letter still to catch comes, with all 26 in the ! and then the ?, and with all 28 now and then a shiny one.

### `/pokemon incubator [fire|electric [auto|manual|none|<mon>|list [power|stamina|rest|rank]]]`

The helpers from your Box at Professor Oak's incubator, from Trainer Lv. 8: each role's helper at work, resting, or waiting, and how its helpers are picked; a role named tells it, `auto` has its mons take turns, a mon named or `manual` picks one by hand, `none` does without, and `list` tells its register. See **Incubator helpers** under the Lab. Cozy mode sets it aside.

### `/pokemon reader [mon|none|auto|manual|list]`

The readers at the Ruins of Alph once they're open: the one reading, resting, or none, and how they're picked; `auto` has the Psychic mons of your Box out of your party take turns reading, a mon named or `manual` picks one by hand, `none` does without, and `list` tells the readers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank`. Cozy mode sets it aside.

### `/pokemon courier [mon|none|auto|manual|list|scout [mon]]`

The couriers in your room: the one flying, resting, or none, and how they're picked; `auto` has the Flying mons of your Box out of your party take turns, a mon named or `manual` picks one by hand, `none` does without, and `list` tells the couriers' register, sorted by `power`, `stamina`, `rest`, `knack`, or `rank`. `scout` tells today's place's mons a Sky courier may find, and `scout <mon>` sends it for one, once a day: the next wild mon to come. Until the phone opens it tells the Trainer level it waits for. With the save's `debug` on, `test` lets any courier scout for the rest of the session, its hours untouched. Cozy mode sets it aside.

### `/pokemon dig [mon|none|auto|manual|list]`

The dig at the Ruins of Alph once they're open: how far to the next find, the latest finds, the ornaments found, and its helper digging or resting; `auto` has the Ground or Rock mons of your Box out of your party take turns helping, a mon named or `manual` picks one by hand, `none` digs alone, and `list` tells the diggers' register.

### `/pokemon research [mon]`

- A seen kind's research: its level of 15 as a bar, ★ once researched and ⭐ with every tier, then each task with its tiers as dots and its count against the next tier, or a ✓.
- With no mon named, the kinds researched and those with every tier, your rank, and the five nearest to researched.
- Saves what was seen first.
- Opens at Trainer Lv. 4, and Cozy mode sets it aside

### `/pokemon favorite <mon>`

Pick the mon your Trainer Card shows, as ⭐ Make Card partner on a mon's card in the Box does on the desktop. Without one, it shows your highest level mon

### `/pokemon card png`

- Save the simple Trainer Card as a picture, `~/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card-simple.png`, taken of its page by Edge or Chrome with no window, and show it in its folder, to paste in a chat or a post; the Card tab's 🖼 button does the same, and its 📂 opens `~/.claude/pokemon-photos`, the photos and the cards' folder in it.
- With neither browser it says so and saves the page.
- Cozy mode too

### `/pokemon card simple`

- Save the simple Trainer Card to `~/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card-simple.html`: the trainer, the partner, the records, the badges, the achievements, and the top of the box.
- On the desktop the 🪪 Card button along the Pokémon tab's top opens the Trainer Card tab, the card simple in its frame's color: the emblem, name, level, and badges won, the partner, the main records, the badges, and the achievements, Type Medals, and ribbons counted, with radio buttons for the frame (default, red, blue, yellow, gold), a button opening the full card in the browser, its toast naming where it was saved, one saving the simple card as a picture, and one opening the photos' folder, under it the Journey: your badges, the story, Kanto, and the Pokédex as bars, and your next three goals.
- Cozy mode sets the Trainer Card tab aside; `/pokemon card` still saves the card

### `/pokemon card [name]`

- Save your Trainer Card to `~/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card.html`, beside the photos: your partner, your records, the top six of your box, the eight gym badges, those still to win in grey, twelve ribbons earned from the save (catches, levels, an evolved mon, 100 pets, a Bug, the Kanto tour, your rival, Team Rocket, a Best Friend), and a Type Medal for each of the 15 gen 1 types: bronze for a species of the type caught, silver for half of its species, gold for all of them.
- Also the year so far, its mons and its work side by side, the items in your bag as small chips with their counts, what each does on hover, eleven longer achievements with their progress (Eggs hatched, Bugs fixed, a friendship of 255, shinies, a gold medal, mons seen, Lv. 100, pets and feeds, a Mystery Gift made and one opened, a mon traded away and one taken in, and Botanist, the herbarium's gold cards), friendship in hearts with your best friend named, a gallery of the shinies you caught, the Pokédex as a strip of 151 cells, and the mons lost in a nuzlocke.
- `/pokemon card theme red|blue|yellow|gold|default` colors its frame.
- A name given is kept for later cards, and the reply says so; words that leave no name change none.
- Ask Claude to publish it as an Artifact to share it.
- Your trainer stands beside the emblem.
- On the desktop the 🪪 Card button along the top of the mon's pane opens the Trainer Card tab.
  - Its 🎨 in its top right corner changes your look.
  - While no partner is picked (`favorite` unset, or its mon gone from the box), it offers the pick of one under the partner it shows meanwhile, the highest level: radio buttons of the box's eight highest in a gold frame, a pick saving it as /pokemon favorite does and telling in a toast that the command changes it from then on, the pick gone once one is made.
  - Its achievements, ribbons, and Type Medals each fold under a title with their count, every one listed with its goal and how far along it is once opened (the work ribbons, Builder, Explorer, and Tester, with their count so far, like 342 / 1000).
  - The folds are kept under `cardOpen` as any session last left them, a folded one marked ✨ while it holds an unlock not seen yet (seen as its section is opened or folded, kept under `cardSeen`, a save meeting it first counting all it has as seen).
  - A dim line, till the first click on your trainer or partner, says they move (`cardTapped`).
  - Its 🌐 button saves a fresh card and opens it in your browser, and its 📂 opens `~/.claude/pokemon-photos`, the photos and the cards together, or says there's nothing yet

### Ctrl+X Ctrl+A

Collapse or expand the band (Claude Code's own binding)

