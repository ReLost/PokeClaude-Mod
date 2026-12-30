// The guidance a new trainer gets after the welcome: Professor Oak under the scene telling what
// each Trainer level opened, and what was won along the way, a button there taking you to its
// tab, his news told one at a time; a line atop each tab the
// first time it opens, in a save the welcome started; and the next level's unlocks in the
// Today line, till the Trainer Card's Journey tells them. Cozy mode hears only of what it has.

import { S } from '../state.js'
import { TICK_MS } from '../constants.js'
import { focusOn } from '../focus.js'
import { isOpen, levelWords, opensInMode, TRAINER_LEVELS, levelUnlocks } from '../trainerlevel.js'
import { holdPane, markOpened, panesChanged } from './panes.js'
import { BOX_OPENED, DEX_OPENED, FED_BY_HAND, markSeen, PETTED_BY_HAND } from './tips.js'
import { tabOption } from './newoptions.js'
import { KEY_ITEMS } from '../keyitems.js'
import { gymsIn, leaderByKey, regionOf, tmItem, wonIn } from '../gyms.js'
import { andList, displayName } from '../names.js'
import { nameOf } from '../records.js'
import { keyNews, keyNewsOf, the as theKeyItem } from './keynews.js'
import { withArticle } from './bag.js'
import { loreOf } from './lore.js'
import { LEGEND_AHEAD, legendAheadOf } from './legendnews.js'
import { UPDATE_FAILED, UPDATE_NEWS, UPDATED_NEWS, updatedNewsOf, updateFailedNewsOf, updateNewsOf } from './updates.js'
import { AWAY_NEWS } from './awayback.js'
import { AWAY_CAUGHT_NEWS, awayCaughtNewsOf } from './awaycatch.js'
import { LEVEL_YEAR_NEWS } from './anniversary.js'
import { RATED_AT, reportNewsOf, sampleReports } from './oakreports.js'
import { MIXUP, MIXUP_SORRY, mixupNewsOf } from './mixups.js'
import { QUIZ, QUIZ_ANSWER, quizNewsOf } from './quiz.js'
import { TYPE_QUIZ, typeQuizNewsOf } from './typequiz.js'
import { LORE_QUIZ, loreQuizNewsOf } from './lorequiz.js'
import { DAWN_NEWS, dawnNewsOf } from '../dawn.js'
import { elmNewsOf, johtoWaitsNewsOf } from './departing.js'
import { islandNewsOf, ORANGE_HOME_NEWS, ORANGE_NEWS, orangeHomeNewsOf, orangeNewsOf } from './orangenews.js'
import { ELM_NEWS, JOHTO_WAITS_NEWS } from '../johto.js'
import { logOnce } from './errors.js'
import { ROOM_NEWS, roomNewsOf } from '../roomdecor.js'
import { HELD_NEWS, heldNewsOf } from './gifting.js'
import { note } from './journaling.js'
import { toast } from './toasts.js'
import { bySurface, inTerminal, termWords, wordsFor } from '../surface.js'
import { itemName, t } from '../i18n.js'
import { busyTabRows, buttonsClient, FRAME_GREY, FRAME_ROWS, withBusyLine } from '../clients.js'
import { BAG_PANE_ID, BOX_PANE_ID, CARD_PANE_ID, DEX_PANE_ID, DIARY_PANE_ID, FRIENDS_PANE_ID, GARDEN_PANE_ID, GYMS_PANE_ID, JOURNAL_PANE_ID, LAB_PANE_ID, MAP_PANE_ID, PARTY_PANE_ID, RANCH_PANE_ID, ROOM_PANE_ID, RUMOURS_PANE_ID, SETTINGS_PANE_ID } from './paneids.js'
import { OAK_NEWS_KEY, OAK_NOTES_KEY } from '../storekeys.js'

// The Lab's work as it came to a save past Lv. 4, the specimen and the incubator as its level opens them
const labWorkWords = () =>
  isOpen('incubator')
    ? 'Something new in my Lab: an assignment a day, what to catch next, and your trophies on show. My study of your week waits on the PC in your room. Now and then I will borrow a mon for a day of study, and my incubator warms an Egg beside the one you carry.'
    : isOpen('specimen')
      ? 'Something new in my Lab: an assignment a day, what to catch next, and your trophies on show. My study of your week waits on the PC in your room. And now and then I will borrow a mon for a day of study.'
      : 'Something new in my Lab: an assignment a day, what to catch next, and your trophies on show. My study of your week waits on the PC in your room.'
