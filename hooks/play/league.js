// The Indigo Plateau in play: once a region's eight badges are won, its Elite Four and then its
// Champion, faced one after another in a run, each battle as a gym's is (see play/gyms.js).
// Your mons keep their HP between them, so switch and heal as you go; a loss, a forfeit, or a
// mon that can't fight on starts the run again from the first. A run starts only with a
// ready team, the mon on show and its party: every one at the region's TEAM_LEVELS or more, and
// one fully evolved. Beating the Champion enters the mons that won into the Hall of Fame. Kanto's
// run and Hall of Fame are kept in the store under league, Johto's under johtoLeague.

import { dexKey } from '../dex.js'
import { evolutionsOf, kantoEvolutionsOf } from '../evolutions.js'
import { TICK_MS } from '../constants.js'
import { firstStarter, gymsIn, leagueIn, leagueOf, leagueStateOf, regionOf, titled, wonIn } from '../gyms.js'
import { JOHTO_LEAGUE } from '../gyms-johto.js'
import { hpOf, maxHpOf } from '../hp.js'
import { itemKey, POTIONS } from '../items.js'
import { levelOf, nameOf } from '../records.js'
import { S } from '../state.js'
import { stripTaken } from '../status.js'
import { CREW_SIZE } from '../crew.js'
import { canWork, partyList } from '../team.js'
import { SPRITES } from '../frames.js'
import { giveItem } from './bag.js'
import { oakTells } from './guide.js'
import { showMoment } from './gyms.js'
import { dayMoment, note, tally } from './journaling.js'
import { panesChanged } from './panes.js'
import { storyBeats } from '../story.js'
import { toast } from './toasts.js'
import { bySurface } from '../surface.js'
import { isOpen } from '../trainerlevel.js'
import { t } from '../i18n.js'
import { andList } from '../names.js'
import { DEX_KEY, JOHTO_LEAGUE_KEY, LEAGUE_KEY } from '../storekeys.js'

// The runs and the Halls of Fame of both regions as last saved by any session, Kanto's given back
const LEAGUE_KEYS = { kanto: LEAGUE_KEY, johto: JOHTO_LEAGUE_KEY }
export async function loadLeague($) {
  S.league = leagueStateOf(await $.store.get(LEAGUE_KEY))
  S.johtoLeague = leagueStateOf(await $.store.get(JOHTO_LEAGUE_KEY))
  return S.league
}
// A region's run and Hall of Fame saved as they now stand
async function saveLeague($, region, league) {
  if (region === 'johto') S.johtoLeague = league
  else S.league = league
  await $.store.set(LEAGUE_KEYS[region], league)
}

// The trainers of the Plateau and of the story, the Champion's and your rival's starter picked
// against yours. The Pokédex it reads is big, so it's read as the session starts and as a
// battle does, not as the Gyms tab draws.
export async function loadRoster($) {
  const starter = firstStarter(await $.store.get(DEX_KEY))
  S.leagueRoster = leagueOf(starter)
  S.storyBeats = storyBeats(starter)
}

// A region's trainers of the Plateau, Kanto's Champion picked against your starter
export const rosterIn = (region) => (region === 'johto' ? JOHTO_LEAGUE : S.leagueRoster)

// The trainer of a region's Plateau you face next, once its eight badges are won, or null
export const nextMember = (region = 'kanto') => (Object.keys(wonIn(region)).length === gymsIn(region).length ? (rosterIn(region)[leagueIn(region).next] ?? null) : null)

// Whether you ever became Kanto's Champion, and Johto's
export const isChampion = () => S.league.fame.length > 0
export const isJohtoChampion = () => S.johtoLeague.fame.length > 0
// The region whose run at the Plateau is under way, or null between runs
export const runRegion = () => (S.league.next > 0 ? 'kanto' : S.johtoLeague.next > 0 ? 'johto' : null)

// What your team, the mon on show and its party, still lacks for a region's run, in words, or
// null once every one is at its TEAM_LEVELS or more and one can't evolve any further
export const TEAM_LEVELS = { kanto: 30, johto: 55 }
// For Kanto as gen 1 has it, so Onix or Scyther counts, Gold and Silver's evolutions aside; for
// Johto as Gold and Silver have it
const isFinal = (name, region = 'kanto') => (region === 'johto' ? evolutionsOf : kantoEvolutionsOf)(dexKey(name)).length === 0
const teamOf = () => [S.mon, ...partyList()]
export function teamShortfall(region = 'kanto') {
  const level = TEAM_LEVELS[region]
  const team = teamOf()
  const low = team.filter((name) => levelOf(name) < level)
  const evolved = team.some((name) => isFinal(name, region))
  const lacks = [...(low.length > 0 ? [t('Lv. {level} for {names}', { level, names: andList(low.map(nameOf)) })] : []), ...(evolved ? [] : [t('a fully evolved mon')])]
  return lacks.length > 0 ? t('Your team still needs {lacks}.', { lacks: lacks.join(t(' and ')) }) : null
}

