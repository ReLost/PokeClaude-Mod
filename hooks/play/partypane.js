// The Party tab beside the mon's on the desktop: the mon on show, the party that works beside
// subagents, and the buddies, each with its picture, level, HP, and what it's up to, and the
// buttons to heal it, show it, order the party, and give a mon to an agent type.

import { CREW_SIZE } from '../crew.js'
import { SPRITES } from '../frames.js'
import { GYMS, TM_ITEMS, tmTeaches } from '../gyms.js'
import { hpOf, maxHpOf } from '../hp.js'
import { POTIONS, REVIVES } from '../items.js'
import { stillSvg } from '../paint.js'
import { knownMoves, knowsMove, levelOf, nameOf } from '../records.js'
import { S } from '../state.js'
import { nextTm, TM_USES } from '../tms.js'
import { evolutionLine } from '../texts.js'
import { isFainted, isGone, isHealing } from '../status.js'
import { canWork, partyMons, typesOf } from '../team.js'
import { buttonsClient, FRAME_GREY, radioButtons } from './buttons.js'
import { teamShortfall } from './league.js'
import { AGENT_TYPES, pickShows } from './teams.js'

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

// What a mon is up to, in a few words
function stateWords(name) {
  if (isFainted(name)) return isHealing(name) ? 'at the Pokémon Center' : 'fainted'
  const working = S.crew.some((m) => m.mon === name && m.endAt === null)
  const types = typesOf(name)
  return [working ? 'working' : 'free', ...(types.length > 0 ? ['comes out for ' + types.join(' and ')] : [])].join(' · ')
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

// A mon's row: its picture, its name and level over its HP, its state, and how far it is from
// evolving, and its buttons
function monRow(elements, name, buttons, bag) {
  const { Box, Svg, Text } = elements
  const sprite = SPRITES[name]
  const picture = sprite ? [Svg({ source: stillSvg(name, S.stats[name]?.variant ?? 'default'), alt: nameOf(name), width: Math.round((sprite.width * PICTURE_PX) / sprite.height), height: PICTURE_PX })] : []
  return Box({
    flexDirection: 'row',
    gap: 1,
    alignItems: 'center',
    children: [
      ...picture,
      Box({
        flexDirection: 'column',
        flexShrink: 1,
        minWidth: 0,
        children: [
          Text({ bold: true, children: [nameOf(name) + ' · Lv. ' + levelOf(name)] }),
          hpBar(elements, name),
          Text({ dimColor: true, children: [stateWords(name)] }),
          Text({ dimColor: true, children: ['✨ ' + evolutionLine(name, bag)] }),
        ],
      }),
      ...(buttons.length > 0 ? [buttonsClient(elements, 'party-row-' + name, buttons)] : []),
    ],
  })
}

// The buttons every mon of the tab can have: its heal from the bag, and the agent types to
// give it to while its list is open
function healButton(name, bag) {
  const item = healItem(name, bag)
  return item ? [{ key: 'party-use-' + item.toLowerCase().replace(/ /g, '_') + '-' + name, label: (REVIVES[item] ? '💊 ' : '🧪 ') + item }] : []
}

// The agent types a mon can be given to: the ones every session has, the ones met so far,
// and the ones given already, each a radio button, None taking it back
function assignRow(elements, name) {
  const types = [...new Set([...AGENT_TYPES, ...S.agentTypes, ...Object.keys(S.partyAgents)])]
  const choices = [...types.map((type) => ({ key: 'party-agent-' + type, label: type })), { key: 'party-agent-', label: 'none' }]
  const chosen = 'party-agent-' + (typesOf(name)[0] ?? '')
  return elements.Box({
    flexDirection: 'column',
    paddingLeft: 4,
    children: [elements.Text({ dimColor: true, children: ['Comes out of every subagent of type:'] }), buttonsClient(elements, 'party-agents', radioButtons(choices, chosen))],
  })
}

// A mon's moves under its row while opened: those it knows, its own then the TMs', the TM its
// tool calls come closest to, and a button for each TM in the bag it doesn't know
function movesRow(elements, name, bag) {
  const { Box, Text } = elements
  const next = nextTm(S.stats[name])
  const teach = TM_ITEMS.map((item, i) => ({ item, i })).filter(({ item }) => bag[item] && !knowsMove(name, tmTeaches(item)))
  return Box({
    flexDirection: 'column',
    paddingLeft: 4,
    children: [
      Text({ children: ['Knows ' + knownMoves(name).map((m) => m.name + (m.tm ? ' (TM)' : '')).join(', ')] }),
      ...(next ? [Text({ dimColor: true, children: ['Next TM from its work: ' + next.move + ', ' + next.calls + '/' + TM_USES + ' tool calls'] })] : []),
      ...(teach.length > 0
        ? [Text({ dimColor: true, children: ['Teach from the Bag:'] }), buttonsClient(elements, 'party-tms', teach.map(({ item, i }) => ({ key: 'party-tm-' + i + '-' + name, label: '💿 ' + item, frame: FRAME_GREY })))]
        : []),
    ],
  })
}

// A mon's row, then its moves while opened
const withMoves = (elements, name, bag) => (S.partyMovesOf === name ? [movesRow(elements, name, bag)] : [])
const movesButton = (name) => ({ key: 'party-moves-' + name, label: S.partyMovesOf === name ? '⚔ ▴' : '⚔' })

const heading = ({ Text }, words) => Text({ bold: true, children: [words.toUpperCase()] })

export function partyScreen(elements, bag) {
  const { Box, Text } = elements
  const picked = S.partyPicks !== null
  // The picks, those resting among them, or the party as it picks itself, never the mon on show
  // or a buddy, then the mons given to agent types that aren't among them
  const party = picked ? S.partyPicks.filter(pickShows) : partyMons()
  const assigned = [...new Set(Object.values(S.partyAgents))].filter((name) => pickShows(name) && !party.includes(name))
  const plateau = Object.keys(S.gyms).length === GYMS.length
  const short = plateau ? teamShortfall() : null
  const onShow = [
    ...(isFainted(S.mon) || hpOf(S.mon) < maxHpOf(S.mon) ? (isHealing(S.mon) ? [] : [{ key: 'party-center', label: '🏥 Center' }]) : []),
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
    const buttons = [...order, { key: 'party-show-' + name, label: 'Show' }, ...healButton(name, bag), movesButton(name), { key: 'party-assign-' + name, label: '🤝' }]
    return [monRow(elements, name, buttons, bag), ...withMoves(elements, name, bag), ...(S.partyAssigning === name ? [assignRow(elements, name)] : [])]
  })
  // The box's best mons not in the party yet, to add while there's room
  const spare = Object.keys(S.stats)
    .filter((name) => canWork(name) && !party.includes(name) && !assigned.includes(name))
    .sort((a, b) => levelOf(b) - levelOf(a))
    .slice(0, CREW_SIZE)
  const adding = picked && party.length < CREW_SIZE && spare.length > 0
    ? [Text({ dimColor: true, children: ['Add to the party:'] }), buttonsClient(elements, 'party-add', spare.map((name) => ({ key: 'party-add-' + name, label: '➕ ' + nameOf(name) + ' Lv. ' + levelOf(name), frame: FRAME_GREY })))]
    : []
  const buddies = S.buddies.map((b) => b.name).filter((name) => S.stats[name] && !isGone(name))
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [
      Text({ bold: true, children: ['👥 Party'] }),
      ...(plateau ? [Text({ children: ['🏆 Indigo Plateau: ' + (short ? '❌ ' + short : '✅ your team is ready')] })] : []),
      heading(elements, 'On show'),
      monRow(elements, S.mon, onShow, bag),
      ...withMoves(elements, S.mon, bag),
      heading(elements, 'Party · ' + party.length + ' of ' + CREW_SIZE),
      Text({ dimColor: true, children: ['They come out of subagents\' Poké Balls to work beside ' + nameOf(S.mon) + ', in this order.'] }),
      buttonsClient(elements, 'party-mode', radioButtons([{ key: 'party-mode-auto', label: 'Auto: the box\'s best' }, { key: 'party-mode-picked', label: 'Picked' }], picked ? 'party-mode-picked' : 'party-mode-auto')),
      ...rows.flat(),
      ...(party.length === 0 ? [Text({ dimColor: true, children: [picked ? 'No one picked yet.' : 'No other mon can work yet.'] })] : []),
      ...adding,
      ...(buddies.length > 0
        ? [heading(elements, 'Buddies'), ...buddies.flatMap((name) => [monRow(elements, name, [{ key: 'party-show-' + name, label: 'Show' }, ...healButton(name, bag), movesButton(name), { key: 'party-unbuddy-' + name, label: 'Unbuddy' }], bag), ...withMoves(elements, name, bag)])]
        : []),
    ],
  })
}

