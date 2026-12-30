// Your room in Pallet Town, a tab of its own from the start, set aside in Cozy mode: the room drawn with you
// in it, by the TV, by the PC as Claude works, or asleep in bed from midnight till six, your mon on
// show on the rug or asleep on the bed, now and then Mom in the doorway with a word, the boxes from
// friends she keeps, and your trophies; under it the decorations earned and those nearest, what's
// on TV today, and on your PC Professor Oak's study of your week. In a terminal, the same in words.

import { TICK_MS } from '../constants.js'
import { tallyFor } from '../journal.js'
import { ORNAMENT_NAMES, ORNAMENTS, ornamentsOf } from '../ruinsdig.js'
import { FOSSIL_KINDS, labTrophies, workDaysKept, workLines, workWeeks } from '../labwork.js'
import { GYMS } from '../gyms.js'
import { JOHTO_GYMS } from '../gyms-johto.js'
import { departed } from '../johto.js'
import { isCaught } from '../dex.js'
import { conditionOf, levelLine, nameOf } from '../records.js'
import { iconsFor } from '../meters.js'
import { trophyLines } from '../trophies.js'
import { badgeRow, legendLines } from './cardpane.js'
import { runOn } from '../workdays.js'
import { displayName } from '../names.js'
import { hashBy } from '../periods.js'
import { beddings, isEarned, nextDecor, PLUSHES_SHOWN, POSTERS_SHOWN, roomDecor, roomLooks, roomNewsFor, roomSetupOf, roomShows } from '../roomdecor.js'
import { activeEvent } from '../events.js'
import { GARDEN_BERRIES, gardenOf, savedGarden, stageOf } from '../garden.js'
import { herbariumLines, herbariumOf, isComplete } from '../herbarium.js'
import { DEX } from '../dex.js'
import { MON_TYPES } from '../types.js'
import { TYPE_COLORS } from '../trainer-art.js'
import { partyMons } from '../team.js'
import { variantOf } from '../ranch.js'
import { andList } from '../names.js'
import { smallToast, toast } from './toasts.js'
import { logOnce } from './errors.js'
import { note } from './journaling.js'
import { buttonsClient, clientsDown, FRAME_GREY, radioButtons } from '../clients.js'
import { cozyAside } from '../modes.js'
import { claimedAsRead } from './saving.js'
import { oakTells } from './guide.js'
import { boxesKept, keptWords } from './gifting.js'
import { ROUTES } from '../routes.js'
import { ORANGE_ISLANDS } from '../routes-orange.js'
import { shellsFound } from '../islandlife.js'
import { SHELL_SIZE, shellStamp } from '../island-art.js'
import { stampsSvg } from '../svg.js'
import { bookRoom, PORYGON_CARD, roomPicture, roomSpots } from '../room-art.js'
import { wordsOf } from '../ruins.js'
import { binderDue, binderOf, binderPage } from '../binder.js'
import { isNight, nightTurned, onDesk, sandwichOf } from '../sandwich.js'
import { asleepAt, ROOM_SIZE, SLEEP_HOURS } from '../rooms.js'
import { SPRITES } from '../frames.js'
import { S } from '../state.js'
import { isOpen, opensAt, shutReply } from '../trainerlevel.js'
import { isHot, isRaining, seasonOf, skyOf } from '../weather.js'
import { hasKey, hasMasterBall, KEY_ITEMS, MASTER_BALL } from '../keyitems.js'
import { rodNow } from '../fishing.js'
import { layeredShot, photoCorner, savePhoto, tipAfter } from './photo.js'
import { isChampion } from './league.js'
import { pressButton } from './buttons.js'
import { boxSpot, frameUndrawn, openPane, panesChanged, roomLayers, sectionBreak, setDrawn, tabChangedAlone } from './panes.js'
import { callCommand } from './calling.js'
import { replyToast } from './toasts.js'
import { itemName, t, typeName } from '../i18n.js'
import { dayKey, fullDate } from '../dates.js'
import { ROOM_PANE_ID } from './paneids.js'
import { COURIER_BOARD, courierNow, courierRoles, couriersOn, SCOUT_PRESS, scoutLine, scoutView } from './courierwork.js'
import { roleSection, roleWords } from './jobroles.js'
import { openOnly } from './folds.js'
import { roomFolds } from './roomfolds.js'
import { courierSvg } from '../courier-art.js'
import { isWhole } from '../unown.js'
import { ALPH_ORNAMENTS_KEY, ALPH_WORDS_KEY, DAY_KEY, DEX_KEY, FAVORITE_KEY, GARDEN_WORK_KEY, JOHTO_LEAGUE_KEY, KADABRA_BINDER_KEY, KADABRA_BINDER_CLAIM_KEY, LEAGUE_KEY, MOM_SANDWICH_CLAIM_KEY, MOM_SANDWICH_KEY, PORYGON_TV_KEY, REMATCHES_KEY, ROOM_CURTAINS_KEY, ROOM_QUIET_KEY, ROOM_SETUP_KEY, ROOM_SETUP_OPEN_KEY, ROOM_SNACK_CLAIM_KEY, ROOM_SNACK_KEY, ROOM_TAPPED_KEY, ROOM_TELL_CLAIM_KEY, ROOM_TOLD_KEY, STORY_KEY, TOWER_KEY, TROPHIES_KEY, WORK_DAYS_KEY } from '../storekeys.js'

// The room moves on a frame every ROOM_FRAME_TICKS while its tab is open on the desktop
export const ROOM_FRAME_TICKS = 2000 / TICK_MS
// Mom comes up about once in MOM_EVERY frames, by day, and stays MOM_STAY frames in the doorway
const MOM_EVERY = 150
const MOM_STAY = 15
// The decorations nearest to earn shown
const NEXT_SHOWN = 3
const SEED = 41

