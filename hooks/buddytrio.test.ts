import { test, expect } from '../tests/kit.ts'
import { drawScene } from './band.js'
import { newBuddy, resetBuddy, slideAt, stepBuddies, tagAt, towerAt, TRIO_GAMES, visitNow } from './buddy.js'
import { SPRITES } from './frames.js'
import { walkInTicks } from './friends.js'
import { bandRows, homeX } from './layout.js'
import { isWalking, step } from './motion.js'
import { frameNow } from './scene.js'
import { idleBox } from './sprites.js'
import { S } from './state.js'
import { run } from '../tests/helpers.ts'
import { leavePane } from './play/panes.js'
import { altsOf, pane, startedWith, STATS } from '../tests/buddy.ts'

// Pikachu at home in a strip columns wide, with buddies out in their rows, awake and idle, the
// band laid out as the desktop draws it
const el = new Proxy({}, { get: (_, k) => (props) => ({ k, props }) })
function outWith(lead: string, buddies: string[], bodyColumns = 96) {
  const now = new Date(2026, 5, 15, 12).getTime()
  Object.assign(S, { monSize: 'big', nowMs: now, tick: 0, lastActive: 0, mon: lead, variant: 'default', visitor: null, wild: null, attack: null, evolving: null, trainerWalk: null, trainerCalls: [], food: null, buddyCall: null, playIn: 1e9, focusUntil: 0, choosing: false, eventsOn: false, working: false, weatherOn: false, idleMove: null, facing: 'left', cozy: false, crew: [], hearts: [], owed: [], buddyVisits: [], hopStart: -1000, flinchStart: -1000, restUntil: 0, reactionUntil: 0, leadLift: 0 })
  const stat = () => ({ xp: 30000, caught: true, food: { value: 90, at: now }, happiness: { value: 90, at: now } })
  S.stats = Object.fromEntries([lead, ...buddies].map((name) => [name, stat()]))
  drawScene(el, { surface: 'desktop', requestId: 'r' }, { maxRows: 60, bodyColumns, fill: true })
  S.x = homeX()
  S.buddies = buddies.map((name) => {
    const b = newBuddy(name)
    Object.assign(b, { shown: true, columns: 60 })
    b.crew = [{ ...b.crew[0], x: 0, outAt: -100 }]
    return b
  })
}
const TRIO = ['squirtle', 'bulbasaur']
// A tick of the lead and its buddies, as play/ticking.js steps them
const tick = () => {
  step()
  stepBuddies()
}
// Ticks till the visit set off has them over and staying, and the ticks they've stayed
const stayedNow = () => S.tick - S.visitor.start - walkInTicks(SPRITES[S.visitor.mon].width, S.visitor.stop)
function untilStaying() {
  for (let k = 0; k < 600 && !(S.visitor && stayedNow() >= 0); k++) tick()
  expect(S.visitor && stayedNow()).toBe(0)
}
// The frame drawn now at full size, a color per pixel in strip columns
function drawnNow() {
  const { at } = frameNow(true)
  return (cx: number, py: number) => at(cx + S.margin, py)
}

test('with two buddies free and room for both, one play in four is a game of three, and with one buddy or no room none is', () => {
  outWith('pikachu', TRIO)
  let trios = 0
  for (let k = 0; k < 800; k++) {
    for (const b of S.buddies) b.play = null
    const b = visitNow('play')
    if (b.play.with) trios++
  }
  expect(trios).toBeGreaterThan(800 * 0.17)
  expect(trios).toBeLessThan(800 * 0.33)
  for (const b of S.buddies) b.play = null
  const near = visitNow('play', 'circle')
  expect(near.play.game).toBe('circle')
  expect(S.buddies.map((b) => b.play.with).sort()).toEqual([...TRIO].sort())
  // With one buddy, a game of three asked for has none come, and every play is one of two
  const playsAlone = () =>
    Array.from({ length: 40 }, () => {
      for (const b of S.buddies) b.play = null
      return visitNow('play').play.with
    }).every((other) => other === undefined)
  outWith('pikachu', ['squirtle'])
  expect(visitNow('play', 'tag')).toBeNull()
  expect(playsAlone()).toBe(true)
  // A strip too narrow for both bodies left of the lead's, each apart from the next
  outWith('pikachu', TRIO, 50)
  expect(visitNow('play', 'circle')).toBeNull()
  expect(playsAlone()).toBe(true)
})

