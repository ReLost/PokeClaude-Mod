// What the gyms' leaders ask of you besides a mon strong enough, as the games have it: the way
// to their city opened by the story, a key item, or a place to have spent a day of work at. Each
// gate: a story beat won, a key item held, or a place, a riddle of why the door is shut,
// Professor Oak's hint of who and where, and, waited on too long,
// the places whose story and people come to you wherever you work, and what he says then; a
// place's gate opens then. Brock, Giovanni, Falkner and Whitney ask for nothing more.

import { gymsIn, regionOf, wonIn } from './gyms.js'
import { gateRushed } from './gatewait.js'
import { touredJohto } from './johto.js'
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
  bugsy: {
    beat: 'slowpoke',
    riddle: "Azalea Town is too quiet: its Slowpoke are gone, and Bugsy has gone looking for whoever took them.",
    says: "Team Rocket is at the Slowpoke Well by Azalea Town, cutting off the Slowpoke's tails to sell. Bugsy won't open his gym while that goes on.",
    rush: ['Slowpoke Well'],
    rushSays: 'The way to Bugsy is taking long: Team Rocket at the Slowpoke Well will come to you now, wherever you work.',
  },
  morty: {
    place: 'Burned Tower',
    riddle: "Morty's gym is empty. A note on its door says he went to the old Burned Tower, to see what woke there.",
    says: "Morty is at the Burned Tower, where three legendary beasts are said to have woken. Spend a day of work there, and you'll find him.",
    rush: [],
    rushSays: 'The way to Morty is taking long: he came back from the Burned Tower himself, and his gym in Ecruteak City is open.',
  },
  chuck: {
    key: 'whirlpool',
    riddle: "Cianwood City lies across the sea, past the Whirl Islands, and no boat dares their whirlpools.",
    says: "The Kimono Girls dance at Ecruteak City's theater, and whoever beats all five of them is given HM Whirlpool, which calms the sea on the way to Chuck.",
    rush: ['Ecruteak City'],
    rushSays: 'The way to Chuck is taking long: the Kimono Girls will come to you now, wherever you work.',
  },
  jasmine: {
    key: 'secretpotion',
    riddle: "Jasmine won't leave the lighthouse: the Ampharos that lights the sea is sick, and nothing in Olivine helps it.",
    says: "Jasmine tends the sick Ampharos at Olivine's lighthouse. The pharmacy in Cianwood City makes a SecretPotion for it, for a trainer who beat Chuck there.",
    rush: [],
    rushSays: "Still no medicine for Ampharos? Cianwood's pharmacist sent you the SecretPotion: Jasmine is back in her gym.",
  },
  pryce: {
    beat: 'mahogany',
    riddle: "A strange signal hums over Mahogany Town, and the road to Pryce's gym is shut while it does.",
    says: "Team Rocket hides under a shop in Mahogany Town, and its signal drives the Lake of Rage's Magikarp wild. Clear them out, and Pryce's gym opens.",
    rush: ['Slowpoke Well', 'Mahogany Town'],
    rushSays: 'The way to Pryce is taking long: Team Rocket, all the way to Mahogany Town, will come to you now, wherever you work.',
  },
  clair: {
    key: 'strength',
    riddle: "Boulders block the Ice Path to Blackthorn City, too heavy for anyone to push.",
    says: "The Ice Path is blocked by boulders, and HM Strength moves them. A sailor in Olivine City's café teaches it to trainers passing through.",
    rush: [],
    rushSays: "Still stuck at the Ice Path? The sailor from Olivine's café sent you HM Strength: Clair awaits you in Blackthorn City.",
  },
}

// A gym's gate, by the gym, or null for one that asks for nothing more
export const gateOf = (gym) => GATES[gym?.key] ?? null
// Whether what a gym's leader asks for besides the level is yours
export function gateOpen(gym) {
  const gate = gateOf(gym)
  if (!gate) return true
  if (gate.place) return touredJohto(gate.place) || gateRushed(gym.key)
  return gate.beat ? isWon(S.story, gate.beat) : KEY_ITEMS[gate.key].earned()
}

// The places whose story and people come to you today besides today's own: those of the next
// gym's gate, once it has waited GATE_WAIT_DAYS days of work and is still shut
export function rushPlaces() {
  const gym = [...gymsIn('kanto'), ...gymsIn('johto')].find((g) => g.key === S.gateWait?.gym)
  return gym && gateRushed(gym.key) && !wonIn(regionOf(gym))[gym.key] && !gateOpen(gym) ? GATES[gym.key].rush : []
}
// The places the story and the errands meet you at today, by their names
export const storyPlaces = () => [...new Set([...placesToday().map((place) => place.name), ...rushPlaces()])]
