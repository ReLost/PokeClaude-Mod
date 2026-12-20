// The story of the journey: your rival Blue at six stops on the way to the Indigo Plateau,
// Team Rocket's plot from Mt. Moon to Silph Co., and Jessie, James, and Meowth now and then;
// after the Hall of Fame, Team Rocket's return, Giovanni waiting for the new Champion; and in
// Johto, Silver, the red-haired boy who ran off with one of Professor Elm's Pokémon, at five
// stops, Team Rocket back in force up to the Radio Tower, and the Kimono Girls' dance, met by
// Johto's badges. Sailing the Orange Islands, Team Rocket twice more on their islands.
// Each stop, a beat, is met on its place's day once the badges it waits for are won and the
// beat before it is done. Its trainers come one after another instead of wild mons, your
// work fighting them as it does a gym's. A beat lost comes again the next day, wherever you
// are, and one begun comes on until done. The store keeps it under story as { beats: { [key]:
// { step, won?, lost? } }, jjAt, loot }: step the beat's trainers beaten, won when it was
// done, lost the day of its last loss, jjAt when Jessie and James last came, and loot what
// Team Rocket stole on the Indigo League, given back when you beat them.

import { leaderByKey, rivalFamily } from './gyms.js'
import { isGiven } from './errands.js'
import { ITEMS } from './items.js'
import { ORANGE_CREW } from './gyms-orange.js'
import { departed, ELM_STARTER_LINES } from './johto.js'
import { islandsKnown } from './orange.js'
import { S } from './state.js'
import { isOpen } from './trainerlevel.js'
import { t } from './i18n.js'

const DAY_MS = 24 * 60 * 60 * 1000
// Jessie and James come at most once a week, from a week after your rival's first stop is won,
// at one in JJ_ODDS of the encounters due then
export const JJ_EVERY_MS = 7 * DAY_MS
export const JJ_ODDS = 1 / 3

export const RIVAL = { title: 'Rival', leader: 'Blue', portraits: ['blue'], type: null }
const SILVER = { title: 'Rival', leader: 'Silver', portraits: ['silver'], type: null }
const GRUNT = { title: 'Team Rocket', leader: 'Grunt', portraits: ['grunt'], type: null, beaten: 'Urgh! Team Rocket will remember this!', wins: 'Ha! Stay out of Team Rocket\'s business, kid!' }
const BOSS = { title: 'Team Rocket Boss', leader: 'Giovanni', portraits: ['giovanni'], type: null }
const EXECUTIVE = { title: 'Rocket Executive', leader: 'Archer', portraits: ['grunt'], type: null }
const KIMONO = { title: 'Kimono Girl', portraits: ['kimono'], type: null }
const JJ = { title: 'Team Rocket', leader: 'Jessie & James', portraits: ['jessie', 'james'], type: null }

