import { test, expect } from '../tests/kit.ts'
import { HOUR, PANE, run, startedWith } from '../tests/helpers.ts'
import { xpAt } from './levels.js'
import { friendCode } from './friends.js'
import { dayNumber, makeCode, withNote } from './mystery.js'

const FULL = { value: 100, at: 0 }
const SAVE = () => ({ mon: 'haunter', stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }, dex: { haunter: { seen: 1, caught: 1 } } })
const WINDOWS = { USERPROFILE: 'C:\\Users\\ash', OS: 'Windows_NT', 'ProgramFiles(x86)': 'C:\\Program Files (x86)' }
const slashed = (path: string) => path.replaceAll('\\', '/')

test('/pokemon card png takes a picture of the simple card with a browser with no window, and shows it in its folder', { timeoutMs: 60000 }, async ($, on) => {
  const ran: string[][] = []
  const written = new Set<string>()
  on('fs.write', ($, e) => (written.add(slashed(e.path)), { value: undefined }))
  on('fs.exists', ($, e) => ({ value: written.has(slashed(e.path)) }))
  // A picture written now, as the browser just took it
  on('fs.stat', ($, e) => ({ value: { kind: 'file', size: written.has(slashed(e.path)) ? 1 : 0, mtimeMs: written.has(slashed(e.path)) ? Number.MAX_SAFE_INTEGER : 0, isLink: false } }))
  on('process.run', ($, e) => {
    ran.push([...e.argv])
    // The browser writes its picture where it's told
    const shot = e.argv.find((arg) => arg.startsWith('--screenshot='))
    if (shot) written.add(slashed(shot.slice('--screenshot='.length)))
    return { value: { exitCode: 0, stdout: '', stderr: '' } }
  })
  await startedWith($, on, SAVE(), HOUR, WINDOWS)
  expect(await run($, 'card png')).toBe('🖼 Saved your Trainer Card as a picture: C:/Users/ash/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card-simple.png.')
  const [browser] = ran.filter((argv) => argv.some((arg) => arg.startsWith('--screenshot=')))
  expect(browser[0]).toBe('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe')
  expect(browser).toContain('--screenshot=C:\\Users\\ash\\.claude\\pokemon-photos\\trainer-cards\\pokemon-trainer-card-simple.png')
  expect(browser.at(-1)).toBe('file:///C:/Users/ash/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card-simple.html')
  // Its folder shown, as Explorer started from the host opens hidden
  expect(ran.at(-1)[0]).toBe('powershell')
  expect(ran.at(-1).at(-1)).toContain("$p = 'C:\\Users\\ash\\.claude\\pokemon-photos\\trainer-cards'")
})

test('with no browser to take it, the card is saved as a page and says so', { timeoutMs: 60000 }, async ($, on) => {
  on('fs.write', () => ({ value: undefined }))
  on('fs.exists', () => ({ value: false }))
  on('process.run', () => ({ value: { exitCode: 1, stdout: '', stderr: '' } }))
  await startedWith($, on, SAVE(), HOUR, WINDOWS)
  expect(await run($, 'card png')).toBe("Couldn't take a picture with a browser, so the card is saved as a page: C:/Users/ash/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card-simple.html.")
})

test('/pokemon check tells the save healthy or what is wrong, and Settings shows it in a Save section', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, SAVE(), HOUR)
  const reply = await run($, 'check')
  expect(reply).toMatch(/^(✅ Your save is healthy|⚠ Your save): 1 mon, 1 of 151 caught, /)
  const settings = await $.ui.mount({ ...PANE, requestId: 'settings', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await settings.drawn())).toContain('💾  SAVE')
})

test('with another session open, the Pokémon tab says how many, naming their projects under the pointer', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...SAVE(), sessions: { other: { at: HOUR, place: 'kanto-app' }, gone: { at: HOUR - 5 * 60 * 1000, place: 'Old' } } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const pane = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(11000)
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('"label":"🔗 2"')
  expect(drawn).toContain('kanto-app')
  expect(Object.keys(saved.sessions)).not.toContain('gone')
})