// What Professor Oak says as each Trainer level opens, the tab his button opens, and whether
// Cozy mode has what the level opens; term says it in a terminal's session, where it names the
// command in place of the tab
const OAK = {
  2: { cozy: true, show: { key: 'open-dex', label: '📕 Open the Pokédex' }, says: 'Your Box and Pokédex are open! The Box keeps every mon you raise, and the Pokédex counts each kind you have seen and caught.' },
  3: { show: { key: 'open-card', label: '🪪 Open the Trainer Card' }, says: 'Your Trainer Card is ready, with Friends and the Gyms! The Card shows your records, your next goals, and the Card partner you pick, and a gym opens once a mon of yours is strong enough.' },
  // Level 4's Eggs, and the Lab with them in one word, as the levels before fill Oak's queue
  4: {
    show: { key: 'open-lab', label: '🧪 Open the Lab' },
    says: "Eggs! Carry one as you work, and it hatches into a mon you haven't caught yet. And my Lab is open to you: an assignment a day, what to catch next, my tip of the day, my rating of your Pokédex, the research desk, your trophies, the shelf of my quiz mons, and my notes. My study of your week waits on the PC in your room.",
    term: "Eggs! Carry one as you work, and it hatches into a mon you haven't caught yet. And my Lab is open to you: /pokemon lab gives an assignment a day, what to catch next, my tip of the day, my rating of your Pokédex, and the research desk. My study of your week is in /pokemon room.",
  },
  5: { show: { key: 'open-bag', label: '🎒 Open the Bag' }, says: 'Your Bag is open! Items come from catches, Bugs, and presents, and key items come as you go.' },
  6: { show: { key: 'open-garden', label: '🌱 Open the Garden' }, says: 'A Garden for you! Plant berries, your work waters them, and a ripe berry fills twice as much. And now and then I will borrow a mon of your Box for a day of study, sending it back with a gift.', term: 'A Garden for you! Your work waters its berries, auto garden plants and picks them, and a ripe berry fills twice as much; /pokemon garden shows it. And now and then I will borrow a mon of your Box for a day of study, sending it back with a gift.' },
  7: { show: { key: 'open-journal', label: '📓 Open the Journal' }, says: 'Your Journal is open! It has written down your days with your mons from the start, and sums each one up.' },
  8: {
    cozy: true,
    show: () => (S.cozy ? { key: 'open-box', label: '📦 Open the Box' } : { key: 'open-party', label: '👥 Open the Party' }),
    says: () => (S.cozy ? 'Buddies! A mon of Lv. 30 or more can walk beside yours and play with it. Buddy, on its card in the Box, picks one.' : 'Buddies! A mon of Lv. 30 or more can walk beside yours, play with it, and help it in battle. The Party tab picks them. And my incubator is yours: an Egg beside the one you carry, warmed as you work.'),
    term: () => (S.cozy ? 'Buddies! A mon of Lv. 30 or more can walk beside yours in the Pokémon pane, which /pokemon pane opens, and play with it. /pokemon buddy <mon> picks one.' : 'Buddies! A mon of Lv. 30 or more can walk beside yours in the Pokémon pane, which /pokemon pane opens, play with it, and help it in battle. /pokemon buddy <mon> picks one. And my incubator is yours: an Egg beside the one you carry, warmed as you work.'),
  },
  9: { show: { key: 'today-open', label: "📋 Show today's quests" }, says: "Daily quests! Three small goals a day, in the Today strip's ▾.", term: 'Daily quests! Three small goals a day, in /pokemon today and /pokemon quests.' },
  10: {
    show: { key: 'open-gyms:gyms-rematches', label: '🏟 Open the Gyms' },
    says: "Challenge is yours now! The leaders you beat take rematches, once a day each, and the Battle Tower waits for a streak: both in the Gyms tab. And Nuzlocke waits in Settings, where a mon that faints is lost for good.",
    term: 'Challenge is yours now! /pokemon rematch takes on a leader you beat again, once a day each, /pokemon tower starts a Battle Tower streak, and /pokemon nuzlocke turns on Nuzlocke, where a mon that faints is lost for good.',
  },
  // The Lab's work, told once to a save past Lv. 4 as it came, what of it its level has
  labWork: {
    show: { key: 'open-lab', label: '🧪 Open the Lab' },
    says: () => labWorkWords(),
  },
  // The Lab and the phone, told once to a save past their level before they came
  lab: {
    show: { key: 'open-lab', label: '🧪 Open the Lab' },
    says: 'Something new for a trainer at your level: my Lab is open to you! My tip of the day, my rating of your Pokédex, the research desk, the shelf of my quiz mons, and my notes.',
    term: 'Something new for a trainer at your level: my Lab is open to you! /pokemon lab gives my tip of the day, my rating of your Pokédex, and the research desk.',
  },
  phone: {
    cozy: true,
    show: { key: 'phone', label: '📞 Open the phone' },
    says: () => (S.cozy ? 'Something new for a trainer at your level: a phone! The 📞 button calls me or your mom.' : 'Something new for a trainer at your level: a phone! The 📞 button calls me or your mom, and the people you meet on your journey give you their numbers too.'),
    term: () => (S.cozy ? 'Something new for a trainer at your level: a phone! /pokemon call oak or mom calls me or your mom.' : 'Something new for a trainer at your level: a phone! /pokemon call oak or mom calls me or your mom, and the people you meet on your journey give you their numbers too.'),
  },
  // The rematches and the Battle Tower, told once to a save at Lv. 10 before they came
  challenges: {
    show: { key: 'open-gyms:gyms-rematches', label: '🏟 Open the Gyms' },
    says: 'Something new for a trainer at your level! The leaders you beat now take rematches, once a day each, and the Battle Tower waits for a streak: both in the Gyms tab.',
    term: 'Something new for a trainer at your level! /pokemon rematch takes on a leader you beat again, once a day each, and /pokemon tower starts a Battle Tower streak.',
  },
  travel: {
    show: { key: 'open-map', label: '🗺 Open the map' },
    says: "Fast Travel is open! Once a day you can fly to any place you've worked a day at, for its wild Pokémon and whoever waits there.",
    term: "Fast Travel is open! Once a day /pokemon travel flies you to any place you've worked a day at, for its wild Pokémon and whoever waits there; /pokemon map lists them.",
  },
  // For a save past Lv. 5 when the Bag moved there from Lv. 7, and the Journal from Lv. 5 to 7
  moved: { show: { key: 'open-bag', label: '🎒 Open the Bag' }, says: 'Your Bag opens at Trainer Lv. 5 now, and it is yours! The Journal now opens at Lv. 7. It still writes your days down meanwhile, all there for you once it opens.' },
}