const MOM_SAYS = [
  "Dinner's ready, sweetie!",
  'Did you remember to feed {name}?',
  "Don't stay up too late, all right?",
  'I washed your cap. And your socks.',
  'Professor Oak called. Or was it the wrong number again?',
  'Your room looks lovely today!',
  'Take a jacket if you go out!',
]
// Once a day Mom brings cookies up instead, a plate on the desk SNACK_FRAMES frames, your mon
// eating them, a little food, SNACK_FOOD, as a berry's is FEED_FOOD
const MOM_SNACK = 'I baked cookies. Here, for you and {name}!'
// Her note by the sandwich she leaves on a late night
const MOM_NOTE = "“Don't stay up too late. There's milk in the fridge. Love, Mom”"
const SNACK_FRAMES = 12
const SNACK_FOOD = 8
// The shows, each with the mon on the screen, {name} yours
const TV_SHOWS = [
  ["On today's Pokémon Show: {name} learns to bake a cake.", null],
  ['On the Pokémon Show: a documentary on Snorlax, six hours of it asleep.', 'snorlax'],
  ['Today on TV: Magikarp Splash, the championship. Nothing happens, beautifully.', 'magikarp'],
  ['On the Pokémon Show: how {name} keeps fit, with tips for trainers.', null],
  ["Tonight's film: Mewtwo Strikes Back, again.", 'mewtwo'],
  ['On the news: a Psyduck has a headache. Experts are puzzled.', 'psyduck'],
  ['On the Pokémon Show: Clefairy dancing under the full moon.', 'clefairy'],
  ["Today on TV: Professor Oak's radio hour, now with pictures.", 'porygon'],
]
// The show on now: the day's, or another the TV's clicks turned to today in this session, a new
// day starting on its own show
const channelsToday = () => (S.roomChannelDay === dayKey(S.nowMs) ? S.roomChannel : 0)
const showNow = (day) => TV_SHOWS[(hashBy(day, SEED) + channelsToday()) % TV_SHOWS.length]
// Once a Porygon is caught, the TV's card of the episode that will not air, the first day it is
// on after, till a click turns to another channel; and the first evening after, its caption, as
// Japan's cartoons have said before each show ever since. The TV is on but while you sleep.
const TV_OFF = 'The TV is off: the whole house is asleep till morning.'
const PORYGON_CARD_WORDS = 'This episode will not air. Porygon is fast asleep instead.'
const PORYGON_CAPTION = 'Watching TV at night? Keep the lights on, and sit far from the screen.'
const cardShown = (data) => Boolean(data.episode?.card) && channelsToday() === 0
const dayOf = (v) => (typeof v === 'string' ? v : null)
const episodeOf = (saved) => ({ card: dayOf(saved?.card), caption: dayOf(saved?.caption) })
// Porygon's card and caption given their days, as Mom's news looks in on the room, so they show
// whether or not the room is open then, and never twice. A Porygon caught late in the evening
// gets its card on the first day after the TV is on, and the caption comes the first evening from
// the card's day on. Both given, a session reads them no more.
const LATE_HOUR = 21
let episodeGiven = false
async function tuneEpisode($, dex) {
  if (episodeGiven || !isCaught(dex.porygon)) return
  const saved = episodeOf(await $.store.get(PORYGON_TV_KEY))
  if (saved.card && saved.caption) {
    episodeGiven = true
    return
  }
  const day = dayKey(S.nowMs)
  const caughtLate = dayKey(dex.porygon.caught) === day && new Date(S.nowMs).getHours() >= LATE_HOUR
  const on = !asleepNow()
  const card = saved.card ?? (on && !caughtLate ? day : null)
  const caption = saved.caption ?? (on && card !== null && card <= day && skyOf(S.nowMs) === 'night' ? day : null)
  if (card !== saved.card || caption !== saved.caption) await $.store.set(PORYGON_TV_KEY, { card, caption })
}
// Mom's card binder and Kadabra's card, as binder.js has them due, sent as her news looks in;
// the card come, a session reads them no more
let cardCame = false
async function tendBinder($, dex) {
  if (cardCame || !isCaught(dex.kadabra)) return
  const saved = await $.store.get(KADABRA_BINDER_KEY)
  const binder = binderOf(saved)
  cardCame = Number.isFinite(binder.card)
  const due = binderDue(binder, true, S.nowMs)
  if (!due || !(await claimedAsRead($, KADABRA_BINDER_CLAIM_KEY, KADABRA_BINDER_KEY, saved))) return
  await $.store.set(KADABRA_BINDER_KEY, { ...binder, [due === 'card' ? 'card' : 'sent']: S.nowMs })
  if (due === 'redate') return
  if (due === 'binder') {
    toast($, t("📒 Mom sent you a card binder! It stands in your bookcase, a page for Abra's line."))
    await note($, 'event', t('Mom sent a card binder for your bookcase'))
  } else {
    toast($, t("📦 Mom sent a parcel: Kadabra's card! She found it after all these years."))
    await note($, 'event', t("Kadabra's card came from Mom, after all these years"))
  }
  panesChanged()
}

// An answered turn of the night counted toward Mom's sandwich, left on your desk at the night's
// NIGHT_TURNS-th, by your door while the sign hangs; each count by one session, so none writes over
// another's; by day the save goes unread for it, and once the night has nothing more to count,
// the rest of it too
let nightDone = null
export async function nightTurn($) {
  if (S.cozy || !isNight(S.nowMs) || nightDone === dayKey(S.nowMs)) return
  const saved = await $.store.get(MOM_SANDWICH_KEY)
  const turned = nightTurned(sandwichOf(saved), S.nowMs)
  if (!turned) {
    nightDone = dayKey(S.nowMs)
    return
  }
  const { record, leaves } = turned
  if (!(await claimedAsRead($, MOM_SANDWICH_CLAIM_KEY, MOM_SANDWICH_KEY, saved))) return
  await $.store.set(MOM_SANDWICH_KEY, record)
  if (!leaves) return
  nightDone = dayKey(S.nowMs)
  const quiet = (await $.store.get(ROOM_QUIET_KEY)) === true
  smallToast($, '🥪 ' + t(quiet ? 'Mom saw the sign, and left a sandwich and a note by your door.' : 'Mom left a sandwich and a note on your desk.'))
  panesChanged()
}
// From six on, a look at your room finds Mom's sandwich eaten, a little food for your mon, by one
// session, and one look at a time here: its words, or null with none eaten now
let eating = false
export async function eatSandwich($) {
  if (eating || S.cozy || isNight(S.nowMs)) return null
  eating = true
  try {
    const saved = await $.store.get(MOM_SANDWICH_KEY)
    const sandwich = sandwichOf(saved)
    if (!onDesk(sandwich) || !(await claimedAsRead($, MOM_SANDWICH_CLAIM_KEY, MOM_SANDWICH_KEY, saved))) return null
    await $.store.set(MOM_SANDWICH_KEY, { ...sandwich, eaten: S.nowMs })
    S.owed.push({ name: S.mon, food: SNACK_FOOD })
    panesChanged()
    return '🥪 ' + t("Mom's sandwich from the night: eaten, and {name} had a bite.", { name: nameOf(S.mon) })
  } finally {
    eating = false
  }
}

