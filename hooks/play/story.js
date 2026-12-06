// The story in play: your rival and Team Rocket come instead of a wild mon when a beat is
// due, battled as a gym is, and a beat won moves the story on, its reward given. Lost to Team
// Rocket on the Indigo League, they take an item from the bag, and beating them gives it back.
// A beat only ever moves on: a battle lost or won again in another session never undoes a win.

import { titled } from '../gyms.js'
import { ITEM_KINDS, bagOf, dropFor } from '../items.js'
import { battleFits } from '../layout.js'
import { nameOf } from '../records.js'
import { encounterOf } from '../dex.js'
import { displayName } from '../names.js'
import { ROUTES, tripPlace } from '../routes.js'
import { storyPlaces } from '../gates.js'
import { S } from '../state.js'
import { beatsAhead, dueBeats, isWon, JJ_ODDS, jjDue, jjTrainer, mottoBeatAt, mottoWords, SIDES, spiritDue, storyOf, storyOn } from '../story.js'
import { inTerminal } from '../surface.js'
import { newWild } from '../wild.js'
import { stripTaken } from '../status.js'
import { giveItem, takeItem } from './bag.js'
import { giveMon } from './errands.js'
import { tellKeyItems } from './keynews.js'
import { oakTells } from './guide.js'
import { oakExplains } from './lore.js'
import { sendOut, showMoment } from './gyms.js'
import { note } from './journaling.js'
import { panesChanged, tabsChanged } from './panes.js'
import { markId } from './sessions.js'
import { visitOf } from './spawning.js'
import { smallToast, toast } from './toasts.js'
import { logOnce } from './errors.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { GYMS_PANE_ID } from './paneids.js'
import { BAG_KEY, DEBUG_KEY, ROCKET_MOTTO_KEY, STORY_FIGHT_KEY, STORY_KEY } from '../storekeys.js'

const badges = () => Object.keys(S.gyms).length

// The trainer of the story to battle now, or null: the first beat due whose team fits the
// band, or, once a week now and then, Jessie and James
export async function storyEncounter($, now) {
  if (!storyOn()) return null
  const story = storyOf(await $.store.get(STORY_KEY))
  const fits = (trainer) => trainer.team.every(([mon]) => battleFits(mon, 'default'))
  // A beat another session is fighting now waits for it to end there
  const fight = await $.store.get(STORY_FIGHT_KEY)
  const elsewhere = fight?.by !== (await markId($)) && now - Number(fight?.at) < STORY_FIGHT_MS ? fight.beat : null
  const due = dueBeats(story, S.storyBeats, { places: storyPlaces(), badges: badges(), today: dayKey(now) }).find(({ beat, trainer }) => beat.key !== elsewhere && fits(trainer))
  if (due) return due.trainer
  const jj = jjDue(story, now) && Math.random() < JJ_ODDS ? jjTrainer(badges()) : null
  return jj && fits(jj) ? jj : null
}

// The story's ghost to meet at today's places, as a wild mon's pick, or null
export function spiritPick() {
  if (!storyOn()) return null
  const beat = spiritDue(S.story, S.storyBeats, { places: storyPlaces(), badges: badges() })
  if (!beat) return null
  const place = ROUTES.find((p) => p.name === beat.at)
  return { ...encounterOf(beat.spirit.mon, beat.spirit.level), spirit: beat.key, place: place.icon + ' ' + place.name, ...(tripPlace() === place ? { onTrip: true } : {}) }
}

// A ghost's beat's spirit, by the beat's key
export const spiritOf = (key) => S.storyBeats.find((beat) => beat.key === key)?.spirit ?? null

// A ghost worn out finds its rest: it fades, its beat is won, and the mon it leaves goes with
// you. One laid to rest in another session meanwhile gives nothing again.
export async function calmSpirit($) {
  const key = S.wild.spirit
  const beat = S.storyBeats.find((b) => b.key === key)
  S.wild = null
  $.ui.invalidate('ui.render')
  if (!beat) return
  toast($, t(beat.spirit.rests))
  const story = storyOf(await $.store.get(STORY_KEY))
  if (isWon(story, key)) return
  await saveStory($, { ...story, beats: { ...story.beats, [key]: { step: 0, won: await $.clock.now() } } })
  note($, 'trainer', t('Laid the ghost of {name} to rest at the {place}', { name: displayName(beat.spirit.mon), place: beat.at }), S.mon)
  await giveMon($, { who: beat.reward.from, at: beat.at, level: beat.reward.level, thanks: t(beat.reward.thanks) }, beat.reward.mon)
}

// How long a story battle begun in one session keeps another from starting it too, its end
// letting it go at once
const STORY_FIGHT_MS = 60 * 60 * 1000

// A stop due at the place you worked at the day before but never met there, as on a short day
// with no encounter, comes on the next day of work, wherever you are, as one lost does. A
// ghost isn't: it waits where it rests.
export async function carryMissed($, place) {
  if (!storyOn()) return
  const story = storyOf(await $.store.get(STORY_KEY))
  const missed = beatsAhead(story, S.storyBeats, badges()).filter((beat) => beat.at === place && !beat.spirit)
  if (missed.length === 0) return
  await saveStory($, { ...story, beats: { ...story.beats, ...Object.fromEntries(missed.map((beat) => [beat.key, { step: 0 }])) } })
}

