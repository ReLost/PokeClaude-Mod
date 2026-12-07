// Trainer mode's start: a save with no mon yet starts with choosing a partner from the gen 1
// starters, or in Free and Cozy mode any gen 1 mon, which joins the box as a catch does, and
// then, if you like, your birthday, whose answer brings your first wild mon. On the
// desktop Professor Oak walks you through it a step at a time: his greeting and the way to play,
// in Free mode whether every feature opens at once, your name, your look, the difficulty, then
// the partner. Until the partner is chosen the game waits. A save started
// so hears the mini-tutorial's tips after.

import { stepRoute } from './routing.js'
import { DEX } from '../dex.js'
import { currentMode, MODES } from '../modes.js'
import { displayName, orList } from '../names.js'
import { colorPages } from '../pokedex.js'
import { movedDay, OVERSLEPT_TICKS, SECRET_STARTER, SECRET_TAPS, STARTERS } from '../starters.js'
import { overslept } from '../secretnames.js'
import { S } from '../state.js'
import { panesChanged } from './panes.js'
import { keepCaught } from './battling.js'
import { applyMode } from './modes.js'
import { note } from './journaling.js'
import { saveMon, saveRecords } from './saving.js'
import { askBirthday, birthdayCommand, birthdayQuestion } from './spawning.js'
import { tip } from './tips.js'
import { greeting, nameReply, saveTrainerName, trainerNameOf } from './trainer.js'
import { replyToast, toast } from './toasts.js'
import { logOnce } from './errors.js'
import { oakExplains } from './lore.js'
import { lookOf } from '../trainer-art.js'
import { rollMissingLook, wearNamedLook } from './looking.js'
import { welcomeNamed } from './secretwelcome.js'
import { bySurface, inTerminal } from '../surface.js'
import { t } from '../i18n.js'
import { FAVORITE_KEY, GUIDED_KEY, MODE_KEY, SHOW_ALL_KEY, TRAINER_KEY, TRAINER_LOOK_KEY, TUTORIAL_KEY, VARIANT_KEY } from '../storekeys.js'

export const WELCOME_STEPS = ['oak', 'open', 'name', 'look', 'difficulty', 'starter']

// The welcome's next step, the partner's the last; how the features open asked in Free mode
// alone, and Cozy mode's short welcome going from Oak's greeting straight to the partner: no
// name, no look, rolled for you, and no difficulty, with no fights
const COZY_SKIPS = ['name', 'look', 'difficulty']
const skipped = (step) => (step === 'open' && welcomeMode() !== 'free') || (welcomeMode() === 'cozy' && COZY_SKIPS.includes(step))
export function nextWelcomeStep($) {
  let at = WELCOME_STEPS.indexOf(S.welcomeStep) + 1
  while (at < WELCOME_STEPS.length - 1 && skipped(WELCOME_STEPS[at])) at += 1
  S.welcomeStep = WELCOME_STEPS[Math.min(at, WELCOME_STEPS.length - 1)]
  $.ui.invalidate('ui.render')
}
// The welcome's step before, skipping those the way to play leaves out, Oak's greeting the first,
// what was picked along the way kept
export function prevWelcomeStep($) {
  let at = WELCOME_STEPS.indexOf(S.welcomeStep) - 1
  while (at > 0 && skipped(WELCOME_STEPS[at])) at -= 1
  S.welcomeStep = WELCOME_STEPS[Math.max(at, 0)]
  $.ui.invalidate('ui.render')
}

