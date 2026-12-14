// Professor Oak's Lab at work, as the save keeps it: the day's assignment (labTask), told done and
// rewarded once across the sessions; the Box mon he borrows for a day of study (specimen), sent by
// itself or as you say, kept off the Ranch, the party, and the show while away; the incubator
// (incubator), an Egg beside the one carried, hatching by your work's time, handed over to be
// carried once ready and none is; and the days of work kept for his study of your week (workDays).

import { DEX, dexKey } from '../dex.js'
import { eggOf, eggVariant } from '../egg.js'
import { turnsCounted, warmthMore } from '../incubatorwork.js'
import { goldSilver } from '../johto.js'
import { SPRITES } from '../frames.js'
import { assignmentLine, assignmentNow, incubates, incubatorPerks, incubatorStage, INCUBATOR_TURNS, OBSERVED, oakEgg, studiedOf, studyNote, takesIn, warmthNeeded, pickAssignment, pickSpecimen, SPECIMEN_DAYS, SPECIMEN_MS, workDaysKept } from '../labwork.js'
import { nameOf } from '../records.js'
import { researchFacts, researchFrom, researchOn, researchSaw } from '../research.js'
import { S } from '../state.js'
import { atWork, boxNames, isFainted, isHealing } from '../status.js'
import { bySurface } from '../surface.js'
import { isOpen } from '../trainerlevel.js'
import { weightedPick } from '../weighted.js'
import { t } from '../i18n.js'
import { giveOrOwe } from './bag.js'
import { madeEgg, savedEgg, savedWaiting, shinyDueSpent, withoutEgg } from './hatching.js'
import { incubatorWorked, setIncubatorStage } from './incubatorwork.js'
import { panesChanged, tabsChanged } from './panes.js'
import { claimed, claimedAsRead, restoreSettled } from './saving.js'
import { smallToast, toast } from './toasts.js'
import { dayKey } from '../dates.js'
import { LAB_PANE_ID } from './paneids.js'
import { DEX_KEY, EGGS_WAITING_KEY, EGG_KEY, INCUBATOR_CLAIM_KEY, INCUBATOR_KEY, LAB_TASK_CLAIM_KEY, LAB_TASK_KEY, MON_KEY, RESEARCH_KEY, SPECIMENS_KEY, SPECIMEN_ASK_CLAIM_KEY, SPECIMEN_CLAIM_KEY, SPECIMEN_KEY, WORK_DAYS_KEY } from '../storekeys.js'

// What he hands over for a job done: a berry or a Potion mostly, now and then a Rare Candy
const OAK_BAG = [['Oran Berry', 30], ['Pecha Berry', 20], ['Potion', 30], ['Super Potion', 10], ['Rare Candy', 10]]
const oakGift = () => weightedPick(OAK_BAG, Math.random)
// The mons he studied, kept for his corkboard, the last STUDIED_KEPT
const STUDIED_KEPT = 200

// Your Box's mons about, and their kinds the research knows, each once, gen 2's babies left out
export { boxNames }
const boxKinds = () => [...new Set(boxNames().map(dexKey))].filter((key) => DEX.includes(key))