// The beats, in the order the story tells them, your rival's starter the one that beats
// yours at the stage each stop has it. Each: its key, rival, rocket, or ghost, its place, the
// badges it waits for, the beat it comes after, its trainers, or a ghost's spirit, met as a
// wild mon is, and its reward: items, a key item, or a mon at a level, given by someone. The
// beats marked fame come once you are in the Hall of Fame: Team Rocket's return. Those marked
// johto come once you set off for it, their badges Johto's.
export function storyBeats(starter) {
  const [first, middle, last] = rivalFamily(starter)
  // Silver's team is the family of the one he ran off with from Elm's lab, none of his stops met
  // before your pick, the Cyndaquil line standing in till then
  const [stolen, grown, final] = ELM_STARTER_LINES[S.johto?.rival ?? 'cyndaquil']
  const picked = () => Boolean(S.johto?.rival)
  const silver = (key, at, badges, after, team, says, beaten, wins, more = {}) => ({ key, kind: 'silver', johto: true, at, badges, after, needs: picked, trainers: [{ ...SILVER, key, team, says, beaten, wins, ...more }] })
  const rival = (key, at, badges, after, team, says, beaten, wins, more = {}) => ({ key, kind: 'rival', at, badges, after, ...more, trainers: [{ ...RIVAL, key, team, says, beaten, wins }] })
  const grunts = (key, teams, says) => teams.map((team, i) => ({ ...GRUNT, key: key + '-' + (i + 1), team, says }))
  const beats = [
    rival('rival1', 'Route 22', 0, null, [['pidgey', 9], [first, 8]],
      "Hey! Heading for the Pokémon League? Forget it, I'm way ahead. Let's see what you've got!", 'What? Unbelievable! I picked the wrong Pokémon!', 'Yeah! Am I great or what? Smell ya later!'),
    rival('rival2', 'Route 24', 1, 'rival1', [['pidgeotto', 17], ['abra', 16], ['rattata', 15], [first, 18]],
      "Hey, slowpoke! Off to see Bill? Let's check out your Pokémon first!", 'Hey! Take it easy! You won already!', "Heh! You're no match for my genius!"),
    rival('rival3', 'Vermilion Harbor', 2, 'rival2', [['pidgeotto', 19], ['raticate', 16], ['kadabra', 18], [middle, 20]],
      "Bonjour! You're on the S.S. Anne too? Let me see how your Pokémon are doing!", "Humph! At least you're raising your Pokémon!", 'Ha! Is that all? Smell ya later!',
      // Aboard with Bill's ticket, and the captain, cured of his seasickness, gives HM Cut
      { needs: () => isGiven(S.errands?.bill), reward: { key: { name: 'HM Cut', from: "the S.S. Anne's captain" }, from: "the S.S. Anne's captain" } }),
    rival('rival4', 'Pokémon Tower', 3, 'rival3', [['pidgeotto', 25], ['growlithe', 23], ['exeggcute', 22], ['kadabra', 20], [middle, 25]],
      "Hey! What brings you here? Your Pokémon don't look dead! I can at least make them faint!", 'What? You stinker! I took it easy on you, too!', "Your Pokémon aren't dead, but they look awful. Smell ya later!"),
    rival('rival5', 'Route 5', 5, 'rival4', [['pidgeot', 37], ['gyarados', 38], ['growlithe', 35], ['alakazam', 35], [last, 40]],
      "Team Rocket took over Silph Co. in Saffron? I'll take care of them, right after I take care of you!", 'Arrgh! I lost again!?', "Hah! I'm way stronger. Smell ya later!"),
    rival('rival6', 'Route 22', 8, 'rival5', [['pidgeot', 47], ['rhyhorn', 45], ['gyarados', 45], ['alakazam', 47], [last, 53]],
      'So you won all eight badges too. One last warm-up before the Pokémon League!', 'What!? I was just careless... See you at the Plateau!', "That's what a real trainer looks like! See you at the Plateau!"),
    {
      key: 'rocket1', kind: 'rocket', at: 'Mt. Moon', badges: 1, after: null,
      trainers: grunts('rocket1', [[['rattata', 13], ['zubat', 13]]], "We're Team Rocket! The fossils in this cave will fetch a fortune. Out of our way!"),
    },
    {
      key: 'hideout', kind: 'rocket', at: 'Celadon City', badges: 4, after: 'rocket1', reward: { items: ['Rare Candy'], key: { name: 'Silph Scope', from: 'the Rocket Hideout' }, from: 'the Rocket Hideout' },
      trainers: [
        ...grunts('hideout', [[['raticate', 20], ['zubat', 21]], [['koffing', 21], ['ekans', 22]]], 'A kid in the Game Corner? Nobody gets into the Rocket Hideout!'),
        { ...BOSS, key: 'hideout-boss', team: [['onix', 25], ['rhyhorn', 24], ['kangaskhan', 29]], says: 'So! I must say, I am impressed you got here.', beaten: 'Blast it! I shall step aside for now. But Team Rocket is not finished.', wins: 'Such is the power of Team Rocket. Leave, child.' },
      ],
    },
    {
      key: 'marowak', kind: 'ghost', at: 'Pokémon Tower', badges: 4, after: 'hideout', trainers: [],
      spirit: {
        mon: 'marowak', level: 30,
        blocks: 'The ghost of {name} (Lv. {level}) blocks the way!',
        about: "The Silph Scope shows it: Cubone's mother, who can't rest. Wear it out, and it may find its rest.",
        uncaught: "The ghost can't be caught. Wear it out, and it may find its rest.",
        rests: "Marowak's ghost is at peace, and fades away.",
        fades: 'The ghost of {name} faded away.',
        noted: 'Laid the ghost of {name} to rest at the {place}',
      },
      reward: { mon: 'cubone', level: 25, from: 'Channeler', thanks: 'Marowak can rest now. Its little Cubone wants to go with you.' },
    },
    {
      key: 'tower', kind: 'rocket', at: 'Pokémon Tower', badges: 4, after: 'marowak', reward: { items: ['Soothe Bell', 'Poké Flute'], from: 'Mr. Fuji' },
      trainers: grunts('tower', [[['zubat', 25], ['golbat', 25]], [['koffing', 26], ['drowzee', 26]], [['ekans', 27], ['raticate', 27]]], "Mr. Fuji stays with us. Team Rocket doesn't take orders from kids!"),
    },
    {
      key: 'silph', kind: 'rocket', at: 'Route 5', badges: 5, after: 'tower', reward: { mon: 'lapras', level: 15, from: 'Silph Co. Worker', thanks: 'You saved Silph Co.! Please, take this Lapras with our thanks.', key: { name: 'Master Ball', from: 'the President of Silph Co.' } },
      trainers: [
        ...grunts('silph', [[['golbat', 33], ['koffing', 33]], [['arbok', 34], ['raticate', 34]]], 'Silph Co. belongs to Team Rocket now. Scram!'),
        { ...BOSS, key: 'silph-boss', team: [['nidorino', 37], ['kangaskhan', 35], ['rhyhorn', 37], ['nidoqueen', 41]], says: 'Ah, you again. Silph Co. and its Master Ball will be mine.', beaten: 'Arrgh!! I lost again!? ...Team Rocket is finished here. But I am not.', wins: 'You are no match for Team Rocket. Begone.' },
      ],
    },
    // Team Rocket's return, once you are the Champion: their grunts back in the Game Corner, an
    // Executive in Cinnabar's old mansion, and Giovanni on the road to the Plateau
    {
      key: 'return1', kind: 'rocket', fame: true, at: 'Celadon City', badges: 8, after: 'silph', reward: { items: ['Rare Candy'], from: 'the Game Corner' },
      trainers: grunts('return1', [[['raticate', 52], ['golbat', 53]], [['weezing', 54], ['arbok', 54]]], "Team Rocket is back, and so is the Boss! The Game Corner is ours again!"),
    },
    {
      key: 'return2', kind: 'rocket', fame: true, at: 'Cinnabar Mansion', badges: 8, after: 'return1', reward: { items: ['Max Revive', 'Rare Candy'], from: 'the old mansion' },
      trainers: [
        ...grunts('return2', [[['muk', 55], ['golbat', 55]]], 'The Executive is busy in here. Turn back, Champion!'),
        { ...EXECUTIVE, key: 'return2-exec', team: [['golbat', 57], ['arbok', 57], ['weezing', 58], ['persian', 58]], says: 'So the Champion comes. The research hidden in this mansion belongs to Team Rocket now. The Boss has plans for it.', beaten: 'Impossible... Go on, then. The Boss waits for you on the road to the Plateau.', wins: 'A Champion, beaten by Team Rocket. The Boss will be pleased.' },
      ],
    },
    {
      key: 'return3', kind: 'rocket', fame: true, at: 'Route 23', badges: 8, after: 'return2', reward: { items: ['Lucky Egg'], from: 'Giovanni' },
      trainers: [
        { ...BOSS, key: 'return3-boss', team: [['dugtrio', 61], ['persian', 62], ['nidoqueen', 63], ['nidoking', 63], ['rhydon', 65]], says: 'The Champion. I left Kanto to grow strong again, and I came back for you. Show me the power that broke Team Rocket.', beaten: '...I see. Then Team Rocket is finished, for good. Take this. I have no more use for it.', wins: 'Power wins, as it always has. Come back when you are worthy of your title.' },
      ],
    },
    // Johto: Silver at five stops as in Gold and Silver, his name unknown till the first is won,
    // his team growing up to the Johto League, the one he took from Elm's lab evolving on the way
    silver('silver1', 'Cherrygrove City', 0, null, [[stolen, 55]],
      "You got a Pokémon from Elm's lab? A wimp like you doesn't deserve one. Mine's better, and I'll prove it!", "Hmph. Lucky. ...The name's Silver. Remember it: I'm going to be the world's greatest trainer.", "Hmph. Just as I thought. You're a waste of a good Pokémon.",
      { leader: '???' }),
    silver('silver2', 'Azalea Town', 1, 'silver1', [['gastly', 56], ['zubat', 56], [grown, 58]],
      "Team Rocket in the well? They're a bunch of cowards, and so are you. Let's see if you've gotten any stronger.", "...Tch. I only lost because my Pokémon are weak. I'll get stronger ones.", 'See? Strong Pokémon are all that matter.'),
    silver('silver3', 'Burned Tower', 3, 'silver2', [['haunter', 60], ['zubat', 59], ['magnemite', 58], [grown, 61]],
      "I came for the legendary Pokémon said to sleep here. Looks like they're gone... so I'll settle for beating you.", 'Grr... The legendary Pokémon would never choose a loser like me? ...Forget it.', 'Get lost. The legendary Pokémon only care about the strong.'),
    silver('silver4', 'Goldenrod City', 7, 'silver3', [['golbat', 64], ['magnemite', 63], ['haunter', 63], ['sneasel', 64], [grown, 66]],
      "Team Rocket's back, and they're a joke without Giovanni. I'll crush them myself... right after you.", '...Why? Why do I keep losing to you?', "That's the difference between us."),
    silver('silver5', 'Blackthorn City', 8, 'silver4', [['sneasel', 67], ['golbat', 68], ['magneton', 67], ['haunter', 67], ['kadabra', 67], [final, 70]],
      "I heard you're going for the Johto League. Not before I beat you. My Pokémon and I have come a long way.", "...I lost again. Maybe it isn't only about strength... Lance said I don't treat my Pokémon right. I'll think about that.", "...I won. So why doesn't it feel like I thought it would?"),
    // The Orange Islands, from 1.5.0, met as you sail them: Jessie and James after the young Lapras
    // on Tangelo Island, and Butch and Cassidy hypnotising Mandarin Island North's Pokémon
    {
      key: 'tangelo', kind: 'rocket', orange: true, at: 'Tangelo Island', badges: 8, after: null, reward: { items: ['Rare Candy'], from: 'Tracey' },
      trainers: [{ ...JJ, key: 'tangelo-jj', team: [['arbok', 55], ['weezing', 55], ['victreebel', 54]], says: 'Prepare for trouble! That young Lapras is ours now, twerp, and so are your Pokémon!', beaten: "Team Rocket's blasting off agaaain!", wins: "We won? ...But that Lapras swam off with you anyway! We'll be back, twerp!" }],
    },
    {
      key: 'mandarin', kind: 'rocket', orange: true, at: 'Mandarin Island North', badges: 8, after: null, reward: { items: ['Max Revive', 'Rare Candy'], from: "Mandarin Island's Pokémon Center" },
      trainers: [{ ...GRUNT, leader: 'Butch & Cassidy', key: 'mandarin-bc', team: [['raticate', 56], ['hitmonchan', 56], ['drowzee', 57]], says: "We're Butch and Cassidy! Our Drowzee's hypnosis has every Pokémon on this island answering to Team Rocket!", beaten: "It's Butch! ...Never mind. Team Rocket is out of here!", wins: 'Ha! Hypnosis never fails.' }],
    },
    // Sunburst Island's Crystal Onix, from 1.5.2: met once, on the island's day or a trip back, an
    // Onix of glass out of the rocks, which no ball holds; worn out, it slips back into them, and a
    // glass figurine of it stands on Oak's bookshelf
    {
      key: CRYSTAL_BEAT, kind: 'crystal', orange: true, at: 'Sunburst Island', badges: 8, after: null, trainers: [],
      spirit: {
        mon: 'onix', level: 50, look: 'glass',
        blocks: 'A Crystal Onix (Lv. {level}) rises out of the rocks, glittering!',
        about: 'Its body is glass, and no ball holds it. Wear it out, and it slips back into the rocks.',
        uncaught: 'A ball would only bounce off its glass body! No ball holds the Crystal Onix.',
        rests: 'Worn out, the Crystal Onix slips back into the rocks, glittering as it goes.',
        fades: 'The Crystal Onix sank back into the rocks before you could wear it out. It may show itself again.',
        noted: 'Met the Crystal Onix on {place}',
      },
    },
    // Johto: Team Rocket at the Slowpoke Well, the way to Bugsy, and under Mahogany Town, the way
    // to Pryce; the Kimono Girls' dance in Ecruteak City, the way to Chuck
    {
      key: 'slowpoke', kind: 'rocket', johto: true, at: 'Slowpoke Well', badges: 1, after: null, reward: { items: ['Rare Candy'], from: 'Kurt' },
      trainers: [
        ...grunts('slowpoke', [[['rattata', 54], ['zubat', 55]], [['ekans', 55], ['koffing', 55]]], "SlowpokeTails sell for a fortune! Team Rocket doesn't share, kid!"),
        { ...EXECUTIVE, leader: 'Proton', key: 'slowpoke-exec', team: [['zubat', 56], ['golbat', 56], ['koffing', 57]], says: "They call me the scariest guy in Team Rocket. You came all the way down this well to find out why?", beaten: 'Tch. Fine, we leave the well. Team Rocket has bigger plans in Johto.', wins: "That's Team Rocket for you. Go home, kid." },
      ],
    },
    {
      key: 'kimono', kind: 'kimono', johto: true, at: 'Ecruteak City', badges: 4, after: null, reward: { key: { name: 'HM Whirlpool', from: 'the Kimono Girls' }, from: 'the Kimono Girls' },
      trainers: [
        ['Zuki', 'umbreon', 60],
        ['Naoko', 'espeon', 60],
        ['Miki', 'flareon', 61],
        ['Sayo', 'jolteon', 61],
        ['Kuni', 'vaporeon', 62],
      ].map(([leader, mon, level], i) => ({
        ...KIMONO, leader, key: 'kimono-' + (i + 1), team: [[mon, level]],
        says: 'Welcome to our dance. Will you show us how you and your Pokémon move together?',
        beaten: i < 4 ? 'Beautiful! My sister dances next.' : 'You danced with all five of us! Please, take HM Whirlpool, as is the custom.',
        wins: 'A lovely try. Come and dance with us again tomorrow.',
      })),
    },
    {
      key: 'mahogany', kind: 'rocket', johto: true, at: 'Mahogany Town', badges: 6, after: 'slowpoke', reward: { items: ['Rare Candy', 'Max Revive'], from: 'Lance' },
      trainers: [
        ...grunts('mahogany', [[['raticate', 63], ['golbat', 63]], [['koffing', 64], ['arbok', 64]]], "This shop's basement is Team Rocket's hideout! You saw nothing, kid."),
        { ...EXECUTIVE, leader: 'Petrel', key: 'mahogany-petrel', team: [['koffing', 65], ['weezing', 66]], says: "I'm Petrel, of Team Rocket's executives. Our signal drives the Lake of Rage's Magikarp wild, and nobody stops it!", beaten: "You got me. But the signal isn't mine to turn off.", wins: 'Ha! Team Rocket goes on, and so does the signal.' },
        { ...EXECUTIVE, leader: 'Ariana', key: 'mahogany-ariana', team: [['arbok', 66], ['gloom', 65], ['murkrow', 67]], says: "So you got past Petrel. I'm Ariana, and the signal stays on as long as I stand here.", beaten: "...Very well. The signal goes off, and we leave Mahogany. Team Rocket isn't finished.", wins: "Team Rocket's executives aren't so easily beaten. Run along." },
      ],
    },
    // Johto: Team Rocket takes Goldenrod's Radio Tower to call Giovanni back, its four executives
    // one floor after another, the director freed giving the Silver Wing, Lugia's
    {
      key: 'radio', kind: 'rocket', johto: true, at: 'Goldenrod City', badges: 7, after: 'mahogany', reward: { key: { name: 'Silver Wing', from: "the Radio Tower's director" }, from: "the Radio Tower's director" },
      trainers: [
        ...grunts('radio', [[['raticate', 66], ['golbat', 66]], [['muk', 67], ['koffing', 66]]], 'Team Rocket has taken the Radio Tower! Our broadcast will reach Giovanni wherever he is!'),
        { ...EXECUTIVE, leader: 'Proton', key: 'radio-proton', team: [['golbat', 68], ['weezing', 68]], says: "You again? The kid from the well isn't ruining this. The Radio Tower is ours!", beaten: "Not again... Petrel's upstairs, and he won't go easy on you.", wins: "Ha! That's payback for the well, kid." },
        { ...EXECUTIVE, leader: 'Petrel', key: 'radio-petrel', team: [['koffing', 68], ['koffing', 68], ['weezing', 69]], says: "Heh, did I fool you? I'm the director now... or I was, till you showed up. The broadcast goes on!", beaten: "Bah! The real director is locked in the Underground. Much good it does you: Ariana's next.", wins: "The show goes on, and you're not in it." },
        { ...EXECUTIVE, leader: 'Ariana', key: 'radio-ariana', team: [['arbok', 69], ['vileplume', 69], ['murkrow', 70]], says: 'You stopped us in Mahogany. Not here. With this tower, our message reaches Giovanni wherever he is.', beaten: "...You're something else. Archer waits at the top, and he won't forgive this.", wins: "Team Rocket's message goes out. Run along." },
        { ...EXECUTIVE, key: 'radio-archer', team: [['houndour', 70], ['koffing', 70], ['houndoom', 71]], says: 'I am Archer, and I lead Team Rocket while Giovanni is away. With this broadcast he will hear us and come back. You will not stop it.', beaten: '...We failed. Giovanni will not hear us. Team Rocket is... finished. I hope the Boss can forgive us.', wins: 'Giovanni will return, and Team Rocket with him.' },
      ],
    },
  ]
  // Each trainer knows its beat and its kind
  return beats.map((beat) => ({ ...beat, trainers: beat.trainers.map((t) => ({ ...t, beat: beat.key, kind: beat.kind })) }))
}

