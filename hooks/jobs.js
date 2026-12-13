// A job mons from your Box do beside your work, as the dig at the Ruins of Alph and the garden's
// three roles have them: a register of the kinds that do it, each with its gifts out of GIFT_MOST,
// its power, how fast it works; its stamina, how much work before it tires; its rest, how soon it's
// rested again; and its knack; ranks its work reaches, a little faster each; and the helpers taking
// turns by themselves, the next rested one, the fastest, stepping in as one tires, unless one is
// picked by hand or none is. A job counts its work in its own measure, the dig's in your work's
// time, the garden's in waterings. A job's state is { helper, auto, helpers }, helpers each helper's
// { dug, at, total }: the work it did since it last rested, when it last worked, and all it ever
// did, under the name the dig first saved it by.
import { dexKey } from './dex.js'

export const GIFT_MOST = 5

// The job of a register, kinds each [power, stamina, rest, knack]; its ranks, each { name, at, pace }
// from none; and its measures by the gifts: pace(power), how much faster than you alone it works,
// stamina(stamina), the work before it tires, and rest(rest), how long it rests from its last work
// How far ahead of now a helper's last work may be as another session's clock runs a little ahead
// of this one's, now for it being that time; further ahead, a clock was set wrong
const AHEAD_MS = 10 * 60 * 1000
const nowFor = (helper, now) => (helper && helper.at > now && helper.at - now <= AHEAD_MS ? helper.at : now)
// How many times as fast the helpers of every job rest, as one at the Pokémon Center has them in
// this session, set by play/centerwork.js as it settles; a job not eased, the Center's own, rests as
// ever
let restEased = 1
export function easeRest(pace) {
  restEased = pace
}
export function jobOf({ kinds, ranks, pace, stamina, rest, eased = true }) {
  const can = (name) => Boolean(kinds[dexKey(name)])
  function giftsOf(name) {
    const [power, staminaGift, restGift, knack] = kinds[dexKey(name)]
    return { power, stamina: staminaGift, rest: restGift, knack }
  }
  const rankOf = (state, name) => ranks.filter((rank) => (state.helpers[name]?.total ?? 0) >= rank.at).at(-1)
  const paceOf = (state, name) => pace(giftsOf(name).power) * rankOf(state, name).pace
  const staminaOf = (name) => stamina(giftsOf(name).stamina)
  const restOf = (name) => rest(giftsOf(name).rest) / (eased ? restEased : 1)

  // A helper's work since it last rested, none once its rest has gone by since it last worked, or
  // once it last worked well ahead of now, as a clock set wrong had it; spent, it rests till then
  const doneOf = (state, name, now) => {
    const helper = state.helpers[name]
    const then = nowFor(helper, now)
    return helper && then >= helper.at && then - helper.at < restOf(name) ? helper.dug : 0
  }
  const isResting = (state, name, now) => doneOf(state, name, now) >= staminaOf(name)
  const strengthOf = (state, name, now) => 1 - doneOf(state, name, now) / staminaOf(name)

  // The helper that takes over: the fastest of those rested, then the one with the most strength left
  function nextHelper(state, helping, now) {
    const rested = helping.filter((name) => !isResting(state, name, now))
    return rested.sort((a, b) => paceOf(state, b) - paceOf(state, a) || strengthOf(state, b, now) - strengthOf(state, a, now) || a.localeCompare(b))[0] ?? null
  }
  // The helpers taking turns: with none working, none picked or the one picked resting or gone, the
  // next rested one steps in, the one picked staying while none is rested
  const canHelp = (state, name, helping, now) => Boolean(name) && helping.includes(name) && !isResting(state, name, now)
  function rotated(state, helping, now) {
    if (!state.auto || canHelp(state, state.helper, helping, now)) return state
    return { ...state, helper: nextHelper(state, helping, now) ?? state.helper }
  }
  // The one that works a turn, the helpers having taken turns
  function workerOf(state, helping, now) {
    const turned = rotated(state, helping, now)
    return canHelp(turned, turned.helper, helping, now) ? turned.helper : null
  }

  // A turn's work, those that may help given: done at the helper's pace while it isn't resting, as
  // far as its strength lasts and the rest at your own, the helper tiring by it and its total
  // growing, and with the helpers taking turns, the next stepping in before and after. The state
  // so moved on, the work it came to, and how much of it the helper did at its pace.
  function workOn(state, work, { helping, now }) {
    const turned = rotated(state, helping, now)
    const helper = workerOf(state, helping, now)
    if (!helper) return { state: turned, done: work, paced: 0 }
    const paced = Math.min(work, staminaOf(helper) - doneOf(turned, helper, now))
    const done = paced * paceOf(turned, helper) + (work - paced)
    const did = { dug: doneOf(turned, helper, now) + paced, at: nowFor(turned.helpers[helper], now), total: (turned.helpers[helper]?.total ?? 0) + paced }
    return { state: rotated({ ...turned, helpers: { ...turned.helpers, [helper]: did } }, helping, now), done, paced }
  }

  // The helpers as saved, each a kind of the register with its work kept in range
  const helperOf = (name, helper) => ({
    dug: Math.min(staminaOf(name), Math.max(0, helper.dug)),
    at: helper.at,
    total: Number.isFinite(helper.total) ? Math.max(0, helper.total) : 0,
  })
  const helpersOf = (saved) =>
    saved && typeof saved === 'object' && !Array.isArray(saved)
      ? Object.fromEntries(
          Object.entries(saved)
            .filter(([name, helper]) => can(name) && Number.isFinite(helper?.dug) && Number.isFinite(helper?.at))
            .map(([name, helper]) => [name, helperOf(name, helper)]),
        )
      : {}

  return { kinds, ranks, can, giftsOf, rankOf, paceOf, staminaOf, restOf, isResting, strengthOf, nextHelper, rotated, workerOf, workOn, helpersOf }
}

// A job's state as saved, its helpers each a kind of its register with its work kept in range,
// taking turns unless saved otherwise
export const jobStateOf = (job, saved) => ({ helper: typeof saved?.helper === 'string' ? saved.helper : null, auto: saved?.auto !== false, helpers: job.helpersOf(saved?.helpers) })