// What was won along the way, as Oak tells it: a story beat's reward, like "story:tower", a
// gym's badge, like "badge:brock", and the first Hall of Fame. None of it comes in Cozy mode.
const BAG_BUTTON = { key: 'open-bag', label: '🎒 Open the Bag' }
// A mon alone the one who gives it tells under the scene. A key item someone else gives is
// named apart, with its giver.
function storyNewsOf(key) {
  const reward = S.storyBeats.find((beat) => beat.key === key)?.reward
  if (!reward?.items && !reward?.key) return null
  const apart = reward.key && reward.key.from !== reward.from
  const gifts = [
    ...(reward.mon ? [t('{into} at Lv. {level}', { into: displayName(reward.mon), level: reward.level })] : []),
    ...(reward.items ?? []).map((item) => t('{an}', { an: withArticle(item), item: itemName(item) })),
    ...(reward.key && !apart ? [theKeyItem(reward.key.name)] : []),
  ]
  const bagged = (reward.items?.length ?? 0) + (reward.key ? 1 : 0)
  const says =
    t('A reward from {from}: {gifts}!', { from: reward.from, gifts: andList(gifts) }) +
    (apart ? t(' And from {from}, the {item}!', { from: reward.key.from, item: itemName(reward.key.name) }) : '') +
    t(bagged > 1 ? bySurface(' The Bag tells what each does.', ' /pokemon bag tells what each does.') : bySurface(' The Bag tells what it does.', ' /pokemon bag tells what it does.'))
  return { show: isOpen('bag') ? BAG_BUTTON : null, says }
}
// A badge's news names its gym and the badges of its region won with it, like "badge:koga:5"
export const badgeNews = (gym) => 'badge:' + gym.key + ':' + Object.keys(wonIn(regionOf(gym))).length
function badgeNewsOf(key, count) {
  const gym = leaderByKey(key)
  const region = gym && regionOf(gym)
  if (!gym || !gymsIn(region).includes(gym)) return null
  const all = Number(count) === gymsIn(region).length
  const allWords = region === 'johto' ? " All eight of Johto's badges: its Elite Four wait for you at the Indigo Plateau." : ' All eight badges: the Indigo Plateau waits for you.'
  return {
    show: { key: 'open-gyms', label: '🏟 Open the Gyms' },
    says:
      t(wonIn(region)[key]?.tm === false ? 'The {badge} Badge is yours, and its {tm} waits for your Bag to open!' : 'The {badge} Badge is yours, and with it {tm}!', { badge: gym.badge, tm: tmItem(gym) }) +
      t(all ? allWords : ' The next gym opens once a mon of yours is strong enough and its way is open.'),
  }
}
const FAME = { story: true, show: { key: 'open-card', label: '🪪 Open the Trainer Card' }, says: 'You are the Champion! Your team entered the Hall of Fame, a laurel crowns your Trainer emblem, and a Master Ball is yours.' }
const JOHTO_FAME = { story: true, show: { key: 'open-gyms:gyms-silver', label: '🏟 Open the Gyms' }, says: "You are Johto's Champion! Your team entered its Hall of Fame. Mt. Silver now lies on your route, and someone waits at its top." }
const milestoneOf = (news) => {
  const [kind, key, count] = news.split(':')
  return news === 'fame' ? resolved(FAME) : news === 'johtofame' ? resolved(JOHTO_FAME) : kind === 'story' ? storyNewsOf(key) : kind === 'badge' ? badgeNewsOf(key, count) : null
}

// A level that opens more than one tab told a word for each, like "unlock:box", each with its
// own button, so none of them goes unseen
const UNLOCK_NEWS = 'unlock:'
const UNLOCKS = {
  box: {
    cozy: true,
    show: { key: 'open-box', label: '📦 Open the Box' },
    // Cozy mode, which sets trades aside, hears of none
    says: () =>
      S.cozy
        ? 'Trainer Lv. 2! Your Box is open: it keeps every mon you raise, and a click on one shows it.'
        : 'Trainer Lv. 2! Your Box is open: it keeps every mon you raise, and a click on one shows it, or trades it to a friend as a code.',
    term: () =>
      S.cozy
        ? 'Trainer Lv. 2! Your Box is open: /pokemon box lists every mon you raise, and /pokemon <mon> shows one.'
        : 'Trainer Lv. 2! Your Box is open: /pokemon box lists every mon you raise, /pokemon <mon> shows one, and /pokemon trade <mon> trades one to a friend as a code.',
  },
  dex: {
    cozy: true,
    show: { key: 'open-dex', label: '📕 Open the Pokédex' },
    says: 'And your Pokédex is open: it counts each kind you have seen and caught, and the mon of the day is one to look out for.',
    term: 'And your Pokédex is open: /pokemon dex counts each kind you have seen and caught, and the mon of the day is one to look out for.',
  },
  party: {
    show: { key: 'open-party', label: '👥 Open the Party' },
    says: 'And your Party: up to five mons of your Box come out of their Poké Balls to work beside yours as Claude starts a subagent.',
    term: 'And your Party: up to five mons of your Box come out of their Poké Balls to work beside yours as Claude starts a subagent. /pokemon party picks them.',
  },
  card: {
    show: { key: 'open-card', label: '🪪 Open the Trainer Card' },
    says: 'Trainer Lv. 3! Your Trainer Card is ready: your records, your ribbons, and your next goals.',
    term: 'Trainer Lv. 3! Your Trainer Card is ready: /pokemon card shows your records, your ribbons, and your next goals.',
  },
  phone: {
    cozy: true,
    show: { key: 'phone', label: '📞 Open the phone' },
    // Cozy mode, which keeps Mom and him alone on it, hears of no one else
    says: () => (S.cozy ? 'And a phone: the 📞 button calls me or your mom.' : 'And a phone: the 📞 button calls me or your mom, and the people you meet on your journey give you their numbers too.'),
    term: () => (S.cozy ? 'And a phone: /pokemon call oak or mom calls me or your mom.' : 'And a phone: /pokemon call oak or mom calls me or your mom, and the people you meet on your journey give you their numbers too.'),
  },
  friends: {
    show: { key: 'open-friends', label: '💌 Open Friends' },
    says: 'Friends are open too: swap codes with other trainers, and their partners drop by with a gift now and then.',
    term: 'Friends are open too: /pokemon friend swaps codes with other trainers, and their partners drop by with a gift now and then.',
  },
  gyms: { show: { key: 'open-gyms', label: '🏟 Open the Gyms' }, says: 'And the Gyms: each opens once a mon of yours is strong enough, and the Gyms tab tells who to bring.', term: 'And the Gyms: each opens once a mon of yours is strong enough, and /pokemon gyms tells who to bring.' },
}
const LEVEL_NEWS = { 2: ['unlock:box', 'unlock:dex', 'unlock:party'], 3: ['unlock:card', 'unlock:friends', 'unlock:gyms', 'unlock:phone'] }
// What Oak tells as a level opens: a word for each tab it opens, or one for the level
export const levelNews = (level) => LEVEL_NEWS[level] ?? (TRAINER_LEVELS.find((l) => l.level === level)?.reward ? [rewardsNews(level, level)] : [level])
// The levels past the Challenge's, told together as reached, like "rewards:11-13"
const REWARDS_NEWS = 'rewards:'
export const rewardsNews = (from, to) => REWARDS_NEWS + from + '-' + to
const REWARDS_SAYS = "Trainer Lv. {level}! New for you: {rewards}. Your Trainer Card and your trainer's look have them."
const REWARDS_TERM = "Trainer Lv. {level}! New for you: {rewards}. /pokemon card theme and /pokemon look have them."
const REWARDS_COZY = 'Trainer Lv. {level}! New for you: {rewards}.'
function rewardsOf(news) {
  const [from, to] = news.slice(REWARDS_NEWS.length).split('-').map(Number)
  const looks = TRAINER_LEVELS.filter((l) => l.reward && l.level >= from && l.level <= to)
  if (looks.length === 0) return null
  const rewards = andList(looks.map((l) => levelWords(l)))
  if (S.cozy) return { cozy: true, show: { key: 'look-edit', label: '🎨 Try it on' }, says: t(REWARDS_COZY, { level: to, rewards }) }
  return { cozy: true, show: { key: 'open-card', label: '🪪 Open the Trainer Card' }, says: t(bySurface(REWARDS_SAYS, REWARDS_TERM), { level: to, rewards }) }
}
// The levels reached in Cozy mode, what they opened that Cozy set aside told in one word once it
// ends, like "cozylevels:4-5-7", as a word for each would flood the queue
const COZY_LEVELS_NEWS = 'cozylevels:'
export const cozyLevelsNews = (levels) => COZY_LEVELS_NEWS + levels.join('-')
function cozyLevelsOf(news) {
  const levels = news.slice(COZY_LEVELS_NEWS.length).split('-').map(Number)
  const opens = TRAINER_LEVELS.filter((l) => levels.includes(l.level)).flatMap((l) => l.unlocks.filter(([, , aside]) => aside === 'notCozy'))
  if (opens.length === 0) return null
  return { says: t('Welcome back! What your Trainer level opened while you were in Cozy mode is yours now: {opens}.', { opens: opens.map(([icon, word]) => icon + ' ' + t(word)).join(', ') }) }
}
// Whether Cozy mode tells news, as it tells only what Cozy mode has
export const cozyNews = (news) => Boolean(oakOf(news)?.cozy)

