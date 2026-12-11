// Lenny's rumours: what he heard about the Pokémon world, each brought on a visit for you to look
// into, and stamped once you have: true, a myth, or left unsettled, with Professor Oak's note on
// what really happened in the games and the anime. Johto's wait for Johto, and one with ready
// for what it asks. One with then may turn out otherwise later, and he stamps it again. The
// notebook is kept under rumours as { given, checked, restamped, at }: when each was brought,
// checked, and stamped again, and when he last brought one.

import { isCaught } from './dex.js'
import { t } from './i18n.js'
import { goldSilver } from './johto.js'
import { isFullMoon } from './moon.js'
import { S } from './state.js'
import { isWon } from './story.js'
import { termWords } from './surface.js'

const DAY_MS = 24 * 60 * 60 * 1000
// He brings one a week, while fewer than two wait to be checked
export const RUMOUR_WEEK_MS = 7 * DAY_MS
export const OPEN_AT_MOST = 2

export const STAMPS = { open: '❓ To check', true: '🟢 TRUE', myth: '🔴 MYTH', unsettled: '🟡 UNSETTLED' }

// Each in the order he brings them, its picture a mon's, in shade while it waits; checks says,
// from what you have done, whether it's been looked into. One Professor Oak slips over, as
// play/mixups.js has him, waits for his apology, so Lenny's stamp doesn't give the slip away.
const ownedUp = (slips, key) => slips?.[key] === 'sorry'
export const RUMOURS = [
  {
    key: 'gorochu', mon: 'raichu', verdict: 'myth', oakSlips: true, checks: ({ dex, slips }) => isCaught(dex?.raichu) && ownedUp(slips, 'gorochu'),
    title: "Raichu's third stage",
    tells: 'They say Raichu evolves once more, into a huge Pokémon called Gorochu! Will you catch a Raichu and see?',
    hint: 'Catch a Raichu, or evolve a Pikachu.',
    stamped: "Raichu is as evolved as it gets. Gorochu's a myth... Stamped!",
    oak: 'Not made up out of nothing! Gorochu was planned as Raichu\'s evolution and shows up in a 1997 test version of Gold and Silver. It was cut before the games came out.',
  },
  {
    key: 'magikarp', mon: 'magikarp', verdict: 'true', checks: ({ errands }) => Number.isFinite(errands?.magikarp?.met),
    title: 'The Magikarp salesman',
    tells: 'A man by Mt. Moon sells Magikarp for 500, and they say it\'s a total rip-off! Have you met him?',
    hint: 'He waits on Route 4, by Mt. Moon, on its day of your journey.',
    stamped: 'He sold you one? Then it\'s TRUE! ...Though a Magikarp does grow into a Gyarados. Stamped, with a question mark.',
    oak: 'In Red and Blue a man in the Pokémon Center on Route 4 sells a Magikarp for ₽500. Players called it a scam, but whoever raised it to level 20 got a Gyarados.',
  },
  {
    key: 'truck', mon: 'mew', verdict: 'myth', ready: () => Boolean(S.gyms.surge), checks: ({ truck }) => Number.isFinite(truck?.looked),
    title: 'Mew under the truck',
    tells: "They say Mew hides under an old truck by the S.S. Anne's pier in Vermilion! Will you take a look?",
    hint: 'Go to Vermilion Harbor, Fast Travel takes you, and look under the truck by the pier.',
    term: 'Go to Vermilion Harbor, /pokemon travel takes you, and /pokemon truck looks under the truck by the pier.',
    stamped: "Only a rusty bolt? A myth, then... Stamped. But I'm keeping an eye on that truck.",
    oak: "In Red and Blue a truck stands by the S.S. Anne's pier, reached only with a trick. Word went round that Mew hid under it, and players tried to push it with Strength. Nothing was ever there.",
    then: {
      verdict: 'true', checks: ({ truck }) => Number.isFinite(truck?.found),
      stamped: "Mew, under the truck, really?! I'm crossing out MYTH: it's TRUE!",
      // Stamped at once, with no MYTH to cross out
      direct: "Mew, under the truck, really?! Then it's TRUE, stamped!",
      oak: "Not in Red and Blue: there Mew came only from official events. Here the old rumour came true. Let's keep it between us.",
    },
  },
  {
    key: 'clefairy', mon: 'clefairy', verdict: 'true', checks: ({ now }) => isFullMoon(now),
    title: 'The Clefairy dance',
    tells: 'They say Clefairy come out to dance under a full moon! Will you keep an eye out?',
    hint: 'Be here around a full moon.',
    stamped: "The full moon's here, and look: Clefairy, dancing! TRUE, stamped twice!",
    oak: 'In the anime they dance around the Moon Stone on Mt. Moon, and in Gold and Silver they gather at Mt. Moon Square on Monday nights. Clefairy was meant to be the face of Pokémon, before Pikachu got the job.',
  },
  {
    // Met only between your rival's second battle and his third: a save past the third without him
    // isn't brought it, and one that holds it already has it checked
    key: 'bill', mon: 'clefairy', verdict: 'true', ready: () => !isWon(S.story, 'rival3') || Number.isFinite(S.errands.bill?.met),
    checks: ({ errands }) => Number.isFinite(errands?.bill?.met) || isWon(S.story, 'rival3'),
    title: 'The man who became a Pokémon',
    tells: 'A scientist past Nugget Bridge turned himself into a Pokémon! That can\'t be true... can it?',
    hint: 'Visit Bill, past Nugget Bridge.',
    stamped: 'Bill really was a Clefairy?! TRUE! Not even my book is that strange.',
    oak: 'In Red and Blue, Bill\'s teleporter experiment mixed him up with a Pokémon, and you run his Cell Separation System to set him right. In FireRed and LeafGreen he is plainly a Clefairy.',
  },
  {
    key: 'ditto', mon: 'ditto', verdict: 'unsettled', checks: ({ dex }) => isCaught(dex?.ditto) && isCaught(dex?.mew),
    title: 'Ditto, the failed copy',
    tells: 'Here\'s a wild one: Ditto is a failed try at cloning Mew! Will you catch them both and compare?',
    hint: 'Catch a Ditto and a Mew.',
    stamped: 'Same pink, same knack for changing shape... but no proof. UNSETTLED, for now.',
    oak: 'Fans noticed both are pink, Mew can learn Transform, and Ditto live in Cerulean Cave, where Mewtwo hides. Game Freak has never said a word about it, so it stays a theory.',
  },
  {
    key: 'porygon', mon: 'porygon', verdict: 'true', checks: ({ dex }) => isCaught(dex?.porygon),
    title: 'The episode no one saw again',
    tells: "They say there's a Pokémon episode no TV will ever show again, and Porygon was in it! Do you know anything?",
    hint: 'Catch a Porygon. One comes when Claude first uses a new tool or skill.',
    stamped: "Porygon told me everything! Well, it beeped. TRUE: that episode was never shown again.",
    oak: 'True. In December 1997 an anime episode starring Porygon had a scene of fast flashing lights, and hundreds of viewers in Japan felt unwell. It was never shown again, the series paused for four months, and Porygon has hardly been in the anime since. TV shows have avoided such flashes ever since.',
  },
  {
    key: 'kadabra', mon: 'kadabra', verdict: 'true', checks: ({ binder }) => Number.isFinite(binder?.card),
    title: 'The card no one printed',
    tells: "They say Kadabra's trading card vanished for twenty years, all because of a man who bends spoons! Can you find one?",
    hint: 'Get a Kadabra, then keep an eye on what Mom sends you.',
    stamped: "Kadabra's card, in your binder?! TRUE: it was gone for years, and now it's back.",
    oak: 'True. Around 2000 a stage magician famous for bending spoons said Kadabra copied him, and took it to court. After 2003 no Kadabra card was printed. In 2020 he gave his blessing, and Kadabra came back to the card game in 2023, in the Pokémon Card 151 set.',
  },
  {
    key: 'pikablu', mon: 'marill', verdict: 'myth', johto: true, oakSlips: true, checks: ({ dex, slips }) => isCaught(dex?.marill) && ownedUp(slips, 'pikablu'),
    title: "Pikachu's blue cousin",
    tells: 'A blue Pikachu, called Pikablu! I\'ve seen a blurry photo. Will you find it for me?',
    hint: 'It\'s said to live by the water in Johto. Catch one and look closely.',
    stamped: 'That\'s... a Marill. A water mouse, not a Pikachu. MYTH! The photo was blurry, okay?',
    oak: 'Marill appeared in the 1998 anime short Pikachu\'s Vacation, a year before Gold and Silver came out. Fans who saw it took it for a blue Pikachu and called it Pikablu.',
  },
  {
    key: 'slowpoke', mon: 'slowpoke', verdict: 'true', johto: true, checks: () => isWon(S.story, 'slowpoke'),
    title: 'Slowpoke tails for sale',
    tells: 'Somebody in Johto sells Slowpoke tails as a treat! Who would do such a thing?',
    hint: 'Look around the Slowpoke Well in Johto.',
    stamped: 'Team Rocket, at the Slowpoke Well! TRUE, and awful. At least the tails grow back.',
    oak: 'In Gold and Silver, Team Rocket cut the tails of the Slowpoke at the Slowpoke Well by Azalea Town to sell them. A man on Route 32 even offers you one for a million.',
  },
  {
    key: 'gyarados', mon: 'gyarados', shiny: true, verdict: 'true', johto: true, checks: () => isWon(S.story, 'mahogany'),
    title: 'The red Gyarados',
    tells: 'A red Gyarados, raging in a lake up north! Red! Have you heard anything?',
    hint: "Something drives the Lake of Rage's Magikarp wild. Stop whoever is behind it.",
    stamped: "Team Rocket's signal made the Lake of Rage's Magikarp evolve, and one came out red! TRUE!",
    oak: 'In Gold and Silver, the Lake of Rage holds a red Gyarados, every player\'s first sure shiny Pokémon. Shiny Pokémon came with those very games.',
  },
  {
    key: 'hooh', mon: 'hooh', verdict: 'true', johto: true, checks: () => S.legendDex.seen.includes('hooh'),
    title: 'The rainbow bird',
    tells: 'The day one famous trainer set out, a golden bird flew over a rainbow. Nobody knows what it was! Seen anything like it?',
    hint: 'A legend of Johto. Your journey there leads to it.',
    stamped: "That's it, the bird of the rainbow: Ho-Oh! TRUE!",
    oak: "Ho-Oh flies over Ash in the anime's very first episode, in 1997, long before Gold and Silver showed who it was.",
  },
]

