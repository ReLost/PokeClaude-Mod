// Once a month Professor Oak gets a name wrong, as he does in the games, and owns up to it the
// next time he speaks: he calls you Blue, his grandson, or your mon by another kind of its type.
// Each answered turn counts toward it under oakMixup as { month, turns, told }, and the turn
// mixupTurn names queues his slip and, after it, his apology, by one session. Cozy mode sets it
// aside.

import { DEX, dexKey } from '../dex.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { MON_TYPES } from '../types.js'
import { hashBy } from '../periods.js'
import { oakNewsOf, oakTells } from './guide.js'
import { claimed, claimedAsRead } from './saving.js'
import { turnsToward } from './turnsteps.js'
import { trainerNameOf } from './trainer.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { OAK_MIXUP_CLAIM_KEY, OAK_MIXUP_KEY, OAK_NEWS_KEY, OAK_SLIPS_CLAIM_KEY, OAK_SLIPS_KEY, TRAINER_KEY } from '../storekeys.js'

export const MIXUP = 'mixup:'
export const MIXUP_SORRY = 'mixup-sorry:'

// A whole number from the month, the same in every session
const SEED = 11
const hashOf = (month) => hashBy(month, SEED)
// The answered turn of the month his slip comes on: the 20th to the 39th
export const mixupTurn = (month) => 20 + (hashOf(month) % 20)

// Another kind sharing the mon's first type, picked by the month, or any other kind with none
export function wrongMon(mon, month) {
  const type = (MON_TYPES[dexKey(mon)] ?? [])[0]
  const kin = DEX.filter((key) => key !== dexKey(mon) && (!type || MON_TYPES[key]?.[0] === type))
  const pool = kin.length > 0 ? kin : DEX.filter((key) => key !== dexKey(mon))
  return pool[hashOf(month) % pool.length]
}

// His slip and his apology as news: of you, by your name, or of your mon, by its kind and the
// wrong one; parts kept encoded, as a name may hold a colon
const encode = (parts) => parts.map(encodeURIComponent).join(':')
export const slipNews = (parts) => MIXUP + encode(parts)
export const sorryNews = (parts) => MIXUP_SORRY + encode(parts)

// The month whose slip and apology are both behind this session: only then is the record left
// unread for the rest of it
let doneIn = null
export async function monthlyMixup($) {
  if (S.choosing || S.cozy || !isOpen('collection')) return
  const month = dayKey(S.nowMs).slice(0, 7)
  if (doneIn === month) return
  const saved = await $.store.get(OAK_MIXUP_KEY)
  // A slip told whose apology is still due keeps its record across the month's turn
  const mixup = saved?.month === month || (saved?.told && Array.isArray(saved.sorry)) ? saved : { month, turns: 0, told: false }
  // His apology waits for the slip to have been told, so it comes as his next news, not under it
  if (mixup.told) return sorryWhenTold($, mixup, month)
  const { turns, due, record } = await turnsToward($, OAK_MIXUP_KEY, mixup, 'month', month, mixupTurn(month))
  if (!due || !(await claimed($, OAK_MIXUP_CLAIM_KEY))) return
  const name = trainerNameOf(String((await $.store.get(TRAINER_KEY)) ?? ''))
  // You, by name, every other month, and your mon otherwise or with no name kept; a mon past the
  // 151 he knows has him slip on your name, or with none, no slip this time
  const known = DEX.includes(dexKey(S.mon))
  const parts = name && (hashOf(month) % 2 === 0 || !known) ? ['you', name] : known ? ['mon', S.mon, wrongMon(S.mon, month)] : null
  if (!parts) return
  await $.store.set(OAK_MIXUP_KEY, { ...record, turns, told: true, sorry: parts })
  await oakTells($, slipNews(parts))
}

// Once the slip has left his queue, told, the apology goes in and the month is done with it
async function sorryWhenTold($, mixup, month) {
  if (!Array.isArray(mixup.sorry)) {
    doneIn = month
    return
  }
  if (oakNewsOf(await $.store.get(OAK_NEWS_KEY)).includes(slipNews(mixup.sorry))) return
  if (!(await claimed($, OAK_MIXUP_CLAIM_KEY))) return
  const { sorry, ...rest } = mixup
  await $.store.set(OAK_MIXUP_KEY, rest)
  await oakTells($, sorryNews(sorry))
  // The month it was of, so one carried over leaves this month's slip still to come
  doneIn = mixup.month
}

