// What Professor Oak writes of a mon he observed on the Ranch, a line for the Journal: one of its
// kind's own for the favorites, of its first type's, or of any mon, picked by a number given

import { dexKey } from './dex.js'
import { MON_TYPES } from './types.js'

const ANY = [
  '{name} watches me back while I write. Who is studying whom?',
  '{name} sniffs at my notebook, then loses interest.',
  '{name} keeps close to its friends here. A good sign.',
  'On the Ranch {name} plainly feels at home. Worth writing down.',
]
const BY_TYPE = {
  Normal: ['{name} naps the moment the sun comes out.', '{name} yawns after every berry.'],
  Fire: ['Where {name} stands, the grass is a little drier.', '{name} gives the pond a wide berth.'],
  Water: ['{name} keeps an eye on the clouds, hoping for rain.', '{name} drinks from the pond more than it needs to.'],
  Grass: ['{name} turns toward the sun like a sunflower.', '{name} likes the bushes best.'],
  Electric: ['{name} makes my pencil spark as I come near. Fascinating.', '{name} twitches at the slightest sound.'],
  Ice: ['{name} looks for shade even on a cool day.', '{name} breathes little clouds of frost.'],
  Fighting: ['{name} practices its stance every morning.', '{name} bows to its sparring partners.'],
  Poison: ['{name} politely keeps its distance from the berries.', '{name} smells faintly of something sour.'],
  Ground: ['{name} digs a little hole and sits in it.', '{name} tests the ground before every step.'],
  Flying: ['{name} watches the sky more than the ground.'],
  Psychic: ['{name} knows where I will stand before I do.', '{name} can stare at nothing for minutes at a time.'],
  Bug: ['{name} climbs every blade of grass it finds.', '{name} never stops bustling about.'],
  Rock: ['{name} sits so still I took it for a boulder.', '{name} likes to bask on warm stones.'],
  Ghost: ['{name} is here one moment and gone the next. My notes cannot keep up.', '{name} grins at me from the shade.'],
  Dragon: ['{name} carries itself as if the Ranch were its own.', '{name} rests by the water, calm as a lake.'],
}
const BY_KIND = {
  magikarp: ['{name} leaps for no reason at all. Or for one I have not found yet.'],
  slowpoke: ['{name} needs a whole minute to notice me.'],
  slowbro: ['{name} needs a whole minute to notice me.'],
  snorlax: ['{name} has not moved since breakfast.'],
  jigglypuff: ['{name} hums the same tune over and over.'],
  ditto: ['{name} tries to look like me. The hair is close.'],
  eevee: ['{name} looks at the stones in my bag a little too long.'],
}

// The line of a mon's note, by number, its words still to fill with its name
export function oakNoteOf(name, number) {
  const key = dexKey(name)
  const lines = [...(BY_KIND[key] ?? []), ...(BY_TYPE[(MON_TYPES[key] ?? [])[0]] ?? []), ...ANY]
  return lines[number % lines.length]
}
