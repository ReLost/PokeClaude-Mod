// What a mon does as you pet it, said after its name and a ♥: the lines any mon may say, a
// sleeping mon's, those of its types, and many mons' own, an evolution line sharing them. All
// of a mon's lines are drawn from as one, its own counting OWN_WEIGHT times, so they stay a
// treat, and never the line it said last.

import { dexKey } from './dex.js'
import { MON_TYPES } from './types.js'

export const PET_LINES = [
  'loves it', 'wiggles happily', 'leans into your hand', 'does a little hop', 'looks very pleased',
  'nuzzles your hand', 'purrs with delight', 'closes its eyes and smiles', 'spins around for joy',
  'gives a happy little cry', 'wants more pets', 'rolls over for a belly rub', 'snuggles up to you',
  'grins from ear to ear', 'hums a happy tune', 'melts with happiness', 'blushes a little',
  'tilts its head and coos', 'sparkles with joy', 'bounces on the spot', 'gives you a gentle bump',
  "can't stop smiling", 'squeaks with glee', 'leans in for another pat', 'does a happy little dance',
  'feels very loved', 'thinks today is a great day', 'wags happily', 'gazes at you fondly',
  'lets out a contented sigh', 'rubs its cheek against your hand', 'wriggles with delight', 'chirps happily',
]

export const PET_SLEEP_LINES = [
  'smiles in its sleep', 'sighs happily in its sleep', 'snuggles deeper into its dream',
  'mumbles something sweet in its sleep', 'wiggles a little in its sleep',
]

export const TYPE_PET_LINES = {
  Normal: ['stretches out happily', 'thumps its foot with joy', 'nibbles your sleeve playfully', 'scratches behind its ear', 'sprawls out comfortably'],
  Fire: ['warms your hands', 'flickers its flame with joy', 'puffs out a tiny happy ember', 'purrs like a crackling campfire', 'leaves a smell of roasted berries in the air'],
  Water: ['splashes happily', 'blows a few happy bubbles', 'sprinkles you with a fine mist', 'shakes off and sprinkles you with droplets', 'gurgles contentedly'],
  Grass: ['rustles its leaves happily', 'smells like a summer meadow', 'basks under your hand as if in the sun', 'sprouts a tiny flower bud', 'stretches toward the sun'],
  Electric: ['crackles with joy', 'makes your hair stand on end', 'gives you a tiny happy zap', 'hums like a charged battery', 'lights up for a moment'],
  Ice: ['leaves a little frost on your fingers', 'sparkles like fresh snow', 'cools your hand gently', 'blows a frosty little cloud', 'crunches like fresh ice'],
  Fighting: ['gives you a gentle fist bump', 'flexes proudly', 'bows with respect', 'does a happy flip', 'throws a quick happy combo at the air'],
  Poison: ['is careful not to sting you', 'lets out a happy little puff', 'wobbles happily', 'fizzes happily', 'turns a friendlier color for a moment'],
  Ground: ['rolls in the dust with joy', 'digs a happy little hole', 'shakes off some sand', 'snuggles into the ground like a blanket', 'rumbles contentedly'],
  Flying: ['flaps its wings happily', 'fluffs its feathers with delight', 'hops onto your arm', 'does a happy loop over your head', 'tweets a little melody'],
  Psychic: ['hums happily inside your head', 'floats a little off the ground', 'knew you were going to do that', 'sends you a warm thought', 'nudges your coffee a little with its mind'],
  Bug: ['buzzes happily', 'waves its antennae', 'clicks happily', 'pitter-patters all its legs happily', 'curls up contentedly'],
  Rock: ['rumbles like a rolling pebble', 'goes perfectly still with delight', 'warms up under your hand', 'rolls around for joy', 'lets you blow a little dust off it'],
  Ghost: ['giggles and vanishes for a moment', 'gives you a friendly chill', 'floats around you in circles', 'pulls a funny face', 'whispers something cheerful behind your back'],
  Dragon: ['lets out a proud, happy roar', 'curls its tail around your arm', 'glows faintly with joy', 'breathes out a tiny happy puff', 'poses proudly like a true dragon'],
}

