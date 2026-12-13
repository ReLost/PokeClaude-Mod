// The Party tab beside the mon's on the desktop: the mon on show and the party, its buddies
// among it and the rest working beside subagents, each with its picture, level, HP, and what
// it's up to, and the buttons to heal it, show it, order the party, make it a buddy, and give a
// mon to an agent type; and Nurse Joy's helpers at the Pokémon Center.

import { CREW_SIZE, crewTool } from '../crew.js'
import { toolKind } from '../bubble.js'
import { SPRITES } from '../frames.js'
import { gymsIn, TM_ITEMS, tmTeaches, wonIn } from '../gyms.js'
import { hpOf, maxHpOf } from '../hp.js'
import { POTIONS, REVIVES } from '../items.js'
import { stillSvg } from '../paint.js'
import { knownMoves, knowsMove, levelOf, moveLabel, nameOf } from '../records.js'
import { S } from '../state.js'
import { nextTm, TM_USES } from '../tms.js'
import { evolutionLine, halvedLine } from '../texts.js'
import { isFainted, isGone, isHealing } from '../status.js'
import { canWork, partyList, typesOf } from '../team.js'
import { bondOf, BUDDY_LEVEL, buddyNamed } from '../buddy.js'
import { isOpen } from '../trainerlevel.js'
import { teamShortfall } from './league.js'
import { challengeRegion } from './gyms.js'
import { AGENT_TYPES, pickShows } from './teams.js'
import { sectionBreak } from './panes.js'
import { t } from '../i18n.js'
import { buttonsClient, FRAME_GREY, radioButtons } from '../clients.js'
import { CENTER_BOARD } from './centerwork.js'
import { roleSection } from './jobroles.js'

const PICTURE_PX = 28
const HP_CELLS = 10

// HP as a bar of cells, green, then amber under half, red under a fifth, and its numbers
function hpBar({ Box, Text }, name) {
  const hp = Math.floor(hpOf(name))
  const max = maxHpOf(name)
  const filled = Math.round((hp / max) * HP_CELLS)
  const color = hp > max / 2 ? 'success' : hp > max / 5 ? 'warning' : 'error'
  return Box({
    flexDirection: 'row',
    gap: 1,
    children: [Text({ color, children: ['█'.repeat(filled)] }), Text({ dimColor: true, children: ['░'.repeat(HP_CELLS - filled) + ' ' + hp + '/' + max] })],
  })
}

// What a mon is up to, in a few words: working, with the tool its agent runs or its thinking
function stateWords(name) {
  if (isFainted(name)) return isHealing(name) ? t('at the Pokémon Center') : t('fainted')
  if (buddyNamed(name)) return t('☆ buddy, beside {mon}', { mon: nameOf(S.mon) }) + (!S.cozy && bondOf(name) > 0 ? t(' · bond {n}', { n: bondOf(name) }) : '')
  const work = workWords(name)
  const types = typesOf(name)
  return [work ?? t('free'), ...(types.length > 0 ? [t('comes out for {types}', { types: types.join(t(' and ')) })] : [])].join(' · ')
}

// A tool's kind, as the bubbles draw it, by an emoji
const TOOL_EMOJI = { pencil: '✏️', lens: '🔍', shell: '💻', ball: '⚪', disc: '💿', wrench: '🔧' }
export function workWords(name) {
  const member = S.crew.find((m) => m.mon === name && m.endAt === null)
  if (!member) return null
  const tool = crewTool(member)
  return t('working') + (tool ? ': ' + TOOL_EMOJI[toolKind(tool)] + ' ' + tool : member.thinking ? ': 💭 ' + t('thinking') : '')
}

// What every working mon of the crew is at, as one string, so the tab is drawn anew as it changes
export const partyWork = () => S.crew.filter((m) => m.endAt === null).map((m) => m.mon + ' ' + workWords(m.mon)).join('|')

// A party mon's buddy button, and its agent type's for one that works: a buddy goes back in
// its ball, one of Lv. BUDDY_LEVEL or more comes out beside the mon on show
function buddyButton(name) {
  if (buddyNamed(name)) return [{ key: 'party-unbuddy-' + name, label: t('☆ Unbuddy'), short: '☆✕' }]
  const can = isOpen('buddies') && levelOf(name) >= BUDDY_LEVEL && workWords(name) === null
  return [...(can ? [{ key: 'party-buddy-' + name, label: t('☆ Buddy'), short: '☆' }] : []), { key: 'party-assign-' + name, label: '🤝 Agent', short: '🤝' }]
}

