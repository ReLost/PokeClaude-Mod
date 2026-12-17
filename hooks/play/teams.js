// The party: /pokemon party, its picks of mons from the box to work beside agents, and
// assigning one to an agent type.

import { buddyNamed } from '../buddy.js'
import { CREW_SIZE, isOut } from '../crew.js'
import { displayName } from '../names.js'
import { fullNameOf, levelOf, nameOf } from '../records.js'
import { MONS } from '../sprites.js'
import { bySurface } from '../surface.js'
import { S } from '../state.js'
import { inBox, isAway, isDead, isFainted, isGone } from '../status.js'
import { canWork, partyList, partyMons, typesOf } from '../team.js'
import { removeBuddies } from './buddying.js'
import { loadPartyPicks } from './loading.js'
import { CENTER_BOARD, centerOn, centerRoles } from './centerwork.js'
import { roleWords } from './jobroles.js'
import { freshen, keepBalls } from './saving.js'
import { t } from '../i18n.js'
import { AGENT_TYPES_KEY, PARTY_AGENTS_KEY, PARTY_PICKS_KEY, STATS_KEY } from '../storekeys.js'

// The box's mons beside the one on show that come out of subagents' balls, one a line,
// like "Sparky (Pikachu), Lv. 12, working for Count files", with the agent named by its
// description in the agent list, and Nurse Joy's helpers under them as the Party tab has them, once
// a mon of your Box could help her
export async function partyText($) {
  const party = await partyLines($)
  const views = centerOn() ? (await centerRoles($)).filter((view) => view.helpers.length > 0 || view.picked) : []
  const helpers = views.flatMap((view) => roleWords(CENTER_BOARD, view))
  return [party, ...helpers].join('\n')
}
async function partyLines($) {
  const saved = await $.store.get(STATS_KEY)
  if (saved && typeof saved === 'object') await freshen($, Object.keys(saved))
  await loadPartyPicks($)
  const assigned = [...new Set(Object.values(S.partyAgents))].filter(canWork)
  const mons = [...assigned, ...partyList().filter((name) => !assigned.includes(name))]
  if (mons.length === 0 && S.partyPicks) return t('Your party is empty. Add a mon from your box with /pokemon party add <mon>.')
  if (mons.length === 0) return t("Your party is empty. Raise or catch another mon, and it comes out of a subagent's Poké Ball to work beside {name}.", { name: nameOf(S.mon) })
  const agents = await $.agent.list().catch(() => [])
  const described = new Map((Array.isArray(agents) ? agents : []).map((agent) => [agent.id, agent.description || agent.id]))
  const lines = mons.map((name) => {
    const member = S.crew.find((m) => m.mon === name && m.endAt === null)
    const types = typesOf(name)
    const shown = fullNameOf(name) + ', Lv. ' + levelOf(name) + (types.length > 0 ? ', ' + t('for {types}', { types: types.join(t(' and ')) }) : '')
    if (buddyNamed(name)) return shown + ', ' + t('your buddy, beside {name}', { name: nameOf(S.mon) })
    if (!member) return shown + ', ' + t('free')
    const waiting = isOut(member, S.tick) ? '' : ', ' + t('waiting in its ball for room')
    return shown + ', ' + t('working for {agent}', { agent: described.get(member.id) ?? member.id }) + waiting
  })
  const count = mons.length === 1 ? t('{n} mon in your party, beside {name}:', { n: 1, name: nameOf(S.mon) }) : t('{n} mons in your party, beside {name}:', { n: mons.length, name: nameOf(S.mon) })
  return count + '\n' + lines.join('\n')
}

// A pick the party shows and counts: in the box and still there, not the mon on show
export const pickShows = (name) => inBox(name) && !isGone(name) && name !== S.mon

