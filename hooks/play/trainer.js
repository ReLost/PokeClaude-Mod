// The Trainer Card and the save's backups: /pokemon favorite, card, backup, and restore,
// and opening the card in the browser.

import { backUp, listBackups, listedAt, noteListed, restore, snapshot } from '../backups.js'
import { CARD_THEMES, cardHtml, themeLevel, themesOpen } from '../card.js'
import { clampX } from '../layout.js'
import { displayName, orList } from '../names.js'
import { nameOf } from '../records.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { inBox, isGone } from '../status.js'
import { backupLine, backupsText } from '../texts.js'
import { fleeWild } from './battling.js'
import { syncBuddies } from './buddying.js'
import { cardsDir } from './photo.js'
import { isWindows, runOnHost } from './host.js'
import { loadSave, settleShown } from './loading.js'
import { leavePane, openPane } from './panes.js'
import { freshen, holdRecords, releaseRecords } from './saving.js'
import { toast } from './toasts.js'
import { t } from '../i18n.js'
import { bySurface } from '../surface.js'
import { isRed, isRival, welcomeSecret } from '../secretnames.js'
import { PANE_ID } from './paneids.js'
import { CARD_THEME_KEY, FAVORITE_KEY, TRAINER_KEY } from '../storekeys.js'

export async function backupCommand($) {
  const { dir, slot } = await backUp($, { asked: true })
  if (!dir) return { text: t('No home folder to keep backups in.') }
  return { text: slot ? t('Backed up the save to {dir}/{slot}.json.', { dir, slot }) : t('The newest backup holds the save as it stands already. /pokemon restore lists them.') }
}

// The save looking lost to the backups, told once a session, with the ways on
let lostTold = false
export function tellLostSave($) {
  if (lostTold) return
  lostTold = true
  toast($, t('Your save holds far less than its newest backup, as a lost save file leaves, so backups wait to keep your mons. /pokemon restore brings one back; if you started over on purpose, /pokemon backup makes this save the newest.'))
}

// The save loaded again as the store holds it, after change, when given, has changed the store:
// the saves under way land first and none from before lands after, a wild mon and a move under
// way are let go, and the scene and the pane start over from the save. A change failing partway
// still has the save loaded as the store holds it, before its error goes on. Answers what change
// did, the save not loaded again when that's nothing.
let reloading = false
export const reloadingNow = () => reloading
export async function reloadSave($, change = null) {
  await holdRecords()
  reloading = true
  let result = true
  try {
    result = change ? await change() : true
    if (!result) return result
    if (S.wild) fleeWild($)
    // The grove's battle was the old save's, never ending the one in the save loaded now
    S.groveOver = null
    S.attack = null
    // One begun meanwhile ends with the save it began on, its items spent in that one
    S.evolving = null
    S.evolveDue = null
    await loadSave($)
  } catch (err) {
    // Loaded again; failing that too, it holds nothing it may save over the store until a load
    // goes through, as the next sync tries. A restore turned away, as another session is writing
    // its own back, changed nothing, and the save half written is not loaded.
    if (!err?.busy) await loadSave($).catch(() => (S.restoredSeen = undefined))
    throw err
  } finally {
    reloading = false
    releaseRecords()
  }
  S.nowMs = await $.clock.now()
  if (!S.firstShown.has(S.mon)) S.firstShown.set(S.mon, S.nowMs)
  await syncBuddies($)
  await settleShown($)
  clampX()
  S.sentCells = null
  if (S.paneOn) await openPane($)
  else {
    await $.ui.close({ id: PANE_ID })
    leavePane($)
  }
  $.ui.invalidate('ui.render')
  return result
}