const KEYS = new Set(RUMOURS.map((r) => r.key))
const timesOf = (saved) => Object.fromEntries(Object.entries(saved && typeof saved === 'object' ? saved : {}).filter(([key, at]) => KEYS.has(key) && Number.isFinite(at)))
export const rumoursOf = (saved) => ({ given: timesOf(saved?.given), checked: timesOf(saved?.checked), restamped: timesOf(saved?.restamped), at: Number.isFinite(saved?.at) ? saved.at : 0 })

const isChecked = (rumours, key) => key in rumours.checked
// Its verdict, its stamp, and Oak's note as they stand now: the later ones once stamped again
const standing = (rumours, rumour) => (rumour.then && rumour.key in rumours.restamped ? rumour.then : rumour)
// Checked, but with a later verdict still to come
const turnsLater = (rumours, rumour) => Boolean(rumour.then) && isChecked(rumours, rumour.key) && !(rumour.key in rumours.restamped)
// Those brought, newest first
export const givenRumours = (rumours) => RUMOURS.filter((r) => r.key in rumours.given).toSorted((a, b) => rumours.given[b.key] - rumours.given[a.key])
export const openRumours = (rumours) => RUMOURS.filter((r) => r.key in rumours.given && !isChecked(rumours, r.key))
// Its last word said, its picture in color then
export const isSettled = (rumours, rumour) => isChecked(rumours, rumour.key) && !turnsLater(rumours, rumour)
// Those Lenny may come about: waiting to be checked, or to be stamped again
export const watchedRumours = (rumours) => RUMOURS.filter((r) => (r.key in rumours.given && !isChecked(rumours, r.key)) || turnsLater(rumours, r))
export const checkedCount = (rumours) => Object.keys(rumours.checked).length
export const stampOf = (rumours, rumour) => STAMPS[isChecked(rumours, rumour.key) ? standing(rumours, rumour).verdict : 'open']

