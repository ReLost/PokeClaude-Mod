// What the gyms' leaders ask of you besides a mon strong enough, as the games have it: the way
// to their city opened by the story, or a key item. Each gate: a story beat won or a key item
// held, a riddle of why the door is shut, Professor Oak's hint of who and where, and, waited on too long,
// the places whose story and people come to you wherever you work, and what he says then.
// Brock and Giovanni ask for nothing more.

import { GYMS } from './gyms.js'
import { gateRushed } from './gatewait.js'
import { KEY_ITEMS } from './keyitems.js'
import { placesToday } from './routes.js'
import { S } from './state.js'
import { isWon } from './story.js'

export const GATES = {
  misty: {
    beat: 'rocket1',
    riddle: "The clink of pickaxes echoes out of Mt. Moon. Someone digs there night and day, and nobody gets through to Cerulean while they do.",
    says: "Team Rocket has dug in at Mt. Moon, and the way to Cerulean City and Misty runs right through it. Someone has to send them packing.",
    rush: ['Mt. Moon'],
    rushSays: 'The way to Misty is taking long: Team Rocket at Mt. Moon will come to you now, wherever you work.',
  },
  surge: {
    key: 'cut',
    riddle: "A small, stubborn tree grows right in front of the gym's door. No hand will move it; something sharper might…",
    says: "A stubborn little tree guards Lt. Surge's door. Bill the Pokémaniac has friends aboard the S.S. Anne, and her captain is said to keep an HM that cuts.",
    rush: ['Route 22', 'Route 24', 'Vermilion Harbor'],
    rushSays: 'The way to Lt. Surge is taking long: Bill and the S.S. Anne will come to you now, wherever you work.',
  },
  erika: {
    key: 'flash',
    riddle: "Rock Tunnel is as black as tar. You can't see your own hand, let alone the way to Celadon.",
    says: "Rock Tunnel is as dark as night, and HM Flash would light it. Catch a few more kinds of mons, and one may well come your way.",
    rush: [],
    rushSays: 'Still in the dark? Take my own HM Flash: Rock Tunnel is lit, and Erika awaits you in Celadon City.',
  },
  koga: {
    beat: 'tower',
    riddle: "A huge Snorlax snores across the road to Fuchsia. Only some tune could wake it, surely.",
    says: "A Snorlax sleeps across the road to Fuchsia, and only the Poké Flute wakes it. Mr. Fuji has one, but Team Rocket keeps him in the Pokémon Tower, where the ghosts are not what they seem.",
    rush: ['Mt. Moon', 'Celadon City', 'Pokémon Tower'],
    rushSays: 'The way to Koga is taking long: Team Rocket in Celadon City and at the Pokémon Tower will come to you now, wherever you work.',
  },
  sabrina: {
    beat: 'silph',
    riddle: "Saffron's gates are shut, and its guards keep glancing up at the Silph Co. tower.",
    says: "Team Rocket has taken Silph Co., and Saffron City has shut its gates with it. Until someone frees Silph Co., Sabrina's gym stays out of reach.",
    rush: ['Mt. Moon', 'Celadon City', 'Pokémon Tower', 'Route 5'],
    rushSays: 'The way to Sabrina is taking long: Team Rocket, all the way to Silph Co., will come to you now, wherever you work.',
  },
  blaine: {
    key: 'secretKey',
    riddle: "Blaine's door won't budge. The key went missing, they say, somewhere in the old burnt-out mansion.",
    says: "Blaine locked his gym and lost the key, they say, in the old Cinnabar Mansion. A scientist sifts through the rubble there.",
    rush: ['Cinnabar Mansion'],
    rushSays: 'The way to Blaine is taking long: the scientist from Cinnabar Mansion will come to you now, wherever you work, with the Secret Key.',
  },
}

// A gym's gate, by the gym, or null for one that asks for nothing more
export const gateOf = (gym) => GATES[gym?.key] ?? null
// Whether what a gym's leader asks for besides the level is yours
export function gateOpen(gym) {
  const gate = gateOf(gym)
  if (!gate) return true
  return gate.beat ? isWon(S.story, gate.beat) : KEY_ITEMS[gate.key].earned()
}

// The places whose story and people come to you today besides today's own: those of the next
// gym's gate, once it has waited GATE_WAIT_DAYS days of work and is still shut
export function rushPlaces() {
  const gym = GYMS.find((g) => g.key === S.gateWait?.gym)
  return gym && gateRushed(gym.key) && !S.gyms[gym.key] && !gateOpen(gym) ? GATES[gym.key].rush : []
}
// The places the story and the errands meet you at today, by their names
export const storyPlaces = () => [...new Set([...placesToday().map((place) => place.name), ...rushPlaces()])]
