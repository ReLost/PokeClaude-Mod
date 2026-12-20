// Key items: earned as you go, by gym badges, species caught, a streak of days, the story, and
// the Hall of Fame, never used up but for the Master Balls, each opening more of the Pokédex in
// time.
// The Bag shows the ones held, and the next to come. Cozy mode sets them aside, all but the
// balls, as it does the routes most of them work at.

import { isGiven } from './errands.js'
import { gateRushed } from './gatewait.js'
import { departed, touredJohto } from './johto.js'
import { S } from './state.js'
import { DEX, JOHTO_LEGENDARY } from './dex.js'
import { isOpen } from './trainerlevel.js'
import { isWon } from './story.js'
import { holdsGsBall } from './celebi.js'
import { islandsKnown, orangeChampion, sailing, ticketKept } from './orange.js'
import { itemName, t } from './i18n.js'
import { KURT_BALLS } from './apricorns.js'

const badges = () => Object.keys(S.gyms).length
// Ivy's GS Ball in your Bag: given on Valencia Island, and Kurt not met in Azalea Town nor called
const ivyBallHeld = () => !S.cozy && S.orange.ivy !== null && S.celebi.kurtAt === null && S.celebi.metAt === null && !touredJohto('Azalea Town')

// The ball thrown: the Poké Ball, the Great Ball with the second badge, the Ultra Ball with
// the fifth, each holding a mon that much better. Each has its top's color and a second
// one, its marks, or the Poké Ball's shine, for its pictures in the Bag and in the throw.
export const BALLS = [
  { name: 'Poké Ball', badges: 0, boost: 1, when: '', does: 'The ball you throw', top: 0xe03030, mark: 0xff9090 },
  { name: 'Great Ball', badges: 2, boost: 1.5, when: 'with the second badge', does: 'Holds a mon half again as well as a Poké Ball', top: 0x3a78e0, mark: 0xe03030 },
  { name: 'Ultra Ball', badges: 5, boost: 2, when: 'with the fifth badge', does: 'Holds a mon twice as well as a Poké Ball', top: 0x303038, mark: 0xf0c830 },
]
export const ballNow = () => BALLS.findLast((ball) => badges() >= ball.badges)

// The Master Balls, one from Silph Co.'s president as Team Rocket leaves it, one with the Hall of
// Fame, and one from Professor Elm for the Unown Report full, kept for Mewtwo, Mew, and Johto's
// legends, whom one holds for sure; its when is the Hall of Fame's, the story telling its own
export const MASTER_FOR = ['mewtwo', 'mew', ...JOHTO_LEGENDARY]
export const MASTER_BALL = { name: 'Master Ball', top: 0x8a3ab8, mark: 0xf06898, when: 'with the Hall of Fame', does: "Kept for Mewtwo, Mew, and Johto's legends, whom it holds for sure, once" }
// Every ball: the badges', the Master Ball, and Kurt's
const ALL_BALLS = [...BALLS, MASTER_BALL, ...KURT_BALLS]
// A ball by its name, a Poké Ball for none
export const ballNamed = (name) => ALL_BALLS.find((b) => b.name === name) ?? BALLS[0]
// Whether a name is a ball's, from 1.4.7, as a broken save may hold another
export const isBallName = (name) => ALL_BALLS.some((b) => b.name === name)
const masterBallsEarned = () => (isWon(S.story, 'silph') ? 1 : 0) + (S.league.fame.length > 0 ? 1 : 0) + (S.unown.fullAt !== null ? 1 : 0)
const masterBallsLeft = () => masterBallsEarned() - S.masterBallsUsed
export const hasMasterBall = () => masterBallsLeft() > 0
// The Master Balls spent as saved, a count, or 'used' as the one there was once saved it
export const ballsUsedOf = (saved) => (saved === 'used' ? 1 : Number.isInteger(saved) && saved > 0 ? saved : 0)

