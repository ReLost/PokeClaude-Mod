// The bonds with friends: a friend's gesture, a visit, a Mystery box of theirs opened, their
// thanks or cheer, adds its points to the bond with their trainer number, and a bond reaching
// a new rank says so. The ranks are friends.js's.

import { BOND_POINTS, bondsOf, friendsOf, rankOf } from '../friends.js'
import { isTrainerId } from '../mystery.js'
import { panesChanged } from './panes.js'
import { smallToast } from './toasts.js'
import { t } from '../i18n.js'
import { BONDS_KEY, FRIENDS_KEY, TRAINER_ID_KEY } from '../storekeys.js'

// The friend a trainer number is, or null for one not added or from an older code
export async function friendNumbered($, trainer) {
  return friendsOf(await $.store.get(FRIENDS_KEY)).find((f) => f.trainer === trainer) ?? null
}

// A gesture of your own, as debug lets you open, bonds you with no one
export async function addBond($, trainer, gesture) {
  if (!isTrainerId(trainer) || trainer === (await $.store.get(TRAINER_ID_KEY))) return
  const bonds = bondsOf(await $.store.get(BONDS_KEY))
  const was = bonds[trainer] ?? 0
  const now = was + BOND_POINTS[gesture]
  await $.store.set(BONDS_KEY, { ...bonds, [trainer]: now })
  panesChanged()
  const friend = await friendNumbered($, trainer)
  if (friend && rankOf(now) !== rankOf(was)) smallToast($, t('💞 You and {name} are {together} now!', { name: friend.name, together: t(rankOf(now).together) }))
}