test('each game of three plays from walking in to walking out, the band no taller, everyone in the strip, and pays all three', () => {
  for (const game of TRIO_GAMES) {
    outWith('pikachu', TRIO)
    const rows = bandRows()
    visitNow('play', game)
    untilStaying()
    const v = S.visitor
    const far = idleBox(v.second.mon, v.second.variant)
    // The far one stands left of the near one, both left of the lead, nearer first in
    expect(v.second.stop + far.right).toBeLessThan(v.stop + idleBox(v.mon, v.variant).left)
    let leadLeft = S.x
    for (let k = 0; k < 2000 && S.visitor; k++) {
      tick()
      if (!S.visitor) break
      expect(typeof frameNow(true).at(0, 0)).not.toBe('undefined')
      expect(bandRows()).toBe(rows)
      expect(S.x).toBeLessThanOrEqual(homeX())
      expect(S.x + idleBox('pikachu', 'default').left).toBeGreaterThanOrEqual(0)
      leadLeft = Math.min(leadLeft, S.x)
      if (v.tag && stayedNow() >= 0 && stayedNow() < v.stay) {
        const now = tagAt(v.tag, stayedNow())
        // Away from home, the lead is drawn walking only as it runs
        if (S.x !== homeX()) expect(isWalking()).toBe(now.lead.running)
        expect(v.second.stop + now.second.dx + far.left).toBeGreaterThanOrEqual(0)
        expect(v.stop + now.buddy.dx + idleBox(v.mon, v.variant).right).toBeLessThan(homeX() + idleBox('pikachu', 'default').left)
      }
    }
    expect(S.visitor).toBeNull()
    // In tag the lead runs too, and comes back home
    if (game === 'tag') expect(leadLeft).toBeLessThan(homeX())
    expect(S.x).toBe(homeX())
    expect(S.owed.map((o) => o.name).sort()).toEqual(['bulbasaur', 'pikachu', 'squirtle'])
    expect(S.buddyVisits.map(({ kind, game: played, name, second }) => ({ kind, game: played, names: [name, second].sort() }))).toEqual([{ kind: 'play', game, names: [...TRIO].sort() }])
    tick()
    expect(S.buddies.every((b) => b.play === null)).toBe(true)
  }
})

test('tag: each is "it" once, chasing the one after it, and tags it with both standing face to face', () => {
  outWith('pikachu', TRIO)
  visitNow('play', 'tag')
  untilStaying()
  const { rounds } = S.visitor.tag
  expect(rounds.map((r) => r.it).sort()).toEqual(['buddy', 'lead', 'second'])
  expect(rounds.slice(0, -1).map((r) => r.chased)).toEqual(rounds.slice(1).map((r) => r.it))
  for (const r of rounds) {
    const held = tagAt(S.visitor.tag, r.start + r.run)
    expect(held.tagged).toEqual({ who: r.chased, by: r.it })
    expect(held[r.it].facing).not.toBe(held[r.chased].facing)
  }
})

test('in tag the two running stop clear of the one looking on, as the big Gyarados plays with Mew and Gengar, and run in front of it', () => {
  const apart = ([l1, r1], [l2, r2]) => r1 < l2 || l1 > r2
  for (let k = 0; k < 30; k++) {
    outWith('gyarados', ['mew', 'gengar'], 110)
    visitNow('play', 'tag')
    untilStaying()
    const v = S.visitor
    const boxes = { second: idleBox(v.second.mon, v.second.variant), buddy: idleBox(v.mon, v.variant), lead: idleBox('gyarados', 'default') }
    const spots = { second: v.second.stop, buddy: v.stop, lead: v.tag.home }
    const span = (who, dx) => [spots[who] + dx + boxes[who].left, spots[who] + dx + boxes[who].right]
    for (const r of v.tag.rounds) {
      const held = tagAt(v.tag, r.start + r.run)
      expect(held.by).toBe(r.by)
      expect(apart(span(r.it, held[r.it].dx), span(r.by, 0))).toBe(true)
      expect(apart(span(r.chased, held[r.chased].dx), span(r.by, 0))).toBe(true)
    }
  }
})

