// The answered turns counted toward an event of the week or the month, each under its own store
// key as { <field>: period, from, ... }: from is the save's count of answered turns as the
// period began, and the turns since are that count's rise. turnsTotal is counted every answered
// turn anyway, so nothing is written for the counting itself but the one line a period begins,
// and a session restarted or a mod reloaded counts on from the same place.

import { S } from '../state.js'
import { TURNS_TOTAL_KEY } from '../storekeys.js'

// The save's answered turns, as this session counted them or, before its first, as saved
export async function turnsNow($) {
  return Number.isFinite(S.turnsTotal) ? S.turnsTotal : Number(await $.store.get(TURNS_TOTAL_KEY)) || 0
}

// This turn counted toward key's event: the turns of period so far, whether the event is due
// now, and the record as kept, which a caller's own write builds on so from is never dropped.
// record is the event as read, field the name its period is kept under, at the turn it comes on.
export async function turnsToward($, key, record, field, period, at) {
  const total = await turnsNow($)
  // A count begun past the save's own, as a backup restored leaves it, begins again
  const begun = record[field] === period && Number.isFinite(record.from) && record.from <= total
  const from = begun ? record.from : total - 1
  const kept = { ...record, [field]: period, from }
  if (!begun) await $.store.set(key, kept)
  const turns = total - from
  return { turns, due: turns >= at, record: kept }
}