// The notebook in words, for its tab and /pokemon rumours: how many are checked, never how many
// there are, then each brought, newest first, its stamp, Lenny's words, and while it waits where
// to look; looked into, Professor Oak's note
export const RUMOURS_TITLE = "📓 Lenny's rumours"
const NONE_YET = "🔒 Lenny's notebook opens once Lenny the legend fan drops by. He comes after you see your first legendary Pokémon."
export const countLine = (rumours) => t('Rumours checked: {n}', { n: checkedCount(rumours) })
export const saidLine = (rumour) => t('Lenny: “{words}”', { words: t(rumour.tells) })
export const lookLine = (rumours, rumour) => (isChecked(rumours, rumour.key) ? t('📝 Professor Oak: {note}', { note: t(standing(rumours, rumour).oak) }) : '🔍 ' + t(termWords({ says: rumour.hint, term: rumour.term })))
export const headLine = (rumours, rumour) => t(stampOf(rumours, rumour)) + ' · ' + t(rumour.title)

export function rumoursText(rumours) {
  const given = givenRumours(rumours)
  if (given.length === 0) return t(NONE_YET)
  return [t(RUMOURS_TITLE), countLine(rumours), ...given.map((r) => ['', headLine(rumours, r), saidLine(r), lookLine(rumours, r)].join('\n'))].join('\n')
}