// What Oak says of news, a level, travel, key items, something won, or what a happening
// means, like "lore:rain", or null
const LORE_NEWS = 'lore:'
const OUTFIT_NEWS = LORE_NEWS + 'outfit:'
export const MODE_NEWS = LORE_NEWS + 'mode-'
// An entry's show and words, either of which may hang on the mode, as they read now, the words
// in the language picked, a terminal's own where the entry has them
const resolved = (entry) => {
  const { cozy, show, story } = entry
  const says = termWords(entry)
  return { cozy, show: (typeof show === 'function' ? show() : show) ?? null, says: t(typeof says === 'function' ? says() : says), story }
}
const oakOf = (news) => {
  if (Number.isInteger(news) || ['travel', 'moved', 'challenges', 'lab', 'labWork', 'phone'].includes(news)) return Object.hasOwn(OAK, news) ? resolved(OAK[news]) : null
  if (typeof news !== 'string') return null
  if (news.startsWith(LORE_NEWS)) return loreOf(news.slice(LORE_NEWS.length))
  if (news.startsWith('call:') || news.startsWith('rating:') || news.startsWith('journey:') || news.startsWith(AWAY_NEWS) || news.startsWith(LEVEL_YEAR_NEWS)) return reportNewsOf(news)
  if (news.startsWith('mixup')) return mixupNewsOf(news)
  if (news.startsWith('quiz')) return quizNewsOf(news)
  if (news.startsWith('typequiz')) return typeQuizNewsOf(news)
  if (news.startsWith('lorequiz')) return loreQuizNewsOf(news)
  if (news.startsWith(DAWN_NEWS)) return dawnNewsOf(news)
  if (news === ELM_NEWS) return elmNewsOf(news)
  if (news === JOHTO_WAITS_NEWS) return johtoWaitsNewsOf(news)
  if (news === ORANGE_NEWS) return orangeNewsOf(news)
  if (news.startsWith(ORANGE_HOME_NEWS)) return orangeHomeNewsOf(news)
  if (news.startsWith('orange:')) return islandNewsOf(news)
  if (news.startsWith(AWAY_CAUGHT_NEWS)) return awayCaughtNewsOf(news)
  if (news.startsWith(LEGEND_AHEAD)) return legendAheadOf(news)
  if (news.startsWith(UPDATE_NEWS)) return updateNewsOf(news)
  if (news.startsWith(UPDATED_NEWS)) return updatedNewsOf(news)
  if (news.startsWith(UPDATE_FAILED)) return updateFailedNewsOf(news)
  if (news.startsWith(REWARDS_NEWS)) return rewardsOf(news)
  if (news.startsWith(COZY_LEVELS_NEWS)) return cozyLevelsOf(news)
  if (news.startsWith(ROOM_NEWS)) return roomNewsOf(news)
  if (news.startsWith(HELD_NEWS)) return heldNewsOf(news)
  if (news.startsWith(UNLOCK_NEWS)) return Object.hasOwn(UNLOCKS, news.slice(UNLOCK_NEWS.length)) ? resolved(UNLOCKS[news.slice(UNLOCK_NEWS.length)]) : null
  return keyNewsOf(news) ?? milestoneOf(news)
}
// Oak's news waiting, oldest first, as saved: a list, or one news as saved before the list.
// Past OAK_WAITING the oldest of what a happening means goes first, then the oldest of any; an
// outfit earned counts as a milestone, as it is told once and never again.
const OAK_WAITING = 8
// News just told, kept, is never the one dropped, nor is news the save has written down as
// told: the quizzes asked and Professor Oak's slip, whose answer and apology come after it; the
// answer and the apology themselves make room as any other does
// The word on a mode switched to is held too, as what follows a switch would push it out first
const held = (news) => typeof news === 'string' && ([QUIZ, TYPE_QUIZ, LORE_QUIZ, MIXUP, ELM_NEWS].some((key) => news.startsWith(key) && !news.startsWith(QUIZ_ANSWER) && !news.startsWith(MIXUP_SORRY)) || news.startsWith(MODE_NEWS))
function trimmed(list, kept = null) {
  const left = [...list]
  while (left.length > OAK_WAITING) {
    const lore = left.findIndex((news) => news !== kept && typeof news === 'string' && news.startsWith(LORE_NEWS) && !news.startsWith(OUTFIT_NEWS) && !held(news))
    const at = lore >= 0 ? lore : left.findIndex((news) => news !== kept && !held(news))
    // Nothing left to drop: what is held waits for its own telling
    if (at < 0) break
    left.splice(at, 1)
  }
  return left
}
// A tab's own news says nothing new once the tab was opened, as its button's gold frame went
const UNLOCK_TABS = { box: BOX_PANE_ID, dex: DEX_PANE_ID, party: PARTY_PANE_ID, card: CARD_PANE_ID, friends: FRIENDS_PANE_ID, gyms: GYMS_PANE_ID }
const tabOpened = (news) => typeof news === 'string' && news.startsWith(UNLOCK_NEWS) && Boolean(S.optionsSeen?.includes(tabOption(UNLOCK_TABS[news.slice(UNLOCK_NEWS.length)])))
export const oakNewsOf = (saved) => trimmed((Array.isArray(saved) ? saved : [saved]).filter((news) => oakOf(news) && !tabOpened(news)))
// As the save loads, its level known, a level past the trainer's, as a broken save may hold, is
// no news; later another session may tell one this session hasn't counted yet
const reached = (news) => !Number.isInteger(news) || S.trainerLevel === null || news <= S.trainerLevel
export const oakNewsLoaded = (saved) => oakNewsOf(saved).filter(reached)