// Kinds he takes for what old rumours made of them, once caught, in Cozy mode too: a Marill for
// Pikablu, the blue Pikachu, and a Raichu for one that evolves once more, into Gorochu. He owns up
// at his next news, one slip at a time, by one session. Kept under oakSlips as { [id]: 'slip' or
// 'sorry' }; a session reads it only once such a kind is caught, and not again while those caught
// are all owned up to.
const SLIPS = { pikablu: 'marill', gorochu: 'raichu' }
export const rumourSlip = (id) => MIXUP + id
export const rumourSorry = (id) => MIXUP_SORRY + id
let settledFor = ''
export async function rumourSlips($) {
  const due = Object.keys(SLIPS).filter((id) => S.caughtKinds.includes(SLIPS[id]))
  if (S.choosing || due.length === 0 || due.join() === settledFor) return
  const saved = await $.store.get(OAK_SLIPS_KEY)
  const slips = saved && typeof saved === 'object' ? saved : {}
  // One he slipped over and hasn't owned up to yet comes first, before a new slip
  const id = due.find((one) => slips[one] === 'slip') ?? due.find((one) => slips[one] !== 'sorry')
  if (!id) {
    settledFor = due.join()
    return
  }
  const slipped = slips[id] === 'slip'
  if (slipped && oakNewsOf(await $.store.get(OAK_NEWS_KEY)).includes(rumourSlip(id))) return
  if (!(await claimedAsRead($, OAK_SLIPS_CLAIM_KEY, OAK_SLIPS_KEY, saved))) return
  await $.store.set(OAK_SLIPS_KEY, { ...slips, [id]: slipped ? 'sorry' : 'slip' })
  await oakTells($, slipped ? rumourSorry(id) : rumourSlip(id))
}
const SLIP_WORDS = {
  [rumourSlip('pikablu')]: 'A blue Pikachu! The Pikablu from the rumours, at last! Wait till I tell the other professors!',
  [rumourSorry('pikablu')]: "Forgive me! That was a Marill, a water mouse, not a Pikachu. Marill appeared in the 1998 anime short Pikachu's Vacation, a year before Gold and Silver, and fans who saw it took it for a blue Pikachu and called it Pikablu. It seems I did too!",
  [rumourSlip('gorochu')]: 'A Raichu! Watch it closely: my notes say it evolves once more, into a mighty Gorochu!',
  [rumourSorry('gorochu')]: "About Gorochu: forget what I said! Those were notes from an old draft. Gorochu was planned as Raichu's evolution and turns up in a 1997 test version of Gold and Silver, but it was cut. Raichu is as far as it goes.",
}

// His words for a slip or an apology, or null for news of another kind
export function mixupNewsOf(news) {
  if (Object.hasOwn(SLIP_WORDS, news)) return { cozy: true, show: null, says: t(SLIP_WORDS[news]) }
  const sorry = news.startsWith(MIXUP_SORRY)
  if (!sorry && !news.startsWith(MIXUP)) return null
  const [who, ...rest] = news.slice(sorry ? MIXUP_SORRY.length : MIXUP.length).split(':').map(decodeURIComponent)
  if (who === 'you' && rest.length === 1) {
    const [name] = rest
    return {
      cozy: false,
      show: null,
      says: sorry
        ? t('Wait, did I call you Blue earlier? That is my grandson! Forgive me, {name}, so many trainers in my head.', { name })
        : t('Ah, Blue! Good to see you working so hard. Keep it up!'),
    }
  }
  if (who === 'mon' && rest.length === 2 && rest.every((key) => DEX.includes(dexKey(key)))) {
    const [mon, wrong] = rest.map(displayName)
    return {
      cozy: false,
      show: null,
      says: sorry
        ? t('Hm, {wrong}? I meant {mon}, of course! Forgive an old professor, so many Pokémon in my head.', { wrong, mon })
        : t('How is your {wrong} doing? Taking good care of it, I hope!', { wrong }),
    }
  }
  return null
}
