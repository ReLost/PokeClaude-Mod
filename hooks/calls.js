// The phone: Professor Oak and Mom, each a call every CALL_GAP_MS. Oak picks the most useful
// tip from the facts of the save, Mom talks of your day, and about one call in SMALL_TALK_ODDS
// is small talk. Called too soon, Oak says when to call back, and Mom is busy, or Mr. Mime picks
// up. What the calls keep is saved under 'calls' as callsOf reads it.

import { displayName, andList } from './names.js'
import { hours } from './texts.js'
import { weightedPick } from './weighted.js'
import { isContact } from './contacts.js'
import { itemName, t } from './i18n.js'
import { dayKey } from './dates.js'

export const CALL_GAP_MS = 6 * 60 * 60 * 1000
const SMALL_TALK_ODDS = 1 / 4
// Oak out in the field now and then, calling back between the two after
const OAK_AWAY_ODDS = 1 / 6
export const CALL_BACK_MS = [20 * 60 * 1000, 60 * 60 * 1000]
// When Oak, out in the field, calls back, or null when he picks up; never while a call back is owed
export function oakAwayUntil(calls, now, random) {
  if (calls.back !== null || random() >= OAK_AWAY_ODDS) return null
  const [least, most] = CALL_BACK_MS
  return now + least + Math.floor(random() * (most - least))
}
// Every WRONG_EVERY-th call to Oak or Mom a wrong number reaches Team Rocket, saving nothing, each
// of them in turn; and on Oak's calls BLUE_AT of every BLUE_EVERY Blue picks up first and shouts
// for him, and DAISY_AT his sister fetches him. By the calls dialed, so they come now and then,
// the same in every session.
const WRONG_EVERY = 30
const BLUE_EVERY = 10
const BLUE_AT = 5
const DAISY_AT = 8
export const isWrongNumber = (dialed) => dialed > 0 && dialed % WRONG_EVERY === 0
export const blueFirst = (dialed) => dialed % BLUE_EVERY === BLUE_AT
export const daisyFirst = (dialed) => dialed % BLUE_EVERY === DAISY_AT
const ROCKET = [
  ['jessie', "Team Rocket's hideout, Jessie speaking! ...Who? Never heard of them. Wrong number!"],
  ['james', "Hello, Team Rocket's secret... I mean, Pizza Palace! ...Oh. Wrong number. Bye!"],
  ['meowth', "Meowth here! The boss is out. ...You're not the boss? Wrong number, pal!"],
]
// Who picks up a wrong number, and what they say
export function wrongNumber(dialed) {
  const [who, says] = ROCKET[(Math.floor(dialed / WRONG_EVERY) - 1) % ROCKET.length]
  return { who, says: t(says) }
}
const BLUE_PICKS = ["Professor Oak's lab, Blue here. Oh, it's you. GRAMPS! Phone!", "Smell ya later... Wait, you want Gramps? GRAMPS! It's for you!"]
export const blueShouts = (random) => t(pick(BLUE_PICKS, random))
// Oak on the line after Blue, his grandson's name escaping him a moment
export const oakAfterBlue = () => t('Sorry about that, my grandson... er, what is his name again? Ah, Blue! Of course.')
// Daisy fetching her grandfather, with a word for your mon when you have one out
const DAISY_PICKS = ['Oak residence, Daisy speaking! Grandpa is in the lab, I will get him.', 'Hello! This is Daisy. Just a moment, I will call Grandpa.']
export function daisySays(mon, random) {
  const says = t(pick(DAISY_PICKS, random))
  return mon ? says + ' ' + t('And give {mon} a good brush from me!', { mon }) : says
}
// Oak woken in the night, NIGHT_HOURS: nothing more, and nothing saved
export const oakAsleep = () => t('...Mmh? Who calls at this hour? There is a time and place for everything, but not now! Zzz...')

// Mr. Mime picking up for a busy Mom about one time in this
const MIMEY_ODDS = 1 / 4
// The clean-underwear joke, now and then
const UNDERWEAR_ODDS = 1 / 12

