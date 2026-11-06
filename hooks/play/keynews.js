// Key items told as they come, across sessions: a toast saying what one does, or naming
// several, a note in the Journal, and Professor Oak under the scene, his button opening the
// Bag once it's open. What a save holds as it first meets this is told already. Cozy mode
// tells only its balls, the rest waiting till it ends.

import { RODS, rodNow } from '../fishing.js'
import { BALLS, KEY_ITEMS, keyItemsHeld, MASTER_BALL } from '../keyitems.js'
import { andList } from '../names.js'
import { S } from '../state.js'
import { isWon } from '../story.js'
import { isOpen } from '../trainerlevel.js'
import { oakTells } from './guide.js'
import { note } from './journaling.js'
import { toast } from './toasts.js'

// Each key item and rod but the Poké Ball and the Old Rod you start with
const GEAR = [...BALLS.filter((ball) => ball.badges > 0), MASTER_BALL, ...Object.values(KEY_ITEMS), ...RODS.filter((rod) => rod.badges > 0)]
const BALL_NAMES = [...BALLS, MASTER_BALL].map((ball) => ball.name)
const gearNamed = (name) => GEAR.find((gear) => gear.name === name)

// The key items and the rod held, by their names
const gearHeld = () => [...keyItemsHeld().map((item) => item.name), ...(rodNow().badges > 0 ? [rodNow().name] : [])]

const the = (name) => (name.startsWith('HM ') ? name : 'the ' + name)
// When one came, like "with the second badge": a story beat won that gives it says who from.
// A Master Ball once the Hall of Fame is won is the Hall of Fame's.
const storyGave = (name) => !(name === MASTER_BALL.name && S.league.fame.length > 0) && S.storyBeats.find((beat) => beat.reward?.key?.name === name && isWon(S.story, beat.key))
const whenOf = (name) => {
  const beat = storyGave(name)
  return beat ? 'from ' + beat.reward.key.from : gearNamed(name).when
}

// Like "You got HM Flash at 10 species caught! At caves, more of their own mons.", or for
// several, what they are and where they're told of
function newsWords(names) {
  if (names.length > 1) return 'New key items: ' + andList(names.map(the)) + '! The Bag tells what each does' + (isOpen('bag') ? '.' : ' once it opens.')
  const { does } = gearNamed(names[0])
  return 'You got ' + the(names[0]) + ' ' + whenOf(names[0]) + '! ' + does[0].toUpperCase() + does.slice(1) + '.'
}

// Professor Oak's news of key items, as saved, like "key:Ultra Ball|HM Surf", as he tells it,
// or null
const NEWS = 'key:'
export const keyNews = (names) => NEWS + names.join('|')
export function keyNewsOf(news) {
  if (typeof news !== 'string' || !news.startsWith(NEWS)) return null
  const names = news.slice(NEWS.length).split('|')
  if (!names.every(gearNamed)) return null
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
  const saved = await $.store.get('keysTold')
  if (!Array.isArray(saved)) return $.store.set('keysTold', gearHeld())
  const told = saved.filter((name) => typeof name === 'string')
  const fresh = gearHeld().filter((name) => !told.includes(name) && (!S.cozy || BALL_NAMES.includes(name)))
  if (fresh.length === 0) return
  // Told before telling, so no other session tells them again
  await $.store.set('keysTold', [...told, ...fresh])
  toast($, '🔑 ' + newsWords(fresh))
  for (const name of fresh) note($, 'item', 'Got ' + the(name) + ' ' + whenOf(name))
  // One the story gave, Oak tells with the rest of its reward, and the Hall of Fame's Master
  // Ball with the Champion's news
  const unsaid = fresh.filter((name) => !storyGave(name) && !(name === MASTER_BALL.name && S.league.fame.length > 0))
  if (unsaid.length > 0) await oakTells($, keyNews(unsaid))
}