// Add a box mon to the party or take one out. The first change starts from the party as
// it stands, and a mon taken out while it works finishes its subagent first.
export async function partyCommand($, verb, wanted) {
  const saved = await $.store.get(STATS_KEY)
  if (saved && typeof saved === 'object') await freshen($, Object.keys(saved))
  await loadPartyPicks($)
  const example = verb === 'add' ? 'dratini' : (partyMons()[0] ?? 'pikachu')
  if (!wanted) return { text: t('Name the mon, like /pokemon party {verb} {example}. /pokemon box lists yours.', { verb, example }) }
  if (!MONS.includes(wanted)) return { text: t('Unknown mon "{name}". /pokemon box lists yours.', { name: wanted }) }
  const picks = S.partyPicks ?? partyList()
  const name = nameOf(wanted)
  if (verb === 'remove') {
    if (!picks.includes(wanted) && !partyList().includes(wanted)) return { text: t("{name} isn't in your party.", { name }) }
    S.partyPicks = picks.filter((pick) => pick !== wanted)
    await $.store.set(PARTY_PICKS_KEY, S.partyPicks)
    // A buddy is one of the party, so one taken out goes back in its ball
    if (buddyNamed(wanted)) await removeBuddies($, [wanted])
    const working = S.crew.some((m) => m.mon === wanted && m.endAt === null)
    return { text: t('{name} leaves your party.', { name }) + (working ? ' ' + t("It finishes its subagent's work first.") : '') }
  }
  if (wanted === S.mon) return { text: t('{name} is the mon on show. Pick another with /pokemon <mon> first.', { name }) }
  if (!inBox(wanted) || isDead(wanted)) return { text: t("{name} isn't in your box. Catch one, or pick it with /pokemon {key}.", { name: displayName(wanted), key: wanted }) }
  if (isGone(wanted)) return { text: t('{name} ran away. Catch it in the wild to bring it back.', { name }) }
  if (isAway(wanted)) return { text: t("{name} is at Professor Oak's Lab today. Wait till it is back.", { name }) }
  if (picks.includes(wanted) || partyList().includes(wanted)) return { text: t('{name} is already in your party.', { name }) }
  if (partyList().length >= CREW_SIZE) return { text: t('Your party is full at {size}. Take one out with /pokemon party remove <mon> first.', { size: CREW_SIZE }) }
  // Picks no longer in the box, run away, lost, or released, go as one comes
  S.partyPicks = [...picks.filter((pick) => inBox(pick) && !isDead(pick)), wanted]
  await $.store.set(PARTY_PICKS_KEY, S.partyPicks)
  await keepBalls($, [wanted])
  const resting = isFainted(wanted) ? ' ' + t("It rests until it's revived.") : ''
  return { text: t('{name} joins your party.', { name }) + resting }
}

// The agent types a mon can be given to in the Party tab before any is met: those every
// session has
export const AGENT_TYPES = ['general-purpose', 'explore', 'plan']

// An agent type met, kept under agentTypes, so the Party tab offers it
export async function noteAgentType($, type) {
  const met = String(type || 'general-purpose').toLowerCase()
  if (S.agentTypes.includes(met)) return
  const saved = await $.store.get(AGENT_TYPES_KEY)
  S.agentTypes = [...new Set([...(Array.isArray(saved) ? saved.filter((t) => typeof t === 'string') : []), ...S.agentTypes, met])]
  await $.store.set(AGENT_TYPES_KEY, S.agentTypes)
}

