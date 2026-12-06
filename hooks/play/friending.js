// Friends: /pokemon friend gives your code and adds a friend's, and a friend's partner drops
// by your scene once a day at most while you work, as friends.js draws it, leaving a berry or a
// Potion and growing your bond.

import { DEX, isCaught } from '../dex.js'
import { focusOn } from '../focus.js'
import { FRIENDS_MAX, friendCode, friendKey, friendsOf, readFriend, sameFriend, statsWords, visitLength } from '../friends.js'
import { gymsOf } from '../gyms.js'
import { dropFor } from '../items.js'
import { dayKey } from '../journal.js'
import { displayName } from '../names.js'
import { SPRITES } from '../frames.js'
import { partnerCanCome, partnerStop } from '../layout.js'
import { S } from '../state.js'
import { inBox } from '../status.js'
import { giveItem } from './bag.js'
import { addBond } from './bonds.js'
import { trainerIdOf } from './gifting.js'
import { smallToast } from './toasts.js'
import { t } from '../i18n.js'
import { DEBUG_KEY, DEX_KEY, FAVORITE_KEY, FRIENDS_KEY, FRIEND_VISITS_KEY, GYMS_KEY, TRAINER_KEY } from '../storekeys.js'

// Your code: your Trainer Card's name, your partner, the card's favorite or the mon on show,
// and your trainer number, Trainer level, badges, and mons caught
export async function ownCode($) {
  const saved = await $.store.get(TRAINER_KEY)
  const name = typeof saved === 'string' && saved ? saved : 'A trainer'
  const favorite = await $.store.get(FAVORITE_KEY)
  const mon = DEX.includes(favorite) && inBox(favorite) ? favorite : DEX.includes(S.mon) ? S.mon : 'pikachu'
  const dex = (await $.store.get(DEX_KEY)) ?? {}
  const stats = { trainer: await trainerIdOf($), level: S.trainerLevel ?? 1, badges: Object.keys(gymsOf(await $.store.get(GYMS_KEY))).length, caught: DEX.filter((key) => isCaught(dex[key])).length }
  return friendCode({ name, mon, variant: S.stats[mon]?.variant === 'shiny' ? 'shiny' : 'default', ...stats })
}

const friendWords = (f) => f.name + ' (' + (f.variant === 'shiny' ? 'shiny ' : '') + displayName(f.mon) + (statsWords(f) ? ', ' + statsWords(f) : '') + ')'

// /pokemon friend [code | remove <name>]: your code and your friends, a friend's code added,
// or one taken off
export async function friendCommand($, typed) {
  const friends = friendsOf(await $.store.get(FRIENDS_KEY))
  if (!typed) {
    const list = friends.length > 0 ? t(' Your friends: {friends}.', { friends: friends.map(friendWords).join(', ') }) : ''
    return { text: t('👥 Your friend code: {code}. Send it to a friend; /pokemon friend <code> adds theirs, and their partner drops by now and then.', { code: await ownCode($) }) + list }
  }
  if (typed.toLowerCase().startsWith('remove ')) {
    const name = typed.slice('remove '.length).trim().toLowerCase()
    const left = friends.filter((f) => f.name.toLowerCase() !== name)
    if (left.length === friends.length) return { text: t('No friend named "{name}".', { name: typed.slice('remove '.length).trim() }) }
    await $.store.set(FRIENDS_KEY, left)
    return { text: t('Taken off your friends.') }
  }
  const found = readFriend(typed)
  if (!found) return { text: t("That doesn't look like a friend code. It starts FRND-, like the one /pokemon friend gives you.") }
  if (typed.trim().toUpperCase() === (await ownCode($)).toUpperCase() || found.trainer === (await trainerIdOf($))) return { text: t("That's your own code. Send it to a friend.") }
  // The same friend's newer code takes the place of the older, whatever name it carries now
  const others = friends.filter((f) => !sameFriend(f, found))
  if (others.length >= FRIENDS_MAX) return { text: t('You have {n} friends already. /pokemon friend remove <name> makes room.', { n: FRIENDS_MAX }) }
  await $.store.set(FRIENDS_KEY, [...others, { ...found, added: S.nowMs }])
  return { text: t('👥 {friend} is your friend now. Their partner drops by now and then while you work.', { friend: friendWords(found) }) }
}

// The friend with key taken off, as the Friends tab's ✕ does
export async function removeFriendKeyed($, key) {
  const friends = friendsOf(await $.store.get(FRIENDS_KEY))
  if (!friends.some((f) => friendKey(f) === key)) return null
  await $.store.set(FRIENDS_KEY, friends.filter((f) => friendKey(f) !== key))
  return t('Taken off your friends.')
}

// A friend's day of visits is kept under their trainer number, or their name from an older code
const visitKey = (f) => (f.trainer ? String(f.trainer) : f.name)

// Once a day at most each, while Claude works and nothing else is on the scene, a friend's
// partner comes, about once in VISIT_ODDS beats; the day's visits are kept across sessions
const VISIT_ODDS = 120
export async function maybeVisit($, random = Math.random) {
  if (S.visitor && !S.visitor.buddy && S.tick - S.visitor.start > visitLength(S.visitor, SPRITES[S.visitor.mon]?.width ?? 0)) S.visitor = null
  if (S.visitor || !S.working || S.wild || focusOn() || random() >= 1 / VISIT_ODDS) return
  await startVisit($, random)
}

// A friend not visited today, their partner on its way in to its columns left of the mon's, as
// layout.js gives them, once the band draws it whole and has the room, the day's visit claimed
// only then; with debug, now
export async function startVisit($, random = Math.random) {
  const today = dayKey(S.nowMs)
  const saved = await $.store.get(FRIEND_VISITS_KEY)
  const visits = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  const waiting = friendsOf(await $.store.get(FRIENDS_KEY)).filter((f) => visits[visitKey(f)] !== today && SPRITES[f.mon])
  if (waiting.length === 0) return null
  const friend = waiting[Math.floor(random() * waiting.length)]
  if (!partnerCanCome(friend)) return null
  await $.store.set(FRIEND_VISITS_KEY, { ...visits, [visitKey(friend)]: today })
  // Its spot as the strip is laid out now; the next draw opens its columns and places it there
  S.visitor = { ...friend, start: S.tick, stop: partnerStop(friend) }
  smallToast($, t("👋 {friend}'s {mon} came to say hi!", { friend: friend.name, mon: displayName(friend.mon) }))
  await giveItem($, dropFor('visit', 'common', random), t("left by {friend}'s {mon}", { friend: friend.name, mon: displayName(friend.mon) }))
  await addBond($, friend.trainer, 'visit')
  return friend
}

// /pokemon visit, debug: a friend's partner comes now
export async function visitCommand($) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  await $.store.delete(FRIEND_VISITS_KEY)
  const friend = await startVisit($)
  return { text: friend ? friendWords(friend) + ' drops by.' : 'No friend can drop by now: /pokemon friend <code> adds one, and a partner needs room beside the mon in a scene drawn whole.' }
}