// The way to play the welcome's first step or /pokemon mode picked, kept until the partner is
// chosen, and saved with it, so a session starting before then starts the welcome again
export const welcomeMode = () => S.welcomeMode ?? currentMode()
// Free and Cozy mode's partner may be any gen 1 mon, Trainer mode's is one of the starters
export const anyPartner = () => welcomeMode() !== 'trainer'
export function chooseWelcomeMode($, mode) {
  if (!S.choosing || !MODES.includes(mode)) return
  S.welcomeMode = mode
  forgetWelcomePick()
  // A step the new way skips gives way to the next it has
  if (skipped(S.welcomeStep)) nextWelcomeStep($)
  $.ui.invalidate('ui.render')
}
// A mon picked from the list is let go once Trainer mode, with its three alone, is the way to play
function forgetWelcomePick() {
  if (!anyPartner()) S.welcomePick = null
}

// The list of every gen 1 mon under the starters in Free and Cozy mode: the one clicked framed
// with its button to choose it, and the page turned, back or on, going round
export function pickWelcomeMon($, key) {
  if (!S.choosing || !anyPartner() || !DEX.includes(key)) return
  S.welcomePick = key
  $.ui.invalidate('ui.render')
}
export function turnWelcomePage($, step) {
  if (!S.choosing) return
  const pages = colorPages().length
  S.welcomePage = (S.welcomePage + step + pages) % pages
  $.ui.invalidate('ui.render')
}
// Free mode's choice of every feature at once, or one step at a time as in Trainer mode
export function chooseWelcomeOpen($, allOpen) {
  if (!S.choosing) return
  S.welcomeAllOpen = allOpen
  $.ui.invalidate('ui.render')
}

// The name the welcome's field posted, kept for the Trainer Card, or none when skipped. A
// second post while the first is still saved, as Enter pressed twice or a Skip after Enter,
// does nothing, so the welcome moves on once.
let naming = false
export async function nameTrainer($, typed) {
  if (!S.choosing || S.welcomeStep !== 'name' || naming) return
  naming = true
  try {
    const name = await saveTrainerName($, typed)
    if (name) {
      // Oak's word for it stands under his own on the welcome's next steps, a terminal with none
      // of them hearing it in a toast
      S.welcomeName = name
      if (inTerminal()) toast($, greeting(name, true))
      welcomeNamed($, name)
      await wearNamedLook($, name)
    }
    if (S.welcomeStep === 'name') nextWelcomeStep($)
  } finally {
    naming = false
  }
}

// /pokemon name, as the welcome's name step on the desktop waiting for it moves on with it
export async function nameCommand($, typed) {
  const reply = await nameReply($, typed)
  if (S.choosing && trainerNameOf(typed)) {
    S.welcomeName = trainerNameOf(typed)
    welcomeNamed($, trainerNameOf(typed))
    await wearNamedLook($, trainerNameOf(typed))
  }
  if (S.choosing && S.welcomeStep === 'name' && trainerNameOf(typed)) nextWelcomeStep($)
  return reply
}

// Whether the welcome's three are gone, this trainer having overslept them. Trainer mode's joke
// alone: Free and Cozy mode are chosen for the mon they let you have, which oversleeping would
// take away. Whether Oak has owned up to the one left is S.secretStarter, as it is for the one
// the five taps find.
export const oversleptNow = () => S.choosing && !anyPartner() && S.welcomeStep === 'starter' && overslept(S.trainerName)
// The name as saved, read once a welcome still choosing a partner, for the Ash above; a save
// past its welcome never reads it for this
export async function loadTrainerName($) {
  if (!S.choosing) return
  S.trainerName = String((await $.store.get(TRAINER_KEY)) ?? '')
}

// The welcome as a save starting it has it: no secret starter found, its first step, and none of
// the choices of a welcome before it in this session
export function welcomeAfresh() {
  S.welcomeMotto = null
  S.glitchUntil = null
  S.secretTaps = 0
  S.secretStarter = false
  S.welcomeStep = WELCOME_STEPS[0]
  S.welcomeMode = null
  S.welcomeAllOpen = false
  S.welcomePick = null
  S.welcomePage = 0
  S.welcomeName = ''
}

