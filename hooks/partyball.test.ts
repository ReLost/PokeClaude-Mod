import { test, expect } from '../tests/kit.ts'
import { PARTY_BOX, run, runningAgents, spawnOf, startedWith } from '../tests/helpers.ts'
import { BALL_COLORS, joinParty, partyStamps } from './party.js'
import { ballNamed } from './keyitems.js'
import { renewedBall } from './play/battling.js'

// The first subagent a party mon comes out for: Professor Oak says how its Poké Ball goes

const toldOf = (saved: Record<string, any>) => (saved.oakNotes ?? []).filter((note: { text: string }) => note.text.startsWith('A subagent!'))

test('the first subagent a party mon comes out for, Professor Oak says how its ball goes, once', async ($, on) => {
  runningAgents(on)
  const saved: Record<string, any> = { wander: false, stats: structuredClone(PARTY_BOX) }
  const { clock } = await startedWith($, on, saved, 0)
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(1000)
  expect(saved.loreTold).toContain('party-ball')
  expect(toldOf(saved)).toHaveLength(1)
  expect(toldOf(saved)[0].text).toContain('On a narrow pane it waits in its ball.')
  await $.agent.spawn(spawnOf('t2'))
  await clock.advance(1000)
  expect(toldOf(saved)).toHaveLength(1)
})

test('a subagent with no party mon to come out tells nothing yet', async ($, on) => {
  runningAgents(on)
  const saved: Record<string, any> = { wander: false }
  const { clock } = await startedWith($, on, saved, 0)
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(1000)
  expect(saved.loreTold ?? []).not.toContain('party-ball')
})

// The ball a mon was caught in: risen to a prized one caught in till it joins the party, then kept

test("a catch of a kind owned raises its plain ball to a prized one till it joins the party, which keeps the one it has for good", async ($, on) => {
  const poke = { xp: 125, caught: true, ball: 'Poké Ball' }
  // A plain ball never takes another's place, from 1.4.8; one of Kurt's or a Master Ball does
  expect(renewedBall(poke, 'Great Ball', false)).toBe(poke)
  expect(renewedBall(poke, 'Poké Ball', false)).toBe(poke)
  expect(renewedBall(poke, undefined, false)).toBe(poke)
  expect(renewedBall(poke, 'Heavy Ball', false)).toEqual({ ...poke, ball: 'Heavy Ball' })
  expect(renewedBall(poke, 'Master Ball', false)).toEqual({ ...poke, ball: 'Master Ball' })
  expect(renewedBall({ xp: 64 }, 'Lure Ball', false)).toEqual({ xp: 64, ball: 'Lure Ball' })
  // The Friend Ball's mon a friend at once, one friendlier already as it is
  expect(renewedBall(poke, 'Friend Ball', false)).toEqual({ ...poke, ball: 'Friend Ball', friendship: 200 })
  expect(renewedBall({ ...poke, friendship: 210 }, 'Friend Ball', false)).toEqual({ ...poke, ball: 'Friend Ball', friendship: 210 })
  // A prized ball keeps its place against another prized one
  // Of the party now: the one it has kept for good, or, from before mons kept theirs, the Poké Ball
  // it's told in
  expect(renewedBall(poke, 'Great Ball', true)).toEqual({ ...poke, ballKept: true })
  expect(renewedBall({ xp: 64 }, 'Ultra Ball', true)).toEqual({ xp: 64, ball: 'Poké Ball', ballKept: true })
  const kept = { ...poke, ballKept: true }
  expect(renewedBall(kept, 'Ultra Ball', false)).toBe(kept)
  expect(renewedBall(kept, 'Moon Ball', false)).toBe(kept)
  // One in a ball of Kurt's or a Master Ball keeps it, party or not
  for (const prized of ['Moon Ball', 'Master Ball']) {
    const record = { ...poke, ball: prized }
    expect(renewedBall(record, 'Ultra Ball', false)).toBe(record)
    expect(renewedBall(record, 'Fast Ball', false)).toBe(record)
    expect(renewedBall(record, 'Ultra Ball', true)).toEqual({ ...record, ballKept: true })
  }
  // Joining the party keeps it, as a party add does, one from before mons kept theirs as a Poké Ball
  const saved: Record<string, any> = { wander: false, stats: { pikachu: { xp: 12 ** 3 }, pidgey: { xp: 5 ** 3, caught: true, ball: 'Great Ball' }, rattata: { xp: 4 ** 3, caught: true }, spearow: { xp: 4 ** 3, caught: true, ball: 'Lure Ball' } }, partyPicks: [] }
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'party add pidgey')
  await run($, 'party add rattata')
  await clock.advance(100)
  expect(saved.stats.pidgey).toMatchObject({ ball: 'Great Ball', ballKept: true })
  expect(saved.stats.rattata).toMatchObject({ ball: 'Poké Ball', ballKept: true })
  // Put on show it has joined too, so its ball is kept
  await run($, 'spearow')
  await clock.advance(100)
  expect(saved.stats.spearow).toMatchObject({ ball: 'Lure Ball', ballKept: true })
})

test("a party ball is drawn in the colors of the ball its mon was caught in, a Poké Ball's for none", () => {
  const party = joinParty([], 'a1', 0)
  const drawn = (shellOf?: (id: string) => { R: number; h: number } | null) => JSON.stringify(partyStamps(party, 500, { columns: 40, ground: 20, ...(shellOf ? { shellOf } : {}) }))
  const { top, mark } = ballNamed('Great Ball')
  expect(drawn((id) => (id === 'a1' ? { R: top, h: mark } : null))).toContain(String(top))
  expect(drawn()).not.toContain(String(top))
  expect(drawn()).toContain(String(BALL_COLORS.R))
})
