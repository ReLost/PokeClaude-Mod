// The party: /pokemon party, its picks of mons from the box to work beside agents, and
// assigning one to an agent type.

import { buddyNamed } from '../buddy.js'
import { CREW_SIZE, isOut } from '../crew.js'
import { displayName } from '../names.js'
import { fullNameOf, levelOf, nameOf } from '../records.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { isDead, isFainted, isGone } from '../status.js'
import { canWork, partyMons, typesOf } from '../team.js'
import { loadPartyPicks } from './loading.js'
import { freshen } from './saving.js'

// The box's mons beside the one on show that come out of subagents' balls, one a line,
// like "Sparky (Pikachu), Lv. 12, working for Count files", with the agent named by its
// description in the agent list
export async function partyText($) {
  const saved = await $.store.get('stats')
  if (saved && typeof saved === 'object') await freshen($, Object.keys(saved))
  await loadPartyPicks($)
  const assigned = [...new Set(Object.values(S.partyAgents))].filter(canWork)
  const mons = [...assigned, ...partyMons()]
  if (mons.length === 0 && S.partyPicks) return 'Your party is empty. Add a mon from your box with /pokemon party add <mon>.'
  if (mons.length === 0) return 'Your party is empty. Raise or catch another mon, and it comes out of a subagent\'s Poké Ball to work beside ' + nameOf(S.mon) + '.'
  const agents = await $.agent.list().catch(() => [])
  const described = new Map((Array.isArray(agents) ? agents : []).map((agent) => [agent.id, agent.description || agent.id]))
  const lines = mons.map((name) => {
    const member = S.crew.find((m) => m.mon === name && m.endAt === null)
    const types = typesOf(name)
    const shown = fullNameOf(name) + ', Lv. ' + levelOf(name) + (types.length > 0 ? ', for ' + types.join(' and ') : '')
    if (!member) return shown + ', free'
    const waiting = isOut(member, S.tick) ? '' : ', waiting in its ball for room'
    return shown + ', working for ' + (described.get(member.id) ?? member.id) + waiting
  })
  const count = mons.length + (mons.length === 1 ? ' mon' : ' mons')
  return count + ' in your party, beside ' + nameOf(S.mon) + ':\n' + lines.join('\n')
}

// Add a box mon to the party or take one out. The first change starts from the party as
// it stands, and a mon taken out while it works finishes its subagent first.
export async function partyCommand($, verb, wanted) {
  const saved = await $.store.get('stats')
  if (saved && typeof saved === 'object') await freshen($, Object.keys(saved))
  await loadPartyPicks($)
  const example = verb === 'add' ? 'dratini' : (partyMons()[0] ?? 'pikachu')
  if (!wanted) return { text: 'Name the mon, like /pokemon party ' + verb + ' ' + example + '. /pokemon box lists yours.' }
  if (!MONS.includes(wanted)) return { text: 'Unknown mon "' + wanted + '". /pokemon box lists yours.' }
  const picks = S.partyPicks ?? partyMons()
  const name = nameOf(wanted)
  if (verb === 'remove') {
    if (!picks.includes(wanted)) return { text: name + ' isn\'t in your party.' }
    S.partyPicks = picks.filter((pick) => pick !== wanted)
    await $.store.set('partyPicks', S.partyPicks)
    const working = S.crew.some((m) => m.mon === wanted && m.endAt === null)
    return { text: name + ' leaves your party.' + (working ? ' It finishes its subagent\'s work first.' : '') }
  }
  if (wanted === S.mon) return { text: name + ' is the mon on show. Pick another with /pokemon <mon> first.' }
  if (buddyNamed(wanted)) return { text: name + ' is your buddy. Put it away with /pokemon buddy off ' + wanted + ' first.' }
  if (!S.stats[wanted] || isDead(wanted)) return { text: displayName(wanted) + ' isn\'t in your box. Catch one, or pick it with /pokemon ' + wanted + '.' }
  if (isGone(wanted)) return { text: name + ' ran away. Catch it in the wild to bring it back.' }
  if (picks.includes(wanted)) return { text: name + ' is already in your party.' }
  if (picks.length >= CREW_SIZE) return { text: 'Your party is full at ' + CREW_SIZE + '. Take one out with /pokemon party remove <mon> first.' }
  S.partyPicks = [...picks, wanted]
  await $.store.set('partyPicks', S.partyPicks)
  const resting = isFainted(wanted) ? ' It rests until it\'s revived.' : ''
  return { text: name + ' joins your party.' + resting }
}

// Assign a box mon to an agent type, so every subagent of that type comes out as it, or
// take an assignment back. A mon works for one agent type at a time.
export async function assignCommand($, verb, words) {
  const saved = await $.store.get('stats')
  if (saved && typeof saved === 'object') await freshen($, Object.keys(saved))
  await loadPartyPicks($)
  if (verb === 'unassign') {
    const type = words.join(' ')
    if (!type) return { text: 'Name the agent type, like /pokemon party unassign explore.' }
    if (!S.partyAgents[type]) return { text: 'No mon is assigned to ' + type + '.' }
    const name = nameOf(S.partyAgents[type])
    delete S.partyAgents[type]
    await $.store.set('partyAgents', S.partyAgents)
    return { text: name + ' no longer comes out for ' + type + '.' }
  }
  if (words.length < 2) return { text: 'Name the agent type and the mon, like /pokemon party assign explore abra.' }
  const wanted = words.at(-1)
  const type = words.slice(0, -1).join(' ')
  if (!MONS.includes(wanted)) return { text: 'Unknown mon "' + wanted + '". /pokemon box lists yours.' }
  const name = nameOf(wanted)
  if (wanted === S.mon) return { text: name + ' is the mon on show. Pick another with /pokemon <mon> first.' }
  if (buddyNamed(wanted)) return { text: name + ' is your buddy. Put it away with /pokemon buddy off ' + wanted + ' first.' }
  if (!S.stats[wanted] || isDead(wanted)) return { text: displayName(wanted) + ' isn\'t in your box. Catch one, or pick it with /pokemon ' + wanted + '.' }
  if (isGone(wanted)) return { text: name + ' ran away. Catch it in the wild to bring it back.' }
  const before = typesOf(wanted).filter((other) => other !== type)
  for (const other of before) delete S.partyAgents[other]
  S.partyAgents[type] = wanted
  await $.store.set('partyAgents', S.partyAgents)
  const moved = before.length > 0 ? ' It no longer comes out for ' + before.join(' or ') + '.' : ''
  const resting = isFainted(wanted) ? ' It rests until it\'s revived.' : ''
  return { text: name + ' comes out for every ' + type + ' subagent.' + moved + resting }
}
