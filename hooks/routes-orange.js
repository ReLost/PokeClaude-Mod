// The Orange Islands, south of Kanto, as the anime's Orange Islands journey goes: Professor Ivy's
// Valencia Island, then island after island to the Orange League on Pummelo, each as routes.js has
// Kanto's places, its mons of Kanto's 151 as the islands have them on the show. Kept at the end of
// Kanto's places, marked orange, so a save's places keep their numbers: the journey sails them
// once after the Hall of Fame, orange.js tells when, and the four trials and the League are on the
// islands marked with a trial, the journey staying on one till its trial is won. From 1.6.3 also
// marked: pink, whose berries turn all who are there pink, grove, where a Snorlax sleeps, and
// festival, of the three spheres (islandlife.js).

export const ORANGE_ISLANDS = [
  { name: 'Valencia Island', icon: '🏝️', kind: 'beach', at: [10, 112], mons: ['krabby', 'shellder', 'staryu', 'horsea', 'tentacool', 'exeggcute'], fishing: true },
  { name: 'Tangelo Island', icon: '🏝️', kind: 'beach', at: [22, 122], label: 'below', mons: ['krabby', 'tentacool', 'slowpoke', 'psyduck', 'paras'], fishing: true },
  { name: 'Mikan Island', icon: '🪸', kind: 'beach', at: [34, 112], mons: ['staryu', 'seel', 'horsea', 'goldeen', 'psyduck'], fishing: true, trial: 'cissy' },
  { name: 'Mandarin Island North', icon: '🏝️', kind: 'beach', at: [46, 122], label: 'below', mons: ['pikachu', 'voltorb', 'magnemite', 'rattata', 'meowth'] },
  { name: 'Sunburst Island', icon: '🔆', kind: 'beach', at: [58, 112], mons: ['onix', 'geodude', 'sandshrew', 'krabby'] },
  { name: 'Pinkan Island', icon: '🌸', kind: 'beach', at: [70, 122], label: 'below', mons: ['exeggcute', 'rhyhorn', 'venonat', 'nidoran_female', 'paras', 'oddish'], pink: true },
  { name: 'Grapefruit Islands', icon: '🍊', kind: 'beach', at: [82, 112], mons: ['oddish', 'exeggcute', 'tangela', 'bellsprout'], grove: true },
  { name: 'Navel Island', icon: '🏔️', kind: 'beach', at: [94, 122], label: 'below', mons: ['geodude', 'graveler', 'seel', 'shellder'], mood: 'snow', trial: 'danny' },
  { name: 'Trovita Island', icon: '🏝️', kind: 'beach', at: [82, 136], mons: ['staryu', 'goldeen', 'tentacool', 'shellder', 'horsea'], fishing: true, trial: 'rudy' },
  { name: 'Kumquat Island', icon: '🏝️', kind: 'beach', at: [66, 146], label: 'below', mons: ['exeggcute', 'cubone', 'drowzee', 'psyduck', 'slowpoke'], trial: 'luana' },
  { name: 'Shamouti Island', icon: '🎐', kind: 'beach', at: [50, 136], mons: ['slowpoke', 'tentacool', 'magikarp', 'krabby', 'staryu'], fishing: true, festival: true },
  { name: 'Pummelo Island', icon: '🏆', kind: 'beach', at: [34, 146], label: 'below', mons: ['dragonair', 'horsea', 'tentacool', 'krabby'], fishing: true, trial: 'drake' },
].map((island) => ({ ...island, orange: true }))

// The sea lanes Lapras swims between them, from Route 21 south of Pallet Town to Valencia, and
// on in the order the journey sails
export const ORANGE_ROADS = [['Route 21', 'Valencia Island'], ...ORANGE_ISLANDS.slice(1).map((island, i) => [ORANGE_ISLANDS[i].name, island.name])]