// The calls as saved: when each contact was last called, the day of Mom's last parcel, when Oak
// calls back after a call he missed, the day and year Mom last rang on her own, the day's other
// contacts, { day, pool, called }, the day Mom last found you up late, the berry you last sent
// her, { day, item, thanked }, the calls talked and dialed, counted, and whether you have met
// Nurse Joy at a Pokémon Center
export function callsOf(saved) {
  const s = saved && typeof saved === 'object' ? saved : {}
  const at = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
  const word = (v) => (typeof v === 'string' ? v : null)
  const count = (v) => (Number.isInteger(v) && v > 0 ? v : 0)
  const sent = s.sent && typeof s.sent === 'object' && typeof s.sent.day === 'string' && typeof s.sent.item === 'string' ? { day: s.sent.day, item: s.sent.item, thanked: s.sent.thanked === true } : null
  // Of the day's contacts only those this version knows, as a newer one may name others
  const words = (v) => (Array.isArray(v) ? v.filter((w) => typeof w === 'string' && isContact(w)) : [])
  const today = s.today && typeof s.today === 'object' && typeof s.today.day === 'string' ? { day: s.today.day, pool: words(s.today.pool), called: words(s.today.called) } : null
  return { oak: at(s.oak), mom: at(s.mom), parcel: word(s.parcel), back: at(s.back), night: word(s.night), birthday: at(s.birthday), today, momLate: word(s.momLate), sent, count: count(s.count), dialed: count(s.dialed), joy: s.joy === true, joyPorygon: s.joyPorygon === true }
}

// How long until a contact is free again, 0 once they are
// A call stamped ahead of now, as a clock set wrong once leaves, keeps no one busy
export const waitOf = (calls, who, now) => (calls[who] === null || calls[who] > now ? 0 : Math.max(0, calls[who] + CALL_GAP_MS - now))
// When to try again, wait from now, in words of the part of the day it falls in, like "in the
// evening" or "tomorrow morning", or "in a little while" within the hour; never in hours
const DAY_PARTS = [[0, 'late at night'], [5, 'in the morning'], [12, 'in the afternoon'], [17, 'in the evening'], [22, 'late at night']]
const TOMORROW = { 'in the morning': 'tomorrow morning', 'in the afternoon': 'tomorrow afternoon', 'in the evening': 'tomorrow evening' }
export function whenFree(wait, now) {
  if (wait < 60 * 60 * 1000) return t('in a little while')
  const at = now + wait
  const part = DAY_PARTS.findLast(([from]) => new Date(at).getHours() >= from)[1]
  return t(dayKey(at) !== dayKey(now) && TOMORROW[part] ? TOMORROW[part] : part)
}
// Oak free deep in the night sleeps on till the morning, so his wait runs on to it
const MORNING_HOUR = DAY_PARTS[1][0]
function oakWait(wait, now) {
  const at = new Date(now + wait)
  return at.getHours() >= NIGHT_HOURS[0] && at.getHours() < MORNING_HOUR ? at.setHours(MORNING_HOUR, 0, 0, 0) - now : wait
}
// A contact's line while they're not free, shown by their button
export const busyLine = (who, wait, now) => '🕒 ' + (who === 'oak' ? t('Try Professor Oak {when}', { when: whenFree(oakWait(wait, now), now) }) : t('Try Mom {when}', { when: whenFree(wait, now) }))

const pick = (list, random) => list[Math.floor(random() * list.length) % list.length]