// The other key items, each with what earns it, said as when it comes, and what it does
export const KEY_ITEMS = {
  surf: { name: 'HM Surf', earned: () => badges() >= 5, when: 'with the fifth badge', does: 'At places with water, more of their own mons, and now and then a Lapras' },
  flash: { name: 'HM Flash', earned: () => S.caughtCount >= 10 || S.flashGift || gateRushed('erika'), when: () => (S.caughtCount < 10 && (S.flashGift || gateRushed('erika')) ? 'from Professor Oak' : 'at 10 species caught'), does: "Lights Rock Tunnel on the way to Erika's gym, and at caves brings more of their own mons" },
  itemfinder: { name: 'Itemfinder', earned: () => S.caughtCount >= 30, when: 'at 30 species caught', does: "Pickup finds something every 30 turns, not 50, and a place's own item one time in two, though evolution stones stay rare" },
  repel: { name: 'Super Repel', earned: () => S.caughtCount >= 50, when: 'at 50 species caught', does: 'A wild mon of a species you have is passed over one time in two, so new ones come more' },
  safari: { name: 'Safari Pass', earned: () => badges() >= 5, when: 'with the fifth badge', does: "The Safari Zone's rarest mons come on its days" },
  // Professor Oak tells it on its own as it comes, with how to put it away
  bicycle: {
    name: 'Bicycle',
    earned: () => S.streakBest >= 15,
    when: 'at a 15-day streak',
    does: 'Wild mons come every 15 to 30 minutes of work, not 20 to 40',
    oak: {
      show: { key: 'open-settings:World', label: '⚙ Open Settings' },
      says: "The Bicycle is yours, for your 15-day streak! On it, wild mons come every 15 to 30 minutes of work, not 20 to 40, and once an afternoon you ride it across the scene. Rather walk? Settings puts it away, and brings it back.",
      term: "The Bicycle is yours, for your 15-day streak! On it, wild mons come every 15 to 30 minutes of work, not 20 to 40, and once an afternoon you ride it across the scene. Rather walk? /pokemon bicycle off puts it away, and on brings it back.",
    },
  },
  // Told by Professor Oak on its own as it comes, with what it shows
  radar: {
    name: 'Legend Radar',
    earned: () => S.legendDex.seen.length > 0,
    when: 'with the first legendary mon you meet',
    does: 'Shows where the legendary mons live and when they may come: on the map, in the Pokédex, and in the Today strip',
    oak: {
      show: { key: 'open-dex:legends', label: '📕 Open the Pokédex' },
      says: "A Legend Radar, for the legend you met! It marks where the legendary mons live on the map, lists each in the Pokédex with when and where it may come, and the Today strip tells when one is near.",
      term: "A Legend Radar, for the legend you met! /pokemon dex lists each legendary mon with when and where it may come, and /pokemon today tells when one is near.",
    },
  },
  scope: { name: 'Silph Scope', earned: () => isWon(S.story, 'hideout'), when: 'from the Rocket Hideout', does: 'Shows what the ghosts at the Pokémon Tower are' },
  // The way to Lt. Surge: Bill's ticket for the S.S. Anne, its captain's HM Cut for the tree
  // before the gym; past the ship, or past Blaine for the Secret Key, none is still to come
  ticket: { name: 'S.S. Ticket', earned: () => isGiven(S.errands?.bill), passed: () => isWon(S.story, 'rival3'), when: 'from Bill', does: 'Lets you board the S.S. Anne at Vermilion Harbor, where your rival waits on its day' },
  cut: { name: 'HM Cut', earned: () => isWon(S.story, 'rival3'), when: "from the S.S. Anne's captain", does: "Clears the tree before Lt. Surge's gym, and once a day of work, at a place with grass, your mon cuts down a bush and finds an item behind it" },
  secretKey: { name: 'Secret Key', earned: () => isGiven(S.errands?.secretKey), passed: () => Boolean(S.gyms.blaine), when: 'from Cinnabar Mansion', does: "Opens Blaine's gym on Cinnabar Island" },
  // The way to Johto, kept once used, as the journey goes back and forth
  // From 1.5.0 Drake's, once the Orange League is won; a Champion told of Johto before kept theirs
  // Told of Johto before 1.5.0 as a Champion, the ticket stays, a backup from before the Hall of
  // Fame restored with that word kept giving none; in Cozy mode, which sets Johto aside, a
  // Champion's ticket is neither held nor still to come
  aqua: { name: 'S.S. Aqua Ticket', earned: () => orangeChampion() || (Boolean(S.johtoTold) && S.league.fame.length > 0) || departed(), passed: () => S.cozy && S.league.fame.length > 0, when: () => (islandsKnown() && !ticketKept() ? "with the Orange League's Winner's Trophy" : 'after the Hall of Fame'),
    get does() {
      return sailing() ? 'Takes you to Johto on the S.S. Aqua, once your journey is home from the Orange Islands' : 'Takes you to Johto on the S.S. Aqua, from the Gyms tab or /pokemon johto go'
    },
  },
  // The way to Johto's gyms, as the games have it: HM Whirlpool from the Kimono Girls for Chuck,
  // the SecretPotion from Cianwood's pharmacy for Jasmine, once Chuck's badge is yours and a day of
  // work was spent in Cianwood City, and HM Strength from Olivine's café for Clair. Each is told of
  // as coming only in Johto, and none once its gym's badge is won, kept with the badge however it
  // came.
  whirlpool: { name: 'HM Whirlpool', earned: () => isWon(S.story, 'kimono'), passed: () => !departed() || Boolean(S.johtoGyms.chuck), when: 'from the Kimono Girls', does: "Calms the whirlpools on the way to Chuck's gym in Cianwood City" },
  secretpotion: { name: 'SecretPotion', earned: () => (Boolean(S.johtoGyms.chuck) && touredJohto('Cianwood City')) || gateRushed('jasmine') || Boolean(S.johtoGyms.jasmine), passed: () => !departed() || Boolean(S.johtoGyms.jasmine), when: "from Cianwood City's pharmacy, past Chuck", does: "Cures the lighthouse's sick Ampharos, so Jasmine comes back to her gym" },
  strength: { name: 'HM Strength', earned: () => touredJohto('Olivine City') || gateRushed('clair') || Boolean(S.johtoGyms.clair), passed: () => !departed() || Boolean(S.johtoGyms.clair), when: "from a sailor in Olivine City's café", does: "Pushes the Ice Path's boulders aside on the way to Clair's gym" },
  // The wings that call Johto's two great birds, Lugia to Whirl Islands and Ho-Oh to the Bell
  // Tower: the Silver Wing from the Radio Tower's director, the Rainbow Wing from a sage of the Bell
  // Tower with Johto's eighth badge
  silverWing: { name: 'Silver Wing', earned: () => isWon(S.story, 'radio'), passed: () => !departed(), when: "from the Radio Tower's director", does: 'A shining silver feather: with it, the legend of Whirl Islands may show itself' },
  rainbowWing: { name: 'Rainbow Wing', earned: () => departed() && Object.keys(S.johtoGyms).length >= 8, passed: () => !departed(), when: "from a sage of the Bell Tower, with Johto's eighth badge", does: 'A feather of seven colors: with it, the legend of the Bell Tower may show itself' },
  // From 1.5.0 Professor Ivy's on Valencia Island too, held till Kurt has it in Azalea Town
  gsBall: { name: 'GS Ball', earned: () => holdsGsBall(S.celebi) || ivyBallHeld(), passed: () => !departed() || S.celebi.metAt !== null, when: () => (ivyBallHeld() ? 'from Professor Ivy on Valencia Island' : "from Kurt, once you are Johto's Champion"),
    get does() {
      return ivyBallHeld() ? 'A ball of gold and silver no one can open: Professor Ivy asks you to take it to Kurt in Azalea Town' : 'A ball of gold and silver no one can open: Kurt asks you to take it to the shrine in Ilex Forest'
    },
  },
  // Every kind of the Pokédex researched, as the save's research counts them, never told of as
  // coming while the research doesn't show
  oval: { name: 'Oval Charm', earned: () => S.researchedCount >= DEX.length, passed: () => S.cozy || !isOpen('research'), when: 'with every kind researched', does: 'Eggs hatch half again as fast' },
}
// When a key item comes, in words, as its when says it, or a when that depends on how it came
export const whenOf = (item) => (typeof item.when === 'function' ? item.when() : item.when)
// A key item held and at work, never in Cozy mode
export const hasKey = (key) => !S.cozy && KEY_ITEMS[key].earned()