// Each tick of the welcome: an Ash at the starter step waits a moment, then Pikachu is offered.
// A step away forgets the wait, so coming back plays it out again, and a trainer renamed away
// from Ash takes the three back with no Pikachu among them.
export function stepOverslept($) {
  if (!oversleptNow()) {
    if (S.oversleptAt === null) return
    S.oversleptAt = null
    S.secretStarter = S.secretTaps >= SECRET_TAPS
    $.ui.invalidate('ui.render')
    return
  }
  if (S.oversleptAt === null) {
    S.oversleptAt = S.tick
    // A Pikachu already found by the taps goes with the three, to come back when Oak owns up
    S.secretStarter = false
    $.ui.invalidate('ui.render')
    return
  }
  if (S.secretStarter || S.tick - S.oversleptAt < OVERSLEPT_TICKS) return
  S.secretStarter = true
  $.ui.invalidate('ui.render')
}

// A click on the empty spot under the starters' buttons, the last of SECRET_TAPS bringing
// Pikachu to choose too, as Yellow gave it
export function tapForSecret($) {
  if (!S.choosing || S.secretStarter) return
  S.secretTaps = (S.secretTaps ?? 0) + 1
  if (S.secretTaps < SECRET_TAPS) return
  S.secretStarter = true
  toast($, t('Pika pika! Someone wants to come along.'))
  $.ui.invalidate('ui.render')
}

// What every reply says while no partner is chosen
export const chooseHint = () =>
  oversleptNow()
    ? S.secretStarter
      ? t('Choose your partner: /pokemon choose {starters}.', { starters: SECRET_STARTER })
      : t(STARTERS_GONE)
    : anyPartner()
    ? t('Choose your partner: /pokemon choose {starters}, or any mon, like /pokemon choose eevee.', { starters: STARTERS.join(', ') })
    : t('Choose your partner: /pokemon choose {starters}.', { starters: orList(STARTERS) })

// What an Ash is told while the three he overslept are gone and the one left is still to come
const STARTERS_GONE = 'The three are gone: you overslept them. Professor Oak is thinking.'

// The mons a partner may be: a starter, or Pikachu once its secret is found, or in Free and
// Cozy mode any of the Pokédex; an Ash overslept the three, so the one left is all he may have
const choosable = (name) =>
  oversleptNow()
    ? name === SECRET_STARTER && S.secretStarter
    : anyPartner()
      ? DEX.includes(name)
      : STARTERS.includes(name) || (name === SECRET_STARTER && S.secretStarter)