// Each frame while the tab is open on the desktop: Mom up or down the stairs, and the room drawn
// again, its picture's alone, once what it shows has changed; random() decides Mom's comings
export function stepRoomTab(random = Math.random) {
  if (!S.desktopOn || S.choosing || S.cozy || !S.openTabs.has(ROOM_PANE_ID) || S.tick % ROOM_FRAME_TICKS !== 0) return
  const data = S.roomHeld?.data
  if (!data) return
  S.roomStep += 1
  stepMom(random, data)
  if (frameUndrawn(S.roomDrawnAt, S.roomAskedAt)) return
  const scene = roomScene(data)
  const room = { ...roomPicture(scene), above: courierPicture(scene) }
  if (room.back === S.roomSent?.back && room.front === S.roomSent?.front && room.light === S.roomSent?.light && room.above === S.roomSent?.above) return
  S.roomSent = room
  S.roomFrames += 1
  S.roomAskedAt = S.tick
  tabChangedAlone(ROOM_PANE_ID)
}
const asleepNow = () => asleepAt(new Date(S.nowMs).getHours())
function stepMom(random, data) {
  // Do not disturb: Mom goes back down at once, her snack with her, uneaten
  if (data.quiet) {
    S.roomMom = null
    S.roomSnack = null
    return
  }
  if (S.roomMom && (S.roomStep >= S.roomMom.until || asleepNow())) S.roomMom = null
  // The snack eaten, its food comes as the next tick claims the day's
  if (S.roomSnack && S.roomStep >= S.roomSnack.until) {
    S.roomSnack = null
    S.roomSnackDue = true
  }
  if (S.roomMom || asleepNow() || random() >= 1 / MOM_EVERY) return
  const snack = data.snackDay !== dayKey(S.nowMs) && !S.roomSnack && !S.roomSnackDue
  S.roomMom = { until: S.roomStep + MOM_STAY, line: snack ? MOM_SNACK : MOM_SAYS[Math.floor(random() * MOM_SAYS.length)] }
  if (snack) S.roomSnack = { until: S.roomStep + SNACK_FRAMES }
}
// Mom's snack eaten, its food given once a day of all sessions, as a feed's comes
export async function eatRoomSnack($) {
  S.roomSnackDue = false
  const day = dayKey(S.nowMs)
  if (S.roomHeld?.data) S.roomHeld.data.snackDay = day
  const saved = await $.store.get(ROOM_SNACK_KEY)
  if (saved === day || !(await claimedAsRead($, ROOM_SNACK_CLAIM_KEY, ROOM_SNACK_KEY, saved))) return
  await setDrawn($, ROOM_SNACK_KEY, day)
  S.owed.push({ name: S.mon, food: SNACK_FOOD })
  smallToast($, '🍪 ' + t("{name} ate Mom's cookies.", { name: nameOf(S.mon) }))
}

// What a click on a thing in the room does: the wardrobe changes your look, you open your Trainer
// Card, Mom takes a call, once the Trainer level opens the card and the phone, a section saying
// when till then; the rest show their own section under the room, a thing at a time, its title
// what the pointer over it says
const THINGS = {
  wardrobe: { press: 'room-go:look-edit', title: '👕 Wardrobe: change your look' },
  trainer: { press: 'room-go:open-card', opens: 'card', title: '🪪 You: your Trainer Card' },
  mom: { press: 'room-go:call-mom', opens: 'phone', title: '📞 Mom: give her a call' },
  badges: { title: '🏅 Badges' },
  league: { title: '🏆 Hall of Fame' },
  tower: { title: '🗼 Battle Tower cup' },
  fossils: { title: '🦴 Fossils' },
  legends: { title: '💎 Legends' },
  photo: { title: '🖼️ A photo from a day in the past' },
  report: { title: '🗿 The Unown Report' },
  carving: { title: '🗿 A carving of Ho-Oh' },
  ornaments: { title: '🏺 Ornaments from the Ruins of Alph' },
  postcard: { title: '💌 A postcard from Hoenn' },
  plushes: { title: '🧸 Plushes' },
  posters: { title: '🖼️ Posters' },
  rug: { title: '🟠 Rug' },
  console: { title: '🎮 Console' },
  plant: { title: '🌿 Berry bush' },
  mon: { title: '🐾 {name}: a pet' },
  tv: { title: '📺 TV: another channel' },
  dexshelf: { title: '📚 Pokédex bookcase' },
  binder: { title: "📒 Mom's card binder" },
  herbarium: { title: '📗 Your herbarium' },
  sandwich: { title: "🥪 Mom's sandwich" },
  rest: { title: '💤 Your party, resting' },
  event: { title: '{event}' },
  pc: { title: '🖥️ Your week' },
  window: { title: '🪟 Window: the curtains' },
  bed: { title: '🛏️ Bed' },
  door: { title: '🚪 Door: do not disturb' },
  necklace: { title: '🐚 The shell necklace' },
  keyitems: { title: '🎒 From your journey' },
  egg: { title: '🥚 Your Egg' },
  guest: { title: '👋 A friend\'s partner' },
  present: { title: '🎁 From your friends' },
  perch: { title: "🪽 The couriers' perch" },
}
const eventWords = () => {
  const event = activeEvent(S.nowMs)
  return event ? event.icon + ' ' + t(event.name) : ''
}
const thingTitle = (thing) => t(thing === 'tv' && asleepNow() ? '📺 TV' : THINGS[thing].title, { name: nameOf(S.mon), event: eventWords() })
const pressOpen = (thing) => THINGS[thing].press && (!THINGS[thing].opens || isOpen(THINGS[thing].opens))
// The things of the room as spots for a click, shares of the picture, a thing's second box and on
// pressed as 'room-thing:<thing>#<n>', so the pointer's card stands over the box it is on
export function touchSpots(scene) {
  const boxes = {}
  return roomSpots(scene).map(({ thing, box }) => {
    boxes[thing] = (boxes[thing] ?? 0) + 1
    const press = pressOpen(thing) ? THINGS[thing].press : 'room-thing:' + thing + (boxes[thing] > 1 ? '#' + boxes[thing] : '')
    return boxSpot(press, box, ROOM_SIZE, [thingTitle(thing)])
  })
}

// Where your mon is: asleep on the bed, by Mom's snack, else a minute at a time on the rug, by the
// TV, the bookcase, or a bush in flower, as the minute picks
const MON_MINUTE = 30
function monSpot(data, asleep) {
  if (asleep) return 'bed'
  if (S.roomSnack) return 'snack'
  if (data.quiet) return 'rug'
  const spots = ['rug', 'rug', 'watch', 'shelf', ...(data.shows.plant && data.bush?.stage >= 3 ? ['bush'] : [])]
  return spots[hashBy(String(Math.floor(S.tick / ROOM_FRAME_TICKS / MON_MINUTE)), SEED) % spots.length]
}
// The party mons resting: those of your party not out for a subagent, nor on show
const restingNow = () => partyMons().filter((name) => name !== S.mon && !S.crew.some((member) => member.mon === name)).slice(0, 2).map((name) => ({ name, variant: variantOf(name) }))
// The things of your journey in the room, as the Bag has them, and the rod in hand always
const ITEM_KEYS = ['bicycle', 'ticket', 'safari', 'secretKey', 'scope', 'radar', 'oval']
const itemsNow = () => ['rod', ...ITEM_KEYS.filter(hasKey), ...(hasMasterBall() ? ['master'] : [])]
// Your herbarium complete, on the bookcase, as the room's data has it
const herbariumDone = (data) => Boolean(data.herbarium) && isComplete(data.herbarium)
// A friend's partner visiting the scene, as the room has it in; your team's own visits, and buddies' plays, stay out
const guestNow = () => Boolean(S.visitor?.name && !S.visitor.team && !S.visitor.buddy && SPRITES[S.visitor.mon])

