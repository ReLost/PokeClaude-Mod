// The phone's other contacts, met through the story: the people of the errands once their errand
// has given, each gym leader once their badge is won, your rival once you have beaten him, and
// Nurse Joy once a mon of yours has been to a Pokémon Center.
// Of those met, a few each day, the same in every session, can be called, once each, gone till
// the next day's after a call; Cozy mode keeps Mom and Professor Oak alone.

import { GYMS } from './gyms.js'
import { isGiven } from './errands.js'
import { matchup } from './types.js'
import { t } from './i18n.js'

export const POOL_SIZE = 4

// Each errand's person: the errand that meets them, their picture, their name on the phone, and
// what they say, one line a call
const PEOPLE = {
  miguel: { errand: 'dig', npc: 'nerd', label: 'Miguel', name: true, lines: [
    'Still digging at Mt. Moon! I found a fossil shaped like a Clefairy. Probably just a rock.',
    'Did the Cinnabar Lab revive your fossil yet? I want to see it!',
    'The Zubat keep stealing my flashlight down here. Bring a mon that sees in the dark next time.',
  ] },
  museum: { errand: 'amber', npc: 'museum', label: 'Museum', lines: [
    'The museum has a new Moon Stone on display. People line up for hours to see it.',
    'Rock types are older than any of us. Treat them with respect!',
    'A visitor asked if the Old Amber was candy. I had to sit down.',
  ] },
  labsci: { errand: 'lab', npc: 'lab', label: 'Cinnabar Lab', name: true, lines: [
    'The fossil machine is warm and ready. Bring me anything that looks old!',
    'Did you know Aerodactyl flew over Kanto long before people did?',
    'My coffee has gone cold three times today. Science waits for no one.',
  ] },
  celadon: { errand: 'eevee', npc: 'girl', label: 'Celadon girl', lines: [
    'How is Eevee? Have you picked a stone for it yet? Take your time!',
    'The Celadon Department Store has a new floor of plush dolls. I want them all.',
    'An Eevee that is loved can become so many things. Isn\'t that wonderful?',
  ] },
  karate: { errand: 'dojo', npc: 'karate', label: 'Karate Master', lines: [
    'Hwaah! Are you training every day? A strong body makes a strong mind!',
    'My students broke ten boards this morning. And one table.',
    'Fighting types fear Psychic ones. Remember it in battle!',
  ] },
  salesman: { errand: 'magikarp', npc: 'salesman', label: 'Salesman', lines: [
    'Has your Magikarp grown into something big yet? No refunds, remember!',
    'I have another secret deal for you... no? Your loss!',
    'Patience is the secret. Every Gyarados was once a Magikarp.',
  ] },
  cerulean: { errand: 'giftBulbasaur', npc: 'girl', label: 'Cerulean girl', lines: [
    'Is Bulbasaur listening to you? I knew it would, with a trainer like you.',
    'The flowers in Cerulean are blooming. Bulbasaur used to love sleeping in them.',
    'Pet your mons often. It means more to them than you think.',
  ] },
  bridge: { errand: 'giftCharmander', npc: 'ace', label: 'Bridge trainer', lines: [
    'So Charmander is strong now? Huh. Maybe I was the weak one.',
    'I am still on Nugget Bridge, beating anyone who crosses. Come by sometime.',
    'Keep its tail flame burning. A Charmander\'s flame tells how it feels.',
  ] },
  jenny: { errand: 'giftSquirtle', npc: 'officer', label: 'Jenny', name: true, lines: [
    'Vermilion is quiet today, no Squirtle Squad in sight. How is your Squirtle?',
    'Team Rocket was seen near the harbor again. Keep your eyes open!',
    'Remember: a good trainer looks after their mons, and their town too.',
  ] },
  bill: { errand: 'bill', npc: 'bill', label: 'Bill', name: true, lines: [
    'Hiya! My PC system is holding up fine. Your Box is in good hands!',
    'I am still sorting my rare Pokémon collection. Eevee is my favorite, did I tell you?',
    'Don\'t run my Cell Separation System on your own, OK? Once was enough!',
  ] },
  mansion: { errand: 'secretKey', npc: 'lab', label: 'Mansion scientist', lines: [
    'I found an old journal in the mansion. Someone wrote about a Pokémon called Mew...',
    'Did Blaine\'s quizzes give you trouble? He loves them more than battles.',
    'The mansion creaks at night. I tell myself it is only the Grimer.',
  ] },
  psychic: { errand: 'psychic', npc: 'psychic', label: 'Mr. Psychic', lines: [
    '...I knew you would call. I also know you will hang up soon.',
    'My mind sees a rare mon in your future. Or a sandwich. It is hazy.',
    'Psychic types fear only Bug types... and the dark of a cold night.',
  ] },
}
// Each gym leader's lines, their tips as they would give them
const LEADER_LINES = {
  brock: [
    'Training hard? Rock types teach patience: take the hits, then hit back.',
    'My brothers and sisters say hi. All nine of them.',
    'If you meet a Geodude, try Water or Grass. Trust me, I know.',
  ],
  misty: [
    'You\'re calling me? Fine, but only for a minute, my Starmie needs a bath.',
    'Water types beat Fire, Rock, and Ground. Remember that!',
    'My sisters got all the attention again. Ugh. How is your training?',
  ],
  surge: [
    'Hey, kid! Still charging up? Electric types hit Water and Flying hard!',
    'My Raichu is restless today. Too much power, not enough battles!',
    'Ground types don\'t care about electricity. Learned that the hard way, kid.',
  ],
  erika: [
    'Oh, hello. I was arranging flowers and dozed off a little.',
    'Grass types love the sun. Fire ones, sadly, love burning them.',
    'The Celadon gardens smell lovely today. Do come and visit.',
  ],
  koga: [
    'Ninjas do not answer phones. ...This is an exception.',
    'Poison is patient. Let your mons be patient too.',
    'My daughter Janine trains hard. One day she will take my gym.',
  ],
  sabrina: [
    'I knew you would call at this very moment.',
    'Psychic power grows with focus. Focus on your work, and so will your mons.',
    'Bug types trouble Psychic ones. Ghosts cannot touch us. But you knew that already.',
  ],
  blaine: [
    'Hah! Quiz time: which type melts Ice and burns Grass? Fire, of course!',
    'My volcano is quiet today. Too quiet. Hah!',
    'Water puts out my fire. Keep that in mind, and keep your mons warm.',
  ],
  giovanni: [
    '...I am no longer the leader of anything. Why are you calling me?',
    'Power is earned. You earned my badge. Do not waste it.',
    'Ground types fear Water and Grass. Use that, if you are wise.',
  ],
}
const JOY_LINES = [
  'Pokémon Center, Nurse Joy speaking! Oh, it is you. Is your team well?',
  'Do not let your mons go hungry or lonely for long. Rest and care are the best medicine!',
  'Chansey says hello! We restocked the Potions this morning.',
]
// Once a Porygon is caught, on her first call after
export const JOY_PORYGON = "You caught a Porygon? It reminds me of a December evening long ago, when many little patients came in at once after watching TV. We looked after every one, and they all went home well. Rest your eyes now and then, all right?"
const REMATCH_LINE = 'And come for a rematch at my gym any time: my team has grown stronger!'
const BLUE_LINES = [
  'Smell ya later! ...Oh, you called me? I am busy being awesome.',
  'My team is way stronger than yours. Gramps even said so. Probably.',
  'Still working? Ha! I have caught twice as many mons as you by now.',
]

