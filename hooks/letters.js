// Your rival Blue's letters: one a week once you first beat him, telling how he
// trains and what he caught, as the story stands. On the road to the Plateau he brags he is
// ahead; once you are the Champion he trains to take the title back; while Team Rocket is back
// in Kanto he says so. Each week's letter, and the mon and the place in it, is picked by the
// week, the same in every session.

import { KANTO_ROUTES } from './routes.js'
import { hashBy } from './periods.js'

const LETTERS = {
  road: [
    'Hey! I just caught a {mon} at {place}. Bet you don\'t have one yet. Smell ya later!',
    "I'm training at {place} all week. My team is way ahead of yours, so don't even try to catch up.",
    "Gramps keeps asking how you're doing. I told him you're slow. Prove me wrong at my next stop.",
    "{n} badges and counting. What's taking you so long?",
    'My {mon} learned a new move today. You had better be training too, or this will be too easy.',
    'I saw Team Rocket sneaking around {place}. Relax, I scared them off. Mostly.',
  ],
  champion: [
    "Enjoy the title while it lasts. I'm training at {place} every day, and next time the Champion's seat is mine.",
    'I caught a {mon} for my new team. Don\'t get comfortable up there, Champion.',
    "Gramps says you've been working hard. ...Fine. So have I. See you at the Plateau.",
    "I lost to you once. It won't happen again. Probably. Smell ya later!",
  ],
  rocket: [
    "I heard Team Rocket is back. Don't go hogging all the glory, Champion. I'm keeping an eye on {place}.",
    "Giovanni is back in Kanto? Figures. Beat him again, or I'll do it for you.",
  ],
}
// The mons he boasts of catching, none a legend
const CAUGHT = ['growlithe', 'scyther', 'eevee', 'dratini', 'lapras', 'snorlax', 'gyarados', 'kangaskhan', 'tauros', 'pinsir', 'electabuzz', 'magmar', 'hitmonlee', 'aerodactyl', 'porygon', 'abra', 'vulpix', 'ponyta', 'onix', 'chansey']
export const LETTER_TEXTS = Object.values(LETTERS).flat()

// A whole number from the week's Monday, the same in every session
const SEED = 7
const hashOf = (week) => hashBy(week, SEED)

// The answered turn of the week the letter comes on: the 6th to the 10th, after Professor Oak's
// week's call, which comes on the 1st to the 5th
export const letterTurn = (week) => 6 + (hashOf(week) % 5)

// Which letters the story has him write: on the road, as the Champion's rival, or with Team
// Rocket back. state is { champion, rocketBack }.
export const letterPhase = ({ champion, rocketBack }) => (rocketBack ? 'rocket' : champion ? 'champion' : 'road')

// The week's letter: its text in English, to translate, and its words, the mon, the place, and
// his badges, one ahead of yours
export function letterOf(week, phase, badges) {
  const hash = hashOf(week)
  const texts = LETTERS[phase]
  return {
    text: texts[hash % texts.length],
    mon: CAUGHT[(hash >> 3) % CAUGHT.length],
    place: KANTO_ROUTES[(hash >> 5) % KANTO_ROUTES.length].name,
    n: Math.min(8, badges + 1),
  }
}