// Oak's news changed one change at a time, as this session's events and its sync read and write
// it, so none of them is lost to another landing between. Sessions apart can still cross, as
// with every key they share.
let oakWrites = Promise.resolve()
export function oakInTurn(change) {
  const done = oakWrites.then(change)
  oakWrites = done.catch(() => {})
  return done
}

// /pokemon guide tried in this session while debug stays on
const trying = () => Boolean(S.guideTried && S.probe)

// The news Oak tells now, the oldest waiting but one Cozy mode, turned on since, sets aside,
// or undefined
const toldNow = (news) => !S.cozy || oakOf(news)?.cozy
const newsNow = () => S.oakNews.find(toldNow)
// How many of his news wait for him to tell them, the one he tells now among them
export const oakWaiting = () => S.oakNews.filter(toldNow).length
// How many wait after the one he tells now
export const oakMore = () => Math.max(0, (trying() && S.guideTried.news.length > 0 ? S.guideTried.news.length : oakWaiting()) - 1)

// A quiz's question, which waits on an answer only you can give
const asks = (news) => typeof news === 'string' && (news.startsWith(QUIZ) || news.startsWith(TYPE_QUIZ) || news.startsWith(LORE_QUIZ))
// Every news waiting done with at once, by Got all, each kept in his notes already as it was
// told; a quiz's question, what Cozy mode sets aside, and news another session told since wait on
export function oakAllDone($) {
  return oakInTurn(async () => {
    const shown = S.oakShown
    if (shown === undefined || shown === null || shown !== shownNow()) return
    S.oakShown = null
    if (shown === TRIED) {
      S.guideTried = { ...S.guideTried, news: [] }
      return
    }
    const waiting = S.oakNews.filter((news) => toldNow(news) && !asks(news))
    S.oakNews = oakNewsOf(await $.store.get(OAK_NEWS_KEY)).filter((news) => !waiting.includes(news))
    await $.store.set(OAK_NEWS_KEY, S.oakNews)
  })
}

// What Oak tells now, { says, show }, or null: a level tried, or the save's news
const TRIED = 'tried'
const shownNow = () => (trying() && S.guideTried.news.length > 0 ? TRIED : newsNow())
export function oakNow() {
  if (trying() && S.guideTried.news.length > 0) return oakOf(S.guideTried.news[0])
  const news = newsNow()
  return news === undefined ? null : oakOf(news)
}
// The news his row was drawn with, so a press lands on the news seen, never on the next one,
// and since when it has shown
let shownSince = null
// His row covered, as by a call, his news counts as shown afresh once it's drawn again
export function oakCovered() {
  shownSince = null
}
export function oakDrawn() {
  S.oakShown = shownNow()
  if (shownSince?.news !== S.oakShown) shownSince = { news: S.oakShown, at: S.tick }
}

// In Cozy mode, which asks nothing of you, his news told under the scene goes on its own once
// it has shown OAK_COZY_TICKS, kept in his notes as all he tells is, and the next comes; counted
// in ticks, which stand still while the computer sleeps, so none goes unseen
const OAK_COZY_TICKS = (3 * 60 * 1000) / TICK_MS
export function retireOakNews($) {
  const shown = shownSince
  if (!S.cozy || trying() || shown?.news == null || shown.news === TRIED || S.tick - shown.at < OAK_COZY_TICKS) return Promise.resolve()
  shownSince = null
  return oakInTurn(() => retireNow($, shown.news))
}
async function retireNow($, news) {
  S.oakNews = oakNewsOf(await $.store.get(OAK_NEWS_KEY)).filter((n) => n !== news)
  await $.store.set(OAK_NEWS_KEY, S.oakNews)
  panesChanged()
  $.ui.invalidate('ui.render')
}

// A Trainer level opened, Fast Travel, key items, or something won: Oak tells it after what
// waits already, each level in its turn, unless Cozy mode sets aside what it opens
export function oakTells($, news) {
  return oakInTurn(() => addNews($, news))
}
// The same, the news it outdates dropped first from what waits, as outdated tells them, so only
// the latest of them is told
export function oakTellsAnew($, news, outdated, noted = news) {
  return oakInTurn(async () => {
    await dropOutdated($, news, outdated)
    await addNews($, news, noted)
  })
}
// The same, told before all that waits, as it's of today
export function oakTellsNow($, news, outdated) {
  return oakInTurn(async () => {
    await dropOutdated($, news, outdated)
    await addNews($, news, news, true)
  })
}
async function dropOutdated($, news, outdated) {
  const waiting = oakNewsOf(await $.store.get(OAK_NEWS_KEY))
  const kept = waiting.filter((n) => n === news || typeof n !== 'string' || !outdated(n))
  if (kept.length === waiting.length) return
  S.oakNews = kept
  await $.store.set(OAK_NEWS_KEY, kept)
}
// The same, as a change already in turn, noted in his notes as noted says, the news itself unless
// it takes in some told before, and told first of all that waits if asked
export async function addNews($, news, noted = news, first = false) {
  const told = oakOf(news)
  if (!told || (S.cozy && !told.cozy)) return
  const waiting = oakNewsOf(await $.store.get(OAK_NEWS_KEY))
  const kept = waiting.filter((n) => n !== news)
  S.oakNews = trimmed(first ? [news, ...kept] : [...kept, news], news)
  await $.store.set(OAK_NEWS_KEY, S.oakNews)
  // Told for the first time, it goes in his notes, as the desktop has it and a terminal does; Mom's
  // in the journal, as a terminal has it, naming no button
  if (kept.length === waiting.length && told.from === 'mom') note($, 'unlock', '👩 ' + wordsFor('terminal', () => oakOf(news).says))
  else if (kept.length === waiting.length) await keepNote($, noted)
  oakAloud($).catch((err) => logOnce($, err))
}