// /pokemon restore lists the backups, and restore <backup> brings one back here at once, once
// the turn ending has saved what it earned. The other open sessions load it as they next sync.
// A slot written over since this session listed it says what it holds now, and restore <backup>
// confirm brings that back.
export async function restoreCommand($, typed) {
  if (!typed) {
    const { dir, slots } = await listBackups($)
    noteListed(slots)
    return { text: backupsText(dir, slots) }
  }
  const confirmed = typed.endsWith(' confirm')
  const wanted = confirmed ? typed.slice(0, -' confirm'.length).trim() : typed
  const now = confirmed || listedAt(wanted) === undefined ? null : ((await listBackups($, true, (name) => name === wanted)).slots[0] ?? null)
  if (now && now.at !== listedAt(wanted)) {
    noteListed([now])
    return { text: t('{slot} was written over since you listed it, and now holds {backup}. /pokemon restore {slot} confirm brings that one back.', { slot: wanted, backup: backupLine(now) }) }
  }
  // Once the turn ending has settled, as a level it earned may start an evolution
  await S.settling
  if (S.evolving) return { text: t('Wait for {name} to finish evolving.', { name: nameOf(S.mon) }) }
  if (S.hatching || S.opening) return { text: t(S.hatching ? 'Wait for the Egg to hatch first.' : 'Wait for the present to open first.') }
  // A name that's no backup is answered before records are held for the restore, as the saves
  // asked meanwhile would be skipped. The restore lists them again, as one may be written meanwhile.
  if (!now && (await listBackups($, true, (name) => name === wanted)).slots.length === 0) return { text: t('No backup named "{name}". /pokemon restore lists them.', { name: wanted }) }
  let result
  try {
    result = await reloadSave($, () => restore($, wanted))
  } catch (err) {
    if (err.busy) return { text: t('Another session is restoring a backup right now. Try again in a moment.') }
    if (!err.savedTo) throw err
    return { text: t('Restoring stopped partway: {error}. The save as it was is in {savedTo}, so /pokemon restore {savedTo} takes it back.', { error: err.message, savedTo: err.savedTo }) }
  }
  if (!result) return { text: t('No backup named "{name}". /pokemon restore lists them.', { name: wanted }) }
  return { text: t('Restored {backup}. The save as it was is in {savedTo}, so /pokemon restore {savedTo} takes it back. Other open sessions load it within seconds.', { backup: backupLine(result.restored), savedTo: result.savedTo }) }
}

// /pokemon favorite <mon> picks the mon the Trainer Card shows, from the box
export async function favoriteCommand($, wanted) {
  if (!wanted) {
    const saved = await $.store.get(FAVORITE_KEY)
    const now = typeof saved === 'string' && inBox(saved) && !isGone(saved) ? t('{name} is your Card partner.', { name: nameOf(saved) }) : t('No Card partner picked, so your Trainer Card shows your highest level mon.')
    return { text: now + t(' /pokemon favorite <mon> picks one.') }
  }
  if (!MONS.includes(wanted)) return { text: t('Unknown mon "{mon}". /pokemon box lists yours.', { mon: wanted }) }
  await freshen($, [wanted])
  if (!inBox(wanted) || isGone(wanted)) return { text: t("{name} isn't in your box.", { name: displayName(wanted) }) }
  await $.store.set(FAVORITE_KEY, wanted)
  return { text: t(bySurface('{name} is your Card partner now.', '{name} is your Card partner now. /pokemon card shows it on your Trainer Card.'), { name: nameOf(wanted) }) }
}

const TRAINER_MAX = 24
// A trainer's name as typed, kept to TRAINER_MAX characters and none that would draw nothing
export const trainerNameOf = (typed) => [...typed.replace(/\p{C}/gu, '')].slice(0, TRAINER_MAX).join('').trim()

// The trainer's name as typed kept, as the welcome's field and /pokemon name keep it, for the
// Trainer Card, friend codes, gifts, and trades; the name kept, or '' for one that draws nothing
export async function saveTrainerName($, typed) {
  const name = trainerNameOf(typed)
  if (name) {
    S.trainerName = name
    await $.store.set(TRAINER_KEY, name)
  }
  return name
}