// Jessie and James with Meowth, their mons growing with your badges
export function jjTrainer(badges) {
  const team = badges < 3 ? [['ekans', 12], ['koffing', 12]] : badges < 6 ? [['arbok', 25], ['weezing', 25], ['meowth', 24]] : [['arbok', 40], ['weezing', 40], ['persian', 38]]
  return {
    key: 'jj', beat: 'jj', kind: 'rocket', title: 'Team Rocket', leader: 'Jessie & James', portraits: ['jessie', 'james'], type: null, team,
    says: 'Hand over your Pokémon, twerp!',
    beaten: "Team Rocket's blasting off agaaain!",
    wins: 'We won? ...We actually won! Meowth, that\'s right!',
  }
}

// Jessie and James's motto as they come, a beat at a time, the whole of it the first time: who
// stands there, in which pose of gym-art.js's, James's rose beside him on his lines, what they
// say, and for how many ticks. The beats from Jessie's name on
// are all they say every time after, Meowth popping up for the last.
const MOTTO_TICKS = 60
export const JJ_MOTTO = [
  { portraits: ['jessie-up'], says: 'Prepare for trouble!' },
  { portraits: ['james-rose'], prop: '🌹', says: 'And make it double!' },
  { portraits: ['jessie-up'], says: 'Bugs in your code and storms in the sky!' },
  { portraits: ['james-rose'], prop: '🌹', says: "Team Rocket's the reason, don't ask us why!" },
  { portraits: ['jessie-up'], says: 'Your Pokémon look lonely, your Poké Balls look light!' },
  { portraits: ['james-rose'], prop: '🌹', says: "So hand them over, it's only right!" },
  { portraits: ['jessie-intro'], says: 'Jessie!', ticks: 40, always: true },
  { portraits: ['jessie-intro', 'james-intro'], prop: '🌹', says: 'James!', ticks: 40, always: true },
  { portraits: ['jessie-intro', 'james-intro'], prop: '🌹', says: 'Team Rocket, here to steal the show! Hand over your Pokémon, twerp!', ticks: 80, always: true },
  { portraits: ['jessie-intro', 'james-intro'], prop: '🌹', meowth: true, says: "Meowth, that's right!", always: true },
].map((beat) => ({ ticks: MOTTO_TICKS, ...beat }))
const mottoBeats = (full) => JJ_MOTTO.filter((beat) => full || beat.always)
// The beat on so many ticks in, or null once the motto is over
export function mottoBeatAt(full, ticks) {
  let left = ticks
  for (const beat of mottoBeats(full)) {
    if (left < beat.ticks) return beat
    left -= beat.ticks
  }
  return null
}
// The motto in words, as a terminal's toast tells it
export const mottoWords = (full) => mottoBeats(full).map((beat) => t(beat.says)).join(' ')

