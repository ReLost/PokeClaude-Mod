// Runs of tool calls: the most in a row that went through and the most that failed, and the time
// of work without a failed call. A run is a line of work, so each session keeps its own: two
// sessions open at once interleave their calls, and one writing its run over the other's would
// hand the next restart a run neither of them had. The runs stand in the save under callRuns as
// { [session id]: { ok, fail, at } }, the few written last, by the session's own id, the same
// across /reload-plugins. A session takes up its own run as it loads, so a reload carries straight
// on; a new one takes up the run of the session that ended a turn last among those no longer open,
// so a restart carries a run on and a run still going on in another session is never forked.

import { S } from '../state.js'
import { tallyLater } from './journaling.js'
import { markId, SESSION_GONE_MS } from './sessions.js'
import { CALL_RUNS_KEY, SESSIONS_KEY } from '../storekeys.js'

// How many sessions' runs the save keeps, the last to end a turn first
const RUNS_KEPT = 8

// The runs as saved, made sound; a run written before runs were kept by session stands as one
// of no session, the oldest
export function runsOf(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
  const sound = (r) => r && typeof r === 'object' && Number.isInteger(r.ok) && r.ok >= 0 && Number.isInteger(r.fail) && r.fail >= 0
  if (sound(saved)) return { before: { ok: saved.ok, fail: saved.fail, at: 0 } }
  return Object.fromEntries(Object.entries(saved).filter(([, r]) => sound(r)).map(([key, r]) => [key, { ok: r.ok, fail: r.fail, at: Number(r.at) || 0 }]))
}

// A call carries its run on and ends the other, the longest each reached kept for the turn's end.
// A call you turned down or stopped ends neither: it was your choice, not a failure. Not runOn,
// which workdays.js already names for the run of days of work.
export function carryRuns(outcome) {
  if (outcome === 'done') {
    S.okRun += 1
    S.okRunPeak = Math.max(S.okRunPeak, S.okRun)
    S.failRun = 0
  } else if (outcome === 'failed') {
    S.failRun += 1
    S.failRunPeak = Math.max(S.failRunPeak, S.failRun)
    S.okRun = 0
  }
}

// At a turn's end: the time of work without a failed call goes on, or starts over if the turn had
// one; the day keeps the longest of each run, and the save where this session's runs stand, once
// a turn rather than once a call, as a turn makes them by the hundred
export async function keepRuns($, durationMs, failed) {
  S.cleanWorkMs = failed ? 0 : S.cleanWorkMs + (Number(durationMs) || 0)
  tallyLater($, 'bestCleanMs', null, S.cleanWorkMs)
  tallyLater($, 'bestOkRun', null, S.okRunPeak)
  tallyLater($, 'bestFailRun', null, S.failRunPeak)
  S.okRunPeak = S.okRun
  S.failRunPeak = S.failRun
  const runs = { ...runsOf(await $.store.get(CALL_RUNS_KEY)), [await markId($)]: { ok: S.okRun, fail: S.failRun, at: await $.clock.now() } }
  await $.store.set(CALL_RUNS_KEY, Object.fromEntries(Object.entries(runs).sort((a, b) => b[1].at - a[1].at).slice(0, RUNS_KEPT)))
}

// As the save first loads in a session: its own run, or else that of the session that ended a
// turn last among those no longer open. Taken once, so a backup put back later in the session
// leaves the runs going on here as they stand.
export async function takeRuns($) {
  if (S.runsTaken) return
  S.runsTaken = true
  const runs = runsOf(await $.store.get(CALL_RUNS_KEY))
  const me = await markId($)
  const marks = await $.store.get(SESSIONS_KEY)
  const now = await $.clock.now()
  const open = (id) => id !== me && typeof marks?.[id]?.at === 'number' && now - marks[id].at < SESSION_GONE_MS
  const [last] = runs[me] ? [runs[me]] : Object.entries(runs).filter(([id]) => !open(id)).map(([, run]) => run).sort((a, b) => b.at - a.at)
  S.okRun = last?.ok ?? 0
  S.failRun = last?.fail ?? 0
  S.okRunPeak = S.okRun
  S.failRunPeak = S.failRun
}