// The trainer steps up, says their piece, and sends out their first mon; Jessie and James keep
// the team they came with
// Your rival or Team Rocket sent out: a beat of the story marked as fought here, so no other
// session starts it too, and Jessie and James spent for the week only as they come
export async function startTrainer($, trainer, fullMotto = false) {
  const now = await $.clock.now()
  const mottoTold = trainer.beat === 'jj' && (await $.store.get(ROCKET_MOTTO_KEY)) === true
  const me = await markId($)
  // A battle that began meanwhile keeps the strip, the trainer coming another time
  if (stripTaken()) return
  // The claim the other sessions go by is saved first, and the strip taken after it only if
  // nothing came meanwhile
  if (trainer.beat === 'jj') {
    const story = storyOf(await $.store.get(STORY_KEY))
    await saveStory($, { ...story, jjAt: now })
    // The strip taken meanwhile, they come another time, their week not spent
    if (stripTaken()) return saveStory($, story)
    S.jjTrainer = trainer
    startMotto($, trainer, fullMotto || !mottoTold)
    return
  }
  await $.store.set(STORY_FIGHT_KEY, { beat: trainer.beat, by: me, at: now })
  if (stripTaken()) return endFight($)
  sendOut($, trainer)
  toast($, SIDES[trainer.kind].icon + ' ' + t('{trainer}: “{words}”', { trainer: titled(trainer), words: t(trainer.says) }))
  // The story's first battle has Professor Oak tell what the story is
  oakExplains($, 'story').catch((err) => logOnce($, err))
}

// Jessie and James say their motto before their first mon comes out, a beat at a time over the
// scene: the whole of it the first time, kept as said once it ends, and from their names on
// every time after. A terminal's session hears it in one toast. A battle that began meanwhile
// ends it, and they come another time.
function startMotto($, trainer, full) {
  S.rocketMotto = { trainer, full, start: S.tick, beat: mottoBeatAt(full, 0) }
  if (inTerminal()) toast($, SIDES.rocket.icon + ' ' + t('{trainer}: “{words}”', { trainer: titled(trainer), words: mottoWords(full) }))
  panesChanged()
  $.ui.invalidate('ui.render')
}
export function stepRocketMotto($) {
  const motto = S.rocketMotto
  if (!motto) return
  if (S.wild) {
    S.rocketMotto = null
    return
  }
  const beat = mottoBeatAt(motto.full, S.tick - motto.start)
  if (beat === motto.beat) return
  motto.beat = beat
  if (beat) return tabsChanged([GYMS_PANE_ID])
  S.rocketMotto = null
  panesChanged()
  $.ui.invalidate('ui.render')
  endMotto($, motto).catch((err) => logOnce($, err))
}
async function endMotto($, motto) {
  if (motto.full) await $.store.set(ROCKET_MOTTO_KEY, true)
  if (!S.wild) sendOut($, motto.trainer)
}

async function saveStory($, story) {
  await $.store.set(STORY_KEY, story)
  S.story = story
  panesChanged()
  $.ui.invalidate('ui.render')
}

// A story trainer beaten: their beat moves on, done once its last trainer is, and Team Rocket
// gives back what they stole. One beaten already, in another session, gives nothing again.
// The battle over here, another session may start the beat again
export async function endFight($) {
  const fight = await $.store.get(STORY_FIGHT_KEY)
  if (fight?.by === (await markId($))) await $.store.delete(STORY_FIGHT_KEY)
}

export async function winStory($, trainer) {
  S.wild = null
  await endFight($)
  showMoment(trainer, true)
  const now = await $.clock.now()
  const story = storyOf(await $.store.get(STORY_KEY))
  const beat = S.storyBeats.find((b) => b.key === trainer.beat) ?? null
  const step = beat ? beat.trainers.findIndex((t) => t.key === trainer.key) + 1 : 0
  if (beat && (isWon(story, beat.key) || (story.beats[beat.key]?.step ?? 0) >= step)) {
    smallToast($, t('You beat {trainer} again, but that was settled already, in another session.', { trainer: titled(trainer) }))
    panesChanged()
    $.ui.invalidate('ui.render')
    return
  }
  const done = beat !== null && step >= beat.trainers.length
  const loot = trainer.kind === 'rocket' ? story.loot : []
  await saveStory($, {
    ...story,
    beats: beat ? { ...story.beats, [beat.key]: done ? { step, won: now } : { step } } : story.beats,
    loot: trainer.kind === 'rocket' ? [] : story.loot,
  })
  const more = beat && !done ? t(' More of {side} ahead.', { side: sideShort(beat.kind).replace(/^The /, 'the ') }) : ''
  toast($, t('You beat {trainer}! “{words}”', { trainer: titled(trainer), words: t(trainer.beaten) }) + more)
  note($, 'trainer', t('Beat {trainer} with {name}', { trainer: titled(trainer), name: nameOf(S.mon) }), S.mon)
  await giveItem($, dropFor('gym', 'common', Math.random), t('from {trainer}', { trainer: titled(trainer) }))
  for (const item of loot) await giveItem($, item, t('back from Team Rocket'), true)
  for (const item of (done && beat.reward?.items) || []) await giveItem($, item, t('from {giver}', { giver: beat.reward.from }), true)
  if (done && beat.reward?.key) await tellKeyItems($)
  if (done && beat.reward?.mon) await giveMon($, { who: beat.reward.from, at: beat.at, level: beat.reward.level, thanks: t(beat.reward.thanks) }, beat.reward.mon)
  if (done && beat.reward) await oakTells($, 'story:' + beat.key)
}