// The day's assignment as saved, picked anew once a day while the research shows
const assignmentOf = (saved) => (saved && typeof saved.day === 'string' && typeof saved.key === 'string' && typeof saved.task === 'string' && Number.isFinite(saved.target) ? saved : null)
export async function assignmentToday($) {
  if (!isOpen('lab') || !researchOn()) return null
  const day = dayKey(await $.clock.now())
  const saved = assignmentOf(await $.store.get(LAB_TASK_KEY))
  if (saved?.day === day) return saved
  const picked = pickAssignment(researchFrom(await $.store.get(RESEARCH_KEY)), await researchFacts($), boxKinds(), day)
  if (picked) await $.store.set(LAB_TASK_KEY, picked)
  return picked
}
// A turn's end: the day's assignment picked, and checked as the research stands, so one reached in a
// save made as a session ended is rewarded too
export async function assignmentTurn($) {
  if (!(await assignmentToday($))) return
  await checkAssignment($, researchFrom(await $.store.get(RESEARCH_KEY)), await researchFacts($))
}
// The assignment and how it stands, in a line, for the Lab
export async function assignmentView($) {
  const assignment = await assignmentToday($)
  if (!assignment) return null
  const now = assignmentNow(assignment, researchFrom(await $.store.get(RESEARCH_KEY)), await researchFacts($))
  return { line: assignmentLine(assignment, now), done: Boolean(assignment.done) }
}
// As the research is saved: the day's assignment reached is told done and rewarded, by one session
export async function checkAssignment($, research, facts) {
  const assignment = assignmentOf(await $.store.get(LAB_TASK_KEY))
  if (!researchOn() || !assignment || assignment.done || assignment.day !== dayKey(S.nowMs) || assignmentNow(assignment, research, facts).left > 0) return
  if (!(await claimed($, LAB_TASK_CLAIM_KEY))) return
  const now = assignmentOf(await $.store.get(LAB_TASK_KEY))
  if (now?.done || now?.day !== assignment.day) return
  await $.store.set(LAB_TASK_KEY, { ...assignment, done: true })
  smallToast($, '🧪 ' + t("Professor Oak's assignment done: {name}! Splendid work.", { name: nameOf(assignment.key) }))
  await giveOrOwe($, oakGift(), t("for Professor Oak's assignment"))
  panesChanged()
}

// The specimen as saved: the mon asked for or away, till when, when it was asked for, and the day he
// last asked
export const specimenOf = (saved) => ({
  name: typeof saved?.name === 'string' && S.stats[saved.name] ? saved.name : null,
  until: Number.isFinite(saved?.until) ? saved.until : null,
  askedAt: Number.isFinite(saved?.askedAt) ? saved.askedAt : null,
  last: typeof saved?.last === 'string' ? saved.last : null,
})
// The mons he may ask for: kinds the research knows, in the Box and about, none on show here or in
// another session, a buddy, out working for a subagent, picked for the party or assigned to an
// agent, kept on the Ranch, offered back to the team after a battle, or down; the party of the Box's highest level mons, which a mon away
// leaves, keeps none from him
const spare = (shownElsewhere) =>
  boxNames().filter((name) => DEX.includes(dexKey(name)) && name !== S.mon && name !== shownElsewhere && !S.shownElsewhere.includes(name) && !S.buddies.some((b) => b.name === name) && !S.crew.some((m) => m.mon === name) && !S.partyPicks?.includes(name) && !Object.values(S.partyAgents ?? {}).includes(name) && name !== S.ranchKept && !atWork(name) && name !== S.backOffer?.mon && !S.backOffer?.buddies?.includes(name) && !isFainted(name) && !isHealing(name) && SPRITES[name])