// The key items held, but the rod, each { name, does }, for the Bag, the Master Balls' count in
// a label
export function keyItemsHeld() {
  const ball = ballNow()
  return [
    ...(ball.badges > 0 ? [{ name: ball.name, does: t(ball.does) }] : []),
    ...(hasMasterBall() ? [{ name: 'Master Ball', label: 'Master Ball' + (masterBallsLeft() > 1 ? ' ×' + masterBallsLeft() : ''), does: t(MASTER_BALL.does) }] : []),
    ...Object.values(KEY_ITEMS).filter((item) => item.earned()).map(({ name, does }) => ({ name, does: t(does) })),
  ]
}

// The key items still to come, but the rod, each as its name and when, like "HM Flash at 10
// species caught"
export function keyItemsComing() {
  const ball = BALLS.find((b) => b.badges > ballNow().badges)
  return [
    ...(ball ? [ball.name + ' ' + t(ball.when)] : []),
    ...(isWon(S.story, 'silph') ? [] : [t('Master Ball from Silph Co.')]),
    ...(S.league.fame.length > 0 ? [] : [t('Master Ball with the Hall of Fame')]),
    ...Object.values(KEY_ITEMS).filter((item) => !item.earned() && !item.passed?.()).map((item) => itemName(item.name) + ' ' + t(whenOf(item))),
  ]
}
