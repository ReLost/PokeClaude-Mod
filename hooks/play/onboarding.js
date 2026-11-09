// Trainer mode's start: a save with no mon yet starts with choosing a partner from the gen 1
// starters, which joins the box as a catch does, and then, if you like, your birthday. On the
// desktop Professor Oak walks you through it a step at a time: his greeting, your name, your
// look, the difficulty, then the partner. Until the partner is chosen the game waits. A save started
// so hears the mini-tutorial's tips after.

import { currentMode, MODES } from '../modes.js'
import { displayName } from '../names.js'
import { movedDay, SECRET_STARTER, SECRET_TAPS, STARTERS } from '../starters.js'
import { S } from '../state.js'
import { orList } from '../texts.js'
import { keepCaught } from './battling.js'
import { applyMode } from './modes.js'
import { note } from './journaling.js'
import { saveMon } from './saving.js'
import { askBirthday, birthdayCommand } from './spawning.js'
import { tip } from './tips.js'
import { nameReply, saveTrainerName, trainerNameOf } from './trainer.js'
import { replyToast, toast } from './toasts.js'
import { logOnce } from './errors.js'
import { oakExplains } from './lore.js'
import { lookOf } from '../trainer-art.js'
import { lookForTerminal } from './looking.js'
import { bySurface, inTerminal } from '../surface.js'
import { isOpen } from '../trainerlevel.js'
import { t } from '../i18n.js'

export const WELCOME_STEPS = ['oak', 'name', 'look', 'difficulty', 'starter']

// The welcome's next step, the partner's the last, and in Cozy mode, with no fights, no
// difficulty to pick
export function nextWelcomeStep($) {
  const at = WELCOME_STEPS.indexOf(S.welcomeStep) + 1
  const next = WELCOME_STEPS[at] === 'difficulty' && welcomeMode() === 'cozy' ? at + 1 : at
  S.welcomeStep = WELCOME_STEPS[Math.min(next, WELCOME_STEPS.length - 1)]
  $.ui.invalidate('ui.render')
}

// The way to play the welcome's first step picked, kept until the partner is chosen, and
// saved with it, so a session starting before then starts the welcome again
export const welcomeMode = () => S.welcomeMode ?? currentMode()
export function chooseWelcomeMode($, mode) {
  if (!S.choosing || !MODES.includes(mode)) return
  S.welcomeMode = mode
  $.ui.invalidate('ui.render')
}

// The name the welcome's field posted, kept for the Trainer Card, or none when skipped. A
// second post, as a Skip pressed after Enter, finds the step moved on and does nothing.
export async function nameTrainer($, typed) {
  if (!S.choosing || S.welcomeStep !== 'name') return
  const name = await saveTrainerName($, typed)
  if (name) toast($, t('Nice to meet you, {name}!', { name }))
  nextWelcomeStep($)
}

// /pokemon name, as the welcome's name step on the desktop waiting for it moves on with it
export async function nameCommand($, typed) {
  const reply = await nameReply($, typed)
  if (S.choosing && S.welcomeStep === 'name' && trainerNameOf(typed)) nextWelcomeStep($)
  return reply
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
export const chooseHint = () => t('Choose your partner: /pokemon choose {starters}.', { starters: orList(STARTERS) })

// /pokemon choose <starter>: the partner joins the box at its first level and goes on show.
// The birthday picker comes next, unless a birthday is saved already.
export async function chooseStarter($, name) {
  if (!S.choosing) return { text: t('You chose your partner already. /pokemon box lists your mons.') }
  if (!STARTERS.includes(name) && !(name === SECRET_STARTER && S.secretStarter)) return { text: chooseHint() }
  // Chosen from here on, so a second press while this one saves finds the partner chosen
  S.choosing = false
  if (S.welcomeMode) {
    await $.store.set('mode', S.welcomeMode)
    await applyMode($)
    S.welcomeMode = null
  }
  S.mon = name
  S.variant = 'default'
  await $.store.set('variant', S.variant)
  await keepCaught($, { mon: name, key: name, variant: 'default' })
  await saveMon($)
  await askBirthday($, !S.birthday)
  note($, 'catch', t('You chose {name} as your partner', { name: displayName(name) }), name)
  S.tutorial = true
  await $.store.set('tutorial', true)
  S.guided = true
  await $.store.set('guided', true)
  // A tip that can't be kept doesn't keep the partner's reply
  const care = bySurface(
    'Click {name} to pet it, and the berry by its meters feeds it. Keep both meters up and it stays happy.',
    "{name}'s meters are its food and its happiness: /pokemon feed and /pokemon pet fill them. Keep both up and it stays happy.",
  )
  await tip($, 'care', t(care, { name: displayName(name) })).catch((err) => logOnce($, err))
  // A partner chosen with no look saved, as the terminal's choose has no look step, has Oak ask
  // for one; a look the welcome only drew, never kept, is let go. A terminal, with no creator,
  // rolls one at once and keeps it, so your trainer walks on there too.
  if (!lookOf(await $.store.get('trainerLook'))) {
    S.look = null
    if (inTerminal()) await lookForTerminal($).catch((err) => logOnce($, err))
    await oakExplains($, 'look').catch((err) => logOnce($, err))
  }
  $.ui.invalidate('ui.render')
  // Presents wait for the Bag, so a party it is till then
  const ask = isOpen('bag')
    ? ' When is your birthday? /pokemon birthday 07-29 saves it, for a party and a present, or /pokemon birthday skip.'
    : ' When is your birthday? /pokemon birthday 07-29 saves it, for a party, and a present once your Bag opens, or /pokemon birthday skip.'
  const birthday = S.askBirthday ? t(ask) : ''
  return { text: t('{name} is your partner! Raise it, and catch more to show them too.', { name: displayName(name) }) + birthday }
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
}
