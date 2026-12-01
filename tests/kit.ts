import { expect, mock, test as kitTest } from 'claude-code/testing'
import { OUTFITS } from '../hooks/trainer-art.js'

// The test kit's test, with DEFAULT_TIMEOUT_MS for a test that gives no timeout of its own.
// Many tests play the scene frame by frame for minutes of clock, taking seconds, close to
// the kit's 5 s, so a busy machine failed a different few of them on each run.
const DEFAULT_TIMEOUT_MS = 30000

// Tests run as if /pokemon weather, events, and quests were off, in free mode, with What's new
// seen, and every feature open whatever the Trainer level, unless the store they answer says
// otherwise: the night sky would show in the
// pixels many of them count, New Year's event would greet them, their clocks starting at 1:00
// on New Year's Day 1970, quests rolled at random would hand out items and toasts, they show
// any mon, wild mons don't hit back, as most were written before they did, and no What's new
// tab opens beside the ones they count. Their trainer has a look made and every outfit told,
// so Professor Oak asks for none and tells none. The mon grows to the big size on the desktop, as most were
// written before medium was the default, and the pane's buttons start folded, as they did then too.
const LOOK = { build: 'boy', skin: 1, hair: 'spiky', hairColor: 1, cap: 'cap', capColor: 'red', jacket: 'blue', legs: 'blue', pack: 'yellow' }
const UNLESS_SAID = { monSize: 'big', language: 'en', weather: false, events: false, questing: false, mode: 'free', foesFight: false, newsSeen: '999.0.0', showAll: true, autoEvolve: true, trainerLook: LOOK, outfitsTold: Object.keys(OUTFITS), challengesTold: true, phoneTold: true, labTold: true, labWorkTold: true, paneButtons: false }
const withoutWeather = (on) => (event, ...rest) => {
  if (event !== 'store.get') return on(event, ...rest)
  const hook = rest.at(-1)
  return on(event, ...rest.slice(0, -1), async ($, e, ...more) => {
    const answer = await hook($, e, ...more)
    return Object.hasOwn(UNLESS_SAID, e.key) && answer?.value === undefined ? { value: UNLESS_SAID[e.key] } : answer
  })
}

// The end of a turn is handed back before the plugin saves what the turn earned, so a test's
// $.turn.complete waits on until the plugin has called nothing for QUIET_YIELDS yields in a
// row, as what a turn earns is saved by the time anyone looks
const QUIET_YIELDS = 5
const settling = ($, on) => {
  let calls = 0
  const counted = (event, ...rest) => {
    const hook = rest.at(-1)
    // A streaming hook, as turn.step takes, has to stay a generator
    if (hook.constructor.name === 'AsyncGeneratorFunction') return on(event, ...rest)
    return on(event, ...rest.slice(0, -1), (...args) => {
      calls++
      return hook(...args)
    })
  }
  const complete = async (e) => {
    const result = await $.turn.complete(e)
    for (let quiet = 0; quiet < QUIET_YIELDS; ) {
      const before = calls
      await new Promise((resolve) => setTimeout(resolve, 0))
      quiet = calls === before ? quiet + 1 : 0
    }
    return result
  }
  return { $: { ...$, turn: { ...$.turn, complete } }, on: counted }
}

export const test: typeof kitTest = (name, ...rest) => {
  const [options, body] = rest.length === 1 ? [{}, rest[0]] : rest
  return kitTest(name, { timeoutMs: DEFAULT_TIMEOUT_MS, ...options }, ($, on) => {
    const settled = settling($, withoutWeather(on))
    return body(settled.$, settled.on)
  })
}

export { expect, mock }
