// Johto's eight gyms, its League at the Indigo Plateau, and Red on Mt. Silver, laid out as
// gyms.js lays out Kanto's: each leader's mons from Gold and Silver, cut to two or three, at
// levels past Kanto's League, as you come to Johto its Champion, rising gym by gym; the badge,
// the TM it gives as in Gold and Silver, and what each says. Every trainer here is marked johto,
// so a battle won or lost is kept with Johto's badges and League.

export const JOHTO_GYMS = [
  { key: 'falkner', tm: { number: 31, move: 'Mud-Slap' }, leader: 'Falkner', type: 'Flying', badge: 'Zephyr', opensAt: 55, beaten: "I understand... I'll bow out gracefully. The Zephyr Badge is yours.", wins: 'Clipped your wings, did I? Fly back when you are ready.', says: 'People say you can clip Flying-type Pokémon with an electric shock. I won\'t let anyone demean my bird Pokémon!', team: [['pidgey', 53], ['pidgeotto', 55]] },
  { key: 'bugsy', tm: { number: 49, move: 'Fury Cutter' }, leader: 'Bugsy', type: 'Bug', badge: 'Hive', opensAt: 57, beaten: 'Whoa, amazing! You beat my research. The Hive Badge is yours.', wins: 'My research says Bug types win. Study up and come back!', says: "I'm the authority on Bug Pokémon. Let me demonstrate what I've learned!", team: [['metapod', 55], ['kakuna', 55], ['scyther', 57]] },
  { key: 'whitney', tm: { number: 45, move: 'Attract' }, leader: 'Whitney', type: 'Normal', badge: 'Plain', opensAt: 59, beaten: "Waaaaah! ...Sniff... Oh, fine! Here's the Plain Badge!", wins: 'Yay! Miltank rolled right over you!', says: "Everyone was into Pokémon, so I got into it too! They're super cute. Want to battle?", team: [['clefairy', 57], ['miltank', 59]] },
  { key: 'morty', tm: { number: 30, move: 'Shadow Ball' }, leader: 'Morty', type: 'Ghost', badge: 'Fog', opensAt: 61, beaten: "I'm not good enough yet... The Fog Badge is yours.", wins: 'My vision held true. You were not the one... yet.', says: 'They say a rainbow-colored Pokémon comes down to a truly powerful trainer. I trained here to see it.', team: [['gastly', 59], ['haunter', 60], ['gengar', 61]] },
  { key: 'chuck', tm: { number: 1, move: 'DynamicPunch' }, leader: 'Chuck', type: 'Fighting', badge: 'Storm', opensAt: 63, beaten: 'Wha? Huh? I lost? ...You are worthy of the Storm Badge!', wins: 'Wahaha! Under a waterfall every day, that is how strong I am!', says: 'WAHAHAH! So you have come this far. I train under the waterfall, and my Pokémon do too!', team: [['primeape', 61], ['poliwrath', 63]] },
  { key: 'jasmine', tm: { number: 23, move: 'Iron Tail' }, leader: 'Jasmine', type: 'Steel', badge: 'Mineral', opensAt: 64, beaten: 'Well done... You are a better trainer than I. The Mineral Badge is yours.', wins: 'Um... I won. Please, train a little more.', says: 'Thank you for helping Amphy. I use the Steel type... a very hard, cold, sharp type. Shall we begin?', team: [['magnemite', 62], ['steelix', 64]] },
  { key: 'pryce', tm: { number: 16, move: 'Icy Wind' }, leader: 'Pryce', type: 'Ice', badge: 'Glacier', opensAt: 66, beaten: 'Hmm. Your strength is real. The Glacier Badge is yours.', wins: 'A cold, hard lesson. Winter always comes back.', says: 'Fifty years I have trained Pokémon through winters. Let me show you the harshness of the cold.', team: [['seel', 64], ['dewgong', 64], ['piloswine', 66]] },
  { key: 'clair', tm: { number: 24, move: 'DragonBreath' }, leader: 'Clair', type: 'Dragon', badge: 'Rising', opensAt: 68, beaten: "I lost? ...Fine. Go to the Dragon's Den, pass the elder's test, and the Rising Badge is yours.", wins: "Dragons don't lose to the likes of you. Come back stronger.", says: "I am Clair, the world's best dragon master. Even the Elite Four's Lance can't beat me easily.", team: [['dragonair', 66], ['kingdra', 68]] },
].map((gym) => ({ ...gym, region: 'johto' }))