// The prizes for becoming Champion, each time
const CHAMPION_ITEMS = ['Rare Candy', 'Max Revive']

// A trainer of the Plateau beaten: the next one waits for you, or, the Champion beaten, the
// mons that won enter the Hall of Fame and the run starts over
const CHAMPION_MOMENT_TICKS = 20000 / TICK_MS
// The whole team a Hall of Fame entry keeps: the mon on show, those that won its battles, then the
// party, so none that fought is left out, six at most
const FAME_PARTY = 6
export const wholeTeam = (run) => [...new Set([S.mon, ...run, ...partyList()])].filter((name) => SPRITES[name]).slice(0, FAME_PARTY)
export async function winMember($, member) {
  S.wild = null
  await loadLeague($)
  const region = regionOf(member)
  const roster = rosterIn(region)
  const league = leagueIn(region)
  if (roster.findIndex((m) => m.key === member.key) !== league.next) {
    toast($, t('You beat {trainer}, but your run at the Plateau moved on in another session, so this win leaves it as it is.', { trainer: titled(member) }))
    showMoment(member, true)
    panesChanged()
    $.ui.invalidate('ui.render')
    return
  }
  const champion = league.next === roster.length - 1
  showMoment(member, true, champion ? CHAMPION_MOMENT_TICKS : undefined)
  if (champion) S.celebrateUntil = S.tick + CHAMPION_MOMENT_TICKS
  const run = [...league.run, S.mon]
  note($, 'gym', t('Beat {trainer} with {name}', { trainer: titled(member), name: nameOf(S.mon) }), S.mon)
  dayMoment($, 'beat', member.leader)
  if (!champion) {
    await saveLeague($, region, { ...league, next: league.next + 1, run })
    const coming = roster[league.next + 1]
    const next = bySurface('You beat {trainer}! {next} is next. Switch or heal your mon if you like, then face them from the Gyms tab.', 'You beat {trainer}! {next} is next. Switch or heal your mon if you like, then /pokemon gym faces them.')
    toast($, t(next, { trainer: titled(member), next: titled(coming) }))
  } else {
    const johto = region === 'johto'
    const first = league.fame.length === 0
    // The mons that won its battles, and the whole team as it stood: the mon on show and its party
    const party = wholeTeam(run)
    await saveLeague($, region, { next: 0, run: [], fame: [...league.fame, { at: await $.clock.now(), team: run, party }] })
    const team = andList([...new Set(run)].map(nameOf))
    const crowned = johto ? t('You are the Champion of Johto now! Mt. Silver is open to you.') : t('You are the Champion now!')
    toast($, '🏆 ' + t('You beat {trainer}! {team} entered the Hall of Fame.', { trainer: titled(member), team }) + (first ? ' ' + crowned : ''))
    note($, 'gym', first ? t(johto ? "Became Johto's Champion: {team} entered the Hall of Fame" : 'Became Champion: {team} entered the Hall of Fame', { team }) : t('Beat the Champion again: {team} entered the Hall of Fame', { team }))
    tally($, 'champions')
    for (const item of CHAMPION_ITEMS) await giveItem($, item, t('at the Indigo Plateau'), true)
    if (first) await oakTells($, johto ? 'johtofame' : 'fame')
  }
  panesChanged()
  $.ui.invalidate('ui.render')
}

// The run lost to member: it starts again from the first of its region's Elite Four, unless
// another session has moved it on past that trainer since, as a win there leaves it too
export async function endRun($, member) {
  await loadLeague($)
  const region = regionOf(member)
  const league = leagueIn(region)
  if (rosterIn(region).findIndex((m) => m.key === member.key) !== league.next) return
  await saveLeague($, region, { ...league, next: 0, run: [] })
  panesChanged()
}

// Your team for a region's run, as the Gyms tab lists it: each mon, its level, and whether it's
// fully evolved
export const teamRows = (region = 'kanto') => teamOf().map((name) => ({ name, level: levelOf(name), ready: levelOf(name) >= TEAM_LEVELS[region], final: isFinal(name, region) }))

