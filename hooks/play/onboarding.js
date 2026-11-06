// Trainer mode's start: a save with no mon yet starts with choosing a partner from the gen 1
// starters, which joins the box as a catch does, and then, if you like, your birthday. On the
// desktop Professor Oak walks you through it a step at a time: his greeting, your name, the
// difficulty, then the partner. Until the partner is chosen the game waits. A save started
// so hears the mini-tutorial's tips after.

import { currentMode, MODES } from '../modes.js'
import { displayName } from '../names.js'
import { movedDay, STARTERS } from '../starters.js'
import { S } from '../state.js'
import { orList } from '../texts.js'
import { keepCaught } from './battling.js'
import { applyMode } from './modes.js'
import { note } from './journaling.js'
import { saveMon } from './saving.js'
import { askBirthday, birthdayCommand } from './spawning.js'
import { tip } from './tips.js'
import { trainerNameOf } from './trainer.js'
import { replyToast, toast } from './toasts.js'
import { logOnce } from './errors.js'

export const WELCOME_STEPS = ['oak', 'name', 'difficulty', 'starter']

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
  const name = trainerNameOf(typed)
  if (name) {
    await $.store.set('trainer', name)
    toast($, 'Nice to meet you, ' + name + '!')
  }
  nextWelcomeStep($)
}

// What every reply says while no partner is chosen
export const CHOOSE_HINT = 'Choose your partner: /pokemon choose ' + orList(STARTERS) + '.'

// /pokemon choose <starter>: the partner joins the box at its first level and goes on show.
// The birthday picker comes next, unless a birthday is saved already.
export async function chooseStarter($, name) {
  if (!S.choosing) return { text: 'You chose your partner already. /pokemon box lists your mons.' }
  if (!STARTERS.includes(name)) return { text: CHOOSE_HINT }
  if (S.welcomeMode) {
    await $.store.set('mode', S.welcomeMode)
    await applyMode($)
    S.welcomeMode = null
  }
  S.choosing = false
  S.mon = name
  S.variant = 'default'
  await $.store.set('variant', S.variant)
  await keepCaught($, { mon: name, key: name, variant: 'default' })
  await saveMon($)
  await askBirthday($, !S.birthday)
  note($, 'catch', 'You chose ' + displayName(name) + ' as your partner', name)
  S.tutorial = true
  await $.store.set('tutorial', true)
  S.guided = true
  await $.store.set('guided', true)
  // A tip that can't be kept doesn't keep the partner's reply
  await tip($, 'care', 'Click ' + displayName(name) + ' to pet it, and the berry by its meters feeds it. Keep both meters up and it stays happy.').catch((err) => logOnce($, err))
  $.ui.invalidate('ui.render')
  const birthday = S.askBirthday ? ' When is your birthday? /pokemon birthday 07-29 saves it, for a party and a present, or /pokemon birthday skip.' : ''
  return { text: displayName(name) + ' is your partner! Raise it, and catch more to show them too.' + birthday }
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