test("the Friends tab adds a friend from a pasted code, makes and copies a box with its note, opens a friend's line, and is set aside in Cozy mode", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...SAVE(), showAll: true, trainer: 'Ash', events: false }
  const copied: string[] = []
  on('ui.copy', ($, e) => {
    copied.push(e.text)
    return { value: { isCopied: true } }
  })
  const { clock } = await startedWith($, on, saved, HOUR)
  const tab = await $.ui.mount({ ...PANE, requestId: 'friends', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain('Your code: FRND-')
  // The note's field counts its words against their 40
  expect(JSON.stringify(await tab.drawn())).toContain('"0/40"')
  await tab.post({ typing: 'giftNote', length: 12 }, { in: 'giftNote' })
  expect(JSON.stringify(await tab.drawn())).toContain('"12/40"')
  // Past the 40, the frame turns red and says so
  await tab.post({ typing: 'giftNote', length: 45 }, { in: 'giftNote' })
  const over = JSON.stringify(await tab.drawn())
  expect(over).toContain('The note is too long, cut at 40 characters')
  expect(over).toContain('"alert":true')
  await tab.post({ typing: 'giftNote', length: 0 }, { in: 'giftNote' })
  expect(JSON.stringify(await tab.drawn())).not.toContain('"alert":true')
  await tab.post({ friendLine: friendCode({ name: 'Misty', mon: 'psyduck', variant: 'default', trainer: 0x1234abcd, level: 7, badges: 5, caught: 82 }) }, { in: 'friendLine' })
  expect(saved.friends).toMatchObject([{ name: 'Misty', mon: 'psyduck' }])
  // Her row tells how far along she is and your bond, with a cheer to copy
  await clock.advance(100)
  const row = JSON.stringify(await tab.drawn())
  expect(row).toContain('Misty · Psyduck · 💞 Acquaintance')
  expect(row).toContain('Lv. 7 · 5 🏅 · 82 caught')
  await tab.press({ key: 'friend-cheer-t' + 0x1234abcd, in: 'friend-row-0' })
  // A friend's whole line pasted in the field adds them as the code alone does
  await tab.post({ friendLine: '/pokemon friend ' + friendCode({ name: 'Brock', mon: 'onix', variant: 'default' }) }, { in: 'friendLine' })
  expect(saved.friends.map((f) => f.name)).toEqual(['Misty', 'Brock'])
  await clock.advance(100)
  // The ✕ asks first: Cancel keeps the friend, Yes takes them off
  await tab.press({ key: 'friend-remove-nBrock', in: 'friend-row-1' })
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain('Remove Brock from your friends?')
  await tab.press({ key: 'friend-removeno', in: 'friend-ask' })
  expect(saved.friends.map((f) => f.name)).toEqual(['Misty', 'Brock'])
  await tab.press({ key: 'friend-remove-nBrock', in: 'friend-row-1' })
  await clock.advance(1000)
  await tab.press({ key: 'friend-removeyes-nBrock', in: 'friend-ask' })
  expect(saved.friends.map((f) => f.name)).toEqual(['Misty'])
  expect(copied.at(-1)).toMatch(/^\/pokemon redeem CHEER-/)
  await tab.press({ key: 'gift-make', in: 'gift-actions' })
  expect(saved.giftCode.code).toMatch(/^[0-9A-Z]{4}-/)
  await tab.post({ giftNote: 'Good luck!' }, { in: 'giftNote' })
  // The line to send, and the code alone, each a press away
  await tab.press({ key: 'gift-copy-line', in: 'gift-actions' })
  await tab.press({ key: 'gift-copy-code', in: 'gift-actions' })
  expect(copied.slice(-2)).toEqual(['/pokemon redeem ' + withNote(saved.giftCode.code, 'Ash: Good luck!'), withNote(saved.giftCode.code, 'Ash: Good luck!')])
  expect(saved.giftCode.note).toBe('Ash: Good luck!')
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain('💌 Ash: Good luck!')
  // A friend's line as they sent it, the command's start and all
  const theirs = makeCode(0x1234abcd, dayNumber(HOUR), 7)
  await tab.post({ friendLine: '/pokemon redeem ' + withNote(theirs, 'Misty: Hi!') }, { in: 'friendLine' })
  expect(saved.presents).toMatchObject([{ note: 'Misty: Hi!' }])
  await run($, 'mode cozy')
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain('The Friends tab is set aside in Cozy mode.')
})

test('with debug on, every tab says DEBUG in its bottom left corner, and none once it is off', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...SAVE(), showAll: true, trainer: 'Ash', events: false }
  const { clock } = await startedWith($, on, saved, HOUR)
  const tabs = await Promise.all(['friends', 'bag', 'whatsnew'].map((requestId) => $.ui.mount({ ...PANE, requestId, surface: 'desktop' })))
  const marked = async () => Promise.all(tabs.map(async (tab) => JSON.stringify(await tab.drawn()).includes('"DEBUG"')))
  await clock.advance(100)
  expect(await marked()).toEqual([false, false, false])
  await run($, 'debug')
  await clock.advance(100)
  expect(await marked()).toEqual([true, true, true])
  await run($, 'debug')
  await clock.advance(100)
  expect(await marked()).toEqual([false, false, false])
})