test('a foe coming, one of the two put away, or one losing its row ends a game of three for both, nothing paid', () => {
  for (const ending of ['foe', 'put away', 'row lost']) {
    outWith('pikachu', TRIO)
    visitNow('play', 'triangle')
    untilStaying()
    for (let k = 0; k < 20; k++) tick()
    if (ending === 'foe') S.wild = { mon: 'pidgey', phase: 'entering' }
    else if (ending === 'put away') S.buddies = S.buddies.filter((b) => b.name !== S.visitor.second.mon)
    // As the band does to a buddy whose row no longer fits the pane
    else resetBuddy(S.buddies.find((b) => b.name === S.visitor.mon))
    tick()
    tick()
    expect(S.visitor).toBeNull()
    expect(S.buddies.every((b) => b.play === null)).toBe(true)
    expect(S.owed).toEqual([])
    S.wild = null
  }
  // Still walking to their rows' ends, the other giving up has neither come
  outWith('pikachu', TRIO)
  visitNow('play', 'circle')
  tick()
  S.buddies[1].food = { x: 0, born: S.tick, eatStart: null, berry: null }
  tick()
  tick()
  expect(S.buddies[0].play).toBeNull()
})

test('leaving the pane for the band ends a game of three under way, or one still to set off, for both, nothing paid or told', () => {
  for (const setOff of [true, false]) {
    outWith('pikachu', TRIO)
    visitNow('play', 'tag')
    if (setOff) {
      untilStaying()
      for (let k = 0; k < 20; k++) tick()
    } else tick()
    S.paneShown = true
    leavePane({ ui: { invalidate: () => {} } })
    expect(S.visitor).toBeNull()
    expect(S.buddies.every((b) => b.play === null && !b.shown)).toBe(true)
    tick()
    expect([S.leadLift, S.leadStill]).toEqual([0, false])
    // Back in the pane later, neither comes over for the game left behind
    for (const b of S.buddies) b.shown = true
    for (let k = 0; k < 600; k++) tick()
    expect([S.visitor, S.owed, S.buddyVisits]).toEqual([null, [], []])
  }
})

test('the ice slide covers the strip under their feet, and each slides out to its end and back across in turn, the lead coming home', () => {
  outWith('pikachu', ['squirtle'])
  visitNow('play', 'slide')
  untilStaying()
  const v = S.visitor
  const own = idleBox('squirtle', v.variant)
  const lead = idleBox('pikachu', 'default')
  const ground = bandRows() * 2
  const ice = [0xbfe8ff, 0xffffff]
  const drawn = drawnNow()
  expect(ice).toContain(drawn(0, ground - 1))
  expect(ice).toContain(drawn(S.columns - 1, ground - 1))
  // The lead's feet stand in front of the ice
  const feet = Array.from({ length: SPRITES.pikachu.width }, (_, i) => S.x + i)
  const shown = feet.map((cx) => drawn(cx, ground - 1))
  S.visitor = null
  const unvisited = drawnNow()
  const bare = feet.map((cx) => unvisited(cx, ground - 1))
  S.visitor = v
  expect(bare.some((c) => c !== null)).toBe(true)
  expect(shown.filter((c, i) => bare[i] !== null)).toEqual(bare.filter((c) => c !== null))
  let [buddyLeft, buddyRight, leadLeft] = [Infinity, -Infinity, S.x]
  const sliders = new Set()
  for (let k = 0; k < 2000 && S.visitor; k++) {
    tick()
    if (!S.visitor || stayedNow() >= v.stay) continue
    const at = slideAt(v.slide, stayedNow())
    if (at.slider) sliders.add(at.slider)
    if (at.slider === 'lead' && S.x !== homeX()) expect(isWalking()).toBe(at.lead.walking)
    buddyLeft = Math.min(buddyLeft, v.stop + at.buddy.dx + own.left)
    buddyRight = Math.max(buddyRight, v.stop + at.buddy.dx + own.right)
    leadLeft = Math.min(leadLeft, S.x)
  }
  expect([...sliders].sort()).toEqual(['buddy', 'lead'])
  // The buddy out to the strip's left edge and over to a couple of columns short of the lead
  expect(buddyLeft).toBe(0)
  expect(buddyRight).toBe(homeX() + lead.left - 3)
  // The lead over to a couple of columns short of the buddy's spot, and home again
  expect(leadLeft + lead.left).toBe(v.stop + own.right + 3)
  expect(S.x).toBe(homeX())
})