// The saved story, made sound: steps whole numbers from 0, won a time, lost a day, jjAt a
// time or null, and loot only items
export function storyOf(saved) {
  const ok = saved && typeof saved === 'object' && !Array.isArray(saved)
  const beats = ok && saved.beats && typeof saved.beats === 'object' ? saved.beats : {}
  const kept = Object.entries(beats).flatMap(([key, b]) => {
    if (!b || typeof b !== 'object') return []
    const step = Number.isInteger(b.step) && b.step >= 0 ? b.step : 0
    return [[key, { step, ...(Number.isFinite(b.won) ? { won: b.won } : {}), ...(typeof b.lost === 'string' ? { lost: b.lost } : {}) }]]
  })
  return {
    beats: Object.fromEntries(kept),
    jjAt: ok && Number.isFinite(saved.jjAt) ? saved.jjAt : null,
    loot: ok && Array.isArray(saved.loot) ? saved.loot.filter((item) => ITEMS.includes(item)) : [],
  }
}

export const isWon = (story, key) => Number.isFinite(story.beats[key]?.won)

// The Crystal Onix's beat, by its key
export const CRYSTAL_BEAT = 'crystal'

// A spirit's beat's spirit, a ghost's or the Crystal Onix's: the mon met, its words and look, by the beat's key
export const spiritOf = (key) => S.storyBeats.find((beat) => beat.key === key)?.spirit ?? null