// Every contact by key: the errand people, the leaders by their gym's key, Blue, and Nurse Joy;
// each with its picture, a person's (npc) or a leader's (leader)
export const CONTACTS = {
  ...PEOPLE,
  ...Object.fromEntries(GYMS.map((gym) => [gym.key, { gym: gym.key, leader: gym.key, label: gym.leader, name: true, lines: LEADER_LINES[gym.key] }])),
  blue: { rival: true, leader: 'blue', label: 'Blue', name: true, lines: BLUE_LINES },
  joy: { nurse: true, npc: 'joy', label: 'Nurse Joy', lines: JOY_LINES },
}
export const isContact = (key) => Object.hasOwn(CONTACTS, key)
// A contact's name on the phone: a leader's and Blue's as they are, a person's in the language
export const contactName = (key) => (CONTACTS[key].name ? CONTACTS[key].label : t(CONTACTS[key].label))

// The contacts met, as the save stands: the errands as saved, the badges won, the story's beats,
// and whether you have met Nurse Joy; the Cinnabar Lab's scientist, whose errand comes again and
// again, once a fossil lives
export function metContacts({ errands, gyms, beats, joy }) {
  const met = (key) => {
    const c = CONTACTS[key]
    if (c.nurse) return joy === true
    if (c.errand === 'lab') return Array.isArray(errands?.revived) && errands.revived.length > 0
    if (c.errand) return isGiven(errands?.[c.errand])
    if (c.gym) return Boolean(gyms?.[c.gym])
    return Number.isFinite(beats?.rival1?.won)
  }
  return Object.keys(CONTACTS).filter(met)
}

// The day's contacts: POOL_SIZE of those met at most, picked by the day, the same in every
// session. The text's hash is mixed, as a plain one moves each key's alike from day to day,
// keeping the same few on top.
const hashOf = (text) => [...text].reduce((sum, c) => (sum * 31 + c.codePointAt(0)) >>> 0, 7)
function mixed(h) {
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  return (h ^ (h >>> 16)) >>> 0
}
const rankOf = (day, key) => mixed(hashOf(day + '|' + key))
export const dayPool = (met, day) => met.toSorted((a, b) => rankOf(day, a) - rankOf(day, b)).slice(0, POOL_SIZE)

// What a contact says on a call: your birthday's wishes on it, one of their lines, or, from a
// leader now and then, a word on your strongest mon against their type, and a leader's word on a
// rematch once rematches are open. team is that mon, { name, types }, or null.
export function contactWords(key, random, rematch, { birthday = false, team = null } = {}) {
  const c = CONTACTS[key]
  const own = t(c.lines[Math.floor(random() * c.lines.length) % c.lines.length])
  const line = c.gym && team && random() < TEAM_ODDS ? teamWords(c.gym, team) : own
  return (birthday ? t('Happy birthday!') + ' ' : '') + (c.gym && rematch ? line + ' ' + t(REMATCH_LINE) : line)
}
// A leader on your mon: worried when it hits their type hard, keen when it doesn't, else impressed
const TEAM_ODDS = 1 / 2
function teamWords(gymKey, { name, types }) {
  const type = GYMS.find((g) => g.key === gymKey).type
  const times = matchup(types, [type])
  if (times >= 2) return t('Your {mon} worries me: it hits my {type} types hard. I had better train!', { mon: name, type })
  if (times < 1) return t('Your {mon}? My {type} types would love a battle with it!', { mon: name, type })
  return t('Your {mon} looks strong. Bring it to my gym sometime!', { mon: name })
}