// What the picture shows now: the hour, the weather, and the season, the decorations, the day's
// show and happening, you, your mon, your party resting, Mom, and her snack
export function roomScene(data) {
  const asleep = asleepNow()
  const mon = SPRITES[S.mon] ? { name: S.mon, variant: S.variant === 'shiny' ? 'shiny' : 'default', at: monSpot(data, asleep), asleep } : null
  return {
    books: data.books,
    binder: Number.isFinite(data.binder?.sent),
    herbarium: herbariumDone(data),
    sandwich: Boolean(data.sandwich && onDesk(data.sandwich)),
    bush: data.bush,
    tv: cardShown(data) ? PORYGON_CARD : (showNow(dayKey(S.nowMs))[1] ?? S.mon),
    event: activeEvent(S.nowMs)?.name ?? null,
    season: seasonOf(S.nowMs),
    snack: Boolean(S.roomSnack),
    resting: restingNow(),
    items: itemsNow(),
    rod: rodNow().name,
    egg: S.egg ? { ready: S.egg.steps >= S.egg.total } : null,
    present: data.held > 0,
    guest: !data.quiet && guestNow() ? { name: S.visitor.mon, variant: S.visitor.variant === 'shiny' ? 'shiny' : 'default' } : null,
    curtains: data.curtains,
    quiet: data.quiet,
    frame: Math.floor(S.tick / ROOM_FRAME_TICKS),
    asleep,
    sky: skyOf(S.nowMs),
    rain: isRaining(),
    decor: data.shows,
    trophies: data.trophies,
    trainer: S.look ? { look: S.look, at: asleep ? 'bed' : S.working ? 'desk' : 'tv' } : null,
    mon,
    mom: Boolean(S.roomMom),
    // The couriers' perch and mailbox once a Flying mon is in your Box, its flag up as one brought
    // something today, and the one flying, on its perch or off on an errand
    perch: data.couriers?.[0]?.register.length > 0,
    flag: deliveredToday(),
    courier: courierNow(),
  }
}

// What the tab shows, read from the save: the decorations as far as you've come, what the room
// shows of them, and today's TV
async function dexSaved($) {
  const saved = await $.store.get(DEX_KEY)
  return saved && typeof saved === 'object' ? saved : {}
}
// The decorations as far as the save has come
const roomDecorOf = (dex) => roomDecor({ dex, champion: isChampion(), bestRun: S.streak?.best ?? 0, trainerLevel: S.trainerLevel ?? 1, toured: S.tourCount, visited: [...S.toured].map((i) => ROUTES[i].name), garden: isOpen('garden'), towerBest: S.tower?.best ?? 0, truckPhoto: S.truck.found !== null })
export async function roomData($) {
  const now = await $.clock.now()
  const dex = await dexSaved($)
  const decor = roomDecorOf(dex)
  const favorite = (await $.store.get(FAVORITE_KEY)) ?? S.mon
  const setup = roomSetupOf(await $.store.get(ROOM_SETUP_KEY))
  const day = dayKey(now)
  // The week of work: the days kept, the one before today too while it waits for today's first turn
  // to be folded, and today's as it stands
  const tally = await $.store.get(DAY_KEY)
  const unfolded = typeof tally?.day === 'string' && tally.day < day ? workDaysKept(await $.store.get(WORK_DAYS_KEY), tally.day, tally) : await $.store.get(WORK_DAYS_KEY)
  const days = workDaysKept(unfolded, day, tallyFor(tally, now))
  const ornaments = ornamentsOf(await $.store.get(ALPH_ORNAMENTS_KEY))
  const episode = episodeOf(await $.store.get(PORYGON_TV_KEY))
  return {
    decor,
    setup,
    open: (await $.store.get(ROOM_SETUP_OPEN_KEY)) === true,
    curtains: (await $.store.get(ROOM_CURTAINS_KEY)) === true,
    quiet: (await $.store.get(ROOM_QUIET_KEY)) === true,
    tapped: (await $.store.get(ROOM_TAPPED_KEY)) === true,
    shows: roomShows(decor, { favorite, setup }),
    trophies: { ...labTrophies({ gyms: S.gyms, champion: isChampion(), dex, researched: S.researchedCount }), shells: shellsFound(), report: (S.unownPreview ?? S.unown).fullAt !== null, carving: wordsOf(await $.store.get(ALPH_WORDS_KEY))['ho-oh'] ?? null, ornaments: Object.keys(ornaments), postcard: !S.cozy && isWhole(S.unownPreview ?? S.unown) },
    ornaments,
    work: workLines(workWeeks(days, day), runOn(S.streak, day)),
    tv: showNow(day)[0],
    episode: { card: episode.card === day, caption: episode.caption === day && skyOf(now) === 'night' },
    dex,
    books: dexBooks(dex),
    binder: binderOf(await $.store.get(KADABRA_BINDER_KEY)),
    herbarium: herbariumOf((await $.store.get(GARDEN_WORK_KEY))?.herbarium),
    sandwich: sandwichOf(await $.store.get(MOM_SANDWICH_KEY)),
    caught: DEX.filter((key) => isCaught(dex[key])).length,
    bush: bushOf(await savedGarden($)),
    snackDay: await $.store.get(ROOM_SNACK_KEY),
    held: await boxesKept($),
    // The couriers, and the scouting a Sky courier may do today
    couriers: couriersOn() ? await courierRoles($) : [],
    scout: couriersOn() ? scoutView(dex) : null,
    // The trophy case's lines, read only for the League's and the Battle Tower's sections
    cased: S.roomDetail === 'league' || S.roomDetail === 'tower' ? trophyLines(await savedOf($, CASE_KEYS)) : [],
  }
}
export const CASE_KEYS = [LEAGUE_KEY, JOHTO_LEAGUE_KEY, TROPHIES_KEY, REMATCHES_KEY, TOWER_KEY, STORY_KEY]
// The Pokédex's bookcase: a book for every BOOK_KINDS kinds caught, in the Pokédex's order, each in
// the color of its last kind's first type
const BOOK_KINDS = 4
const dexBooks = (dex) => DEX.filter((key) => isCaught(dex[key])).filter((_, i) => (i + 1) % BOOK_KINDS === 0).map((key) => TYPE_COLORS[MON_TYPES[key][0]])
// The bush as the garden's furthest plot has grown, its berries in the color of a ripe one's
function bushOf(saved) {
  const plots = gardenOf(saved).plots
  const stage = Math.max(0, ...plots.map(stageOf))
  const ripe = plots.find((plot) => stageOf(plot) === 4)
  return { stage, berry: ripe ? GARDEN_BERRIES[ripe.berry].colors.B : null }
}

// Mom's news of what came to your room since she last told it, as roomdecor.js words it; Cozy mode,
// which sets the room aside, leaves it till Cozy ends. Of two sessions at once, one tells it.
export async function tellRoomNews($) {
  if (S.cozy) return
  const dex = await dexSaved($)
  await tuneEpisode($, dex)
  await tendBinder($, dex)
  const saved = await $.store.get(ROOM_TOLD_KEY)
  const told = Array.isArray(saved) ? saved : null
  const earned = roomDecorOf(dex).filter(isEarned).map((one) => one.key)
  if (told && earned.every((key) => told.includes(key))) return
  if (!(await claimedAsRead($, ROOM_TELL_CLAIM_KEY, ROOM_TOLD_KEY, saved))) return
  await $.store.set(ROOM_TOLD_KEY, [...new Set([...(told ?? []), ...earned])])
  for (const news of roomNewsFor(earned, told)) await oakTells($, news)
}
async function savedOf($, keys) {
  return Object.fromEntries(await Promise.all(keys.map(async (key) => [key, await $.store.get(key)])))
}

