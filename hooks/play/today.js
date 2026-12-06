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
import { earlyGoal, earlyHint, firstSteps, firstStepsBit, firstStepsLines, todayUnfolded } from './guide.js'
import { todaysQuests as rollQuests } from './quests.js'
import { t, typeName } from '../i18n.js'
import { elsewhereWords } from './elsewhere.js'
import { updateFlagged } from './updates.js'
import { cellsOf, wrappedRows } from '../cells.js'
import { clientKey, clientsDown } from '../clients.js'
import { CHAIN_SHOWN, chainRolls } from '../chain.js'

// The day's quests, if rolled for today and on
const todaysQuests = () => (S.questsOn && S.quests?.day === dayKey(S.nowMs) ? S.quests.list : null)

// A shiny chain that gives something now, from CHAIN_SHOWN on: its count, its kind, and how much
// more often its shinies come, as a bit of the strip and, behind it, in a line of its own
const shownChain = () => (S.catchChain?.n >= CHAIN_SHOWN ? S.catchChain : null)
const chainTimes = (chain) => 1 + chainRolls(chain, chain.key)
function chainBit() {
  const chain = shownChain()
  if (!chain) return []
  return ['🔗 ' + chain.n + (S.narrow ? '' : '× ' + displayName(chain.key)) + ' ✨' + chainTimes(chain) + '×']
}
function chainLines() {
  const chain = shownChain()
  return chain ? [t('🔗 A chain of {n} {name}: its shinies come {times}× as often, and it comes more often. A plain wild mon of another kind caught, or one of it getting away, ends it.', { n: chain.n, name: displayName(chain.key), times: chainTimes(chain) })] : []
}

