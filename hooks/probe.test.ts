import { test, expect } from '../tests/kit.ts'
import { BAND, startedWith } from '../tests/helpers.ts'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text

test('with debug on, the probe samples every 5 s the ticks run, the frames put out, and the draws asked for, saves them once a minute, and stops with debug off', async ($, on) => {
  const saved: Record<string, any> = { wander: true }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'desktop' })
  await clock.advance(6000)
  expect(saved.probe).toBeUndefined()
  expect(await run($, 'debug')).toMatch(/^Debug is on\. .*the probe samples how drawing goes every 5 s and saves the samples once a minute/)
  // Nothing is written for a sample alone: a write is the whole save's
  await clock.advance(10000)
  expect(saved.probe).toBeUndefined()
  await clock.advance(55000)
  expect(saved.probe.length).toBeGreaterThanOrEqual(12)
  const [sample] = saved.probe
  expect(sample).toMatchObject({ wallMs: expect.any(Number), ticks: expect.any(Number), ticksDue: expect.any(Number), frames: expect.any(Number), pane: 0, faults: 0, fault: null, maxGapMs: expect.any(Number), readMs: expect.any(Number), working: false, wild: null })
  expect(sample.ticks).toBeGreaterThan(0)
  expect(Math.abs(sample.ticks - sample.ticksDue)).toBeLessThanOrEqual(2)
  expect(await run($, 'debug')).toMatch(/^Debug is off\. The probe stopped/)
  // The samples go with it: kept, every write of the save would carry them on
  expect(saved.probe).toBeUndefined()
  await clock.advance(70000)
  expect(saved.probe).toBeUndefined()
})