// /pokemon choose <mon>: the partner joins the box at its first level and goes on show.
// The birthday picker comes next, unless a birthday is saved already, and answered or skipped
// it brings the first wild mon, as play/spawning.js has it.
export async function chooseStarter($, name) {
  if (!S.choosing) return { text: t('You chose your partner already. /pokemon box lists your mons.') }
  if (!choosable(name)) return { text: chooseHint() }
  // The welcome's Pikachu, found by the taps or left for an Ash, never Free or Cozy mode's pick
  const wilful = name === SECRET_STARTER && !anyPartner()
  // Chosen from here on, so a second press while this one saves finds the partner chosen
  S.choosing = false
  // Free and Cozy mode keep the welcome's choice of how the features open
  if (welcomeMode() !== 'trainer') {
    S.showAll = S.welcomeAllOpen
    await $.store.set(SHOW_ALL_KEY, S.showAll)
  }
  if (S.welcomeMode) await $.store.set(MODE_KEY, S.welcomeMode)
  S.welcomeMode = null
  await applyMode($)
  S.mon = name
  S.variant = 'default'
  await $.store.set(VARIANT_KEY, S.variant)
  await keepCaught($, { mon: name, key: name, variant: 'default' })
  await saveMon($)
  // The partner the Trainer Card shows, till another is picked
  await $.store.set(FAVORITE_KEY, name)
  // Marked on its own record, so a Pikachu met later is any other mon
  if (wilful) {
    S.stats[name] = { ...S.stats[name], wilful: true }
    await saveRecords($, [name])
  }
  note($, 'catch', t('You chose {name} as your partner', { name: displayName(name) }), name)
  // A partner after the box's mons all fainted for good starts no new trainer's first steps
  if (!S.partnerAgain) {
    S.tutorial = true
    await $.store.set(TUTORIAL_KEY, true)
    S.guided = true
    await $.store.set(GUIDED_KEY, true)
  }
  S.partnerAgain = false
  // Cozy mode's short welcome asks for no birthday; /pokemon birthday saves one any time
  await askBirthday($, !S.birthday && !S.cozy)
  // The journey begins at once, today's place and its scenery on the scene from the first look
  // rather than from the first turn answered
  S.nowMs = await $.clock.now()
  await stepRoute($, { quiet: true }).catch((err) => logOnce($, err))
  // A tip that can't be kept doesn't keep the partner's reply. Cozy mode's autos care for it.
  const care = S.cozy
    ? bySurface(
        '{name} is fed and petted for you, up to a berry and a pet short of full. The last berry and pet are yours to give: click it, or the berry by its meters, to top it off.',
        '{name} is fed and petted for you, up to a berry and a pet short of full. The last berry and pet are yours: /pokemon feed and /pokemon pet top it off.',
      )
    : bySurface(
        'Click {name} to pet it, and the berry by its meters feeds it. Keep both meters up and it stays happy.',
        "{name}'s meters are its food and its happiness: /pokemon feed and /pokemon pet fill them. Keep both up and it stays happy.",
      )
  await tip($, 'care', t(care, { name: displayName(name) })).catch((err) => logOnce($, err))
  // Oak's last word, for the way to play chosen
  await oakExplains($, 'farewell-' + currentMode()).catch((err) => logOnce($, err))
  // A partner chosen with no look saved, as the terminal's choose has no look step, has Oak ask
  // for one; a look the welcome only drew, never kept, is let go. A terminal, with no creator,
  // and Cozy mode, whose short welcome skips the look, roll one at once and keep it, so your
  // trainer walks on there too, Cozy with no word of it.
  const cozy = S.cozy
  if (!lookOf(await $.store.get(TRAINER_LOOK_KEY))) {
    S.look = null
    if (inTerminal() || cozy) await rollMissingLook($).catch((err) => logOnce($, err))
    if (!cozy) await oakExplains($, 'look').catch((err) => logOnce($, err))
  }
  $.ui.invalidate('ui.render')
  const more = S.trainerMode ? t('{name} is your partner! Raise it, and catch more to show them too.', { name: displayName(name) }) : t(bySurface("{name} is your partner! Raise it, and catch more for your box. Show, in the Pokédex, puts any mon you have seen on show as a guest.", '{name} is your partner! Raise it, and catch more for your box. /pokemon <mon> shows any mon as a guest.'), { name: displayName(name) })
  // The desktop's picker asks the birthday on the pane, so its toast stays short; with the pane
  // closed, the words ask it, as a terminal's do
  return { text: more + (S.askBirthday && (inTerminal() || !S.paneShown) ? ' ' + birthdayQuestion() : '') }
}

// The birthday picker's presses: a month or a day back or on, save, or skip
export async function pressBirthday($, key) {
  const [part, step] = { 'bday-month-prev': ['month', -1], 'bday-month-next': ['month', 1], 'bday-day-prev': ['day', -1], 'bday-day-next': ['day', 1] }[key] ?? []
  $.ui.invalidate('ui.render')
  if (part) {
    S.birthdayDraft = movedDay(S.birthdayDraft, part, step)
    return
  }
  await askBirthday($, false)
  if (key === 'bday-save') replyToast($, (await birthdayCommand($, S.birthdayDraft.join('-'))).text)
  // The Settings tab shows it too, its section gone once one is saved
  panesChanged()
}