// A story battle lost, run from, or ended: the beat comes again tomorrow, and Team Rocket,
// beating you on the Indigo League, steals an item. A run from them or a mon that can't fight
// on steals nothing. A beat won meanwhile, in another session, stays won.
export async function loseStory($, trainer, beaten) {
  await endFight($)
  const now = await $.clock.now()
  const stolen = beaten && trainer.kind === 'rocket' && S.difficulty === 'indigo' ? await stealItem($) : null
  const story = storyOf(await $.store.get(STORY_KEY))
  const lost = trainer.beat !== 'jj' && !isWon(story, trainer.beat)
  await saveStory($, {
    ...story,
    beats: lost ? { ...story.beats, [trainer.beat]: { step: story.beats[trainer.beat]?.step ?? 0, lost: dayKey(now) } } : story.beats,
    loot: stolen ? [...story.loot, stolen] : story.loot,
  })
  if (stolen) toast($, '🚀 ' + t('Team Rocket stole your {item}! Beat them next time to get it back.', { item: stolen }))
}

// The items Team Rocket may take: any but key items and TMs
const STEALABLE = ITEM_KINDS.filter((kind) => kind.name !== 'Key items' && kind.name !== 'TMs').flatMap((kind) => kind.items)

// One item taken from the bag at random, answered, or null with none to take
async function stealItem($) {
  const bag = bagOf(await $.store.get(BAG_KEY))
  const held = STEALABLE.filter((item) => bag[item] > 0)
  if (held.length === 0) return null
  const item = held[Math.floor(Math.random() * held.length)]
  return (await takeItem($, item)) ? item : null
}

// A side of the story in short, in the language picked: Blue is a name
const sideShort = (kind) => (kind === 'rival' ? SIDES.rival.short : t(SIDES[kind].short))

// A trainer of the story's, as the toast that they come back tomorrow says
export const backTomorrow = (trainer) => (trainer.beat === 'jj' ? '' : t(' {side} will be back tomorrow.', { side: sideShort(trainer.kind) }))

// /pokemon story <beat>|jj, with debug on: that beat's trainer, at the step it has come to, or
// Jessie and James, battles you now; story off <beat> sets a beat aside as if never met
export async function storyCommand($, typed) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (S.cozy) return { text: 'The story waits while Cozy mode is on.' }
  const story = storyOf(await $.store.get(STORY_KEY))
  if (typed.startsWith('off')) return storyOff($, story, typed.slice('off'.length).trim())
  const beat = S.storyBeats.find((b) => b.key === typed)
  if (beat && isWon(story, beat.key)) return { text: 'The ' + beat.key + ' beat is won already. /pokemon story off ' + beat.key + ' sets it aside first.' }
  if (beat?.spirit) return spiritNow(beat)
  // jjmotto brings them with the whole motto, said before or not
  const trainer = typed === 'jj' || typed === 'jjmotto' ? jjTrainer(badges()) : beat ? beat.trainers[Math.min(story.beats[beat.key]?.step ?? 0, beat.trainers.length - 1)] : null
  if (!trainer) return { text: 'Story beats: ' + [...S.storyBeats.map((b) => b.key), 'jj', 'jjmotto'].join(', ') + '.' }
  if (stripTaken()) return { text: 'Finish the battle here first.' }
  await startTrainer($, trainer, typed === 'jjmotto')
  return { text: 'You meet ' + titled(trainer) + '.' }
}

// A ghost's beat, met now, wherever you are
function spiritNow(beat) {
  if (S.wild) return { text: 'Finish the battle here first.' }
  const pick = { ...encounterOf(beat.spirit.mon, beat.spirit.level), spirit: beat.key }
  const visit = visitOf(pick)
  if (!visit) return { text: 'The band is too narrow for the ghost. Widen the pane and try again.' }
  S.wild = { ...newWild(pick, Math.floor(Math.random() * 0x7fffffff)), ...visit }
  return { text: displayName(beat.spirit.mon) + "'s ghost is on its way." }
}

async function storyOff($, story, key) {
  if (!story.beats[key]) return { text: 'Story beats met: ' + (Object.keys(story.beats).join(', ') || 'none') + '. /pokemon story off <beat> sets one aside.' }
  const { [key]: gone, ...beats } = story.beats
  await saveStory($, { ...story, beats })
  return { text: 'The ' + key + ' beat is set aside, as if never met.' }
}