test('a tower of stones, grey and brown in turn, topples at its fourth to sixth stone toward its side, the other one winning and hopping', () => {
  for (const first of [0, 1]) {
    for (const falls of [4, 5, 6]) {
      const tower = { falls, side: 'left', first }
      const at = (stayed) => towerAt(tower, stayed)
      const turns = Array.from({ length: 12 }, (_, k) => at(k * 16 + 1).stones)
      expect(Math.max(...turns)).toBe(falls)
      expect(turns.slice(first, first + falls)).toEqual(Array.from({ length: falls }, (_, i) => i + 1))
      const placer = (first + falls - 1) % 2 === 0 ? 'buddy' : 'lead'
      const winner = at(300).winner
      expect(winner).not.toBe(placer)
      const after = Array.from({ length: 60 }, (_, k) => at((first + falls - 1) * 16 + 14 + k))
      expect(after.some((a) => (winner === 'buddy' ? a.buddyHop : a.leadHop))).toBe(true)
      expect(after.some((a) => (winner === 'buddy' ? a.leadHop : a.buddyHop))).toBe(false)
      expect(at(300).tip).toBe(1)
    }
  }
  // Drawn: stacked up, then lying along the ground on its side, the stones in the band
  const sides = new Set()
  for (let k = 0; k < 40 && sides.size < 2; k++) {
    outWith('sandshrew', ['geodude'])
    visitNow('play', 'tower')
    untilStaying()
    const v = S.visitor
    const side = v.tower.side === 'left' ? -1 : 1
    sides.add(side)
    expect(v.tower.falls).toBeGreaterThanOrEqual(4)
    expect(v.tower.falls).toBeLessThanOrEqual(6)
    // Geodude, the Rock one, places the first grey stone
    expect(v.tower.first).toBe(0)
    const ground = bandRows() * 2
    const stones = () => {
      const found: number[][] = []
      const drawn = drawnNow()
      for (let py = 0; py < ground; py++) for (let cx = 0; cx < S.columns; cx++) if ([0x8a8a90, 0x5e5e66, 0xb8865a, 0x7a5634].includes(drawn(cx, py))) found.push([cx, py])
      return found
    }
    const fell = (v.tower.first + v.tower.falls - 1) * 16 + 6
    while (stayedNow() < fell) tick()
    const standing = stones()
    expect(Math.min(...standing.map(([, py]) => py))).toBeLessThan(ground - 4)
    while (stayedNow() < fell + 10) tick()
    const lying = stones()
    expect(lying.every(([, py]) => py >= ground - 3)).toBe(true)
    // Each a stone's width and a column apart, none on another
    expect(new Set(lying.map(([cx]) => cx)).size).toBe(5 * v.tower.falls)
    const middle = (found) => found.reduce((sum, [cx]) => sum + cx, 0) / found.length
    expect(Math.sign(middle(lying) - middle(standing))).toBe(side)
  }
  expect(sides.size).toBe(2)
})

test('debug play tag sends two buddies over, and the journal tells of it once, growing each one\'s bond with the mon', { timeoutMs: 120000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), rattata: { xp: 27000, food: { value: 60, at: 0 }, happiness: { value: 60, at: 0 }, parked: true } }
  // Home all along, so the greeting's visit is over before the game is called, as one walking
  // the whole strip takes longer to come home to
  const { saved, clock } = await startedWith($, on, { buddies: ['dratini', 'rattata'], debug: true, showAll: true, wander: false, journal: [], stats }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 110)
  await clock.advance(25000)
  expect(await altsOf(view)).toEqual(['Haunter', 'Dratini', 'Rattata'])
  const reply = await run($, 'play tag')
  expect(reply).toMatch(/^(Dratini and Rattata|Rattata and Dratini) come to play tag with Haunter\.$/)
  await clock.advance(60000)
  expect(saved.journal.map((e) => e.text).filter((t) => / played tag$/.test(t))).toEqual([reply.startsWith('Dratini') ? 'Dratini, Rattata and Haunter played tag' : 'Rattata, Dratini and Haunter played tag'])
  expect(saved.buddyBonds).toEqual({ 'dratini+haunter': 1, 'haunter+rattata': 1 })
  expect(await altsOf(view)).toEqual(['Haunter', 'Dratini', 'Rattata'])
  // With one of them put away, the other can't play tag alone
  await run($, 'buddy off rattata')
  expect(await run($, 'play tag')).toMatch(/^No buddy can come over now.*Tag, circle, and triangle need two buddies free/)
})