// Whether a beat is open to you: not won, the beat before it won, its badges won, what else it
// needs held, as the S.S. Anne its ticket, for Team Rocket's return, the Hall of Fame reached, and
// for the Orange Islands', the islands set sail for, a trip there meeting a beat missed; badges are Kanto's, and a Johto beat counts Johto's, once you set off for it
const enoughBadges = (beat, badges) => (beat.johto ? departed() && Object.keys(S.johtoGyms).length >= beat.badges : badges >= beat.badges)
export const beatOpen = (story, beat, badges) =>
  !isWon(story, beat.key) && (!beat.after || isWon(story, beat.after)) && enoughBadges(beat, badges) && (!beat.needs || beat.needs()) && (!beat.fame || S.league.fame.length > 0) && (!beat.orange || islandsKnown())
// The beats of Kanto's story as it is before the Hall of Fame, Team Rocket's return and Johto aside
export const inMainStory = (beat) => !beat.fame && !beat.johto && !beat.orange

// A spirit's beat to meet now, a ghost's or the Crystal Onix's, if any: open, and at one of today's places, places their names
export const spiritDue = (story, beats, { places, badges }) => beats.find((beat) => beat.spirit && beatOpen(story, beat, badges) && places.includes(beat.at)) ?? null

// The beats due now, in the story's order, each with its trainer to face: open, and begun or
// lost already and not lost today, or met fresh on its place's day. places are the names of
// today's places, the journey's and a trip's, today its day. A beat whose trainers are all beaten, its won lost to a broken save,
// comes no more.
export function dueBeats(story, beats, { places, badges, today }) {
  return beats.flatMap((beat) => {
    const saved = story.beats[beat.key]
    if (!beatOpen(story, beat, badges) || (saved ? saved.lost === today : !places.includes(beat.at))) return []
    const trainer = beat.trainers[saved?.step ?? 0]
    return trainer ? [{ beat, trainer }] : []
  })
}