// Your room set up as you like it, part by part, among what you earned: the walls and the floor, the
// rug, the console, the posters on the wall, the plushes on the shelf, the bush, and the cup, each
// but the walls and the floor left to the room as Automatically, which puts what you earned. Saved under roomSetup, read again before each change.
export async function pressRoom($, key) {
  if (S.cozy) return replyToast($, cozyAside(ROOM_ASIDE).text)
  // A click on a thing of the room, its hint gone from then on
  if (key.startsWith('room-thing:') || key.startsWith('room-go:')) await roomTapped($)
  // A thing's section opened, or closed by a click on it again or its ✕
  if (key === 'room-thing-close' || key.startsWith('room-thing:')) {
    const thing = key.slice('room-thing:'.length).split('#')[0]
    // Your mon petted at each click, its section staying; the TV on another channel at each but
    // the first, which shows what's on
    if (thing === 'mon') await pressButton($, 'pet-' + S.mon)
    if (thing === 'tv' && S.roomDetail === 'tv' && !asleepNow()) {
      S.roomChannel = channelsToday() + 1
      S.roomChannelDay = dayKey(S.nowMs)
    }
    // The curtains drawn or opened, the sign hung or taken down, at each click, saved for every session
    if (thing === 'window') await setDrawn($, ROOM_CURTAINS_KEY, (await $.store.get(ROOM_CURTAINS_KEY)) !== true)
    if (thing === 'door') await setDrawn($, ROOM_QUIET_KEY, (await $.store.get(ROOM_QUIET_KEY)) !== true)
    const stays = ['mon', 'tv', 'window', 'door'].includes(thing)
    S.roomDetail = key === 'room-thing-close' || (S.roomDetail === thing && !stays) ? null : thing
    return tabChangedAlone(ROOM_PANE_ID)
  }
  // Mom's call as /pokemon call mom places it, shown under the pane's scene, else said in a toast,
  // as on the band, which /pokemon call mom leaves no call on, or with another call ringing; a call
  // on the line the pane shows left as it is. The pane is brought to the front for the call shown
  // there, or the one ringing at its foot. The wardrobe's and your Trainer Card's presses as their
  // own buttons have them.
  if (key === 'room-go:call-mom') {
    const onLine = () => Boolean(S.call && !S.call.ring && S.paneShown)
    const text = onLine() ? null : (await callCommand($, 'mom')).text
    if (S.call && S.paneShown) {
      await openPane($, true)
      $.ui.invalidate('ui.render')
    }
    return onLine() ? null : replyToast($, text)
  }
  if (key.startsWith('room-go:')) return pressButton($, key.slice('room-go:'.length))
  if (key === 'room-photo') return replyToast($, (await roomPhoto($)).text)
  if (key === 'room-setup-fold') {
    const opens = (await $.store.get(ROOM_SETUP_OPEN_KEY)) !== true
    if (opens) await openOnly($, roomFolds(), 'setup')
    await setDrawn($, ROOM_SETUP_OPEN_KEY, opens)
    return tabChangedAlone(ROOM_PANE_ID)
  }
  const [part, value] = key.slice('room-set:'.length).split(':')
  const data = await roomData($)
  const { [part]: _, ...rest } = data.setup
  const setup = value === 'auto' ? rest : { ...data.setup, [part]: chosenNow(data, part, value) }
  if (setup[part] === undefined && value !== 'auto') return replyToast($, part === 'posters' ? t('The wall holds {n} posters.', { n: POSTERS_SHOWN }) : t('The shelf holds {n} plushes.', { n: PLUSHES_SHOWN }))
  await setDrawn($, ROOM_SETUP_KEY, setup)
  tabChangedAlone(ROOM_PANE_ID)
}
async function roomTapped($) {
  if ((await $.store.get(ROOM_TAPPED_KEY)) === true) return
  await setDrawn($, ROOM_TAPPED_KEY, true)
  tabChangedAlone(ROOM_PANE_ID)
}
// What Cozy mode sets aside, as it says
export const ROOM_ASIDE = 'Your room and its decorations'
// A part's choice once a press changes it: one of a choice of one, or a poster or plush put up or
// taken down from what shows now, none past the wall's or the shelf's room
function chosenNow(data, part, value) {
  if (part === 'plant' || part === 'cup') return value === 'on'
  if (part !== 'posters' && part !== 'plushes') return value
  const now = data.shows[part]
  if (now.includes(value)) return now.filter((one) => one !== value)
  return now.length >= (part === 'plushes' ? PLUSHES_SHOWN : POSTERS_SHOWN) ? undefined : [...now, value]
}
// The same kept between the picture's frames, read again only once the tab is drawn for another
// reason: its draws counted, less those the frames made
export async function roomDataHeld($) {
  const key = S.paneVersion + ' ' + ((S.tabDraws.get(ROOM_PANE_ID) ?? 0) - S.roomFrames)
  if (S.roomHeld?.key === key) return S.roomHeld.data
  S.roomHeld = { key, data: await roomData($) }
  lookedAt($, S.roomHeld.data)
  return S.roomHeld.data
}
// The room drawn by day, as a tab on show is and one behind isn't, in a terminal too, with Mom's
// sandwich still on the desk: the look finds it eaten, the room drawn again without it
export function lookedAt($, data) {
  if (!isNight(S.nowMs) && onDesk(data.sandwich)) eatSandwich($).then((eaten) => eaten && smallToast($, eaten)).catch((err) => logOnce($, err))
}

// A decoration's line: its name, how to earn it, and how far along
const BAR = 10
const barOf = (one) => '█'.repeat(Math.round((one.have / one.need) * BAR)) + '░'.repeat(BAR - Math.round((one.have / one.need) * BAR))
const nextLine = (one) => barOf(one) + ' ' + one.words + ' · ' + one.how + (one.need > 1 ? ' (' + one.have + '/' + one.need + ')' : '')
const earnedLine = (data) => data.decor.filter(isEarned).map((one) => one.words).join(', ')
const titleOf = (data) => t('🧸 Decorations · {n} of {total}', { n: data.decor.filter(isEarned).length, total: data.decor.length })
const tvLine = (data) => asleepNow() ? t(TV_OFF) : [t(cardShown(data) ? PORYGON_CARD_WORDS : data.tv, { name: displayName(S.mon) }), ...(data.episode?.caption ? [t(PORYGON_CAPTION)] : [])].join(' ')