// What Professor Oak says in the welcome to each name he has a word for there
export const WELCOME_GREETINGS = {
  oak: '{name}? Wait a moment… that is MY name! Well then, two Oaks in one lab. Nice to meet you!',
  rocket: '{name}? Why does that name make me think of trouble…?',
  missingno: 'M… Mi… Missing…? Excuse me, my Pokédex seems to be acting up. Nice to meet you, {name}!',
  johto: 'Nice to meet you, {name}! That name reminds me of a region to the west of here… but that is a story for another day.',
  bill: '{name}? Not the Bill who turned himself into a Clefairy, I hope! Nice to meet you!',
  faraway: "{name}? Is that what they call you in faraway lands? Nice to meet you!",
  pikachu: "{name}? But that's a Pokémon, not a name! …Well, if you insist.",
  claude: "{name}? Like the assistant beside you? I hope it likes Pokémon too.",
  janusz: "{name}? I suppose you've come for a free Pokémon… and you've come to the right place!",
  lara: "{name}? Old tombs? Try the Pokémon Tower in Lavender Town.",
  crash: "{name}? Just don't smash the crates in my lab!",
  keyboard: "{name}? Did a Psyduck walk across your keyboard?",
  mario: "{name}? A plumber? Splendid, the tap in my lab happens to be leaking…",
  luigi: "{name}? Always the second one, eh? Don't worry, here everyone starts with a first Pokémon of their own.",
  link: "{name}? It's dangerous to go alone! Take… ah, forgive me, your Pokémon comes in a moment.",
  zelda: "{name}? I bet people mix you up with that boy in the green cap all the time.",
  peach: "{name}? A princess in Pallet Town! Your castle must be in another region.",
  bowser: "{name}? Leave the princesses alone and get training!",
  yoshi: "{name}? No, you can't ride your Pokémon yet… not for now, anyway.",
  dk: "{name}? We have a Primeape here, you two will get along.",
  kirby: "{name}? Just don't swallow your Pokémon!",
  samus: "{name}? Please don't bring any Metroids in here.",
  ganondorf: "{name}? Hmm… something tells me Team Rocket would gladly have you.",
  sonic: "{name}? Don't run so fast, your Pokémon won't keep up!",
  pacman: "{name}? Just don't eat my Pokémon's berries!",
  steve: "{name}? We don't dig blocks in Kanto… though Diglett would get on with you.",
  geralt: "{name}? A witcher in Pallet Town? Hmm… Pokémon aren't monsters, remember.",
  snake: "{name}? Don't hide in a cardboard box, the Pokémon will find you anyway.",
  chief: "{name}? I was expecting full armor…",
  gordon: "{name}? You don't say much, just like Red.",
  cloud: "{name}? That sword won't fit in your Bag.",
  kratos: "{name}? Easy, here we battle with Pokémon, not with gods.",
}

// Professor Oak's word for the name you give: a Red, as quiet as ever, and a Blue or a Gary,
// his grandson's name, which he can't quite place; and in the welcome, a few more he knows
export function greeting(name, inWelcome = false) {
  if (isRed(name)) return t('{name}! … … … Not much of a talker, are you? Nice to meet you all the same!', { name })
  if (isRival(name)) return t("Nice to meet you, {name}! …Wait, {name}? That is my grandson's name! Or… what was his name again? Never mind, nice to meet you!", { name })
  const secret = inWelcome ? welcomeSecret(name) : null
  if (secret) return t(WELCOME_GREETINGS[secret], { name })
  return t('Nice to meet you, {name}!', { name })
}

// What /pokemon name <name> answers: your name saved, or with none given, the one you have
export async function nameReply($, typed) {
  const name = await saveTrainerName($, typed)
  if (name) return { text: greeting(name, S.choosing) + ' ' + t('Your Trainer Card and your friend codes carry your name.') }
  const saved = await $.store.get(TRAINER_KEY)
  if (typeof saved === 'string' && saved) return { text: t('You are {name}. /pokemon name <name> changes it.', { name: saved }) }
  return { text: t('Give your name, like /pokemon name Ash, up to {most} characters.', { most: TRAINER_MAX }) }
}

// A browser opening the card's file needs these, which an Artifact's page gets from the
// skeleton it's published in, so a publish takes the page from the line after them
const CARD_HEAD = '<!doctype html>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
const noHome = () => ({ text: t('No home folder to save the Trainer Card in.') })