// Whether Jessie and James may come now: a week after they last did, or the first time a week
// after your first battle with your rival was won, the story begun
export function jjDue(story, now) {
  const since = story.jjAt ?? story.beats.rival1?.won
  return Number.isFinite(since) && now - since >= JJ_EVERY_MS
}

// The beats still to meet, for the Bag to tell where they wait
export const beatsAhead = (story, beats, badges) => beats.filter((beat) => !story.beats[beat.key] && beatOpen(story, beat, badges))

// A trainer you battle by key: a gym's leader, one of the Plateau's, or one of the story's,
// Jessie and James with the team they came with, or as your badges now have it
// A rematch's or the Battle Tower's trainer, as play/challenges.js keeps the one battled
export const trainerByKey = (key) => (S.challenger?.key === key ? S.challenger : leaderByKey(key, [...ORANGE_CREW, ...S.leagueRoster, ...S.storyBeats.flatMap((beat) => beat.trainers), S.jjTrainer ?? jjTrainer(Object.keys(S.gyms).length)]))

// Whether the story goes on: out of Cozy mode, once the gyms open
export const storyOn = () => !S.cozy && isOpen('gyms')

// How each side of the story is told: its icon, who it is in a line and in short, whether it is
// or they are, and whether it waits for you where it is rather than being seen there. Silver is
// the red-haired boy till his name comes with his first stop won.
const silverNamed = () => isWon(S.story, 'silver1')
export const SIDES = {
  rival: { icon: '⚔️', who: 'Your rival Blue', short: 'Blue', is: 'is', waits: true },
  silver: {
    icon: '⚔️',
    get who() {
      return silverNamed() ? 'Your rival Silver' : 'A red-haired boy'
    },
    get short() {
      return silverNamed() ? 'Silver' : 'The red-haired boy'
    },
    is: 'is',
    waits: true,
  },
  rocket: { icon: '🚀', who: 'Team Rocket', short: 'Team Rocket', is: 'are' },
  ghost: { icon: '👻', who: 'A restless ghost', short: 'The ghost', is: 'is' },
  crystal: { icon: '💎', who: 'Something glittering', short: 'The glitter', is: 'is', waits: true },
  kimono: { icon: '👘', who: 'A Kimono Girl', short: 'The Kimono Girls', is: 'is' },
}

// What Team Rocket holds, for the Bag
export const lootLines = () => (S.story.loot.length > 0 && !S.cozy ? ['🚀 ' + t('Stolen by Team Rocket: {items}. Beat them to get it back.', { items: S.story.loot.join(', ') })] : [])