// The room set up as you like it: a part a row, its name and its choices, of what you have alone,
// Automatically first but for the walls and the floor, framed, folded away till opened
const RUG_NAMES = { plain: 'Plain rug', ball: 'Poké Ball rug', great: 'Great Ball rug', ultra: 'Ultra Ball rug' }
const CONSOLE_NAMES = { nes: 'NES', snes: 'SNES', n64: 'Nintendo 64' }
function setupSection(elements, data) {
  const { Box, Text } = elements
  const fold = buttonsClient(elements, 'room-setup-fold', [{ key: 'room-setup-fold', label: (data.open ? '▾ ' : '▸ ') + '🛠️ ' + t('Set up your room'), plain: true, bold: true }])
  const framed = { flexDirection: 'column', borderStyle: 'round', borderColor: FRAME_GREY, paddingX: 1 }
  if (!data.open) return [Box({ ...framed, children: [fold] })]
  const earned = (kind) => data.decor.filter((one) => one.kind === kind && isEarned(one))
  const row = (name, buttons) => Box({ flexDirection: 'column', children: [Text({ bold: true, children: [t(name)] }), buttonsClient(elements, 'room-set-' + name, buttons)] })
  const choice = (part, options) => radioButtons([{ key: 'room-set:' + part + ':auto', label: t('Automatically') }, ...options.map(([value, label]) => ({ key: 'room-set:' + part + ':' + value, label }))], 'room-set:' + part + ':' + (Object.hasOwn(data.setup, part) ? String(data.setup[part]) : 'auto'))
  const toggles = (part, options) => [
    { key: 'room-set:' + part + ':auto', label: (Object.hasOwn(data.setup, part) ? '○ ' : '● ') + t('Automatically'), ...(Object.hasOwn(data.setup, part) ? { dimColor: true } : { variant: 'primary' }) },
    ...options.map(([value, label]) => ({ key: 'room-set:' + part + ':' + value, label: (data.shows[part].includes(value) ? '✓ ' : '○ ') + label, ...(data.shows[part].includes(value) ? {} : { dimColor: true }) })),
  ]
  const looks = (kind) => radioButtons(roomLooks(data.decor, kind).map(([look, label]) => ({ key: 'room-set:' + kind + ':' + look, label })), 'room-set:' + kind + ':' + data.shows[kind])
  const onOff = (part) => choice(part, [['true', t('on')], ['false', t('off')]]).map((b) => ({ ...b, key: b.key.replace(':true', ':on').replace(':false', ':off') }))
  const rows = [
    row('Walls', looks('wall')),
    row('Floor', looks('floor')),
    row('Bedding', radioButtons(beddings(data.decor).map(([type, label]) => ({ key: 'room-set:bedding:' + type, label })), 'room-set:bedding:' + data.shows.bedding)),
    row('Rug', choice('rug', [['plain', t(RUG_NAMES.plain)], ...earned('rug').map((one) => [one.rug, one.words])])),
    ...(earned('console').length > 0 ? [row('Console', choice('console', [['none', t('No console')], ...earned('console').map((one) => [one.console, CONSOLE_NAMES[one.console]])]))] : []),
    ...(earned('poster').length > 0 ? [row('Posters', toggles('posters', earned('poster').map((one) => [one.poster, one.words])))] : []),
    ...(earned('plush').length > 0 ? [row('Shelf', toggles('plushes', earned('plush').map((one) => [one.mon, displayName(one.mon)])))] : []),
    ...(earned('plant').length > 0 ? [row('Berry bush', onOff('plant'))] : []),
    ...(earned('cup').length > 0 ? [row('Battle Tower cup', onOff('cup'))] : []),
  ]
  return [Box({ ...framed, gap: 1, children: [fold, Text({ dimColor: true, children: [t('What you set stays; left on Automatically, the room puts what you earned: the best rug and console, and the plush of your favorite first.')] }), ...rows] })]
}

// A thing of your journey, and where it came from
const itemLine = (key) => {
  if (key === 'rod') return itemName(rodNow().name) + (rodNow().when ? ', ' + t(rodNow().when) : '')
  if (key === 'master') return itemName(MASTER_BALL.name) + ', ' + t(MASTER_BALL.when)
  const item = KEY_ITEMS[key]
  const when = typeof item.when === 'function' ? item.when() : item.when
  return itemName(item.name) + (when ? ', ' + t(when) : '')
}
// A thing's section: its lines, the badges' with their pictures. The decorations' lines tell each
// of its kind, earned or how far along
const SKY_WORDS = { day: "It's day.", dawn: "It's dawn.", dusk: "It's dusk.", night: "It's night." }
const DECOR_KINDS = { plushes: 'plush', posters: 'poster', rug: 'rug', console: 'console', tower: 'cup' }
const NEAREST_SHEETS = 2
const BUSH_WORDS = ['It grows as your garden does: plant a berry there.', 'A sprout, as in your garden.', 'A bush, as in your garden.', 'In flower, as in your garden.', 'Ripe berries, as in your garden: pick them there.']
const decorLines = (data, kind) => data.decor.filter((one) => one.kind === kind).map((one) => (isEarned(one) ? '✓ ' + one.words + ' · ' + one.how : nextLine(one)))
const casedLines = (data, ids) => data.cased.filter((line) => ids.includes(line.id)).map((line) => line.words)
// A region's badges in the case, each with when it was won and by whom
const badgeLines = (gyms, beaten) =>
  gyms.map((gym) => {
    const won = beaten[gym.key]
    const when = Number.isFinite(won?.at) ? ' · ' + fullDate(new Date(won.at)) : ''
    const with_ = won?.mon ? ' · ' + displayName(won.mon) : ''
    return (won ? '🏅 ' : '· ') + t('{badge} Badge', { badge: gym.badge }) + ' · ' + t('Leader {leader}', { leader: gym.leader }) + when + with_
  })
// The mailbox's flag up as a courier brought something today
const deliveredToday = () => S.courierWork?.day?.delivered === true && S.courierWork.day.key === dayKey(S.nowMs)
// The necklace's section: how many of the islands' shells it has, over their pictures, and where each
// is from, an island not reached unnamed
const shellLines = (found) =>
  found.length === 0 ? [] : [t('{n} of {total} shells, one from each of the Orange Islands.', { n: found.length, total: ORANGE_ISLANDS.length }), ...ORANGE_ISLANDS.map(({ name }) => (found.includes(name) ? '🐚 ' + name : '· ???'))]
// The shells in a row, those not found in grey, as the badges are
const SHELL_PX = 24
const shellRow = ({ Box, Svg }, found) =>
  Box({ flexDirection: 'row', gap: 1, flexWrap: 'wrap', children: ORANGE_ISLANDS.map(({ name }) => Svg({ source: stampsSvg([shellStamp(name, found.includes(name), 0, 0)], SHELL_SIZE, SHELL_SIZE), alt: found.includes(name) ? name : '???', width: SHELL_PX, height: SHELL_PX })) })