// Each evolution line or mon, and its own lines
const OWN_LINES = [
  [['bulbasaur', 'ivysaur', 'venusaur'], ['pats your hand back with a vine']],
  [['charmander', 'charmeleon', 'charizard'], ['makes its tail flame burn extra bright']],
  [['squirtle', 'wartortle', 'blastoise'], ['hides in its shell and peeks out, smiling']],
  [['pikachu', 'raichu'], ['squeaks "Pika!" and sparks its cheeks']],
  [['clefairy', 'clefable'], ['twirls as if dancing under the moon']],
  [['vulpix', 'ninetales'], ['swishes its tails happily']],
  [['jigglypuff', 'wigglytuff'], ['starts singing a lullaby… oh no']],
  [['meowth', 'persian'], ['purrs and eyes your pockets for coins']],
  [['psyduck'], ['forgets its headache for a moment']],
  [['abra'], ['teleports a step closer']],
  [['kadabra', 'alakazam'], ['bends its spoon in delight']],
  [['machop', 'machoke', 'machamp'], ['counts the pets like reps']],
  [['geodude', 'graveler'], ['gives you a careful rocky hug']],
  [['slowpoke', 'slowbro'], ['notices the pet a few seconds later, and smiles']],
  [['farfetchd'], ['waves its leek proudly']],
  [['gastly'], ['puffs into a happy little cloud']],
  [['haunter'], ['tries to lick you, but goes right through']],
  [['gengar'], ['grins wickedly, but clearly loves it']],
  [['onix'], ['rumbles from head to tail']],
  [['cubone', 'marowak'], ['hugs its bone a little tighter']],
  [['chansey'], ['offers you its egg']],
  [['magikarp'], ['flops happily… and that is all']],
  [['lapras'], ['sings a soft, happy song']],
  [['ditto'], ['takes the shape of your hand for a moment']],
  [['eevee'], ['fluffs up its collar']],
  [['porygon'], ['beeps a happy little tune']],
  [['snorlax'], ['yawns and leans on you with all its weight']],
  [['dratini', 'dragonair', 'dragonite'], ['gives you a big, gentle hug']],
  [['mewtwo'], ["pretends not to care, but leans in"]],
  [['mew'], ['giggles and does a loop in the air']],
  [['caterpie', 'metapod', 'butterfree'], ['spins a tiny cocoon for joy… and comes right back out']],
  [['pidgey', 'pidgeotto', 'pidgeot'], ['ruffles its crest and puffs up proudly']],
  [['rattata', 'raticate'], ['chatters its teeth happily']],
  [['ekans', 'arbok'], ['coils around your wrist like a bracelet']],
  [['sandshrew', 'sandslash'], ['curls into a ball and rolls to your feet']],
  [['nidoran_female', 'nidorina', 'nidoqueen', 'nidoran_male', 'nidorino', 'nidoking'], ['carefully tucks its spikes away so as not to prick you']],
  [['zubat', 'golbat'], ['hangs upside down from your sleeve']],
  [['oddish', 'gloom', 'vileplume'], ['spins its leaves like a pinwheel']],
  [['diglett', 'dugtrio'], ['pops up, blinks, and sinks back down']],
  [['mankey', 'primeape'], ['forgets for a moment that it was angry']],
  [['growlithe', 'arcanine'], ['barks happily and wags its fluffy tail']],
  [['poliwag', 'poliwhirl', 'poliwrath'], ['swirls the spiral on its belly']],
  [['ponyta', 'rapidash'], ['stamps a hoof as its mane burns brighter']],
  [['magnemite', 'magneton'], ['pulls your keys toward it']],
  [['doduo', 'dodrio'], ['asks for pets with every head at once']],
  [['seel', 'dewgong'], ['claps its flippers']],
  [['grimer', 'muk'], ['leaves you a keepsake on your hand… a sticky one']],
  [['shellder', 'cloyster'], ['opens its shell and sticks out its tongue']],
  [['drowzee', 'hypno'], ['swings its pendulum, and your eyelids grow heavy']],
  [['krabby', 'kingler'], ['clicks its claws like castanets']],
  [['voltorb', 'electrode'], ['rolls in circles… let\'s hope it doesn\'t burst with joy']],
  [['exeggcute'], ['giggles with every egg at once']],
  [['hitmonlee'], ['kicks the air with joy']],
  [['hitmonchan'], ['throws a happy jab at the air']],
  [['lickitung'], ['licks you from head to toe']],
  [['koffing', 'weezing'], ['puffs out a happy cloud… better not breathe it in']],
  [['kangaskhan'], ['leans in, and so does the little one in its pouch']],
  [['staryu', 'starmie'], ['makes its core gem shine in every color']],
  [['mrmime'], ['pets you back through an invisible wall']],
  [['scyther'], ['very carefully sets its scythes aside']],
  [['tauros'], ['swishes all three tails']],
  [['gyarados'], ['tries to look fierce, but blushes']],
  [['vaporeon'], ['melts into a little puddle and back']],
  [['jolteon'], ['bristles its crackling fur']],
  [['flareon'], ['fluffs up its warm fur']],
  [['omanyte', 'omastar', 'kabuto', 'kabutops', 'aerodactyl'], ['is as happy as in prehistoric times']],
  [['articuno'], ['spreads its wings, and the air turns frosty']],
  [['zapdos'], ['spreads its wings, and the air starts to crackle']],
  [['moltres'], ['spreads its wings, and the air grows warm']],
]
export const MON_PET_LINES = Object.fromEntries(OWN_LINES.flatMap(([mons, lines]) => mons.map((mon) => [mon, lines])))

export const OWN_WEIGHT = 3
// The line each mon said last, by its kind, in this session
const saidLast = new Map()

// One of the lines at random, not the one this kind said last, kept as said
function pickNew(key, lines, random) {
  const fresh = lines.filter((line) => line !== saidLast.get(key))
  const line = fresh[Math.floor(random() * fresh.length)]
  saidLast.set(key, line)
  return line
}

// The line a mon says as it's petted, awake: its own, its types', or any mon's
export function petLineFor(name, random = Math.random) {
  const key = dexKey(name)
  const own = (MON_PET_LINES[key] ?? []).flatMap((line) => Array(OWN_WEIGHT).fill(line))
  const typed = (MON_TYPES[key] ?? []).flatMap((type) => TYPE_PET_LINES[type] ?? [])
  return pickNew(key, [...own, ...typed, ...PET_LINES], random)
}
// And asleep, one of the sleeping lines
export const sleepPetLine = (name, random = Math.random) => pickNew('asleep:' + dexKey(name), PET_SLEEP_LINES, random)
