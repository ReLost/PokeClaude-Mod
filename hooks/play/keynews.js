// Key items told as they come, across sessions: a toast saying what one does, or naming
// several, a note in the Journal, and Professor Oak under the scene, his button opening the
// Bag once it's open. What a save holds as it first meets this is told already. Cozy mode
// tells only its balls, the rest waiting till it ends.

import { RODS, rodNow } from '../fishing.js'
import { BALLS, KEY_ITEMS, keyItemsHeld, MASTER_BALL, whenOf as gearWhen } from '../keyitems.js'
import { S } from '../state.js'
import { andList } from '../texts.js'
import { isWon } from '../story.js'
import { isOpen } from '../trainerlevel.js'
import { oakTells } from './guide.js'
import { note } from './journaling.js'
import { toast } from './toasts.js'
import { bySurface, termWords } from '../surface.js'
import { itemName, t } from '../i18n.js'
import { KEYS_TOLD_KEY } from '../storekeys.js'

// Each key item and rod but the Poké Ball and the Old Rod you start with
const GEAR = [...BALLS.filter((ball) => ball.badges > 0), MASTER_BALL, ...Object.values(KEY_ITEMS), ...RODS.filter((rod) => rod.badges > 0)]
const BALL_NAMES = [...BALLS, MASTER_BALL].map((ball) => ball.name)
const gearNamed = (name) => GEAR.find((gear) => gear.name === name)

// The key items and the rod held, by their names
const gearHeld = () => [...keyItemsHeld().map((item) => item.name), ...(rodNow().badges > 0 ? [rodNow().name] : [])]

export const the = (name) => (name.startsWith('HM ') ? name : t('the {item}', { item: itemName(name) }))
// When one came, like "with the second badge": a story beat won that gives it says who from.
// A Master Ball once the Hall of Fame is won is the Hall of Fame's.
const storyGave = (name) => !(name === MASTER_BALL.name && S.league.fame.length > 0) && S.storyBeats.find((beat) => beat.reward?.key?.name === name && isWon(S.story, beat.key))
const whenOf = (name) => {
  const beat = storyGave(name)
  return beat ? t('from {giver}', { giver: beat.reward.key.from }) : t(gearWhen(gearNamed(name)))
}

// Like "You got HM Flash at 10 species caught! At caves, more of their own mons.", or for
// several, what they are and where they're told of
function newsWords(names) {
  const told = isOpen('bag')
    ? bySurface('New key items: {items}! The Bag tells what each does.', 'New key items: {items}! /pokemon bag tells what each does.')
    : bySurface('New key items: {items}! The Bag tells what each does once it opens.', 'New key items: {items}! /pokemon bag tells what each does once it opens.')
  if (names.length > 1) return t(told, { items: andList(names.map(the)) })
  const does = t(gearNamed(names[0]).does)
  return t('You got {item} {when}! {does}.', { item: the(names[0]), when: whenOf(names[0]), does: does[0].toUpperCase() + does.slice(1) })
}

// Professor Oak's news of key items, as saved, like "key:Ultra Ball|HM Surf", as he tells it,
// or null
const NEWS = 'key:'
export const keyNews = (names) => NEWS + names.join('|')
export function keyNewsOf(news) {
  if (typeof news !== 'string' || !news.startsWith(NEWS)) return null
  const names = news.slice(NEWS.length).split('|')
  if (!names.every(gearNamed)) return null
  // One with words of its own, as the Bicycle's, told with them and its own button
  const own = names.length === 1 ? gearNamed(names[0]).oak : null
  if (own) return { cozy: false, show: own.show, says: t(termWords(own)) }
  return {
    cozy: names.every((name) => BALL_NAMES.includes(name)),
    show: isOpen('bag') && !S.cozy ? { key: 'open-bag', label: '🎒 Open the Bag' } : null,
    says: newsWords(names),
  }
}

// The key items held and not yet told, told, as the load and the sync find them, and a story
// beat as it gives one, one tell after another in this session, so two never tell them both
let keyWrites = Promise.resolve()
export function tellKeyItems($) {
  const told = keyWrites.then(() => tellNew($))
  keyWrites = told.catch(() => {})
  return told
}

async function tellNew($) {
  const saved = await $.store.get(KEYS_TOLD_KEY)
  if (!Array.isArray(saved)) return $.store.set(KEYS_TOLD_KEY, gearHeld())
  const told = saved.filter((name) => typeof name === 'string')
  const fresh = gearHeld().filter((name) => !told.includes(name) && (!S.cozy || BALL_NAMES.includes(name)))
  if (fresh.length === 0) return
  // Told before telling, so no other session tells them again
  await $.store.set(KEYS_TOLD_KEY, [...told, ...fresh])
  // One the story gave, Oak tells with the rest of its reward, and the Hall of Fame's Master
  // Ball with the Champion's news
  const unsaid = fresh.filter((name) => !storyGave(name) && !(name === MASTER_BALL.name && S.league.fame.length > 0))
  // A toast for those alone he doesn't tell here, as his telling is in a toast too in a terminal
  const toasted = fresh.filter((name) => !unsaid.includes(name))
  if (toasted.length > 0) toast($, '🔑 ' + newsWords(toasted))
  for (const name of fresh) note($, 'item', t('Got {item} {when}', { item: the(name), when: whenOf(name) }))
  // One with words of its own he tells on its own, after the rest
  const plain = unsaid.filter((name) => !gearNamed(name).oak)
  if (plain.length > 0) await oakTells($, keyNews(plain))
  for (const name of unsaid.filter((name) => gearNamed(name).oak)) await oakTells($, keyNews([name]))
}