// The Trainer Card saved as a page in the photos' folder of cards, from the save as it stands,
// the full one or the simple one beside it. Answers its path, or null with no home folder.
async function saveCard($, simple = false) {
  const dir = await cardsDir($)
  if (!dir) return null
  const path = dir + (simple ? '/pokemon-trainer-card-simple.html' : '/pokemon-trainer-card.html')
  await $.fs.write(path, CARD_HEAD + cardHtml(await snapshot($), await $.clock.now(), simple))
  return path
}

// The Card tab's save buttons, and /pokemon card simple: the card saved, said where
export async function saveCardCommand($, simple) {
  const path = await saveCard($, simple)
  if (!path) return noHome()
  const said = simple ? 'Saved your simple Trainer Card to {path}. Ask Claude to publish it as an Artifact to share it.' : 'Saved your Trainer Card to {path}. Ask Claude to publish it as an Artifact to share it.'
  return { text: t(said, { path }) }
}

// The simple card as a picture to paste anywhere: its page taken by a browser with no window,
// Edge or Chrome as the host has them, at the size the simple card fills, saved beside it as
// pokemon-trainer-card-simple.png and shown in its folder
const PNG_SIZE = [840, 1440]
export async function cardPngCommand($) {
  const page = await saveCard($, true)
  if (!page) return noHome()
  const png = page.replace(/\.html$/, '.png')
  const windows = await isWindows($)
  const native = (path) => (windows ? path.replaceAll('/', '\\') : path)
  const started = await $.clock.now()
  for (const browser of await browsersOf($, windows)) {
    const argv = [browser, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=' + PNG_SIZE.join(','), '--screenshot=' + native(png), fileUrl(page)]
    const { exitCode } = await runOnHost($, argv, { timeoutMs: 60000 }).catch(() => ({ exitCode: -1 }))
    // Written now, not a picture left from an earlier run
    const fresh = exitCode === 0 && (await $.fs.stat(png).then((s) => s.size > 0 && s.mtimeMs >= started - 2000).catch(() => false))
    if (fresh) {
      await revealOnHost($, png, windows).catch(() => null)
      return { text: t('🖼 Saved your Trainer Card as a picture: {path}.', { path: png }) }
    }
  }
  return { text: t("Couldn't take a picture with a browser, so the card is saved as a page: {path}.", { path: page }) }
}

// A page's file:// address, each part of its path encoded but a drive's letter
const fileUrl = (path) => 'file:///' + path.replace(/^\//, '').split('/').map((part, i) => (i === 0 && /^[A-Za-z]:$/.test(part) ? part : encodeURIComponent(part))).join('/')

// The browsers a picture of the card can be taken with, those a host keeps first
async function browsersOf($, windows) {
  if (windows) {
    const roots = [await $.env.get('ProgramFiles(x86)'), await $.env.get('ProgramFiles'), await $.env.get('LOCALAPPDATA')].filter(Boolean)
    return roots.flatMap((root) => [root + '\\Microsoft\\Edge\\Application\\msedge.exe', root + '\\Google\\Chrome\\Application\\chrome.exe'])
  }
  const { stdout } = await runOnHost($, ['uname', '-s']).catch(() => ({ stdout: '' }))
  if (stdout.trim() === 'Darwin') return ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium']
  return ['google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge']
}

// A file shown in its folder: its folder opened in Explorer on Windows, as Explorer run from the
// host to select it opens hidden, selected in the Finder on macOS, and its folder opened
// elsewhere
function revealOnHost($, path, windows) {
  if (windows) return openOnHost($, path.replace(/\/[^/]*$/, ''), true)
  return runOnHost($, ['open', '-R', path]).catch(() => runOnHost($, ['xdg-open', path.replace(/\/[^/]*$/, '')]))
}

// The card's frame color by theme, or default for the card's own red, saved for every card; false
// for a theme there's none of
async function saveCardTheme($, color) {
  if (color === 'default') await $.store.delete(CARD_THEME_KEY)
  else if (themesOpen(S.trainerLevel ?? 1).includes(color)) await $.store.set(CARD_THEME_KEY, color)
  else return false
  return true
}
// The themes open, and one a Trainer level still to reach brings said so
const themeHelp = (color) =>
  Object.hasOwn(CARD_THEMES, color ?? '')
    ? { text: t('🔒 The {color} theme comes at Trainer Lv. {level}.', { color: t(color[0].toUpperCase() + color.slice(1)), level: themeLevel(color) }) }
    : { text: t('Pick a theme of {themes}, like /pokemon card theme blue.', { themes: orList([...themesOpen(S.trainerLevel ?? 1), 'default']) }) }

export async function cardThemeCommand($, color) {
  if (!(await saveCardTheme($, color))) return themeHelp(color)
  return { text: t('Your Trainer Card is framed in {color} now.', { color: t(color[0].toUpperCase() + color.slice(1)).toLowerCase() }) }
}

// /pokemon card saves the Trainer Card, to open or to have Claude publish as an Artifact.
// A name given is kept as the trainer's for later cards, and card theme <color> picks the
// frame's color for them.
export async function cardCommand($, trainer) {
  const [first, color] = trainer.toLowerCase().split(/\s+/)
  if (first === 'simple' && !color) return saveCardCommand($, true)
  if (first === 'png' && !color) return cardPngCommand($)
  if (first === 'theme') {
    if (!(await saveCardTheme($, color))) return themeHelp(color)
    trainer = ''
  }
  const named = trainer ? trainerNameOf(trainer) : ''
  if (named) await $.store.set(TRAINER_KEY, named)
  const path = await saveCard($)
  if (!path) return noHome()
  const saved = t('Saved your Trainer Card to {path}. Ask Claude to publish it as an Artifact to share it.', { path })
  return { text: named ? saved + ' ' + t('It is in the name of {name} now.', { name: named }) : saved }
}

// A folder opened in Explorer on Windows and shown: started from the host, Explorer's window
// opens hidden, whether run straight or by cmd's start, so the shell opens it and then is told
// to show it, once it's there, within three seconds
const showFolderScript = (folder) => {
  // PowerShell ends a quoted string at a curly quote as at a straight one, so each is doubled
  const path = "'" + folder.replace(/['‘-‛]/g, '$&$&') + "'"
  return '$p = ' + path + '; $s = New-Object -ComObject Shell.Application; $s.Open($p); for ($i = 0; $i -lt 30; $i++) { Start-Sleep -Milliseconds 100; $w = @($s.Windows() | Where-Object { $_.Document.Folder.Self.Path -eq $p }); if ($w.Count -gt 0) { $w | ForEach-Object { $_.Visible = $true }; break } }'
}

// A folder opened for a button, the reply said only when it couldn't be, what stood in the way
// with it, or null when it opened
export async function openFolderReply($, dir, none) {
  if (!dir) return none
  const opened = await openOnHost($, dir, true).catch((err) => ({ exitCode: -1, stderr: err?.message ?? String(err) }))
  if (opened.exitCode === 0) return null
  return t("Couldn't open {dir}", { dir }) + (opened.stderr ? ': ' + String(opened.stderr).trim().slice(0, 120) : '.')
}

// Open a file in the app the host opens it with, or a folder: the shell's file handler on
// Windows, or for a folder the shell's own window, open on macOS, and xdg-open elsewhere
export async function openOnHost($, path, folder = false) {
  // A path on a drive letter is Windows, whatever the environment tells
  const windows = /^[A-Za-z]:[\\/]/.test(path) || (await isWindows($))
  if (windows && folder) return runOnHost($, ['powershell', '-NoProfile', '-NonInteractive', '-Command', showFolderScript(path.replaceAll('/', '\\'))], { timeoutMs: 15000 })
  if (windows) return runOnHost($, ['rundll32', 'url.dll,FileProtocolHandler', path.replaceAll('/', '\\')])
  const { stdout } = await runOnHost($, ['uname', '-s'])
  return runOnHost($, [stdout.trim() === 'Darwin' ? 'open' : 'xdg-open', path])
}

// The desktop's card button: a fresh Trainer Card, opened in the browser
export async function openCard($) {
  const path = await saveCard($)
  if (!path) return noHome()
  const { exitCode } = await openOnHost($, path)
  return { text: exitCode === 0 ? t('Opened your Trainer Card, saved at {path}.', { path }) : t("Saved your Trainer Card to {path}, but couldn't open it.", { path }) }
}