const daysSince = (from, to) => Math.round((new Date(to).setHours(12) - new Date(from + 'T12:00:00').getTime()) / SPECIMEN_MS)
// The specimen as it stands in the save now, the same as read before, so of two sessions acting on
// it at once one does
async function unchanged($, saved) {
  return JSON.stringify(specimenOf(await $.store.get(SPECIMEN_KEY))) === JSON.stringify(saved)
}
// A turn's end: a mon away comes back once its day is up, with his observations and a gift, or at
// once with neither as it's put on show or picked as a buddy meanwhile; a request not answered by
// the next day lapses; and every SPECIMEN_DAYS he asks again, the mon sent at once unless you said
// to be asked. Answers nothing; S.labAway follows the save.
export async function specimenTurn($) {
  // Set aside, as Cozy mode has it, no mon is away nor asked for meanwhile
  if (!isOpen('specimen') || S.cozy || !(await restoreSettled($))) {
    S.labAway = null
    S.labAsking = null
    return
  }
  const now = await $.clock.now()
  const today = dayKey(now)
  const saved = specimenOf(await $.store.get(SPECIMEN_KEY))
  S.labAway = saved.until !== null ? saved.name : null
  S.labAsking = saved.name && saved.until === null ? saved.name : null
  if (saved.name && saved.until !== null) {
    const calledBack = saved.name === S.mon || S.buddies.some((b) => b.name === saved.name)
    if (now < saved.until && !calledBack) return
    if (!(await claimed($, SPECIMEN_CLAIM_KEY)) || !(await unchanged($, saved))) return
    await $.store.set(SPECIMEN_KEY, { last: saved.last })
    S.labAway = null
    if (calledBack) return smallToast($, '🧪 ' + t('{name} came back early from Professor Oak\'s Lab.', { name: nameOf(saved.name) }))
    for (let k = 0; k < OBSERVED; k++) researchSaw(saved.name, 'oak')
    // Its photo on his corkboard, with what he wrote of it, by the day it was due back, so once
    // though a backup put back sends it again
    const studied = studiedOf(await $.store.get(SPECIMENS_KEY))
    const day = dayKey(saved.until)
    if (!studied.some((one) => one.key === saved.name && one.day === day)) await $.store.set(SPECIMENS_KEY, [...studied, { key: saved.name, day, note: studyNote(saved.name, day) }].slice(-STUDIED_KEPT))
    smallToast($, '🧪 ' + t('{name} is back from Professor Oak\'s Lab, studied from head to tail!', { name: nameOf(saved.name) }))
    await giveOrOwe($, oakGift(), t('from Professor Oak, for lending him {name}', { name: nameOf(saved.name) }))
    return panesChanged()
  }
  // An ask not answered within a day lapses
  if (saved.name && (saved.askedAt === null || now - saved.askedAt > SPECIMEN_MS)) {
    S.labAsking = null
    return $.store.set(SPECIMEN_KEY, { last: saved.last })
  }
  // Not mid-battle, nor taking a mon a battle's end offers back to the team
  if (saved.name || S.wild || (saved.last && daysSince(saved.last, now) < SPECIMEN_DAYS)) return
  const name = pickSpecimen(spare(await $.store.get(MON_KEY)), researchFrom(await $.store.get(RESEARCH_KEY)), today)
  if (!name || !(await claimed($, SPECIMEN_ASK_CLAIM_KEY)) || !(await unchanged($, saved))) return
  if (S.specimenAsk) {
    await $.store.set(SPECIMEN_KEY, { name, askedAt: now, last: today })
    S.labAsking = name
    toast($, '🧪 ' + t('Professor Oak would like to study {name} for a day.', { name: nameOf(name) }) + ' ' + bySurface(t('Send it from the Lab.'), t('/pokemon specimen send sends it.')))
    return panesChanged()
  }
  toast($, await sendSpecimen($, name, today))
}
// The mon sent, and what says so
async function sendSpecimen($, name, last) {
  const now = await $.clock.now()
  await $.store.set(SPECIMEN_KEY, { name, until: now + SPECIMEN_MS, last })
  S.labAway = name
  S.labAsking = null
  panesChanged()
  return '🧪 ' + t("{name} went to Professor Oak's Lab for a day of study.", { name: nameOf(name) })
}
// A mon evolving while away at the Lab or asked for, kept so under its new name
export async function renameSpecimen($, from, into) {
  const saved = await $.store.get(SPECIMEN_KEY)
  if (saved?.name !== from) return
  await $.store.set(SPECIMEN_KEY, { ...saved, name: into })
  if (S.labAway === from) S.labAway = into
  if (S.labAsking === from) S.labAsking = into
}
// The Lab's Send, or /pokemon specimen send, for the mon he asked for, while it's still spare;
// answers what to say
export async function sendAsked($) {
  const saved = specimenOf(await $.store.get(SPECIMEN_KEY))
  if (!saved.name || saved.until !== null) return { text: t('Professor Oak asks for no mon now.') }
  if (!spare(await $.store.get(MON_KEY)).includes(saved.name)) return { text: t('{name} is busy now. Send it once it is free.', { name: nameOf(saved.name) }) }
  return { text: await sendSpecimen($, saved.name, saved.last) }
}
// The specimen for the Lab: the mon asked for, or away and till when
export async function specimenView($) {
  if (!isOpen('specimen')) return null
  const saved = specimenOf(await $.store.get(SPECIMEN_KEY))
  return saved.name ? { name: saved.name, until: saved.until } : null
}