// /pokemon party up|down <mon>: a pick one place sooner or later, the first out of a
// subagent's ball first. The first change starts from the party as it stands.
export async function partyOrderCommand($, verb, wanted) {
  await loadPartyPicks($)
  // The picks and a buddy of the party not picked yet, so it can be moved too
  const picked = S.partyPicks ?? []
  const picks = [...picked, ...partyList().filter((name) => !picked.includes(name))]
  // Moved among the picks that can show, those gone or on show kept where they are
  const shown = picks.filter(pickShows)
  const at = shown.indexOf(wanted)
  if (at === -1) return { text: t("{name} isn't in your party.", { name: MONS.includes(wanted) ? nameOf(wanted) : t('That mon') }) }
  const to = verb === 'up' ? at - 1 : at + 1
  if (to < 0 || to >= shown.length) return { text: verb === 'up' ? t('{name} is first already.', { name: nameOf(wanted) }) : t('{name} is last already.', { name: nameOf(wanted) }) }
  const [a, b] = [picks.indexOf(shown[at]), picks.indexOf(shown[to])]
  const order = [...picks]
  ;[order[a], order[b]] = [order[b], order[a]]
  S.partyPicks = order
  await $.store.set(PARTY_PICKS_KEY, S.partyPicks)
  return { text: t('{name} is {nth} in your party now.', { name: nameOf(wanted), nth: ordinal(to + 1), n: to + 1 }) }
}
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th')

// /pokemon party auto|picked: the party as it picks itself, the box's best that can work, or
// the picks, starting from the party as it stands
export async function partyModeCommand($, mode) {
  await loadPartyPicks($)
  if (mode === 'auto') {
    S.partyPicks = null
    await $.store.set(PARTY_PICKS_KEY, null)
    return { text: t('Your party picks itself again: the best mons of your box that can work.') }
  }
  if (S.partyPicks === null) {
    S.partyPicks = partyList()
    await $.store.set(PARTY_PICKS_KEY, S.partyPicks)
    await keepBalls($, S.partyPicks)
  }
  return { text: t(bySurface('Your party is yours to pick: ➕ and ➖ on a mon in the Box, ▲ and ▼ here.', 'Your party is yours to pick: /pokemon party add, remove, up, or down.')) }
}

// Assign a box mon to an agent type, so every subagent of that type comes out as it, or
// take an assignment back. A mon works for one agent type at a time.
export async function assignCommand($, verb, words) {
  const saved = await $.store.get(STATS_KEY)
  if (saved && typeof saved === 'object') await freshen($, Object.keys(saved))
  await loadPartyPicks($)
  if (verb === 'unassign') {
    const type = words.join(' ')
    if (!type) return { text: t('Name the agent type, like /pokemon party unassign explore.') }
    if (!Object.hasOwn(S.partyAgents, type)) return { text: t('No mon is assigned to {type}.', { type }) }
    const name = nameOf(S.partyAgents[type])
    delete S.partyAgents[type]
    await $.store.set(PARTY_AGENTS_KEY, S.partyAgents)
    return { text: t('{name} no longer comes out for {type}.', { name, type }) }
  }
  if (words.length < 2) return { text: t('Name the agent type and the mon, like /pokemon party assign explore abra.') }
  const wanted = words.at(-1)
  const type = words.slice(0, -1).join(' ')
  if (!MONS.includes(wanted)) return { text: t('Unknown mon "{name}". /pokemon box lists yours.', { name: wanted }) }
  const name = nameOf(wanted)
  if (wanted === S.mon) return { text: t('{name} is the mon on show. Pick another with /pokemon <mon> first.', { name }) }
  if (buddyNamed(wanted)) return { text: t('{name} is your buddy. Put it away with /pokemon buddy off {key} first.', { name, key: wanted }) }
  if (!inBox(wanted) || isDead(wanted)) return { text: t("{name} isn't in your box. Catch one, or pick it with /pokemon {key}.", { name: displayName(wanted), key: wanted }) }
  if (isGone(wanted)) return { text: t('{name} ran away. Catch it in the wild to bring it back.', { name }) }
  const before = typesOf(wanted).filter((other) => other !== type)
  for (const other of before) delete S.partyAgents[other]
  S.partyAgents[type] = wanted
  await $.store.set(PARTY_AGENTS_KEY, S.partyAgents)
  const moved = before.length > 0 ? ' ' + t('It no longer comes out for {types}.', { types: before.join(t(' or ')) }) : ''
  const resting = isFainted(wanted) ? ' ' + t("It rests until it's revived.") : ''
  return { text: t('{name} comes out for every {type} subagent.', { name, type }) + moved + resting }
}