// What Lenny comes about now, or null: a rumour you have looked into, stamped, or stamped again
// as it turned out otherwise; his first two; or, a week on, one more while fewer than two wait.
// One that has turned out otherwise already by its look he stamps at once as it stands, in its
// then's direct words, as no stamp of the first verdict stood to cross out. facts
// carries the Pokédex and the errands only while one waits, and the truck while he watches one,
// as nothing else needs them. settled has the stamp: the rumour's own, or its then's; again, a
// stamp crossed out for it.
export function rumourNow(rumours, facts) {
  const checked = openRumours(rumours).find((r) => r.checks(facts))
  if (checked?.then?.checks(facts)) {
    const stamps = { checked: { ...rumours.checked, [checked.key]: facts.now }, restamped: { ...rumours.restamped, [checked.key]: facts.now } }
    return { rumours: { ...rumours, ...stamps }, settled: { ...checked.then, stamped: checked.then.direct ?? checked.then.stamped }, rumour: checked }
  }
  if (checked) return { rumours: { ...rumours, checked: { ...rumours.checked, [checked.key]: facts.now } }, settled: checked, rumour: checked }
  const turned = RUMOURS.find((r) => turnsLater(rumours, r) && r.then.checks(facts))
  if (turned) return { rumours: { ...rumours, restamped: { ...rumours.restamped, [turned.key]: facts.now } }, settled: turned.then, rumour: turned, again: true }
  const fresh = RUMOURS.filter((r) => !(r.key in rumours.given) && (!r.johto || goldSilver()) && (!r.ready || r.ready()))
  const first = Object.keys(rumours.given).length === 0
  const due = Math.abs(facts.now - rumours.at) >= RUMOUR_WEEK_MS && openRumours(rumours).length < OPEN_AT_MOST
  const brought = fresh.slice(0, first ? OPEN_AT_MOST : due ? 1 : 0)
  if (brought.length === 0) return null
  return { rumours: { ...rumours, given: { ...rumours.given, ...Object.fromEntries(brought.map((r) => [r.key, facts.now])) }, at: facts.now }, brought, first }
}
