// The Orange Crew, the four trial leaders of the Orange Islands and Drake at the Orange League on
// Pummelo, laid out as gyms.js lays out Kanto's gyms: each one's mons as the anime has them, at
// levels a Kanto Champion meets, the badge their trial gives, Drake's the Winner's Trophy, and what
// each says. Each is marked orange, faced on their island's days with the Challenge button, as Red
// is on Mt. Silver, and a battle won is kept under orange (orange.js).
// From 1.5.1 each trial is more than a battle: Cissy's target practice and Danny's climb and, from
// 1.6.2, sled race come first, done as you work (stage), Rudy's battle is fought on the water (sea),
// Luana's is a double battle beside your buddy (double), and Drake faces your whole Party (party).
// What each brings the battle is in trials.js. From 1.6.2 again is what each says in a rematch.

import { LEAGUE_OPENS_AT } from './gyms.js'
import { S } from './state.js'

export const ORANGE_CREW = [
  { key: 'cissy', stage: 'targets', leader: 'Cissy', type: 'Water', badge: 'Coral-Eye', island: 'Mikan Island', says: 'Welcome to Mikan Island! The trial here is Water: show me your Pokémon can keep up with mine.', beaten: 'You passed the Mikan trial! The Coral-Eye Badge is yours.', wins: 'The waves were too much this time. Rest, and try the trial again.', again: 'Back at my targets? Show me your aim is still as good!', team: [['seadra', 56], ['blastoise', 58]] },
  { key: 'danny', stage: 'sled', leader: 'Danny', type: null, badge: 'Sea Ruby', island: 'Navel Island', says: "On Navel Island the trial is a climb, a race down the ice, then a battle. Ready to take on my team?", beaten: 'Great climb, great battle! The Sea Ruby Badge is yours.', wins: "Not this time! The mountain will be here when you're ready.", again: 'Another race down the ice? This time my sled is waxed!', team: [['electrode', 57], ['scyther', 58], ['nidoqueen', 60]] },
  { key: 'rudy', sea: true, leader: 'Rudy', type: null, badge: 'Spike Shell', island: 'Trovita Island', says: "Trovita's trial is a battle out on the water. My Pokémon are as graceful as they are strong.", beaten: 'Beautifully done. The Spike Shell Badge is yours.', wins: 'Grace wins out today. Come back and try again.', again: 'Out on the water once more? My Pokémon have learned some new steps.', team: [['exeggutor', 59], ['starmie', 60], ['electabuzz', 62]] },
  { key: 'luana', double: true, leader: 'Luana', type: null, badge: 'Jade Star', island: 'Kumquat Island', says: 'On Kumquat Island my two partners face yours. Do you and your Pokémon work as one?', beaten: 'You and your Pokémon truly are one. The Jade Star Badge is yours.', wins: "Not quite in step yet. Try the trial again when you are.", again: 'My two partners have practiced together every day. Have yours?', team: [['alakazam', 62], ['marowak', 62]] },
  { key: 'drake', party: true, leader: 'Drake', type: null, badge: "Winner's Trophy", island: 'Pummelo Island', trophy: true, says: "I'm Drake, head of the Orange Crew. You have four badges: now beat my six Pokémon for the Winner's Trophy!", beaten: "Incredible... You are the Orange League's champion! The Winner's Trophy is yours.", wins: 'My Dragonite stands tall. The Orange League waits for you to come back.', again: "Whoever holds the Winner's Trophy has to defend it! My six Pokémon have waited for this day.", team: [['ditto', 62], ['onix', 63], ['gengar', 64], ['venusaur', 65], ['electabuzz', 64], ['dragonite', 68]] },
].map((leader) => ({ ...leader, orange: true, opensAt: LEAGUE_OPENS_AT }))

export const orangeLeader = (key) => ORANGE_CREW.find((leader) => leader.key === key) ?? null

// The mon a double battle's leader, Luana, has waiting behind the one out, or null
export function waitingPartner() {
  const trainer = S.wild?.phase !== 'fleeing' ? S.wild?.trainer : null
  // Hers in a rematch are those made for it
  const leader = !trainer ? null : S.challenger?.key === trainer.key ? S.challenger : orangeLeader(trainer.key)
  return leader?.double ? (leader.team[trainer.index + 1]?.[0] ?? null) : null
}