// The bag's best way to heal a mon: a Revive for one fainted, else a Potion for one short of
// HP, a Super Potion first for one missing more than a Potion gives back; null with none
function healItem(name, bag) {
  if (isHealing(name)) return null
  if (isFainted(name)) return Object.keys(REVIVES).find((item) => bag[item]) ?? null
  const missing = maxHpOf(name) - hpOf(name)
  if (missing <= 0) return null
  const order = missing > POTIONS.Potion ? ['Super Potion', 'Potion'] : ['Potion', 'Super Potion']
  return order.find((item) => bag[item]) ?? null
}

// A mon's row: its place in the party's order, its picture, its name and level over its HP, its
// state, and how far it is from evolving, and its buttons
function monRow(elements, name, buttons, bag) {
  const { Box, Svg, Text } = elements
  // The small plain ▲ ▼ ✕ move it or take it out, so they stand first, apart from the framed actions
  const order = buttons.filter((b) => b.plain)
  const actions = buttons.filter((b) => !b.plain)
  const sprite = SPRITES[name]
  const picture = sprite ? [Svg({ source: stillSvg(name, S.stats[name]?.variant ?? 'default'), alt: nameOf(name), width: Math.round((sprite.width * PICTURE_PX) / sprite.height), height: PICTURE_PX })] : []
  return Box({
    flexDirection: 'row',
    gap: 1,
    alignItems: 'center',
    children: [
      ...(order.length > 0 ? [buttonsClient(elements, 'party-order-' + name, order)] : []),
      ...picture,
      Box({
        flexDirection: 'column',
        flexShrink: 1,
        minWidth: 0,
        children: [
          Text({ bold: true, children: [nameOf(name) + ' · Lv. ' + levelOf(name)] }),
          hpBar(elements, name),
          ...halvedLine(stateWords(name)).map((line) => Text({ dimColor: true, children: [line] })),
          ...halvedLine('✨ ' + evolutionLine(name, bag)).map((line) => Text({ dimColor: true, children: [line] })),
        ],
      }),
      // Framed, as the desktop draws a bare button as text
      ...(actions.length > 0 ? [buttonsClient(elements, 'party-row-' + name, actions.map((b) => ({ frame: FRAME_GREY, ...b })), 'grow')] : []),
    ],
  })
}

// The buttons every mon of the tab can have: its heal from the bag, and the agent types to
// give it to while its list is open
function healButton(name, bag) {
  const item = isOpen('bag') ? healItem(name, bag) : null
  return item ? [{ key: 'party-use-' + item.toLowerCase().replace(/ /g, '_') + '-' + name, label: (REVIVES[item] ? '💊 ' : '🧪 ') + item }] : []
}

// The agent types a mon can be given to: the ones every session has, the ones met so far,
// and the ones given already, each a radio button, None taking it back
function assignRow(elements, name) {
  const types = [...new Set([...AGENT_TYPES, ...S.agentTypes, ...Object.keys(S.partyAgents)])]
  const choices = [...types.map((type) => ({ key: 'party-agent-' + type, label: type })), { key: 'party-agent-', label: t('none') }]
  const chosen = 'party-agent-' + (typesOf(name)[0] ?? '')
  return elements.Box({
    flexDirection: 'column',
    paddingLeft: 4,
    children: [elements.Text({ dimColor: true, children: [t('Comes out of every subagent of type:')] }), buttonsClient(elements, 'party-agents', radioButtons(choices, chosen))],
  })
}

// A mon's moves under its row while opened: those it knows, its own then the TMs', the TM its
// tool calls come closest to, and a button for each TM in the bag it doesn't know
function movesRow(elements, name, bag) {
  const { Box, Text } = elements
  const next = nextTm(S.stats[name], knownMoves(name).map((m) => m.name))
  const teach = TM_ITEMS.map((item, i) => ({ item, i })).filter(({ item }) => bag[item] && !knowsMove(name, tmTeaches(item)))
  return Box({
    flexDirection: 'column',
    paddingLeft: 4,
    children: [
      Text({ children: [t('Knows {moves}', { moves: knownMoves(name).map(moveLabel).join(', ') })] }),
      ...(next ? [Text({ dimColor: true, children: [t('Next TM from its work: {move}, {calls}/{most} tool calls', { move: next.move, calls: next.calls, most: TM_USES })] })] : []),
      ...(teach.length > 0 && isOpen('bag')
        ? [Text({ dimColor: true, children: [t('Teach from the Bag:')] }), buttonsClient(elements, 'party-tms', teach.map(({ item, i }) => ({ key: 'party-tm-' + i + '-' + name, label: '💿 ' + item, frame: FRAME_GREY })))]
        : []),
    ],
  })
}

// A mon's row, then its moves while opened
const withMoves = (elements, name, bag) => (S.partyMovesOf === name ? [movesRow(elements, name, bag)] : [])
const movesButton = (name) => {
  const open = S.partyMovesOf === name ? ' ▴' : ''
  return { key: 'party-moves-' + name, label: t('⚔ Moves') + open, short: '⚔' + open }
}