// The perch's section: who flies from it, what the couriers do, and the mailbox's flag
function perchLines(data) {
  if (!data.couriers?.some((view) => view.register.length > 0)) return []
  return [
    courierNow() ? t('{name} flies your errands from here.', { name: nameOf(courierNow()) }) : S.courierResting ? t('Your couriers are resting.') : t('No courier flies now.'),
    t(COURIER_BOARD.roles.flying.does),
    deliveredToday() ? t('The mailbox flag is up: something came today.') : t('The mailbox flag goes up when something comes.'),
    t('Who flies, and their register, are in the Couriers frame under your room.'),
  ]
}
export function detailLines(data, thing) {
  // Shut till its level, its section gone once it opens
  if (THINGS[thing].opens) return isOpen(THINGS[thing].opens) ? [] : [shutReply(THINGS[thing].opens).text]
  if (thing === 'badges') return [...badgeLines(GYMS, S.gyms), ...(departed() ? badgeLines(JOHTO_GYMS, S.johtoGyms) : [])]
  if (thing === 'league') return casedLines(data, ['trophy:fame', 'trophy:league', 'trophy:johtofame', 'trophy:johtoleague'])
  if (thing === 'tower') return [...casedLines(data, ['trophy:tower']), ...decorLines(data, 'cup')]
  if (thing === 'fossils') return FOSSIL_KINDS.map((key) => (isCaught(data.dex[key]) ? '✓ ' + displayName(key) : '· ???'))
  if (thing === 'legends') return legendLines(data.dex).map((line) => line.words)
  if (thing === 'photo') return [t('Your first week, {date}, as Celebi took you back to it.', { date: fullDate(new Date(S.journeyStart)) }), t('Days gone back to with Celebi: {n}', { n: S.celebi.visits.length })]
  if (thing === 'carving') return [t('From the wall of the Ho-Oh chamber at the Ruins of Alph, read on {date}.', { date: fullDate(new Date(data.trophies.carving)) })]
  if (thing === 'ornaments') return [...ORNAMENTS.filter((key) => data.ornaments[key]).map((key) => t('{ornament}: dug up on {date}', { ornament: t(ORNAMENT_NAMES[key]), date: fullDate(new Date(data.ornaments[key])) })), t('Found at the dig of the Ruins of Alph: {n} of {all}.', { n: Object.keys(data.ornaments).length, all: ORNAMENTS.length })]
  if (thing === 'necklace') return shellLines(data.trophies.shells)
  if (thing === 'report') return [t('Every one of the 26 Unown letters, caught at the Ruins of Alph.'), t('Full since {date}', { date: fullDate(new Date((S.unownPreview ?? S.unown).fullAt)) }), ...(isWhole(S.unownPreview ?? S.unown) ? [t('! and ? too: all 28 in it.')] : [])]
  if (thing === 'postcard') return [t('From Professor Birch of Hoenn, far to the south: the sea, the sun, and an island.'), t('He sent it as the relief in the inner chamber of the Ruins of Alph came to light.')]
  if (thing === 'rug') return [...decorLines(data, 'rug'), t('Days of work in a row: {run} now, {best} at best', { run: S.streak?.run ?? 0, best: S.streak?.best ?? 0 })]
  if (thing === 'console') return [...decorLines(data, 'console'), t('Your Trainer level: {n}', { n: S.trainerLevel ?? 1 })]
  if (thing === 'plant') return [...decorLines(data, 'plant'), t(BUSH_WORDS[data.bush.stage])]
  if (DECOR_KINDS[thing]) return decorLines(data, DECOR_KINDS[thing])
  if (thing === 'mon') {
    const condition = conditionOf(S.mon)
    const needs = S.needsOn ? [t('Food') + ' ' + iconsFor('food'), t('Happiness') + ' ' + iconsFor('happiness')] : []
    return [nameOf(S.mon) + ' ' + levelLine() + (condition ? ' · ' + condition : ''), ...needs]
  }
  if (thing === 'tv') return asleepNow() ? [tvLine(data)] : [tvLine(data), t('A click on the TV turns to another channel.')]
  if (thing === 'binder') return [t("Abra's line, a pocket for each:"), ...binderPage(data.binder, data.dex)]
  // Under its title, the cards alone
  if (thing === 'herbarium') return herbariumLines(data.herbarium).slice(1)
  if (thing === 'sandwich') return onDesk(data.sandwich) ? [t(MOM_NOTE)] : []
  if (thing === 'dexshelf') {
    const binder = Number.isFinite(data.binder?.sent)
    const herbarium = herbariumDone(data)
    const room = bookRoom([binder, herbarium].filter(Boolean).length)
    const next = (Math.floor(data.caught / BOOK_KINDS) + 1) * BOOK_KINDS
    const full = next > DEX.length || next / BOOK_KINDS > room
    // Books past the room the volumes leave, the shelf full without them
    const crowded = Math.min(Math.floor(data.caught / BOOK_KINDS), bookRoom(0)) > room
    return [
      t('Your Pokédex: {n} of {total} kinds caught.', { n: data.caught, total: DEX.length }),
      full ? t('Your bookcase is full: no more books to come.') : t('A new book every {n} kinds caught: the next at {next}.', { n: BOOK_KINDS, next }),
      ...(crowded ? [t(binder && herbarium ? "Mom's binder and your herbarium stand where some of your books did." : binder ? "Mom's binder stands where some of your books did." : 'Your herbarium stands where some of your books did.')] : []),
    ]
  }
  if (thing === 'rest') return restingNow().length > 0 ? [t('Resting: {names}.', { names: andList(restingNow().map((one) => nameOf(one.name))) }), t('They come out to work beside yours as Claude starts a subagent.')] : []
  if (thing === 'perch') return perchLines(data)
  if (thing === 'event') return [eventWords(), ...(activeEvent(S.nowMs)?.about ? [t(activeEvent(S.nowMs).about)] : [])]
  if (thing === 'pc') return data.work
  if (thing === 'door') return [t(data.quiet ? 'Do not disturb: Mom and visitors stay away, and your mon stays on the rug. A click takes the sign down.' : 'A click hangs a sign: do not disturb. Mom and visitors stay away, and your mon stays on the rug.')]
  if (thing === 'keyitems') return itemsNow().map((key) => '· ' + itemLine(key))
  if (thing === 'egg') return S.egg ? [S.egg.steps >= S.egg.total ? t('Ready to hatch!') : t('{n}% of the way to hatching.', { n: Math.floor((100 * S.egg.steps) / S.egg.total) })] : []
  if (thing === 'present') return data.held > 0 ? [t(data.held === 1 ? "A Mystery box a friend sent you. Mom keeps it safe till Trainer Lv. {level}, when your Bag comes to hold what's inside." : "{n} Mystery boxes your friends sent you. Mom keeps them safe till Trainer Lv. {level}, when your Bag comes to hold what's inside.", { n: data.held, level: opensAt('bag') })] : []
  if (thing === 'guest') return guestNow() ? [t("{friend}'s {mon} came to say hi!", { friend: S.visitor.name, mon: displayName(S.visitor.mon) })] : []
  if (thing === 'window') return [t(data.curtains ? 'The curtains are drawn. A click opens them.' : 'A click draws the curtains.'), t(SKY_WORDS[skyOf(S.nowMs)]), ...(isRaining() ? [t('Rain: several tool calls failed close together.')] : []), ...(isHot() ? [t('A heat wave: test run after test run passed.')] : [])]
  const sheets = data.decor.filter((one) => one.kind === 'bedding')
  const earned = sheets.filter(isEarned)
  return [
    t('From {from}:00 till {to}:00 you sleep here, {name} beside you.', { from: SLEEP_HOURS[0], to: SLEEP_HOURS[1], name: nameOf(S.mon) }),
    // The sheets earned in one line, their kind said once
    ...(earned.length > 0 ? ['✓ ' + t('Bedding: {types}', { types: andList(earned.map((one) => typeName(one.type, 'of'))) })] : []),
    ...nextDecor(sheets, NEAREST_SHEETS).map(nextLine),
  ]
}
function detailSection(elements, data) {
  const { Box, Text } = elements
  const thing = S.roomDetail
  if (!THINGS[thing]) return []
  const title = Box({ flexDirection: 'row', gap: 1, children: [Text({ bold: true, children: [thingTitle(thing)] }), buttonsClient(elements, 'room-thing-close', [{ key: 'room-thing-close', label: '✕', plain: true }])] })
  const pictures = thing === 'necklace' ? [shellRow(elements, data.trophies.shells)] : thing === 'badges' ? [badgeRow(elements, S.gyms), ...(departed() ? [badgeRow(elements, S.johtoGyms, JOHTO_GYMS)] : [])] : []
  // A thing gone meanwhile, as the Egg hatched or a guest left, has its section closed with it
  const lines = detailLines(data, thing)
  if (lines.length === 0) {
    S.roomDetail = null
    return []
  }
  return [Box({ flexDirection: 'column', children: [title, ...pictures, ...lines.map((line) => Text({ children: [line] }))] })]
}