// The Johto League at the Indigo Plateau, open with Johto's eight badges and a mon at
// JOHTO_LEAGUE_OPENS_AT: the Elite Four of Gold and Silver, Koga and Bruno among them under keys
// of their own, and Lance its Champion, their teams cut to three, the Champion's four
export const JOHTO_LEAGUE_OPENS_AT = 70
const ELITE_FOUR = [
  { key: 'will', title: 'Elite Four', leader: 'Will', type: 'Psychic', beaten: 'I can\'t believe it... Go on. Koga waits.', wins: 'My psychic power saw this coming. The Plateau starts over for you.', says: 'I have trained all around the world, making my Psychic Pokémon powerful. Prepare to lose!', team: [['jynx', 70], ['slowbro', 71], ['xatu', 72]] },
  { key: 'jkoga', title: 'Elite Four', leader: 'Koga', type: 'Poison', portraits: ['koga'], beaten: 'Fwahaha! A true ninja knows defeat. Bruno is next.', wins: 'The poison never fails. Train harder.', says: 'Fwahahaha! I left my gym to my daughter. My ninja skills are sharper than ever. Face them!', team: [['forretress', 71], ['muk', 71], ['crobat', 73]] },
  { key: 'jbruno', title: 'Elite Four', leader: 'Bruno', type: 'Fighting', portraits: ['bruno'], beaten: 'Defeat? Then I must train more. Karen awaits.', wins: 'Hoo hah! My training paid off.', says: 'I trained with my Pokémon in the mountains. Our power is beyond yours!', team: [['hitmontop', 72], ['onix', 72], ['machamp', 74]] },
  { key: 'karen', title: 'Elite Four', leader: 'Karen', type: 'Dark', beaten: 'Strong Pokémon, weak Pokémon... You love yours. Go on to the Champion.', wins: 'Strong Pokémon, weak Pokémon. That is only selfish perception.', says: 'I am Karen of the Elite Four. I prefer Pokémon of the Dark type. You find it tough to take?', team: [['umbreon', 73], ['gengar', 74], ['houndoom', 75]] },
]
const CHAMPION = {
  key: 'jlance', title: 'Champion', leader: 'Lance', type: null, portraits: ['lance'],
  beaten: '...It is over. You are the Champion of Johto now, and Mt. Silver is open to you.',
  wins: 'Dragons, and the trainer who raised them. Come back when you are ready.',
  says: 'I have been waiting for you. As the Champion, I will battle you with my dragons, with all I have!',
  team: [['gyarados', 74], ['aerodactyl', 75], ['charizard', 75], ['dragonite', 78]],
}
export const JOHTO_LEAGUE = [...ELITE_FOUR, CHAMPION].map((m) => ({ ...m, opensAt: JOHTO_LEAGUE_OPENS_AT, region: 'johto' }))

// Red, at the top of Mt. Silver once you are Johto's Champion, faced on a day there with a mon
// at Lv. 75: he says nothing at all, as in Gold and Silver
export const RED = {
  key: 'red', title: '', leader: 'Red', type: null, region: 'johto', peak: true, opensAt: 75,
  says: '...', beaten: '...', wins: '...',
  team: [['pikachu', 81], ['espeon', 73], ['snorlax', 75], ['venusaur', 77], ['charizard', 77], ['blastoise', 77]],
}