export function partyScreen(elements, bag, columns, helpers) {
  const { Box, Text } = elements
  const picked = S.partyPicks !== null
  // The party, its buddies among it, then the mons given to agent types that aren't in it
  const party = partyList()
  const assigned = [...new Set(Object.values(S.partyAgents))].filter((name) => pickShows(name) && !party.includes(name))
  // The Plateau of the region the journey works toward, once its eight badges are won
  const region = challengeRegion()
  const plateau = Object.keys(wonIn(region)).length === gymsIn(region).length
  const short = plateau ? teamShortfall(region) : null
  const onShow = [
    ...(isFainted(S.mon) || hpOf(S.mon) < maxHpOf(S.mon) ? (isHealing(S.mon) ? [] : [{ key: 'party-center', label: t('🏥 Center') }]) : []),
    ...healButton(S.mon, bag),
    movesButton(S.mon),
  ]
  const rows = [...party, ...assigned].map((name, i) => {
    const order = picked && i < party.length
      ? [
          ...(i > 0 ? [{ key: 'party-up-' + name, label: '▲', plain: true }] : []),
          ...(i < party.length - 1 ? [{ key: 'party-down-' + name, label: '▼', plain: true }] : []),
          { key: 'party-remove-' + name, label: '✕', plain: true },
        ]
      : []
    const center = isFainted(name) && !isHealing(name) ? [{ key: 'party-revive-' + name, label: t('🏥 Center') }] : []
    const buttons = [...order, { key: 'party-show-' + name, label: t('Show') }, ...center, ...healButton(name, bag), movesButton(name), ...buddyButton(name)]
    return [monRow(elements, name, buttons, bag), ...withMoves(elements, name, bag), ...(S.partyAssigning === name ? [assignRow(elements, name)] : [])]
  })
  // The box's best mons not in the party yet, to add while there's room
  const spare = Object.keys(S.stats)
    .filter((name) => canWork(name) && !party.includes(name) && !assigned.includes(name))
    .sort((a, b) => levelOf(b) - levelOf(a))
    .slice(0, CREW_SIZE)
  const adding = picked && party.length < CREW_SIZE && spare.length > 0
    ? [Text({ dimColor: true, children: [t('Add to the party:')] }), buttonsClient(elements, 'party-add', spare.map((name) => ({ key: 'party-add-' + name, label: '➕ ' + nameOf(name) + ' Lv. ' + levelOf(name), frame: FRAME_GREY })))]
    : []
  // A buddy the party has no room for, as one from before buddies were of it
  const buddies = S.buddies.map((b) => b.name).filter((name) => S.stats[name] && !isGone(name) && !party.includes(name))
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [
      ...(plateau ? [Text({ children: ['🏆 Indigo Plateau: ' + (short ? '❌ ' + short : t('✅ your team is ready'))] })] : []),
      sectionBreak(elements, t('On show').toUpperCase(), columns),
      monRow(elements, S.mon, onShow, bag),
      ...withMoves(elements, S.mon, bag),
      sectionBreak(elements, t('Party · {n} of {most}', { n: party.length, most: CREW_SIZE }).toUpperCase(), columns),
      Text({ dimColor: true, children: [t(isOpen('buddies') ? "They come out of subagents' Poké Balls to work beside {mon}, in this order; a ☆ buddy walks beside it instead. From Lv. {level} one can be a buddy." : "They come out of subagents' Poké Balls to work beside {mon}, in this order.", { mon: nameOf(S.mon), level: BUDDY_LEVEL })] }),
      buttonsClient(elements, 'party-mode', radioButtons([{ key: 'party-mode-auto', label: t("Auto: the box's best") }, { key: 'party-mode-picked', label: t('Picked') }], picked ? 'party-mode-picked' : 'party-mode-auto')),
      ...rows.flat(),
      ...(party.length === 0 ? [Text({ dimColor: true, children: [picked ? t('No one picked yet.') : t('No other mon can work yet: catch more, and they join here.')] })] : []),
      ...adding,
      ...(buddies.length > 0
        ? [sectionBreak(elements, t('BUDDIES'), columns), ...buddies.flatMap((name) => [monRow(elements, name, [{ key: 'party-show-' + name, label: t('Show') }, ...healButton(name, bag), movesButton(name), ...buddyButton(name)], bag), ...withMoves(elements, name, bag)])]
        : []),
      ...(helpers.length > 0
        ? [sectionBreak(elements, t('Pokémon Center').toUpperCase(), columns), ...helpers.map((view) => roleSection(elements, CENTER_BOARD, view, { open: Boolean(S.centerRegisterOpen[view.role]), sort: S.centerRegisterSort[view.role] ?? 'dex' }))]
        : []),
    ],
  })
}

