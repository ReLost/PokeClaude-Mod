// The Today strip at the top of the desktop's Pokémon tab: the day at a glance, in one line,
// today's place, the day's quests, your streak, and who of an errand is next, the Egg
// having its own row; a click opens the lines behind it. On the Indigo League a wild battle
// takes its line while it lasts, the foe's types and how your mon fares. Focus keeps it quiet,
// its minutes left over the 🎧 in the corner: the day behind the click alone. Cozy mode, setting most of it aside, has
// none.

import { legendNear } from './legends.js'
import { storyAhead } from '../ahead.js'
import { visitedBuddy } from '../buddy.js'
import { dexKey } from '../dex.js'
import { countOf, ERRANDS, errandLines, errandsToTell, isPicking, pickWord } from '../errands.js'
import { focusOn } from '../focus.js'
import { edgeOf } from '../gyms.js'
import { dayKey } from '../journal.js'
import { displayName } from '../names.js'
import { questText } from '../quests.js'
import { nameOf } from '../records.js'
import { tripIndex, tripLeft, visitNow } from '../routes.js'
import { S } from '../state.js'
import { lootLines } from '../story.js'
import { MON_TYPES } from '../types.js'
import { runOn } from '../workdays.js'
import { buttonsClient } from './buttons.js'
import { EARLY_XP, earlyGoal } from './guide.js'
import { todaysQuests as rollQuests } from './quests.js'
import { t, typeName } from '../i18n.js'
import { elsewhereWords } from './elsewhere.js'

// The day's quests, if rolled for today and on
const todaysQuests = () => (S.questsOn && S.quests?.day === dayKey(S.nowMs) ? S.quests.list : null)

// The strip's bits, each short, for what is on now; in Cozy mode only a new trainer's next step
function todayBits() {
  const goal = earlyGoal()
  if (S.cozy) return goal ? [goal] : []
  const place = visitNow()
  const quests = todaysQuests()
  const run = runOn(S.streak, dayKey(S.nowMs))
  const errand = errandsToTell(S.errands)[0]
  const near = legendNear()
  return [
    ...(place ? [(tripIndex() !== null ? '✈ ' : '') + place.icon + (S.narrow ? '' : ' ' + place.name)] : []),
    ...(near ? ['⚡' + (S.narrow ? '' : ' ' + near)] : []),
    ...(quests ? ['📜 ' + quests.filter((q) => q.done >= q.goal).length + '/' + quests.length] : []),
    ...(run > 1 ? ['🔥 ' + (S.narrow ? run : t('{n} days', { n: run }))] : []),
    ...(errand ? ['💬 ' + (S.narrow ? '' : t(ERRANDS[errand].short) + (isPicking(errand, S.errands[errand]) ? '' : ' ')) + (isPicking(errand, S.errands[errand]) ? (S.narrow ? '' : ': ') + pickWord(errand) : countOf(errand, S.errands[errand].done))] : []),
    ...(goal ? [goal] : []),
  ]
}

// On the Indigo League, a wild battle's foe and how the mon facing it fares by their types, in
// the strip's line while it lasts, or null
function battleLine() {
  if (S.difficulty !== 'indigo' || S.wild?.phase !== 'battle' || S.wild.trainer || S.wild.ghost) return null
  const fighter = visitedBuddy()?.name ?? S.mon
  const { times, words } = edgeOf(fighter, S.wild.mon)
  const edge = words ? nameOf(fighter) + ' ' + words + ' (×' + times + ')' : t('an even match')
  return t('⚔️ Wild {mon} Lv. {level}, {types} · {edge}', { mon: displayName(S.wild.mon), level: S.wild.level, types: (MON_TYPES[dexKey(S.wild.mon)] ?? ['Normal']).map((type) => typeName(type)).join('/'), edge })
}