// Oak's topics, most useful first, from facts of the save, each a sentence: a kind to catch at
// today's place, the kind nearest its ★, the next Trainer level, the next gym, and the type
// least caught; any without its fact left out
export function oakTopics(facts) {
  const { here, nearest, trainer, gym, missing } = facts
  return [
    here && t('Today at {place} you could find {mons}, still missing from your Pokédex!', { place: here.place, mons: andList(here.mons.slice(0, 2).map(displayName)), n: Math.min(2, here.mons.length) }),
    nearest && t('{mon} is the nearest to its ★, {level} of {total}. Next: {task}, {left} to go.', { mon: displayName(nearest.key), level: nearest.level, total: nearest.total, task: nearest.task, left: nearest.left }),
    trainer && (trainer.first ? t('Catch your first wild mon and you reach Trainer Lv. 2!') : t('Trainer Lv. {level} is {left} XP away. It brings {opens}.', trainer)),
    gym && (gym.strong ? t('{who} waits for you next: {kind}. Bring {type} types!', { who: gym.who, kind: gym.kind, type: gym.strong }) : t('{who} waits for you next: {kind}.', { who: gym.who, kind: gym.kind })),
    missing,
  ].filter(Boolean)
}
const OAK_HELLO = ['Oak speaking!', 'Ah, it is you!', 'Hello there!']
const OAK_SMALL_TALK = [
  'I was just feeding the Pokémon at the lab. Bulbasaur sends its regards.',
  'My grandson has not called in weeks. Do young people still use phones?',
  'I tried writing a poem about Pokémon today. It needs work.',
  'The lab smells of fresh coffee and old books. My favorite smell!',
  'A Pidgey nested on my windowsill this morning. Wonderful!',
  'Back in my day I was quite the trainer, you know.',
]
// Small talk of his grandson, his name escaping him, but for a call Blue picked up first
const OAK_GRANDSON = 'Have you seen my grandson lately? Er... what was his name again? Ah, Blue! Of course.'
// Oak's call: his hello, or your birthday's wishes, a holiday's word, and his first topic, or
// small talk, and the topics left for Another topic; small talk with no topic at all
export function oakCall(topics, random, { event = null, birthday = false, blue = false } = {}) {
  const small = topics.length === 0 || random() < SMALL_TALK_ODDS
  const first = small ? t(pick(blue ? OAK_SMALL_TALK : [...OAK_SMALL_TALK, OAK_GRANDSON], random)) : topics[0]
  const hello = t(pick(OAK_HELLO, random))
  const holiday = OAK_HOLIDAYS[event] ? t(OAK_HOLIDAYS[event]) + ' ' : ''
  return { says: (birthday ? t('Happy birthday!') : hello) + ' ' + holiday + first, topics: small ? topics : topics.slice(1) }
}
// What each says on the calendar's days, as events.js names them
const OAK_HOLIDAYS = {
  'New Year': 'Happy New Year! A fresh year for research.',
  Halloween: 'Happy Halloween! The Gastly at the lab are in high spirits.',
  Winter: "Season's greetings! The lab's Pokémon love the snow.",
  'Pokémon Day': 'Happy Pokémon Day! My favorite day of the year.',
  'April Fools': 'I found a brand new kind of Pokémon today! ...April Fools!',
  'Fat Thursday': 'Happy Fat Thursday! Snorlax ate every pączek at the lab.',
  'Dyngus Day': 'Happy Dyngus Day! Squirtle soaked half the lab.',
}
const MOM_HOLIDAYS = {
  'New Year': 'Happy New Year, sweetie! Did you watch the fireworks?',
  Halloween: 'Happy Halloween! Mr. Mime dressed up as a ghost again.',
  Winter: 'Merry Christmas, dear! Mr. Mime decorated the tree all by himself.',
  'Pokémon Day': 'Happy Pokémon Day! Give your mons an extra treat today.',
  'April Fools': 'Mr. Mime swapped the sugar for salt again. April Fools!',
  'Fat Thursday': 'Happy Fat Thursday! I fried pączki, save room for one.',
  'Dyngus Day': 'Careful today, the neighbors\' kids are out with buckets of water!',
}
export const oakTooSoon = (wait, now) => t('Ah, you again! Give me time to find something new. Call me {when}.', { when: whenFree(oakWait(wait, now), now) })
export const oakAway = () => '… ' + t('No answer. Professor Oak must be out in the field. He will call you back.')
export const oakCallingBack = (topic) => t('Sorry I missed you, I was out in the field!') + (topic ? ' ' + topic : '')