// The strip's bits, each short, for what is on now; in Cozy mode only a new trainer's first steps
// and next step, and a shiny chain's count
function todayBits(steps = firstSteps()) {
  const goal = earlyGoal()
  // The goal of a first catch is one of the first steps already
  const goalBit = goal && !(steps && S.trainerLevel === 1) ? [goal] : []
  const stepsBit = steps ? [firstStepsBit(steps)] : []
  if (S.cozy) return [...stepsBit, ...goalBit, ...chainBit()]
  const place = visitNow()
  const quests = todaysQuests()
  const run = runOn(S.streak, dayKey(S.nowMs))
  const errand = errandsToTell(S.errands)[0]
  const near = legendNear()
  return [
    ...(place ? [(tripIndex() !== null ? '✈ ' : '') + place.icon + (S.narrow ? '' : ' ' + place.name)] : []),
    ...(near ? ['⚡' + (S.narrow ? '' : ' ' + near)] : []),
    ...(quests ? ['📜 ' + quests.filter((q) => q.done >= q.goal).length + '/' + quests.length] : []),
    ...chainBit(),
    ...(run > 1 ? ['🔥 ' + (S.narrow ? run : t('{n} days', { n: run }))] : []),
    ...(errand ? ['💬 ' + (S.narrow ? '' : t(ERRANDS[errand].short) + (isPicking(errand, S.errands[errand]) ? '' : ' ')) + (isPicking(errand, S.errands[errand]) ? (S.narrow ? '' : ': ') + pickWord(errand) : countOf(errand, S.errands[errand].done))] : []),
    ...stepsBit,
    ...goalBit,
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
// As drawn behind the strip, each with its look: a new trainer's first steps bright, their
// heading bold, so the start stands out, and the rest dim
function todayLines(steps) {
  const day = focusOn() ? todayBits(steps) : []
  const dim = (text) => ({ text, look: { dimColor: true } })
  return [...(day.length > 0 ? [dim(day.join('  ·  '))] : []), ...brightSteps(steps), ...restLines(steps).map(dim)]
}
const brightSteps = (steps) => (steps ? firstStepsLines(steps).map((text, i) => ({ text, look: i === 0 ? { bold: true } : {} })) : [])
const detailLines = (steps) => [...(steps ? firstStepsLines(steps) : []), ...restLines(steps)]
// Behind the first steps, if any: the next level's hint, left out while they say it, and the day's
const restLines = (steps) => {
  const left = (todaysQuests() ?? []).filter((q) => q.done < q.goal)
  const run = runOn(S.streak, dayKey(S.nowMs))
  const streak = run > 1 ? ['🔥 ' + t('{n} days of work in a row. A weekend off never breaks it, and a weekend day worked counts too.', { n: run })] : []
  return [...(earlyGoal() && !steps ? [earlyHint()] : []), ...left.map((q) => '📜 ' + questText(q) + ' ' + q.done + '/' + q.goal), ...chainLines(), ...streak, ...errandLines(), ...storyAhead(), ...lootLines()]
}

// /pokemon today: the day at a glance, as the Today strip has it, its line and the lines behind
// it, for the terminal, which has no strip, and the desktop alike; in Cozy mode a new trainer's
// first steps and next step alone
export async function todayCommand($) {
  if (S.questsOn && !S.cozy) await rollQuests($)
  const steps = firstSteps()
  const bits = todayBits(steps)
  const behind = S.cozy ? [...(steps ? firstStepsLines(steps) : []), ...(earlyGoal() && !steps ? [earlyHint()] : []), ...chainLines()] : detailLines(steps)
  const lines = [...(bits.length > 0 ? [bits.join('  ·  ')] : []), ...behind]
  if (lines.length === 0) return { text: t(S.cozy ? 'Nothing on today yet. Wild mons come as you work.' : 'Nothing on today yet. Wild mons, errands, and quests come as you work.') }
  return { text: [t('Today:'), ...lines].join('\n') }
}

// The strip, as rows of the pane, or none with nothing to tell; in Cozy mode no more than a
// new trainer's first steps, shown whole, their next step, and a shiny chain's count, with nothing to unfold. Under it, in any mode, a line on what another
// session of yours has on its strip worth a look.
// The folded ⋯ in the corner, and its (!) while an update waits
export const foldClearance = () => 6 + (updateFlagged() ? cellsOf(' (!)') : 0)
// The rows the strip drawn last takes
let stripRows = 0
// The columns its words wrap in: the pane's, less its padding, and a tenth short of them, as the
// desktop draws its letters in a proportional font, some wider than a cell
export const WRAP_ROOM = 0.9
const stripColumns = () => Math.max(10, Math.floor(((S.paneColumns ?? 80) - 2 - (S.paneButtonsOpen ? 2 : foldClearance())) * WRAP_ROOM))

export function drawTodayStrip(elements) {
  const { Box, Text } = elements
  const away = S.elsewhere ? [Text({ dimColor: true, wrap: 'truncate-end', children: [elsewhereWords(S.elsewhere)] })] : []
  const awayOnly = () => {
    stripRows = away.length > 0 ? 2 : 0
    return away.length > 0 ? [Box({ key: 'today', flexDirection: 'column', paddingLeft: 2, paddingRight: S.paneButtonsOpen ? 2 : foldClearance(), marginBottom: 1, children: away })] : []
  }
  const steps = firstSteps()
  if (S.cozy && todayBits(steps).length === 0) return awayOnly()
  const battle = S.cozy ? null : battleLine()
  const bits = battle ? [battle] : focusOn() && !S.cozy ? [t('Today')] : todayBits(steps)
  if (bits.length === 0) return awayOnly()
  const unfolded = todayUnfolded(S.todayOpen, steps)
  const lines = S.cozy ? brightSteps(steps) : unfolded ? todayLines(steps) : []
  // A trip still to take today, the map a click away, but not while focus keeps the strip quiet
  const tripReady = !S.cozy && !focusOn() && !battle && tripLeft()
  const tripLabel = S.narrow ? '✈' : t('✈ Trip')
  const travel = tripReady ? [buttonsClient(elements, 'today-travel', [{ key: 'open-map', label: tripLabel, plain: true }])] : []
  // Its line wraps beside the ▾ and the trip's button, the lines behind it across the strip
  const text = bits.join('  ·  ')
  const arrow = unfolded ? '▴' : '▾'
  const beside = (S.cozy ? 0 : cellsOf(clientsDown() ? '⏳ ' + arrow : arrow) + 1) + (tripReady ? cellsOf(tripLabel) + 1 : 0)
  stripRows = wrappedRows(text, stripColumns() - beside) + lines.reduce((n, line) => n + wrappedRows(line.text, stripColumns()), 0) + away.length + 1
  return [
    Box({
      key: 'today',
      flexDirection: 'column',
      paddingLeft: 2,
      // Clear of the ⋯ button over the pane's top right corner while the buttons are folded
      paddingRight: S.paneButtonsOpen ? 2 : foldClearance(),
      marginBottom: 1,
      children: [
        Box({ flexDirection: 'row', gap: 1, children: [stripLine(elements, text, battle, arrow), ...travel] }),
        ...lines.map((line) => Text({ ...line.look, wrap: 'wrap', children: [line.text] })),
        ...away,
      ],
    }),
  ]
}

// The strip's line: its words and the ▾ to unfold it, one place to click as strip-client.js draws
// them, so a click on the words opens it too; Cozy mode's, with nothing to unfold, words alone
function stripLine(elements, text, battle, arrow) {
  const { Box, Client, Text } = elements
  if (S.cozy || clientsDown()) {
    const words = Box({ flexShrink: 1, minWidth: 0, children: [Text({ dimColor: !battle, bold: Boolean(battle), wrap: 'wrap', children: [text] })] })
    return S.cozy ? words : Box({ flexShrink: 1, minWidth: 0, flexDirection: 'row', gap: 1, children: [words, buttonsClient(elements, 'today-fold', [{ key: 'today-fold', label: arrow, plain: true }])] })
  }
  return Box({ flexGrow: 1, flexShrink: 1, minWidth: 0, children: [Client({ key: clientKey('today-fold'), module: '../strip-client.js', width: '100%', props: { press: 'today-fold', text, arrow, dim: !battle, bold: Boolean(battle) } })] })
}

// The rows the strip takes, for the scene's room under it
export const todayRows = (strip) => (strip.length === 0 ? 0 : stripRows)