// The lines behind the strip: the day's quests still to do, the errands, and the story's next
// steps; a quest done leaves the list, the strip's count keeping it
function todayLines() {
  const day = focusOn() ? todayBits() : []
  return [...(day.length > 0 ? [day.join('  ·  ')] : []), ...detailLines()]
}
const detailLines = () => {
  const left = (todaysQuests() ?? []).filter((q) => q.done < q.goal)
  const run = runOn(S.streak, dayKey(S.nowMs))
  const streak = run > 1 ? ['🔥 ' + t('{n} days of work in a row. A weekend off never breaks it, and a weekend day worked counts too.', { n: run })] : []
  return [...(earlyGoal() ? [t(EARLY_XP)] : []), ...left.map((q) => '📜 ' + questText(q) + ' ' + q.done + '/' + q.goal), ...streak, ...errandLines(), ...storyAhead(), ...lootLines()]
}

// /pokemon today: the day at a glance, as the Today strip has it, its line and the lines behind
// it, for the terminal, which has no strip, and the desktop alike; in Cozy mode a new trainer's
// next step alone
export async function todayCommand($) {
  if (S.questsOn && !S.cozy) await rollQuests($)
  const bits = todayBits()
  const behind = S.cozy ? (earlyGoal() ? [t(EARLY_XP)] : []) : detailLines()
  const lines = [...(bits.length > 0 ? [bits.join('  ·  ')] : []), ...behind]
  if (lines.length === 0) return { text: t('Nothing on today yet. Wild mons, errands, and quests come as you work.') }
  return { text: [t('Today:'), ...lines].join('\n') }
}

// The strip, as rows of the pane, or none with nothing to tell; in Cozy mode no more than a
// new trainer's next step, with nothing to unfold. Under it, in any mode, a line on what another
// session of yours has on its strip worth a look.
const FOLD_CLEARANCE = 6
const unfolds = () => S.todayOpen && !S.cozy
// The rows the strip drawn last takes
let stripRows = 0

export function drawTodayStrip(elements) {
  const { Box, Text } = elements
  const away = S.elsewhere ? [Text({ dimColor: true, wrap: 'truncate-end', children: [elsewhereWords(S.elsewhere)] })] : []
  const awayOnly = () => {
    stripRows = away.length > 0 ? 2 : 0
    return away.length > 0 ? [Box({ key: 'today', flexDirection: 'column', paddingLeft: 2, paddingRight: S.paneButtonsOpen ? 2 : FOLD_CLEARANCE, marginBottom: 1, children: away })] : []
  }
  if (S.cozy && !earlyGoal()) return awayOnly()
  const battle = S.cozy ? null : battleLine()
  const bits = battle ? [battle] : focusOn() && !S.cozy ? [t('Today')] : todayBits()
  if (bits.length === 0) return awayOnly()
  const lines = unfolds() ? todayLines() : []
  stripRows = 2 + lines.length + away.length
  const fold = S.cozy ? [] : [buttonsClient(elements, 'today-fold', [{ key: 'today-fold', label: S.todayOpen ? '▴' : '▾', plain: true }])]
  // A trip still to take today, the map a click away, but not while focus keeps the strip quiet
  const tripReady = !S.cozy && !focusOn() && !battle && tripLeft()
  const travel = tripReady ? [buttonsClient(elements, 'today-travel', [{ key: 'open-map', label: S.narrow ? '✈' : t('✈ Trip'), plain: true }])] : []
  return [
    Box({
      key: 'today',
      flexDirection: 'column',
      paddingLeft: 2,
      // Clear of the ⋯ button over the pane's top right corner while the buttons are folded
      paddingRight: S.paneButtonsOpen ? 2 : FOLD_CLEARANCE,
      marginBottom: 1,
      children: [
        Box({ flexDirection: 'row', gap: 1, children: [Box({ flexShrink: 1, minWidth: 0, children: [Text({ dimColor: !battle, bold: Boolean(battle), wrap: 'truncate-end', children: [bits.join('  ·  ')] })] }), ...travel, ...fold] }),
        ...lines.map((line) => Text({ dimColor: true, wrap: 'truncate-end', children: [line] })),
        ...away,
      ],
    }),
  ]
}

// The rows the strip takes, for the scene's room under it
export const todayRows = (strip) => (strip.length === 0 ? 0 : stripRows)
