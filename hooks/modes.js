// The three ways to play, kept in the store as 'mode'. Trainer: the box's mons, caught and
// hatched, with battles, items, Eggs, presents, and quests, every feature opening with the
// Trainer level. Free: any mon, one not caught shown as a guest, and every feature at once if
// you like, the rest as in Trainer. Cozy: any mon, wild mons to catch that never hit back, no
// mon fainting, the autos and evolving on their own, and no items, Eggs, presents, Mystery
// boxes, quests, gyms, garden, or trades. Cozy only sets those aside while it's on: nothing
// saved changes, and another mode finds them all as they were.

import { S } from './state.js'
import { t } from './i18n.js'

export const MODES = ['trainer', 'free', 'cozy']
export const modeOf = (saved) => (MODES.includes(saved) ? saved : 'trainer')
export const currentMode = () => (S.cozy ? 'cozy' : S.trainerMode ? 'trainer' : 'free')

// Each mode as the welcome and Settings compare them, a row each for what sets them apart
export const MODE_INFO = {
  trainer: { name: 'Trainer', label: 'Trainer (recommended)', kind: 'full story', show: 'your box', fights: 'yes', faints: 'yes', extras: 'yes', auto: 'off' },
  free: { name: 'Free', label: 'Free', kind: 'sandbox', show: 'any mon', fights: 'yes', faints: 'yes', extras: 'yes', auto: 'off' },
  cozy: { name: 'Cozy', label: 'Cozy', kind: 'idle', show: 'any mon', fights: 'never', faints: 'never', extras: 'off', auto: 'on' },
}
export const MODE_ROWS = [
  ['Type of play', (m) => m.kind],
  ['Mons on show', (m) => m.show],
  ['Wild mons hit back', (m) => m.fights],
  ['Mons can faint', (m) => m.faints],
  ["Items, Eggs, presents, quests, gyms, garden, trades, thanks and cheers, routes, errands, story, ribbons, Journal, research, Professor Oak's Lab, difficulty", (m) => m.extras],
  ['Auto catch and care', (m) => m.auto],
]

// The settings Cozy mode sets aside: left out of the Settings tab, and marked so in the terminal's list
export const COZY_SETTINGS = ['difficulty', 'foes', 'nuzlocke', 'quests', 'specimen', 'autohatch', 'autoopen', 'autogarden', 'map', 'bicycle']

// What a command set aside in Cozy mode says
export const cozyAside = (things, verb = 'are') => ({ text: t('{things} {verb} set aside in Cozy mode. /pokemon mode trainer brings them back as they were.', { things: t(things), verb }) })