// A terminal's session, with no row under the scene to tell them in, hears his news in toasts:
// the oldest first, each leaving the queue as it's told, his notes keeping it, the next one
// OAK_PACE_MS after, so a level opening three things never floods the screen. It waits till the
// session has settled, as the desktop app may yet join it, and stops once the desktop comes. A
// session no terminal draws leaves the queue to the desktop.
const OAK_PACE_MS = 15 * 1000
let pacing = false
export function oakAloud($) {
  if (pacing || !inTerminal() || !S.terminalSettled) return Promise.resolve()
  pacing = true
  return oakInTurn(() => aloudNow($)).catch((err) => {
    pacing = false
    throw err
  })
}
// The news is claimed from the queue as read again just before it's written, so one another
// session told meanwhile isn't told twice
async function aloudNow($) {
  S.oakNews = oakNewsOf(await $.store.get(OAK_NEWS_KEY))
  const news = newsNow()
  if (news === undefined || !inTerminal()) {
    pacing = false
    return
  }
  const told = oakOf(news)
  const waiting = oakNewsOf(await $.store.get(OAK_NEWS_KEY))
  S.oakNews = waiting.filter((n) => n !== news)
  if (S.oakNews.length === waiting.length) return paced($)
  await $.store.set(OAK_NEWS_KEY, S.oakNews)
  toast($, told.from === 'mom' ? t('👩 Mom: {says}', { says: told.says }) : t('🧑‍🔬 Professor Oak: {says}', { says: told.says }))
  $.clock.after(OAK_PACE_MS, () => paced($))
}
function paced($) {
  pacing = false
  oakAloud($).catch((err) => logOnce($, err))
}

// Everything Oak tells, the newest OAK_NOTES_KEPT, kept under oakNotes as journal entries of the
// kind 'oak', to read again in the Journal's Oak filter or with /pokemon oak: text as the desktop
// says it, and term as a terminal does where its words differ, so neither surface reads the
// other's buttons or commands
const OAK_NOTES_KEPT = 30
export const oakNotesOf = (saved) => (Array.isArray(saved) ? saved.filter((n) => n && typeof n.at === 'number' && typeof n.text === 'string') : [])
// A note's words for the session's surface
export const noteWords = (note) => bySurface(note.text, typeof note.term === 'string' ? note.term : note.text)
export async function keepNote($, news) {
  const text = wordsFor('desktop', () => oakOf(news).says)
  const term = wordsFor('terminal', () => oakOf(news).says)
  const notes = oakNotesOf(await $.store.get(OAK_NOTES_KEY))
  await $.store.set(OAK_NOTES_KEY, [...notes, { at: S.nowMs, kind: 'oak', text, ...(term === text ? {} : { term }) }].slice(-OAK_NOTES_KEPT))
}

// Oak's row done with, by Got it or his button, which gives the key of the tab it opens; the
// next news waiting comes, news another session told since staying for its turn. A second
// press before his row is drawn again does nothing.
export function oakDone($, show) {
  return oakInTurn(() => doneNow($, show))
}
async function doneNow($, show) {
  const shown = S.oakShown
  if (shown === undefined || shown === null || shown !== shownNow()) return null
  S.oakShown = null
  const told = oakNow()
  if (shown === TRIED) S.guideTried = { ...S.guideTried, news: S.guideTried.news.slice(1) }
  else {
    S.oakNews = oakNewsOf(await $.store.get(OAK_NEWS_KEY)).filter((news) => news !== shown)
    await $.store.set(OAK_NEWS_KEY, S.oakNews)
  }
  return show ? (told?.show?.key ?? null) : null
}

// What each tab is for, said atop it the first time it opens
const INTROS = {
  [DEX_PANE_ID]: 'The Pokédex: every mon you have seen or caught. Click one for its entry and how to get it.',
  [BOX_PANE_ID]: 'Your Box: every mon you caught, hatched, or raised. Click one for its card, and to put it on show.',
  [PARTY_PANE_ID]: 'Your Party: up to five mons that come out as Claude starts a subagent, and from Trainer Lv. 8 your buddies, who walk beside your mon.',
  [BAG_PANE_ID]: 'Your Bag: items from catches, Bugs, and presents. Click one to see what it does and use it; key items come as you go.',
  [GARDEN_PANE_ID]: 'Your Garden: plant berries, and your work waters them. A ripe berry fills twice as much at its feed.',
  [GYMS_PANE_ID]: 'The Gyms: beat the eight leaders one by one with your work, for badges and TMs. Each opens once a mon of yours is strong enough.',
  [JOURNAL_PANE_ID]: 'Your Journal: your days with your mons, written down for you, each day summed up as it ends.',
  [FRIENDS_PANE_ID]: 'Friends: swap codes with friends, and their partner visits you. Send a thank-you or a cheer, and a Mystery box once your Bag opens.',
  [CARD_PANE_ID]: 'Your Trainer Card: your records, badges, ribbons, and medals, and under them your journey and next goals.',
  [LAB_PANE_ID]: "Professor Oak's Lab: an assignment a day, what to catch next, his tip of the day, his rating of your Pokédex, and the research desk. Under the archive, what he kept: his quiz mons and his notes.",
  [MAP_PANE_ID]: 'Kanto: your journey moves on a place a day of work. Click a place for its mons and who waits there.',
  [ROOM_PANE_ID]: 'Your room in Pallet Town: you and your mon at home, Mom now and then, your trophies, and decorations that come as you play. Set it up as you like below.',
  [RANCH_PANE_ID]: 'The Ranch: mons of your box live on its meadow a few at a time, taking turns. While this tab is open, time here, berries, and pets make them fonder of you, and ⓘ says what earns its points.',
  [SETTINGS_PANE_ID]: 'Settings: how the mod looks and plays. Anything here can be changed again any time.',
  [RUMOURS_PANE_ID]: "Lenny's rumours: what Lenny the legend fan heard about Pokémon. Look into each one, and he stamps it TRUE, MYTH, or UNSETTLED, with Professor Oak's note on what really happened.",
  [DIARY_PANE_ID]: "The mon's diary: a page for each day of work, written and drawn by the mon most on show that day. A day's page comes as the next day's work begins.",
}