// The incubator as saved: its Egg, the work it had, the turns it stood empty, and the helpers that
// warmed its Egg, each kept in range
const WARMERS_KEPT = 3
const incubatorOf = (saved) => ({
  egg: eggOf(saved?.egg) && incubates(saved.egg) ? saved.egg : null,
  worked: Number.isFinite(saved?.worked) ? Math.max(0, saved.worked) : 0,
  empty: Number.isInteger(saved?.empty) ? Math.min(INCUBATOR_TURNS, Math.max(0, saved.empty)) : 0,
  warmers: Array.isArray(saved?.warmers) ? saved.warmers.filter((name) => typeof name === 'string').slice(-WARMERS_KEPT) : [],
})
// As saved; null while a saved Egg still can't be read, which nothing then writes over. Where it
// stands is kept for its helpers, who work only while it has work for them.
function incubatorFrom(saved) {
  const incubator = incubatorOf(saved)
  if (saved?.egg && !incubator.egg && typeof saved.egg.mon === 'string') return null
  setIncubatorStage(incubatorStage(incubator, perksNow()))
  return incubator
}
// As last saved by any session, as incubatorFrom has it
export async function savedIncubator($) {
  return incubatorFrom(await $.store.get(INCUBATOR_KEY))
}
async function saveIncubator($, incubator) {
  await $.store.set(INCUBATOR_KEY, incubator)
  setIncubatorStage(incubatorStage(incubatorOf(incubator), perksNow()))
}
// The upgrades it has, as the research stands
const perksNow = () => incubatorPerks(S.researchedCount)
// An Egg going in, with shinies twice as often once that upgrade is in: a second roll at its shine
const shinier = (egg, dex, perks) => (perks.shiny && egg.variant !== 'shiny' ? { ...egg, variant: eggVariant(dex, Math.random) } : egg)
// A turn's end, its work's time given: the Egg in it warmed, faster by a Fire helper, told once
// ready, and handed over to be carried once no Egg is; empty, it takes the line's first Egg its
// upgrades let it, or after as many turns as they say one of Oak's own, rare only once they let it,
// an Electric helper counting a turn twice now and then and making his Egg as oakEgg says. What the
// turn finds, and the helpers' work on it, come first, so nothing waits between the claim and the
// save.
export async function incubatorTurn($, workMs) {
  if (!isOpen('incubator') || S.cozy || !(await restoreSettled($))) return
  const raw = await $.store.get(INCUBATOR_KEY)
  const saved = incubatorFrom(raw)
  if (!saved) return
  const perks = perksNow()
  // The line's Egg goes in beside one carried; with none carried, the line's next is carried first
  const first = !saved.egg && (await savedEgg($)) ? (await savedWaiting($)).find((egg) => takesIn(egg, perks)) : null
  // Of two sessions at it together, the one that won't save its turn has no helper work for it
  if (!(await claimedAsRead($, INCUBATOR_CLAIM_KEY, INCUBATOR_KEY, raw))) return
  const help = await helpersAt($, saved, workMs, first)
  // Claimed with the incubator still as read, so one another session changed meanwhile, as by
  // handing its Egg over, is left as it left it
  if (!(await claimedAsRead($, INCUBATOR_CLAIM_KEY, INCUBATOR_KEY, raw))) return
  if (saved.egg) return warm($, saved, workMs, help)
  const storedDex = await $.store.get(DEX_KEY)
  const dex = storedDex && typeof storedDex === 'object' ? storedDex : {}
  // It's in the incubator before it leaves the line, as the line is read again, so none is lost
  if (first) {
    await saveIncubator($, { egg: shinier(first, dex, perks), worked: 0, empty: 0 })
    const left = withoutEgg(await savedWaiting($), first)
    await $.store.set(EGGS_WAITING_KEY, left)
    S.eggsWaiting = left.length
    smallToast($, '🥚 ' + t("An Egg waiting went into Professor Oak's incubator."))
    return panesChanged()
  }
  const turns = turnsCounted(help.powering, Math.random())
  if (saved.empty + turns < perks.turns) return saveIncubator($, { ...saved, empty: saved.empty + turns })
  const egg = await madeEgg($, oakEgg(dex, perks, help.powering, goldSilver()))
  await saveIncubator($, { egg: shinier(egg, dex, perks), worked: 0, empty: 0 })
  await shinyDueSpent($)
  smallToast($, '🥚 ' + t('Professor Oak put an Egg of his own in his incubator for you.'))
  panesChanged()
}
// The helpers' turn at the incubator as read: the Fire helper warming an Egg still warming, as long
// as the turn took or the Egg still needs, an Electric one powering beside it; or the Electric one powering it empty, but
// for a turn the line's Egg goes in. Each as incubatorWorked has the one that worked, or none.
async function helpersAt($, saved, workMs, first) {
  if (saved.egg) {
    if (!(workMs > 0) || incubatorStage(saved, perksNow()) !== 'warming') return {}
    const warming = await incubatorWorked($, 'fire', Math.min(workMs, warmthNeeded(saved.egg, perksNow()) - saved.worked))
    return { warming, powering: warming && (await incubatorWorked($, 'electric', 1)) }
  }
  return first ? {} : { powering: await incubatorWorked($, 'electric', 1) }
}
// The Egg warmed by a turn's work, so much faster as the Fire helper warms it while it lasts, which
// is kept among those that warmed it
async function warm($, saved, workMs, { warming, powering }) {
  const need = warmthNeeded(saved.egg, perksNow())
  const more = warming ? (warmthMore(warming.state, warming.name, saved.egg, Boolean(powering)) - 1) * warming.paced : 0
  const worked = Math.min(need, saved.worked + workMs + more)
  const warmers = warming && !saved.warmers.includes(warming.name) ? [...saved.warmers, warming.name].slice(-WARMERS_KEPT) : saved.warmers
  const carried = Boolean(await savedEgg($))
  if (worked < need || carried) {
    if (worked >= need && saved.worked < need) smallToast($, '🥚 ' + t("The Egg in Professor Oak's incubator is ready! It comes to you once you carry none."))
    await saveIncubator($, { ...saved, worked, warmers })
    return tabsChanged([LAB_PANE_ID])
  }
  // Handed over, then read back: cleared from the incubator only if the Egg carried is this one, so
  // another Egg started meanwhile takes nothing from it; the helpers that warmed it go with it
  const egg = { ...saved.egg, steps: saved.egg.total, ready: true, ...(warmers.length > 0 ? { warmedBy: warmers } : {}) }
  await $.store.set(EGG_KEY, egg)
  if (JSON.stringify(await savedEgg($)) !== JSON.stringify(egg)) return
  S.egg = egg
  await saveIncubator($, { egg: null, worked: 0, empty: 0 })
  smallToast($, '🥚 ' + t("The Egg from Professor Oak's incubator is yours, ready to hatch!"))
  panesChanged()
}
// A helper that warmed the Egg in it, evolved, named once as what it became, and so on the Egg it
// warmed that you carry
export async function warmersMoved($, from, into) {
  if (!isOpen('incubator') || !(await restoreSettled($))) return
  const carried = await savedEgg($)
  if (Array.isArray(carried?.warmedBy) && carried.warmedBy.includes(from)) {
    S.egg = { ...carried, warmedBy: [...new Set(carried.warmedBy.map((name) => (name === from ? into : name)))] }
    await $.store.set(EGG_KEY, S.egg)
  }
  const raw = await $.store.get(INCUBATOR_KEY)
  const saved = incubatorFrom(raw)
  if (!saved?.warmers.includes(from) || !(await claimedAsRead($, INCUBATOR_CLAIM_KEY, INCUBATOR_KEY, raw))) return
  await saveIncubator($, { ...saved, warmers: [...new Set(saved.warmers.map((name) => (name === from ? into : name)))] })
}
// The incubator for the Lab: its Egg and how far along, or how long till Oak's own
export async function incubatorView($) {
  if (!isOpen('incubator')) return null
  const saved = (await savedIncubator($)) ?? incubatorOf(null)
  const perks = perksNow()
  const level = { level: perks.level, next: perks.next }
  return saved.egg ? { egg: saved.egg, share: Math.min(1, saved.worked / warmthNeeded(saved.egg, perks)), ...level } : { egg: null, turns: Math.max(0, perks.turns - saved.empty), ...level }
}

// A finished day's tally kept for his study of your week, the last KEPT_DAYS of them
export async function keepWorkDay($, day) {
  if (typeof day?.day !== 'string') return
  await $.store.set(WORK_DAYS_KEY, workDaysKept(await $.store.get(WORK_DAYS_KEY), day.day, day))
}
