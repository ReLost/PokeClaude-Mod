import { test, expect } from '../tests/kit.ts'
import { HOUR, PANE, run, startedWith } from '../tests/helpers.ts'
import { gagOf, GAGS, TEAM_STAY } from './teamgags.js'
import { stepTeamVisit, teamVisitors } from './play/teamvisits.js'
import { teamVisit } from './scene.js'
import { walkInTicks } from './friends.js'
import { SPRITES } from './frames.js'
import { DEX } from './dex.js'
import { xpAt } from './levels.js'
import { S } from './state.js'

// A team mon dropping by, its gag, and the mon on show greeting it

const FULL = { value: 100, at: 0 }

test('each gag is for kinds the scene can draw, and a kind with none has none', () => {
  // The gen 1 ones built in; a later one, as Igglybuff, comes as a custom mon fetched
  for (const mon of Object.keys(GAGS).filter((key) => DEX.includes(key))) expect(SPRITES[mon]).toBeDefined()
  expect(gagOf('gengar')).toBe('prank')
  expect(gagOf('jigglypuff')).toBe('sing')
  expect(gagOf('pidgey')).toBeNull()
  // Only a kind with a gag of its own drops by
  expect(gagOf('mrmime')).toBe('wall')
  expect(gagOf('clefable')).toBe('dance')
})

test("a gag does its thing to the mon on show once, at its cue: Snorlax's yawn catches, Gengar's prank startles", () => {
  const was = { visitor: S.visitor, yawnUntil: S.yawnUntil, reaction: S.reaction, reactionUntil: S.reactionUntil, tick: S.tick, mon: S.mon }
  try {
    S.tick = 10000
    S.mon = 'haunter'
    const arrived = (mon: string, stayed: number) => S.tick - walkInTicks(SPRITES[mon].width, 0) - stayed
    S.visitor = { mon: 'snorlax', team: true, gag: 'yawn', start: arrived('snorlax', 99), stop: 0, stay: TEAM_STAY, cued: false }
    stepTeamVisit()
    expect(S.visitor.cued).toBe(false)
    S.tick += 1
    stepTeamVisit()
    expect(S.visitor.cued).toBe(true)
    expect(S.yawnUntil).toBeGreaterThan(S.tick)
    // Left puzzled, the "?" of a search, never the "!" it calls you over with
    S.visitor = { mon: 'gengar', team: true, gag: 'prank', start: arrived('gengar', 140), stop: 0, stay: TEAM_STAY, cued: false }
    stepTeamVisit()
    expect(S.reaction).toBe('search')
    expect(S.reactionUntil).toBeGreaterThan(S.tick)
  } finally {
    Object.assign(S, was)
  }
})

test("the team's visitors are its mons not on show and not out as buddies", () => {
  const was = { mon: S.mon, buddies: S.buddies, partyPicks: S.partyPicks, stats: S.stats }
  try {
    Object.assign(S, { mon: 'haunter', buddies: [], partyPicks: ['haunter', 'gengar', 'pikachu', 'meowth'], stats: { haunter: { xp: xpAt(30), caught: true }, gengar: { xp: xpAt(30), caught: true }, pikachu: { xp: xpAt(30), caught: true }, meowth: { xp: xpAt(30), caught: true } } })
    // Pikachu has no gag of its own, so it never drops by
    expect(teamVisitors()).toEqual(['gengar', 'meowth'])
  } finally {
    Object.assign(S, was)
  }
})

test('every gag plays out on the desktop pane from walking in to walking off, the pane drawing all along', { timeoutMs: 180000 }, async ($, on) => {
  const saved: Record<string, any> = { debug: true, mon: 'haunter', showAll: true, wander: false, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop', viewport: { columns: 200, rows: 60 }, props: { ...PANE.props, bodyColumns: 200 } })
  await clock.advance(500)
  for (const mon of ['gengar', 'voltorb', 'magikarp', 'ditto', 'abra', 'psyduck', 'snorlax', 'machop', 'jigglypuff', 'slowpoke', 'mrmime', 'meowth', 'onix', 'exeggcute', 'porygon', 'farfetchd', 'clefairy']) {
    expect(await run($, 'teamvisit ' + mon)).toBe('A team mon drops by.')
    for (let k = 0; k < 10; k++) {
      await clock.advance(2000)
      expect(JSON.stringify(await view.drawn())).not.toContain('drawn by Claude Code')
    }
  }
})

test('every gag shows something of its own over its stay: what it draws, how it moves, or how it looks', () => {
  const was = { mon: S.mon, variant: S.variant, x: S.x, columns: S.columns }
  try {
    Object.assign(S, { mon: 'haunter', variant: 'default', x: 60, columns: 120 })
    const kinds = [...new Set(Object.values(GAGS))]
    for (const gag of kinds) {
      const mon = Object.keys(GAGS).find((key) => GAGS[key] === gag && SPRITES[key])
      const shown = Array.from({ length: TEAM_STAY }, (_, stayed) => teamVisit({ mon, variant: 'default', team: true, gag, stop: 10, stay: TEAM_STAY }, 10, stayed))
      // Something drawn, a step, a hop, a lift, a fade, a hiding, or another shape
      const tells = shown.some((s) => s.stamps?.length > 0 || s.dx > 0 || s.hop || s.rise > 0 || s.fade > 0 || s.hidden || s.asMon || s.facing)
      expect([gag, tells]).toEqual([gag, true])
    }
  } finally {
    Object.assign(S, was)
  }
})