// The same in a terminal's session, said ahead of the first reply of the tab's command, where
// the tab's words would point at clicks
const TERM_INTROS = {
  [DEX_PANE_ID]: 'The Pokédex: every mon you have seen or caught. /pokemon dex <mon> tells its entry and how to get it.',
  [BOX_PANE_ID]: 'Your Box: every mon you caught, hatched, or raised. /pokemon <mon> puts one on show.',
  [BAG_PANE_ID]: 'Your Bag: items from catches, Bugs, and presents. /pokemon use <item> uses one; key items come as you go.',
  [MAP_PANE_ID]: 'Kanto: your journey moves on a place a day of work, and 💬 marks who waits where.',
  [LAB_PANE_ID]: "Professor Oak's Lab: an assignment a day, what to catch next, his tip of the day, his rating of your Pokédex, and the research desk.",
  [ROOM_PANE_ID]: 'Your room in Pallet Town: the decorations you earned and those nearest, what is on TV, and your week. Mom tells you as something new comes to it.',
}
// The tab each command's first reply tells of in a terminal, as its tab's first look does
export const COMMAND_TABS = {
  dex: DEX_PANE_ID, box: BOX_PANE_ID, party: PARTY_PANE_ID, bag: BAG_PANE_ID, garden: GARDEN_PANE_ID, gyms: GYMS_PANE_ID,
  journal: JOURNAL_PANE_ID, rumours: RUMOURS_PANE_ID, diary: DIARY_PANE_ID, friend: FRIENDS_PANE_ID, card: CARD_PANE_ID, map: MAP_PANE_ID, settings: SETTINGS_PANE_ID, lab: LAB_PANE_ID, incubator: LAB_PANE_ID, room: ROOM_PANE_ID, courier: ROOM_PANE_ID, joy: PARTY_PANE_ID, dojo: GYMS_PANE_ID,
}

// What a tab is for, while its first look waits in a save the guide started, or in this
// session's try of it, or null
export function introOf(id) {
  if (!INTROS[id]) return null
  const words = t(termWords({ says: INTROS[id], term: TERM_INTROS[id] }))
  if (trying()) return S.guideTried.seen.includes(id) ? null : words
  return S.tutorial && S.guided && !S.tipsSeen.includes('tab-' + id) ? words : null
}

// A command's reply in a terminal's session, its tab's first look said ahead of it the first
// time, and marked had as the tab's Got it marks it
export async function withIntro($, verb, reply) {
  const id = COMMAND_TABS[verb]
  // Its tab looked into, as opening it marks it, for the first steps
  if (inTerminal() && id) await markOpened($, id)
  const intro = inTerminal() && id && typeof reply?.text === 'string' ? introOf(id) : null
  if (!intro || !(await introSeen($, id))) return reply
  return { ...reply, text: '💡 ' + intro + '\n' + reply.text }
}
// The rows a tab's first look takes atop it, columns wide: its words wrapped beside a framed Got
// it, as tall as its frame at least, in a frame, and the gap under them; none once seen
const INTRO_SIDE = 16
const INTRO_FRAME_ROWS = 2
// A tab drawn with its intro atop it the first time, under the line its paused buttons say
export function holdTab(elements, e, tree) {
  const intro = introOf(e.requestId)
  // The buttons paused, said so atop the tab, its intro under the line
  if (!intro) return holdPane(elements, e, withBusyLine(elements, e, tree))
  const { Box, Text } = elements
  const line = Box({
    flexDirection: 'row',
    gap: 1,
    paddingX: 1,
    alignItems: 'center',
    borderStyle: 'round',
    borderColor: 'suggestion',
    children: [
      Box({ flexShrink: 1, minWidth: 0, children: [Text({ children: ['💡 ' + intro] })] }),
      buttonsClient(elements, 'intro-' + e.requestId, [{ key: 'intro-ok-' + e.requestId, label: t('Got it'), frame: FRAME_GREY }]),
    ],
  })
  return holdPane(elements, e, withBusyLine(elements, e, Box({ flexDirection: 'column', gap: 1, children: [line, tree] })))
}

export function introRows(id, columns) {
  const intro = introOf(id)
  if (!intro) return 0
  const width = Math.max(10, columns - INTRO_SIDE)
  const length = ('💡 ' + intro).length
  // Words wrap at spaces, so a line of slack once they wrap at all
  return Math.max(Math.ceil(length / width) + (length > width ? 1 : 0), FRAME_ROWS + 1) + INTRO_FRAME_ROWS + 1
}
// The rows a tab has for itself under its first look, and under the line saying the desktop's
// buttons are paused while they are
export const roomUnderIntro = (e) => e.props.scroll.bodyRows - introRows(e.requestId, e.props.bodyColumns) - busyTabRows(e)

export function introSeen($, id) {
  if (!trying()) return markSeen($, 'tab-' + id)
  S.guideTried = { ...S.guideTried, seen: [...S.guideTried.seen, id] }
  return Promise.resolve(true)
}