// The tab in a terminal: the decorations earned and nearest, the boxes Mom keeps, the TV, and your week
export function roomText(data) {
  const earned = earnedLine(data)
  return [
    '🏠 ' + t('Your room'),
    titleOf(data),
    earned || t('None yet: they come as you play.'),
    ...nextDecor(data.decor, NEXT_SHOWN).map(nextLine),
    ...(data.held > 0 ? ['🎁 ' + keptWords(data.held)] : []),
    '📺 ' + tvLine(data),
    ...(Number.isFinite(data.binder?.sent) ? ['📒 ' + t("Mom's card binder") + ': ' + binderPage(data.binder, data.dex).join(' ')] : []),
    ...(herbariumDone(data) ? herbariumLines(data.herbarium) : []),
    ...(data.trophies.shells?.length > 0 ? ['🐚 ' + t('Your shell necklace: {places}.', { places: data.trophies.shells.join(', ') })] : []),
    ...(data.sandwich && onDesk(data.sandwich) ? ['🥪 ' + t("On your desk, Mom's sandwich and her note:") + ' ' + t(MOM_NOTE)] : []),
    ...data.couriers.flatMap((view) => ['', ...roleWords(COURIER_BOARD, view)]),
    ...(data.scout && scoutLine(data.scout) ? [scoutLine(data.scout)] : []),
    ...(data.couriers.length > 0 && data.work.length > 0 ? [''] : []),
    ...data.work,
  ].join('\n')
}

// A photo of the room as it is now, its light too, saved and opened as the Ranch's is
export function roomPhoto($) {
  const room = S.roomSent
  if (!room) return Promise.resolve({ text: t('Open your room first.') })
  return savePhoto($, [layeredShot(room.back, room.front, room.light, room.above)], ['🏠 ' + t('Your room')])
}
// Till the first click on a thing of the room, a word that they take clicks
const tapHint = ({ Text }, data) => (data.tapped || clientsDown() ? [] : [Text({ dimColor: true, children: [t('👆 Click what is in your room for a closer look.')] })])

// The tab on the desktop, columns wide and at least rows tall, so its 📷 stands at the bottom: the
// room, its things to click, Mom's word while she's at the door, the section of the thing clicked,
// the decorations, and setting it up
export function roomScreen(elements, data, columns, rows = 0) {
  const { Box, Text } = elements
  const scene = roomScene(data)
  const room = { ...roomPicture(scene), above: courierPicture(scene) }
  S.roomSent = room
  const said = S.roomMom ? '💬 ' + t('Mom') + ': ' + t(S.roomMom.line, { name: displayName(S.mon) }) : null
  const earned = earnedLine(data)
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    minHeight: rows,
    children: [
      Box({ flexDirection: 'column', children: [roomLayers(elements, room, { alt: t('Your room'), columns, size: ROOM_SIZE, touch: { key: 'room-spots', spots: touchSpots(scene) } }), ...(said ? [Text({ dimColor: true, children: [said] })] : []), ...tapHint(elements, data)] }),
      ...detailSection(elements, data),
      Box({
        flexDirection: 'column',
        children: [
          sectionBreak(elements, titleOf(data).toUpperCase(), columns),
          // The room shows those earned; only none yet is said
          ...(earned ? [] : [Text({ dimColor: true, children: [t('None yet: they come as you play.')] })]),
          ...(nextDecor(data.decor, NEXT_SHOWN).length > 0 ? [Text({ bold: true, children: [t('Next to earn')] }), ...nextDecor(data.decor, NEXT_SHOWN).map((one) => Text({ children: [nextLine(one)] }))] : []),
        ],
      }),
      ...courierSection(elements, data),
      ...setupSection(elements, data),
      Box({ flexGrow: 1, flexDirection: 'column', justifyContent: 'flex-end', children: [photoCorner(elements, { key: 'room-photo', hover: ROOM_TIP + 'photo', words: S.roomTip === 'photo' ? t('Photo of your room') : null })] }),
    ],
  })
}

// The couriers in your room, their register, and under it, framed with its title, a Sky courier sent
// to find a mon of today's place, each mon a framed button
function courierSection(elements, data) {
  return data.couriers.map((view) => roleSection(elements, COURIER_BOARD, view, { open: Boolean(S.couriersRegisterOpen[view.role]), sort: S.couriersRegisterSort[view.role] ?? 'dex', more: scoutFrame(elements, data.scout) }))
}
function scoutFrame(elements, scout) {
  const { Box, Text } = elements
  const line = scout && scoutLine(scout)
  if (!line) return []
  const mons = scout.mons.map((key) => ({ key: SCOUT_PRESS + key, label: displayName(key), frame: FRAME_GREY }))
  return [
    Text({ bold: true, children: [t('Scouting for a mon')] }),
    Box({ flexDirection: 'column', borderStyle: 'round', borderColor: FRAME_GREY, paddingX: 1, children: [Text({ children: [line] }), ...(mons.length > 0 ? [buttonsClient(elements, 'room-courier-scout', mons)] : [])] }),
  ]
}
// The one flying over the room, on its perch and off on an errand, its loop begun where the clock has
// it, the same picture kept while the same one flies, so it never starts its loop over
function courierPicture(scene) {
  if (!scene.courier) return null
  if (S.courierDrawn?.name !== scene.courier) S.courierDrawn = { name: scene.courier, svg: courierSvg(scene.courier, S.nowMs / 1000) }
  return S.courierDrawn.svg
}

// The room's 📷 in the tab's bottom corner as the Ranch's is, its words over it while the pointer is
export const ROOM_TIP = 'room-tip:'
export function pointAtRoomTip(name, over) {
  const tip = tipAfter(S.roomTip, name, over)
  if (tip === S.roomTip) return
  S.roomTip = tip
  // Counted as a frame is, so the room's data isn't read again for it
  S.roomFrames += 1
  tabChangedAlone(ROOM_PANE_ID)
}
