import { INKS } from './art.js'
import { FLINCH_TICKS, HOP_TICKS, IMAGE_WAIT_TICKS, STRIP_COLUMNS } from './constants.js'

// This session's band state, one object every part of the band reads and writes, since a
// module can't reassign a variable it imports
export const S = {
  mon: 'abra',
  variant: 'default',
  wander: true,
  working: false,
  // Whether a model turn of the main agent is running, from the turn events alone. The
  // band's isWorking can read true while no turn runs, as when a slash command runs.
  turnRunning: false,
  thinking: false,
  runningTools: new Map(),
  // Skill calls in flight from any agent, main loop or subagent, by tool_use_id
  runningSkills: new Set(),
  // The tick a typed skill's TM disc shows until
  discUntil: 0,
  toolCalls: 0,
  verdicts: new Map(),
  flinchStart: -FLINCH_TICKS,
  alertTools: new Set(),
  alertUntil: 0,
  idleAlertAt: null,
  party: [],
  // The party mons of running subagents, as in crew.js, and the strip columns at the left
  // they walk in, 0 while none is out
  crew: [],
  crewWidth: 0,
  bandId: null,
  paneOn: false,
  paneShown: false,
  // The Ranch's mons as this session has them, as ranch.js keeps them, and its meadow last drawn
  ranch: null,
  ranchSentSvg: null,
  // The trail of the mon on show, if mighty, the column it was last at, and how many specks it left
  trail: [],
  trailX: null,
  trailCount: 0,
  trailName: null,
  // The light last sent over the meadow, its fireflies with it
  ranchSentLight: null,
  ranchDrawnAt: null,
  // The Ranch on the band while the mon is in the pane, as its tab's 📌 button sets it
  ranchOnBand: false,
  // The seed the player's own ranch is laid out from, kept in the save
  ranchSeed: null,
  // The Ranch's points as saved, the kinds that have lived there, and the mon kept there, as
  // ranchlevel.js and play/ranch.js keep them
  ranchPoints: 0,
  ranchKinds: [],
  ranchKept: null,
  // The things the ranch earned put away, by name, for every session, and whether its tab lists
  // them in the meadow's place
  ranchHidden: [],
  // The kinds the Pokédex has caught, as hooks/terrain.js grows the Ranch's biomes from them
  caughtKinds: [],
  ranchExtras: false,
  // Whether the ice cream stand's frame is open over the Ranch's meadow
  ranchStand: false,
  // Whether the Ranch tab's words over the meadow are unfolded, and the line of what happened since
  // it was last looked at, shown till its tick, and when that was
  ranchInfo: false,
  // Whether ⓘ's list of what the Ranch's levels hold is unfolded, for the session
  ranchLevelsOpen: false,
  // The new biomes given a place on the Ranch by its levels, in the order they came, as saved
  ranchBiomes: [],
  // The new biomes earned that wait for a place, in their turn
  ranchWaiting: [],
  // The moments the Ranch's mons spent side by side, as saved under ranchPals: { 'a+b': n }
  ranchPals: {},
  // What research.js saw since the research was last saved, each { key, event }
  researchDue: [],
  // A kind's signature move playing in its Pokédex entry, { mon, attack, drawn }, as play/dexmove.js
  // plays it
  dexMove: null,
  // The biomes' sizes set by hand, from 🧺 Extras, as saved under ranchSizes: whether they are, and
  // the steps given each
  ranchSizes: { manual: false, points: null },
  // The Extras' sections folded, 'decor' and 'biomes', as saved under ranchFolded
  ranchFolded: [],
  // Professor Oak's Cozy words for the Ranch looked at since the save loaded
  cozyRanchTold: false,
  // Whether the Hall of Fame's statues show its whole team rather than the mons that won its battles
  ranchStatueTeam: false,
  // The title row's button the pointer is over, its tip told in the row under it
  ranchTip: null,
  // The tick the meadow itself was last drawn, the look's time last saved for every session, and
  // whether the ranch's progress was read yet this session
  ranchMeadowAt: null,
  ranchLookedSaved: null,
  ranchRead: false,
  ranchDigestShown: null,
  ranchLooked: null,
  // The day each mon of the ranch grew fonder of you there, by name, for its card
  ranchFonder: new Map(),
  // When each mon of the box last went into the barn, by name, so the turns go round fairly
  ranchLastOut: {},
  // The ranch's level just reached, its confetti till its tick, and the thing it brought, shining for a day
  ranchCheer: null,
  ranchNew: null,
  // The Egg's and a present's rows stepped aside for a leader on the desktop's band
  rowsAside: false,
  // The Pokédex's shiny marks, { key: { shiny } }, as the save loads and syncs, for a team mon's
  // and a buddy's colors
  dexShiny: {},
  ranchBandSentSvg: null,
  ranchBandWidth: null,
  ranchBandDrawnAt: null,
  // The buttons along the top of the mon's pane unfolded, as saved
  paneButtonsOpen: true,
  // The Today strip's lines shown, as last left in any session, or null where it was never
  // folded nor unfolded, and the streak as saved
  todayOpen: null,
  // The mon's pane drawn narrow, under NARROW_COLUMNS, as its last draw found it: its top
  // buttons as icons, the Today strip short, and the big rows' pictures smaller
  narrow: false,
  paneColumns: Infinity,
  // The agent types met, saved, and the party mon whose agent types the Party tab lists
  agentTypes: [],
  partyAssigning: null,
  // The mon whose moves the Party tab shows
  partyMovesOf: null,
  // Fast Travel: the day's trip as saved, the places of Kanto worked a day at, and the place
  // clicked on the map, its card shown, before travelling
  trip: null,
  tourCount: 0,
  // The passes of the whole map made, and the places of the one under way, as tourLaps holds them
  tourPasses: 0,
  lapPlaces: 0,
  // The places worked a day at on the journey, by their index, the places a trip goes to, and
  // whether Fast Travel opened before every place was worked at
  toured: new Set(),
  travelOpen: false,
  // The place last clicked on the map, as { region, index }, or null
  travelPick: null,
  // Johto: setting off for it, as kept under johto as { departed, starter, rival }, or null; the
  // region the journey moves to, as routes.js keeps it under region, or null for Kanto all along;
  // Johto's journey, as Kanto's is kept in the fields above; and the region the map shows
  johto: null,
  regionMove: null,
  johtoJourney: { route: null, toured: new Set(), tourCount: 0, tourPasses: 0, lapPlaces: 0 },
  mapRegion: null,
  // The Orange Islands chapter, as orange.js keeps it under orange, and whether Professor Oak told
  // of Johto, as a Champion from before the islands was, the S.S. Aqua Ticket theirs since
  orange: { set: null, ivy: null, arrived: [], told: [], crew: {}, stages: { cissy: { shots: 0, hits: 0 }, danny: { steps: 0, ice: false, runs: 0, wins: 0 } }, snorlax: { eaten: 0, met: null, end: null }, festival: { spheres: 0, day: null, seen: false }, shells: 0, bests: { cissy: 0, danny: 0 } },
  johtoTold: false,
  // Till when your mon rides Lapras to a new island, in this session
  islandRideUntil: 0,
  // The tick of the last shot at Cissy's targets, for Water Gun's arc a moment after it
  trialShotAt: null,
  // The geyser on Danny's peak as it was frozen, { at, mon }, the tick and the mon that froze it, null
  // for Lapras, and the last stretch of the sled race down, { at, from }, its tick and how far ahead you
  // were before it, in this session
  geyser: null,
  sled: null,
  // The tick Shamouti's song began, in this session (islandlife.js)
  songAt: null,
  // How the battle with the grove's Snorlax just ended, 'caught' or 'basket', or 'again' for one that
  // never got here, till play/islandlife.js keeps it
  groveOver: null,
  // The day Tracey's sketch was last seen made, in this session, so a turn on a day sketched
  // already reads nothing
  sketchedDay: null,
  // Your side in Drake's six against six, fixed as it starts, and those of it fallen so far
  partyRoster: [],
  partyFallen: [],
  // The Pokédex tab's progress by type shown, saved
  dexTypesOpen: false,
  // The Pokédex tab's legends shown, the Legend Radar's, saved
  dexLegendsOpen: false,
  // The Pokédex's mons shown: 'all', 'missing', or 'caught'
  dexShow: 'all',
  // The Pokédex's order, by number or by habitat, as saved
  dexOrder: 'number',
  // The Pokédex tab's region once Johto opens, saved
  dexRegion: 'kanto',
  // The shiny chain as last read or written, chain.js's { key, n }, or null
  catchChain: null,
  // Buddies put away teleporting out of their rows: { b, index, at }
  buddiesLeaving: [],
  // The map's legend shown under it, saved
  mapLegendOpen: false,
  // The Card tab's sections unfolded: achievements, ribbons, medals, saved
  cardOpen: [],
  // The long tabs' sections unfolded, the Gyms' and the Lab's, saved
  tabsOpen: [],
  // The long tabs' sections open till folded, the Bag's key items and what's ahead, folded as saved
  tabsFolded: [],
  // The ids of the tabs beside the mon's open now, as play/panes.js opens them and ui.close shuts them
  openTabs: new Set(),
  // The trainer and pane size the big row was decided for, and the rows it takes, 0 for none
  trainerRowFor: null,
  trainerRows: 0,
  // The rows the Party's section to switch in from takes under the scene, 0 with no room for it
  switchRows: 0,
  // For debug: the rows the big row wanted against those spare when it was decided
  trainerFit: null,
  // Professor Oak's news and the pane size his picture's size was decided for, and whether
  // it's big
  oakSizedFor: null,
  oakBig: false,
  // The news Oak's row was last drawn with, for his buttons' press
  oakShown: null,
  // The Settings tab's search, lower case, and its sections folded away by title, saved
  settingsFilter: '',
  // The ticks of the lead free and awake left till a buddy comes to play, and a berry the lead
  // ate for the buddies to share
  playIn: null,
  sharedBerry: null,
  // A reason waiting for a buddy to come over, and the visits done, for the play layer to note
  // and pay, and whether today's gift from a buddy is still to come
  buddyCall: null,
  // The lead's move out of battle, for a buddy to copy a moment after, and a trick it plays
  mimic: null,
  trick: null,
  // The day the anniversaries were last looked at, as a date's string, and the years the cake a
  // buddy brings is for
  anniversariesOn: null,
  cakeYears: 1,
  cakeDue: false,
  // Each lead and buddy's bond, by pairKey, as the store keeps it under buddyBonds, how many
  // pixels a game lifts the lead off the ground, and whether a game has it stand or glide away
  // from home, drawn standing rather than walking
  pairBonds: {},
  leadLift: 0,
  leadStill: false,
  buddyVisits: [],
  buddyGiftDue: false,
  // When the last turn ended
  lastTurnAt: null,
  // This trainer's number once read, and the read under way
  trainerId: null,
  trainerIdAsked: null,
  // The characters typed in the Friends tab's note field, for its count
  noteTyped: 0,
  settingsFolded: [],
  streak: null,
  // Closed since it was last opened, so a last draw of it leaves the scene on the band
  paneClosed: false,
  // The mon's tab's title as last opened
  paneTitle: null,
  // The pane columns set with /pokemon width, null to fit the mon
  paneWidth: null,
  // The mons picked with /pokemon buddy, each as buddy.js runs it, in the order picked.
  // While the pane has room each is drawn in a row of its own, one under the other.
  buddies: [],
  // The surface the band is drawn on, terminal or desktop
  bandSurface: 'terminal',
  // Whether the session shows on the desktop app, as surface.js tells it
  desktopOn: false,
  // Whether a terminal draws the session, and the surface whose words bySurface says for now, or
  // null for the session's own, as surface.js tells them
  terminalOn: false,
  wordsFor: null,
  // A terminal's session past its start, by when the desktop app would have joined it, so
  // Professor Oak and What's new speak up in toasts, as guide.js and news.js have it
  terminalSettled: false,
  columns: STRIP_COLUMNS,
  // The columns behind the level and meters at the strip's right, 0 when they sit beside
  // a band shrunk to fit instead. The scene runs on under them, so a bubble, hearts, and Zs
  // can float over the meters, but the mon stays in the strip.
  panel: 0,
  // Empty columns drawn left of the strip, so a bubble always fits on the left of the head.
  // They take only band width that's free, and none in a band shrunk to fit.
  margin: 0,
  tick: 0,
  x: STRIP_COLUMNS,
  facing: 'left',
  lastActive: 0,
  // The tick you last prompted or pressed at, as play/awaycatch.js tells you away by
  youSeenTick: 0,
  hopStart: -HOP_TICKS,
  // Pickup's find being dug up beside the mon, { item, at, x }, as dig.js draws it
  dig: null,
  // The pointer over the Focus button, as its Client says, for the pane to show its words
  focusHover: false,
  // The corner's 🧪, 📞, 📷, or 🏡 the pointer is over, 'lab', 'phone', 'photo', or 'ranch', its words
  // told over the corner
  cornerHover: null,
  // The phone, as play/calling.js keeps it: the call on the line, { who, mimey, says, topics,
  // dialUntil, ring, until }, or null; whether the contacts are open; and the calls as last read
  call: null,
  phoneOpen: false,
  calls: null,
  // The Lab's picture's frames moved on while its tab is open, and what the tab shows, kept between
  // them, as play/labpane.js keeps it; the room as it moves (play/labroom.js), and its layers last
  // drawn
  labFrames: 0,
  labRoom: null,
  labSent: null,
  // When the Lab's tab was last drawn and its picture's frame last asked for
  labDrawnAt: null,
  labAskedAt: null,
  labHeld: null,
  // Your room's tab: its frames moved on, Mom at the door, the picture sent, its frames drawn, when
  // one was drawn and asked for, and what it shows, held between frames
  roomStep: 0,
  roomMom: null,
  // Mom's snack on the desk while it lasts, its food due once eaten, and the TV's channels turned
  roomSnack: null,
  roomSnackDue: false,
  roomChannel: 0,
  roomChannelDay: null,
  // The room's button the pointer is over, its words told over it
  roomTip: null,
  // The thing of the room whose section shows under it, clicked in the picture, or null
  roomDetail: null,
  roomSent: null,
  roomFrames: 0,
  roomDrawnAt: null,
  roomAskedAt: null,
  roomHeld: null,
  // Where each of the pane's buttons stands, as buttonplaces.js reads it
  buttonPlaces: null,
  // And in what order, as buttonplaces.js reads it
  buttonOrder: null,
  // The mon away at Professor Oak's Lab for a day of study, and whether he asks before he takes one
  labAway: null,
  // The mon he asks for, while it waits to be sent from the Lab
  labAsking: null,
  // The mon helping at the Ruins of Alph's dig, from the dig as play/ruinsdig.js last read or
  // saved it, and the mon on show in the session that picked last, read with it
  digHelper: null,
  ruinsDig: null,
  shownLast: null,
  specimenAsk: false,
  // The taps on the corner's DEBUG word or the empty space where it stands, five quick ones turning
  // debug off or on
  debugTaps: [],
  // Failed calls in a row, and the tick the bubble's warm heart of comfort lasts till
  failStreak: 0,
  // A friend's partner dropping by, { name, mon, variant, start, stop }, as friends.js moves it
  visitor: null,
  comfortUntil: 0,
  // Till when the mon keeps a heart up for you, coming back after days away
  gladUntil: 0,
  // The lead's reaction to a game, 'search' or 'surprise', shown in its bubble till reactionUntil
  reaction: null,
  reactionUntil: 0,
  // What the party's working mons are at, as the Party tab was last drawn
  partyWork: '',
  // The places, project folders, of the sessions open now, this one among them, as their marks say
  sessionsOpen: [],
  // The mons on show in the other sessions open now, as their marks say
  shownElsewhere: [],
  // The key this session's mark goes under, its own id
  markId: null,
  // The save's health as the Settings tab last read it, { at, health }
  saveHealth: null,
  wanderTarget: null,
  restUntil: 0,
  petUntil: 0,
  hearts: [],
  food: null,
  // The berry each mon gets next, by name, so the feed button can show it before it's tossed
  nextBerries: {},
  // Meter gains a berry or a pet has earned, paid once its animation ends
  owed: [],
  // Gains taken from owed and still being paid
  paying: 0,
  // The pet whose hearts are still floating, while it has a gain to pay, and the most its
  // meter fills to, or null for full
  pettingFills: null,
  pettingUpTo: null,
  // Whether that pet came with an Ice Cream from the stand
  pettingTreat: false,
  yumUntil: 0,
  // The tick the check mark of a test run that passed leaves the bubble
  cheerUntil: 0,
  // The ticks of the latest failed calls, and the ticks the rain and a rainbow end, as weather.js has them
  failedAt: [],
  rainUntil: 0,
  rainbowUntil: 0,
  // Whether a sleeping Snorlax came this session, as events.js has it come once
  snorlaxCame: false,
  // The reasons a mon comes, as events.js reads them: a new MCP tool or skill just used, a
  // long thought just ended, the tick thinking began, the tick work last went clean from
  // (session start or the last failed call), whether Dratini came this session, a file
  // untouched for a year just dug into, the latest file read or edited, and the files whose
  // age was already looked up
  newToolDue: false,
  longThoughtDue: false,
  thinkingSince: 0,
  cleanSince: 0,
  // Calls in a row that went through and that failed, as the save last kept them under callRuns;
  // the longest each reached since the last turn ended, for the day's bests; and the time of
  // work since the last failed call, counted from the turns that had none
  okRun: 0,
  failRun: 0,
  // Whether this session has taken up the runs the save kept, which it does once
  runsTaken: false,
  okRunPeak: 0,
  failRunPeak: 0,
  cleanWorkMs: 0,
  // Whether a call failed in the turn under way, so the turn's end doesn't count it clean, and
  // its test runs, for the Tester Ribbon
  turnFailed: false,
  turnTests: 0,
  // The effort the main turn under way asked of the model, as its first request named it
  turnEffort: null,
  dratiniCame: false,
  // Test runs passing in a row, the heat wave they bring till, and the birds the day's rain, heat
  // wave, or focus session brought, as last synced or rolled here
  passStreak: 0,
  heatUntil: 0,
  birdsDue: [],
  // The night this session last told a full moon in the Journal, as moon.js keys it
  moonTold: null,
  // Whether Oak's offer of a first buddy was made from this session, so it's looked for no more
  offeredBuddy: false,
  // A rematch's or the Battle Tower's trainer battled, and the rematches and the Tower as last
  // read, as play/challenges.js keeps them
  challenger: null,
  // The settings the Settings tab drew last, as its sections fold and its search keeps them
  settingsDrawn: new Set(),
  rematches: {},
  tower: { best: 0, runs: 0, run: null },
  oldFileDue: false,
  lastFile: null,
  // For the story of a special mon's coming, as stories.js tells it: the tool first used,
  // how long the long thought took, the old file dug into and when it was last committed,
  // the session's folder, and the prompt last sent
  newToolName: null,
  longThoughtMs: 0,
  oldFile: null,
  cwd: null,
  lastPrompt: null,
  // The main loop's tool calls by tool since the last answered turn, a skill as skill:<name>,
  // for the year in review
  toolCounts: {},
  // Today's quests as last read or written, as quests.js keeps them
  quests: null,
  // The year the year in review's tab shows
  reviewYear: new Date().getFullYear(),
  checkedFiles: new Set(),
  // The journal's entries written since its tab was last shown, whether this session opened
  // the tab, and the page it's turned to, 0 the newest
  journalUnread: 0,
  journalOpen: false,
  journalPage: 0,
  // The page the mon's diary is turned to, 0 the newest
  diaryPage: 0,
  // Whether it shows only the pages kept by their stars
  diaryKept: false,
  // The kinds of entry the journal pane shows, a name in JOURNAL_FILTERS
  journalFilter: 'All',
  // The mon whose Pokédex entry is being read from PokéAPI, if any
  flavorReading: null,
  // The kind whose field note was last asked of PokéAPI and not had
  noteMissed: null,
  // How many kinds are researched, as the research was last settled; and the Oval Charm's every
  // other step of an Egg counted twice
  researchedCount: 0,
  ovalTwice: false,
  // The mon clicked in the box pane, and the page it's turned to
  boxPicked: null,
  boxPage: 0,
  // The item clicked in the bag pane, and the kind its filter shows, or all
  bagPicked: null,
  bagFilter: 'all',
  // How the box pane orders its mons, a key of BOX_ORDERS, and whether it shows only those
  // that could evolve now, 'ready', or all
  boxOrder: 'level',
  boxFilter: 'all',
  // The trees the Pokédex, Journal, and Box panes drew last, by their id, and the count
  // that moves on whenever what they show may have changed, as play/panes.js keeps them
  paneTrees: new Map(),
  paneVersion: 0,
  // The desktop presses under way, whose commands leave drawing the tabs again to them
  pressesRunning: 0,
  // The /pokemon commands running now, so a sync reads no setting one is writing
  commandsRunning: 0,
  // Counted up as each command or press begins, so a sync's settings read meanwhile is let go
  settingWrites: 0,
  // Each tab's own draw count, moved on by what only it shows, and those changed since a tick
  tabDraws: new Map(),
  // The key each tab began drawing at, kept with its tree once drawn
  paneDrawing: new Map(),
  tabsDirty: new Set(),
  // The version the tabs were last asked to draw again at
  drawnPaneVersion: 0,
  // Egg steps taken here and not saved yet, so a run of tool calls costs one write
  eggSteps: 0,
  attack: null,
  drawnRows: null,
  drawnColumns: null,
  // The band's width as last drawn, for whether a battle fits
  lastBodyColumns: 0,
  // Whether the scene's picture fills the desktop pane's width, scaling to it, so a strip wider
  // than the pane's columns only draws its pixels smaller
  sceneFills: false,
  // The wild mon visiting this session, as in wild.js
  wild: null,
  // Marks this session's claims on the shared encounter gate
  sessionToken: null,
  lastSpawnCheck: -Infinity,
  // Till when the mons a moment brings wait, as the first catch sets the usual pace
  specialsFrom: 0,
  // The mon this session claimed the gate for, spawned once the claim proves to have stuck
  claimedPick: null,
  // How tired the mon is of this session's full context, as fatigue.js has it: the stage,
  // the tick its yawn ends and the next one comes, and whether it said /compact would help
  tiredness: 0,
  yawnUntil: 0,
  nextYawnAt: null,
  compactHinted: false,
  // The context's percent full as last read, null until read
  contextPercent: null,
  // Today's place along the routes, as routes.js keeps it, null before the first, and a place
  // /pokemon place tries in this session alone, by its index, or null
  route: null,
  // The type the Box tab shows only, or null for all
  boxType: null,
  placeTried: null,
  // A Trader /pokemon errand try shows in this session alone, as if their trade could be made, or null
  tradeTried: null,
  // The Egg carried, as egg.js keeps it, and while it hatches here, the tick it started
  egg: null,
  hatching: null,
  // How many Eggs wait in line behind it
  eggsWaiting: 0,
  // Whether the desktop's pane draws the Egg in a row of its own, the tick of its last step,
  // the row's picture as last sent and its count, and the mon just hatched, shown until a tick
  eggInRow: false,
  eggSteppedAt: -Infinity,
  eggSentSvg: null,
  eggSvgFrame: 0,
  hatched: null,
  // The presents waiting to be opened, as present.js keeps them, the one opening, as
  // { start }, and the one just opened with what was inside, as { present, found, until }
  presents: [],
  opening: null,
  opened: null,
  presentInRow: false,
  presentSentSvg: null,
  presentSvgFrame: 0,
  // The desktop's Clients: their frame's generation, as clients.js keys them, whether one
  // failed since they were last drawn anew, the tick they were, and how long the next waits
  clientGen: 0,
  clientsFaulted: false,
  clientsRedrawnAt: -Infinity,
  clientsWait: 3000 / 50,
  // Turns left of the XP bonus a compact gave the tired mon, as saved
  restedTurns: 0,
  // Turns left of a Lucky Egg's double XP and a Soothe Bell's double friendship, as saved
  luckyTurns: 0,
  sootheTurns: 0,
  // When a failed command last called a Bug here
  lastBugAt: -Infinity,
  // The tick Claude's running tool calls cast a fishing line at, and when a mon last bit
  fishFrom: null,
  lastFishAt: -Infinity,
  // The first mon of the Pokédex pane's page, so a resize keeps the page holding it, each
  // page's first mon as last drawn, and the mon whose entry it shows
  dexFirst: null,
  dexFirsts: [],
  dexPicked: null,
  // The kinds caught shiny the Pokédex shows in their usual colors, as picked in their entries
  dexPlain: [],
  nowMs: 0,
  stats: {},
  needsOn: true,
  emojiOn: false,
  // The band's size from /pokemon size, a key of SIZES
  size: 'large',
  monSize: 'medium',
  // How smoothly the scene moves, from /pokemon motion, a key of MOTIONS
  motion: 'balanced',
  autoEvolve: false,
  // The trainer's level and XP as trainerlevel.js counts them, null until the save is read,
  // and whether /pokemon showall opens every feature whatever the level, in Free and Cozy mode
  trainerLevel: null,
  trainerXp: 0,
  showAll: false,
  // Whether the garden plants and picks itself, as /pokemon autogarden sets, the garden as
  // last tended, and the waterings counted here since
  autoGarden: true,
  // The autos of autopilot.js as saved, true or false, each null until set, and Cozy mode's own
  autos: {},
  cozyAutos: {},
  // The gym badges won, as play/gyms.js keeps them, and a battle's end shown over the scene
  gyms: {},
  trainerMoment: null,
  // The Indigo Plateau's run and Hall of Fame, and its trainers, as play/league.js keeps them
  league: { next: 0, run: [], fame: [] },
  leagueRoster: [],
  // Johto's badges and its League's run and Hall of Fame, kept apart from Kanto's; Red's battles
  // on Mt. Silver as { wins, first, day }; and the region the Gyms tab shows, null for the
  // journey's
  johtoGyms: {},
  johtoLeague: { next: 0, run: [], fame: [] },
  red: { wins: 0, first: null, day: null },
  gymsView: null,
  // Celebi's story as play/celebi.js keeps it under celebi, and the day in the past open now as it
  // shows, or null; the turns this session had on the time capsule's day, { day, n }, and the
  // phrase it named its topic in, { day, session, text }, or null; and whether each session of
  // that day names its topic for the day's sentence, as the capsule setting has it
  celebi: { kurtAt: null, ballAt: null, metAt: null, joinedAt: null, memory: null, visits: [] },
  memoryView: null,
  capsuleTurns: null,
  capsulePhrase: null,
  capsuleOn: true,
  // The Unown Report as play/unown.js reads it: the letters caught, the one shown, and when it was full
  unown: { caught: {}, shown: null, fullAt: null, shiny: {} },
  // A Report shown in its place by /pokemon unown preview while debug is on, never saved, or null
  unownPreview: null,
  // Kurt's workshop shown by /pokemon kurt preview while debug is on, never saved, or null:
  // { apricorns, slowpoke, study, night }
  kurtPreview: null,
  // A trainer's battle shows the Party's row of buttons ('row') or its pictures ('pictures'),
  // room or not, by /pokemon switchrow while debug is on, never saved, or null
  switchRowPreview: null,
  // Professor Elm's line as play/alph.js reads it: the week's riddle, the panel's puzzle, the radio
  // signal, and a debug try opening it this session
  alphRiddle: null,
  alphPuzzle: null,
  alphSignal: null,
  alphDebug: false,
  // The Ruins of Alph atop Elm's tab, as play/ruinspane.js keeps it: the words read as last read,
  // the chamber whose wall shows, the frames moved on, the layers last sent, when the tab was last
  // drawn and its frame asked for, what it shows, held between frames, and its Unown Report unfolded
  alphWords: null,
  ruinsWall: null,
  ruinsReportOpen: false,
  // The register of the kinds that dig, under the dig, unfolded
  ruinsDiggersOpen: false,
  // The register sorted by, this session's: 'dex' (the Pokédex's order), a gift, or 'rank'
  ruinsDiggersSort: 'dex',
  // The gallery of the ornaments dug up, under the dig, unfolded
  ruinsOrnamentsOpen: false,
  // The mosaic on the dig's ancient floor, under the dig, unfolded
  ruinsMosaicOpen: false,
  // The researchers' notebook as play/ruinsnotes.js last read or wrote it, null before it began,
  // its page of entries shown, 0 the latest, a word /pokemon unown spell has the letters spell,
  // while debug is on, as { rows, until }, or null, the word your work called up last, as
  // { kind, period }, kind commit or test, or null, and the dictionary unfolded
  alphNotebook: null,
  ruinsNotebookPage: 0,
  skySpell: null,
  skyCue: null,
  ruinsDictionaryOpen: false,
  ruinsFrames: 0,
  ruinsSent: null,
  ruinsDrawnAt: null,
  // The helpers resting at the dig as last settled, for their 😴
  digResting: '',
  // The mon working at each job now, the dig's and the garden roles', so it helps at one alone
  jobWorkers: {},
  // When Professor Elm's tab was last drawn on the desktop, and told in words in a terminal
  ruinsShownMs: null,
  ruinsTextMs: null,
  ruinsAskedAt: null,
  ruinsHeld: null,
  // The sections under the Ruins' scene as last built, by the held data's key and the width
  ruinsSections: null,
  // The picture of the helper digging and the reader with the letters circling it, by what it
  // shows, kept while the tab's data is
  ruinsDigDrawn: null,
  // The gold bar atop the pane calling you to Johto closed with its ✕, as play/johtobar.js keeps it
  johtoBarClosed: false,
  // The story's beats, your rival's starter set against yours, and the story as last read or
  // written, as story.js keeps them
  storyBeats: [],
  story: { beats: {}, jjAt: null, loot: [] },
  // Jessie and James's motto as it plays before their battle: { trainer, full, start, beat },
  // by play/story.js
  rocketMotto: null,
  // Someone dropping by over the scene, as play/gyms.js has it: { trainer, lines, start }
  letterVisit: null,
  // What another session of yours has on its strip worth a look, and which of them was told, by
  // play/elsewhere.js
  elsewhere: null,
  elsewhereTold: null,
  // Jessie and James as they came to the battle on now, their team kept as it was
  jjTrainer: null,
  // Only the important toasts, as /pokemon toasts important sets, and focus on until then, in ms
  toastsImportant: false,
  // The language the mod speaks, as i18n.js's LANGUAGES name them
  language: 'en',
  focusUntil: 0,
  focusMinutes: 0,
  // Whether focus was on as the last sync found it, so its end is told once
  focusWas: false,
  // The tick fireworks fly over the scene until, as for a new Champion
  celebrateUntil: 0,
  // The question each tab asks before something is done for good, by the tab's id, as play/asks.js keeps them
  asks: {},
  // The debug probe's stretch being counted, as play/probe.js keeps it, or null with debug off
  probe: null,
  // Each pane's draws timed, by id, by the measure started at drawPerfSince, till drawPerfUntil
  // while it runs, or as it ended at drawPerfEnded, as play/drawperf.js keeps them
  drawPerf: new Map(),
  drawPerfSince: null,
  drawPerfUntil: null,
  drawPerfEnded: null,
  // When each tab's fresh draw began, by id, for its timing
  drawStarts: new Map(),
  // The save's answered turns as this session last counted one, for the turn's own events
  turnsTotal: null,
  // What this session has marked in the archive today, as 'pet:2026-11-13', so a day's first
  // mark is the only one written
  marked: new Set(),
  // The trainer's name as saved, for the welcome's Ash
  trainerName: '',
  // The tick the welcome's starter step opened for a trainer named Ash, who overslept the three
  oversleptAt: null,
  // Team Rocket's motto in Professor Oak's place, for a Jessie or a James named in the welcome,
  // and the tick MissingNo.'s glitch over the welcome's pictures ends at
  welcomeMotto: null,
  // The name given in the welcome, which Professor Oak has a word for under his own on every step after
  welcomeName: '',
  glitchUntil: null,
  // The clicks on the empty spot under the starters' buttons, and whether they brought Pikachu
  secretTaps: 0,
  secretStarter: false,
  // The version you had before the latest update, which What's new marks with a line, or null
  newsBefore: null,
  // Whether What's new shows every update, as its button asks, for the session
  newsAll: false,
  // The trainer's look as made, or null before any is, and the looks kept as presets
  look: null,
  lookPresets: [],
  // The outfits' choices worn once, as part:value, the rest earned marked new in the creator
  looksTried: [],
  // The tabs and settings a level or key item opened that have been seen, by play/newoptions.js;
  // null until the save is read
  optionsSeen: null,
  // Your walk onto the strip under way, { kind, start, stop }, and those called, { kind, at },
  // waiting in turn for the strip to be clear, as play/trainerwalking.js keeps them
  trainerWalk: null,
  trainerCalls: [],
  // The gesture your trainer plays on the Trainer Card, { kind, start, drawn }, or null, and the
  // next one a click plays, by its place in play/cardpane.js's turn
  cardGesture: null,
  cardGestureNext: 0,
  // What your partner plays on the Trainer Card, { mon, start, seed, drawn } with the type of its
  // flourish or its signature move's attack, or null, and how many clicks have played, by which
  // the two take turns, and a mon of two types its types
  cardFlourish: null,
  cardFlourishes: 0,
  // The save the Card tab read as a gesture or a flourish started, { version, save }
  cardHeld: null,
  // What the Card tab's sections drew unlocked, by section, for a fold's press to see
  cardUnlocks: null,
  // The mon on show as a trainer's battle, or a run of them, began, { mon, run }, till it's over,
  // and then the offer of it back, { mon, until }, as play/gyms.js keeps them
  battleBefore: null,
  backOffer: null,
  // The day each of the day's walks was had, as last read, so a turn after it reads nothing
  walksHad: null,
  // When the last restore was, as this session last loaded the save, and the turn ending's
  // saves, which a restore waits on
  restoredSeen: null,
  settling: Promise.resolve(),
  // When this session's last beat ran, for the time off a wake leaves to be counted first
  beatAt: null,
  garden: null,
  gardenWater: 0,
  // The waterings of your work since the last turn's end, for the garden's Apricorn trees
  orchardWater: 0,
  // The garden's helpers as play/gardenwork.js last read or saved them, and the one working in each
  // role, for the tab to draw again as they change
  gardenWork: null,
  gardenWorking: {},
  // The Garden tab's role registers folded open and how each is sorted, and the helpers' moving
  // picture as last drawn, kept while the same helpers work
  gardenRegisterOpen: {},
  gardenRegisterSort: {},
  gardenMovingDrawn: null,
  // The rain, the heat, the season, and your mon on the bench over the Garden tab as last drawn, so
  // it draws again once any changes
  gardenSky: '',
  // The garden's visitor as this session last noted it for the day and marked it seen, each by its
  // quarter of an hour and kind, and till when the Spearow that snatched a berry circles it
  gardenGuestNoted: '',
  gardenGuestSeen: '',
  gardenSpearowUntil: 0,
  // The day Shuckle's juice was made, here or in another session, and when this session last
  // tried to make it
  juiceDay: null,
  juiceTriedAt: -Infinity,
  // The Apricorns and Kurt's balls as apricorns.js keeps them, as this session last read or wrote
  // them, so a throw knows the balls held at once
  apricorns: { met: null, box: {}, balls: {}, made: {}, picked: {}, kurt: { next: null, making: null }, garden: [] },
  // Kurt's balls thrown, as encounter.js throws them, not yet spent from the save
  kurtThrown: [],
  // The garden's helpers resting as the Garden tab was last drawn, for their 😴
  gardenResting: '',
  // The incubator's helpers as play/incubatorwork.js last read or saved them, the one working in
  // each role and those resting as the Lab was last drawn, and the Lab's role registers folded open
  // and how each is sorted
  incubatorWork: null,
  incubatorWorking: {},
  incubatorResting: '',
  incubatorRegisterOpen: {},
  incubatorRegisterSort: {},
  // Where Professor Oak's incubator stands as last read, empty, warming, or ready, or null till read
  incubatorStage: null,
  // The readers at the Ruins of Alph as play/ruinswork.js last read or saved them, the one reading
  // and those resting as the Ruins were last drawn, and their register folded open and how it's
  // sorted
  ruinsWork: null,
  readerWorking: null,
  readerResting: '',
  readersRegisterOpen: {},
  readersRegisterSort: {},
  // The couriers in your room as play/courierwork.js last read or saved them, the one flying and
  // those resting as the room was last drawn, their register folded open and how it's sorted, and the
  // picture of the one flying, by what it was drawn of
  courierWork: null,
  courierWorking: null,
  courierResting: '',
  couriersRegisterOpen: {},
  couriersRegisterSort: {},
  courierDrawn: null,
  // Whether any courier, of any rank, may scout for a mon you name, as debug's /pokemon courier test
  // has it for a session
  courierAnyRank: false,
  // The Pokémon Center's helpers as play/centerwork.js last read or saved them, the one helping Nurse
  // Joy and those resting as the Party tab was last drawn, and their register folded open and how
  // it's sorted
  centerWork: null,
  centerWorking: null,
  centerResting: '',
  centerRegisterOpen: {},
  centerRegisterSort: {},
  // The dojo's partner and those resting as the Gyms tab was last drawn, its trainee, their register
  // folded open and how it's sorted, and its sparring as last drawn
  dojoWork: null,
  dojoWorking: null,
  dojoResting: '',
  dojoTrainee: null,
  dojoRegisterOpen: {},
  dojoRegisterSort: {},
  dojoMovingDrawn: null,
  // The ice cream stand's server and those resting as the Ranch was last drawn, and their register
  // folded open and how it's sorted
  iceWork: null,
  iceWorking: null,
  iceResting: '',
  iceCart: false,
  iceRegisterOpen: {},
  iceRegisterSort: {},
  // The helper at Kurt's forge and those resting as the Bag was last drawn, and their register folded
  // open and how it's sorted
  forgeWork: null,
  forgeWorking: null,
  forgeResting: '',
  forgeRegisterOpen: {},
  forgeRegisterSort: {},
  // Whether setting up your room is unfolded, as saved, read again as another fold of the room opens
  roomSetupOpen: false,
  // Waterings the garden's helpers are yet to work through, saved together once enough come or a
  // while passes, and when that last was
  gardenWorkDue: 0,
  gardenWorkSavedAt: -Infinity,
  // Berries picked not yet counted toward the garden's next bed, as their count couldn't be saved
  gardenPicksHeld: [],
  // A button for a stone's or a trade's evolution the mon is ready for, as /pokemon stones sets
  stoneButton: true,
  // The map of Kanto under the Pokédex tab, as /pokemon map on and off set
  mapOn: false,
  // The errands as last read or written, as errands.js keeps them, and the last words one of
  // their people said, { key, words, until }, and those sent off till tomorrow, { [key]: day }
  errands: {},
  npcSaid: null,
  errandsHidden: {},
  // The truck at Vermilion Harbor, as truck.js reads it and play/errands.js writes it
  truck: { looked: null, from: null, found: null },
  // The save's answered turns as last read for the truck, other sessions' too, kept apart from
  // turnsTotal so a sync between a turn's count and its events leaves that turn's own number
  truckTurns: null,
  // Riding the Bicycle once earned, on unless /pokemon bicycle off
  bikeOn: true,
  // What the key items are earned by: the species caught, the best streak of days, and the
  // Master Ball thrown already
  caughtCount: 0,
  // The legends met and caught, as the dex has them, for the Legend Radar and Oak's word
  legendDex: { seen: [], caught: [] },
  // The legends whose place is known, as saved under legendTrail
  legendTrail: [],
  // The days of the journey the legends rest for after one came, as saved under legendRest
  legendRest: 0,
  // How long the next gym's leader has waited on what else they ask, as saved under gateWait
  gateWait: null,
  // Whether Professor Oak gave his own HM Flash, Erika's gate waited on too long, as saved
  flashGift: false,
  streakBest: 0,
  // Whether this session asked Professor Oak to tell of the streak's weekends, once a run is on
  streakLoreAsked: false,
  masterBallsUsed: 0,
  // The bag as last read for the panes, and the S.paneVersion it was read at
  bagRead: null,
  // With /pokemon bugs off, a failed command calls no Bug
  bugsOn: true,
  // Whether the scene draws the sky and the rain, as weather.js has them
  weatherOn: true,
  // Whether Professor Oak tells of a new version of the mod, and what this session knows of
  // updates, as play/updates.js has it
  updateNotes: true,
  update: { install: null, own: null, latest: null, failed: null, autoUpdate: false, installed: null, busy: false },
  // Whether the calendar's events, as events.js has them, are on
  eventsOn: true,
  // Your birthday as /pokemon birthday saved it, [month, day], or null
  birthday: null,
  // Trainer mode, unless /pokemon mode free or cozy turned it off: only mons from the box are
  // shown. On for every save once it's read, off until then. In it, or in Cozy mode, a save
  // with no mon yet is choosing its partner, and once chosen it's asked for a birthday, picked
  // on the desktop as birthdayDraft, [month, day]. Cozy mode sets fights, fainting, items,
  // Eggs, presents, and quests aside, see modes.js.
  trainerMode: false,
  cozy: false,
  // The day your journey began, as kept under journeyStart once the session starts, or null
  journeyStart: null,
  // The difficulty, as difficulty.js has them, and whether wild mons hit back, off until
  // the save is read
  difficulty: 'pallet',
  foesFight: false,
  choosing: false,
  // Whether this session's save is loaded yet, see play/loaded.js
  saveLoaded: false,
  askBirthday: false,
  // Whether the save has ever petted a mon and fed one, for a new trainer's first steps
  cared: { pet: false, feed: false },
  birthdayDraft: [1, 1],
  // The welcome's step on the desktop, as onboarding.js has them, and the mini-tutorial: on for
  // a save that started with the welcome, with the tips it said already
  welcomeStep: 'oak',
  // Whether the partner chosen now comes after the box's mons all fainted for good, as
  // play/health.js offers one: the starters alone, with no way back to the welcome's steps
  partnerAgain: false,
  // The mode the welcome's first step picked, saved once the partner is chosen, or null, and in
  // Free mode whether every feature opens at once, as /pokemon showall has it, saved with it
  welcomeMode: null,
  welcomeAllOpen: false,
  // In Free and Cozy mode the mon picked from the list of every mon under the starters, or
  // null, and the list's page
  welcomePick: null,
  welcomePage: 0,
  tutorial: false,
  tipsSeen: [],
  // The Trainer level Professor Oak tells under the scene till you're done with him, as
  // guide.js keeps it, or null
  oakNews: [],
  // A save started with the welcome since the guide came, which hears the tabs' first looks and
  // the guide's tips, Cozy mode too
  guided: false,
  // /pokemon guide's try in this session, with debug on: the level Oak tells, or null once
  // done with, and the tabs whose first look was put away; null with none
  guideTried: null,
  // Whether the day's quests are on, as /pokemon quests off and on keep it in 'questing'
  questsOn: true,
  // With /pokemon sync on, every open session follows the last mon picked in any of them
  syncOn: false,
  // The saved pick this session last read or wrote, so a sync follows only a newer pick
  seenPick: null,
  // With /pokemon nuzlocke on, a mon that faints is gone for good
  nuzlockeOn: false,
  // The party picked with /pokemon party add and remove, in order, or null for the box's
  // highest level mons
  partyPicks: null,
  // The mon each agent type comes out as, set with /pokemon party assign, keyed by the
  // type in lowercase, like { explore: 'abra' }
  partyAgents: {},
  // When each mon was first shown in this session, for the grace before its faint clock runs
  firstShown: new Map(),
  // Set while this session checks the shown mon's faint clock or finishes its heal
  checkingNeglect: false,
  finishingHeal: false,
  evolving: null,
  evolveDue: null,
  joyHopAt: null,
  // The lead's idle move playing, as idlemoves.js plays it, and the idle ticks till the next
  idleMove: null,
  idleMoveIn: null,
  sentCells: null,
  sentImage: null,
  // Set once a blit swaps the Image's source, so the terminal draws Images and a redraw
  // needn't ask again
  imagesDrawn: false,
  // Set on a terminal that can't show the small band's Image, which gets it in half blocks
  noImages: false,
  // Whether the terminal is one known to draw Images, and /pokemon images, a key of IMAGE_MODES
  knownImages: false,
  imageMode: 'auto',
  // After a terminal draws an Image's alt, the small band is half blocks until this tick.
  // Each deny in a row doubles the wait, since a terminal without kitty graphics never
  // draws one, while one whose graphics aren't ready yet soon does.
  imageRetryAt: null,
  imageWait: IMAGE_WAIT_TICKS[0],
  // Whether the band as last drawn holds the Image, or else Raster cells
  drawnImage: false,
  // The pixel hearts' PNG last sent or drawn, and whether the band as last drawn holds them
  sentHearts: null,
  drawnHearts: false,
  sentSvg: null,
  // Counts the distinct frames drawn on the desktop. Each one goes under a new key, since
  // the desktop keeps showing an Svg's first frame while its place in the tree holds.
  svgFrame: 0,
  maxRows: Infinity,
  ink: INKS.dark,

  // It goes into its ball in a flash, and back from the Pokémon Center its ball bursts open
  // in one where it stands
  releasedAt: null,
}