// /pokemon guide [level|travel|key|queue]|off, with debug on: Professor Oak tells a Trainer
// level now, the second or the one named, Fast Travel, a key item, or three news in turn, and
// each tab shows its first look, in this session alone and with nothing saved, for a save past
// them; off, or debug off, ends it. Null with debug off, so it answers as an unknown command.
const queueTried = () => ['badge:misty:2', keyNews(['Great Ball']), 'story:tower']
// The levels he tells of: those opening something, and those past the Challenge's bringing looks
const levelsTold = () => [...Object.keys(OAK).map(Number).filter(Number.isInteger), ...TRAINER_LEVELS.filter((l) => l.reward).map((l) => l.level)]
export async function guideCommand($, typed) {
  if (!S.probe) return null
  if (typed === 'off') {
    S.guideTried = null
    panesChanged()
    $.ui.invalidate('ui.render')
    return { text: "Professor Oak and the tabs' first looks are put away." }
  }
  // His week's call and his rating of the Pokédex, as the save stands now
  const reports = typed === 'call' || typed === 'rating' ? await sampleReports($) : null
  if (typed === 'rating' && !reports.rating) return { text: 'Professor Oak rates the Pokédex from ' + RATED_AT[0] + ' kinds caught.' }
  const told = levelsTold()
  const level = typed === '' ? told[0] : typed === 'travel' ? typed : typed === 'key' ? keyNews([KEY_ITEMS.flash.name]) : reports ? reports[typed] : Number(typed)
  const span = told[0] + ' to ' + told.at(-1)
  const news = typed === 'queue' ? queueTried() : Number.isInteger(level) ? levelNews(level) : [level]
  if (!news.every(oakOf)) return { text: 'Professor Oak tells Trainer Lv. ' + span + ', travel, key, call, rating, or queue.' }
  S.guideTried = { news, seen: [] }
  panesChanged()
  $.ui.invalidate('ui.render')
  if (typed === 'queue') return { text: 'Professor Oak tells three news in turn under the scene, a badge, the key item it brought, and a reward of the story, Got it bringing the next, in this session. /pokemon guide off ends it.' }
  return { text: 'Professor Oak tells ' + (level === 'travel' ? 'Fast Travel' : typed === 'key' ? 'a key item' : typed === 'call' ? "this week's call" : typed === 'rating' ? 'his rating of your Pokédex' : 'Trainer Lv. ' + level) + ' under the scene, and each tab shows its first look, in this session. /pokemon guide <' + told[0] + '-' + told.at(-1) + '> tells another level, /pokemon guide off ends it.' }
}

// The next Trainer level that opens something for the mode, or null
export const nextUnlock = () => (S.trainerLevel === null ? null : (TRAINER_LEVELS.find((l) => l.level > S.trainerLevel && opensInMode(l)) ?? null))
// Like "Lv. 3 in 12 XP: 🪪 Card, 💌 Friends", Lv. 2 waiting for the first wild catch instead
export function unlockWords(step) {
  const unlocks = levelUnlocks(step).map(([icon, word]) => icon + ' ' + t(word)).join(', ')
  if (step.level === 2) return t('Lv. 2 with your first wild catch: {unlocks}', { unlocks })
  return t('Lv. {level} in {xp} XP: {unlocks}', { level: step.level, xp: Math.max(0, step.xp - S.trainerXp), unlocks })
}

// The Today line's next step for a new trainer, till the Trainer Card's Journey tells it, and
// in Cozy mode, which sets the card aside, while Cozy has more to open; or null
export function earlyGoal() {
  if (isOpen('card') && !S.cozy) return null
  const step = nextUnlock()
  return step ? '⭐ ' + unlockWords(step) : null
}
// A new trainer's first steps, each with whether it's done: the partner petted and fed, a wild
// mon caught, the Pokédex looked into; null once all are, and for a save from before the guide.
// Cozy mode's autos care for the mon up to a pet and a berry short, so there the last of each,
// given by hand, is the step, and the Box looked into is one more; there they are a new trainer's,
// below Trainer Lv. COZY_STEPS_BELOW, as the marks they need are newer than many a save
const COZY_STEPS_BELOW = 5
export function firstSteps() {
  if (!S.guided || (S.cozy && S.trainerLevel >= COZY_STEPS_BELOW)) return null
  const name = nameOf(S.mon)
  const care = S.cozy
    ? [S.tipsSeen.includes(PETTED_BY_HAND) && S.tipsSeen.includes(FED_BY_HAND), t('Give {name} its last pet and berry yourself', { name })]
    : [S.cared.pet && S.cared.feed, t('Pet {name} and give it a berry', { name })]
  const steps = [
    care,
    [S.trainerLevel >= 2, t('Catch your first wild mon')],
    [looked(DEX_PANE_ID, DEX_OPENED), t('Open the Pokédex and look at your mons')],
    ...(S.cozy ? [[looked(BOX_PANE_ID, BOX_OPENED), t('Open the Box, where your mons live')]] : []),
  ]
  return steps.every(([done]) => done) ? null : steps
}
// A tab looked into: opened, as panes.js marks it, or its first look had, as a terminal's command
// of it has it
const looked = (id, opened) => S.tipsSeen.includes(opened) || S.tipsSeen.includes('tab-' + id)
// Whether the Today strip shows its lines: as folded or unfolded by hand, saved as todayOpen,
// or, never touched, unfolded while a new trainer's first steps wait, so they are seen first,
// but folded while focus keeps the strip quiet
export const todayOpenOf = (saved) => (typeof saved === 'boolean' ? saved : null)
export const todayUnfolded = (open = S.todayOpen, steps = firstSteps()) => open ?? (steps !== null && !focusOn())
// The steps as the strip's bit, like "👣 1/3", and as the lines behind it
export const firstStepsBit = (steps) => '👣 ' + steps.filter(([done]) => done).length + '/' + steps.length
export const firstStepsLines = (steps) => ['👣 ' + t('First steps:'), ...steps.map(([done, words]) => (done ? '  ✓ ' : '  ○ ') + words)]
const EARLY_XP = 'Trainer XP comes from the turns Claude answers, catches, levels, evolutions, Eggs hatched, pets and feeds, badges, and the story.'
// Cozy mode's, which sets Eggs, the gyms, and the story aside
const COZY_XP = 'Trainer XP comes from the turns Claude answers, catches, levels, evolutions, and pets and feeds.'
// What brings the early goal on: at Lv. 1 the first wild catch, after it the XP
export const earlyHint = () => (S.trainerLevel === 1 ? t('Wild mons turn up while Claude works: catch one, and Lv. 2 opens at once. Trainer XP takes you on from there.') : t(S.cozy ? COZY_XP : EARLY_XP))