// The buttons that ready your team for a region's run, at most FIXES: each party mon under its
// TEAM_LEVELS swapped for
// the best spare mon of your box past it, a fully evolved one first; the mon on show under it
// replaced by showing one; and with none fully evolved still, one that is added to the party,
// or swapped in for a party mon that can still evolve
const FIXES = 3
export function teamFixes(region = 'kanto') {
  const level = TEAM_LEVELS[region]
  const final = (name) => isFinal(name, region)
  const team = teamOf()
  const party = team.slice(1)
  const spare = Object.keys(S.stats)
    .filter((name) => canWork(name) && !team.includes(name) && levelOf(name) >= level)
    .sort((a, b) => final(b) - final(a) || levelOf(b) - levelOf(a))
  const take = (wanted) => {
    const at = spare.findIndex(wanted)
    return at === -1 ? null : spare.splice(at, 1)[0]
  }
  const fixes = []
  const swap = (from, to) => fixes.push({ key: 'league-swap-' + from + '-to-' + to, label: t('Swap {from} → {to}', { from: nameOf(from), to: nameOf(to) }), plain: true })
  for (const name of party.filter((n) => levelOf(n) < level)) {
    const into = take(() => true)
    if (into) swap(name, into)
  }
  const shown = levelOf(S.mon) < level ? take(() => true) : null
  if (shown) fixes.push({ key: 'gym-show-' + shown, label: t('Show {name}', { name: nameOf(shown) }), plain: true })
  const gaining = fixes.map((f) => f.key.split('-to-')[1] ?? f.key.slice('gym-show-'.length))
  if (![...team, ...gaining].some(final)) {
    const evolved = take(final)
    const out = party.find((n) => !final(n) && !fixes.some((f) => f.key.startsWith('league-swap-' + n + '-to-')))
    if (evolved && party.length < CREW_SIZE) fixes.push({ key: 'league-add-' + evolved, label: t('Add {name}', { name: nameOf(evolved) }), plain: true })
    else if (evolved && out) swap(out, evolved)
  }
  return fixes.slice(0, FIXES)
}

// Between the battles of a run, the Plateau's or the Battle Tower's, the buttons over the scene:
// the next battle's, a Potion for the mon on show while it's short of HP and the bag holds one,
// a Super Potion first for a mon missing more than a Potion gives back, and for the Tower a way
// out. The band, short of room, words them short.
export function nextUpButtons(bag, compact) {
  if (S.cozy || stripTaken()) return []
  const coming = runRegion() ? nextMember(runRegion()) : null
  if (coming) return [{ key: 'gym-challenge', label: '🏆 ' + (compact ? coming.leader : t('Face {trainer}', { trainer: titled(coming) })), variant: 'primary' }, ...potionButton(bag, compact)]
  if (!S.tower.run || !isOpen('tower')) return []
  return [
    { key: 'tower-next', label: compact ? t('🗼 Next battle') : '🗼 ' + t('Next Tower battle'), variant: 'primary', ...(compact ? {} : { tip: t('Streak {n} · best {best}', { n: S.tower.run.streak, best: S.tower.best }), tipBelow: true }) },
    ...potionButton(bag, compact),
    { key: 'tower-leave', label: compact ? t('Leave') : t('Leave the Tower') },
  ]
}
const potionButton = (bag, compact) => {
  const missing = maxHpOf(S.mon) - hpOf(S.mon)
  const order = missing > POTIONS.Potion ? ['Super Potion', 'Potion'] : ['Potion', 'Super Potion']
  const potion = missing > 0 ? (order.find((item) => bag[item]) ?? null) : null
  return potion ? [{ key: 'gym-heal-' + itemKey(potion), label: '🧪 ' + (compact ? t('Heal') : t('{potion} for {mon}', { potion, mon: nameOf(S.mon) })) }] : []
}

// A region's run so far and the rules of it, in words, for the Gyms tab and /pokemon gyms: before
// a run, what the Plateau asks of your team and what it still lacks
export function runLine(region = 'kanto') {
  const beaten = rosterIn(region).slice(0, leagueIn(region).next).map((m) => m.leader)
  const rules = t('Your mons keep their HP between battles, and a loss starts the run again.')
  if (beaten.length > 0) return t('This run: {names} beaten.', { names: andList(beaten) }) + ' ' + rules
  const ask = t('A run asks your team, the mon on show and its party, to be Lv. {level} or more, with one fully evolved.', { level: TEAM_LEVELS[region] }) + ' '
  return ask + (teamShortfall(region) ?? t('Your team is ready.')) + ' ' + rules
}