const MOM_HELLO = ['Hello, sweetie! So good to hear you.', 'Hi, dear! I was just thinking of you.', 'Oh, it is you! How are you, dear?']
const MOM_SMALL_TALK = [
  'Mr. Mime polished the whole kitchen again. Every single spoon.',
  'The neighbor asked about you. I said you are doing great things.',
  'I planted new flowers in the garden. The Oddish keep eating them.',
  'I baked your favorite cake. I will save you a slice.',
  'The Pidgey are nesting on the roof again. Such noise in the mornings!',
  'I watched the League on TV. Imagine you there one day!',
]
const LATE_HOUR = 23
const EARLY_HOUR = 5
const BREAKFAST_HOUR = 10
const LONG_DAY_MS = 8 * 60 * 60 * 1000
const SOME_WORK_MS = 60 * 60 * 1000
const STREAK_PROUD = 5
const MANY_CAUGHT = 3
export const isLate = (hour) => hour >= LATE_HOUR || hour < EARLY_HOUR
// Whether Mom found you up late the time before: on her call today, as one after midnight, or
// yesterday, and not one long ago
const dayBefore = (now) => {
  const date = new Date(now)
  date.setDate(date.getDate() - 1)
  return dayKey(date.getTime())
}
export const wasLate = (momLate, now) => [dayKey(now), dayBefore(now)].includes(momLate)
// Mom on your day, from its facts: the hour, the day of the week, today's work, and the run of
// work days, the first that fits
function dayLine({ hour, weekday, workMs, streak, lastLate }) {
  // Up late the time before, she remembers
  if (lastLate) return isLate(hour) ? t('Up late again?! Sweetie, you need your sleep.') : t('Did you get some rest after that late night?')
  if (isLate(hour)) return t('It is so late! Go to bed, dear. The code will wait till morning.')
  if (workMs >= LONG_DAY_MS) return t('You have worked {time} today. That is plenty, take a break!', { time: hours(workMs) })
  if ((weekday === 0 || weekday === 6) && workMs > 0) return t('Working on a weekend? Do rest a little.')
  if (streak >= STREAK_PROUD) return t('{n} days of work in a row! I am so proud of you.', { n: streak })
  if (hour < BREAKFAST_HOUR) return t('Did you have breakfast?')
  if (workMs >= SOME_WORK_MS) return t('Already {time} of work today. Do not forget to eat.', { time: hours(workMs) })
  return t('Is work going well? Do not forget to drink water.')
}
// Mom on today's wins, the biggest, or null with none
function winLine({ badges, shiny, evolved, caught }, caughtName) {
  if (badges > 0) return t('A badge! I told the neighbors all about it.')
  if (shiny > 0) return t('A shiny one! Mr. Mime did a little dance when I told him.')
  if (evolved > 0) return t('One of your mons evolved today? Send me a photo!')
  if (caught > 0 && caughtName) return t('I heard you caught {mon} today!', { mon: caughtName }) + (caught >= MANY_CAUGHT ? ' ' + t('{n} in all! Where do you keep them?', { n: caught }) : '')
  if (caught >= MANY_CAUGHT) return t('You caught {n} today! Where do you keep them all?', { n: caught })
  return null
}
// Your mon calling out on Mom's line about one call in this
export const BUDDY_ODDS = 1 / 4
// Mom's call, from facts of your day: her hello, or your birthday's wishes or her relief at your
// first call, a holiday's word, her thanks for your berry, your day or small talk, the rain, your
// rival beaten since her last call, today's win, your mon, heard on the line now and then while
// it's about, her parcel, the binder's card, the sandwich, or the scarecrow she sent, and now and
// then the joke
export function momCall(facts, random) {
  const small = random() < SMALL_TALK_ODDS
  const hello = t(pick(MOM_HELLO, random))
  const win = small ? null : winLine(facts.wins, facts.caughtName)
  const lines = [
    facts.birthday ? t('Happy birthday, sweetie! 🎂') : facts.first ? t('Finally, you call! I was starting to worry.') : hello,
    MOM_HOLIDAYS[facts.event] && t(MOM_HOLIDAYS[facts.event]),
    facts.thanks && t('The {item} you sent was delicious, thank you!', { item: itemName(facts.thanks) }),
    small ? smallTalk(facts, random) : dayLine(facts),
    !small && facts.raining && t('Is it raining where you are too? Take an umbrella!'),
    facts.rivalBeaten && t('I heard you beat that boy from the Professor\'s house! Do be nice to him, sweetie.'),
    win,
    facts.cardNews && t(MOM_CARD),
    facts.sandwich && t(MOM_SANDWICH),
    facts.scarecrow && t(MOM_SCARECROW),
    facts.kadabra && random() < SPOON_ODDS && t(MOM_SPOONS),
  ]
  const joke = random() < UNDERWEAR_ODDS
  const heard = facts.monAbout && random() < BUDDY_ODDS
  const mon = heard ? t('{mon} calls out a hello in the background. Is that {mon}? Hello to you too!', { mon: facts.monAbout }) : facts.mon && !win && t('How is {mon} doing? Give it a hug from me.', { mon: facts.mon })
  return [...lines, mon, facts.parcel && parcelLine(facts.parcel), joke && t('And remember to change your underwear every day!')].filter(Boolean).join(' ')
}
// Her word on Kadabra's card once it came, and now and then, with a Kadabra in your party, on her
// spoons
const MOM_CARD = 'Did my parcel reach you? That Kadabra card sat in a shoebox in the attic all these years!'
const MOM_SANDWICH = 'Did you find the sandwich I left on your desk? You were up so late!'
const MOM_SCARECROW = 'Did the scarecrow reach you? I dressed it in your old clothes, so the Spearow think you are out there!'
const MOM_SPOONS = 'All the spoons in the kitchen are bent again... Has your Kadabra been visiting at night?'
const SPOON_ODDS = 1 / 4
// Her word on the season, by the month: winter, spring, summer, and autumn
const SEASONS = [
  [[11, 0, 1], 'It is so cold out! Wear a scarf, sweetie.'],
  [[2, 3, 4], 'Spring is here! Open a window and let some fresh air in.'],
  [[5, 6, 7], 'It is so hot these days! Drink plenty of water, dear.'],
  [[8, 9, 10], 'The leaves are falling already. Take a jacket when you go out!'],
]
const SEASON_ODDS = 1 / 3
// Her small talk, now and then of your Ranch while it has mons, or of the season
function smallTalk({ ranch, month }, random) {
  const line = t(pick(MOM_SMALL_TALK, random))
  if (ranch > 0 && random() < 1 / 2) return ranch === 1 ? t('How is your Ranch? A mon there now, my! Mr. Mime wants to visit.') : t('How is your Ranch? {n} mons there now, my! Mr. Mime wants to visit.', { n: ranch })
  const season = SEASONS.find(([months]) => months.includes(month))
  return season && random() < SEASON_ODDS ? t(season[1]) : line
}
// Her word on the berry sent as you send it, an the item with its English article
export const berryThanks = (item, an) => t('Oh, {an} for me? Thank you, sweetie!', { an, item: itemName(item) })
const MOM_BUSY = [
  'Oh, sweetie, I am cooking dinner and my hands are all floury! Call me later, alright?',
  'I am just off to the shops, dear. Call me later!',
  'I am in the garden, my hands are all muddy! Talk later, love.',
  'The washing machine is beeping, I have to run! Call me later, sweetie.',
  'I am at the neighbor\'s for coffee. Call me later, dear!',
]
const MIMEY = [
  'Mr. Mime picks up. He mimes carrying heavy shopping bags, then waves: Mom is out.',
  'Mr. Mime picks up and mimes pouring tea: Mom is at the neighbor\'s.',
  'Mr. Mime picks up, mimes digging and planting, and points outside: Mom is in the garden.',
]
// Mom called too soon: busy but warm, or Mr. Mime picking up for her, as { mimey, says }
export function momBusy(random) {
  const mimey = random() < MIMEY_ODDS
  return { mimey, says: t(pick(mimey ? MIMEY : MOM_BUSY, random)) }
}
// Mom ringing on her own: on your birthday, and deep in a night of work, the time like 2:14
export const momBirthday = () => t('Happy birthday, sweetie! 🎂 I baked you a cake. Do not work too hard today!')
export const momNight = (time) => t('Sweetie, it is {time}! Still working? Go to bed, Claude needs rest too.', { time })
// Mom rings at night between these hours, once a night, after this many turns since midnight
export const NIGHT_HOURS = [1, 4]
export const NIGHT_TURNS = 10

// Mom's parcel, once a day on the first call: mostly a berry or a Potion, now and then better
const parcelLine = (item) => t('I sent you a parcel: {item}. Look after yourself!', { item: itemName(item) })
const PARCEL = [['Oran Berry', 30], ['Pecha Berry', 20], ['Potion', 25], ['Razz Berry', 10], ['Super Potion', 10], ['Rare Candy', 5]]
export const parcelItem = (random) => weightedPick(PARCEL, random)
// Two picked and the rarer sent, as a courier's luck now and then has it
const weightOf = (item) => PARCEL.find(([one]) => one === item)[1]
export function betterParcel(random) {
  const [a, b] = [parcelItem(random), parcelItem(random)]
  return weightOf(b) < weightOf(a) ? b : a
}
