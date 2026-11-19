// The Pokédex by habitat, as FireRed and LeafGreen sort it: the nine places each of the 151
// lives, from PokéAPI's pokemon-habitat, in their order, each mon in one. A habitat whose every
// mon is caught is complete, as play/habitats.js tells it once.

import { isCaught } from './dex.js'

export const HABITATS = [
  {
    key: 'grassland', icon: '🌾', name: 'Grassland',
    mons: [
      'bulbasaur', 'ivysaur', 'venusaur', 'rattata', 'raticate', 'ekans', 'arbok', 'nidoran_female',
      'nidorina', 'nidoqueen', 'nidoran_male', 'nidorino', 'nidoking', 'vulpix', 'ninetales',
      'jigglypuff', 'wigglytuff', 'oddish', 'gloom', 'vileplume', 'growlithe', 'arcanine', 'ponyta',
      'rapidash', 'farfetchd', 'doduo', 'dodrio', 'drowzee', 'hypno', 'lickitung', 'tangela',
      'kangaskhan', 'scyther', 'electabuzz', 'tauros',
    ],
  },
  {
    key: 'forest', icon: '🌲', name: 'Forest',
    mons: [
      'caterpie', 'metapod', 'butterfree', 'weedle', 'kakuna', 'beedrill', 'pidgey', 'pidgeotto',
      'pidgeot', 'pikachu', 'raichu', 'paras', 'parasect', 'venonat', 'venomoth', 'bellsprout',
      'weepinbell', 'victreebel', 'exeggcute', 'exeggutor', 'pinsir',
    ],
  },
  {
    key: 'waters-edge', icon: '🏞', name: 'Waters-edge',
    mons: [
      'squirtle', 'wartortle', 'blastoise', 'psyduck', 'golduck', 'poliwag', 'poliwhirl',
      'poliwrath', 'slowpoke', 'slowbro', 'krabby', 'kingler', 'goldeen', 'seaking', 'magikarp',
      'gyarados', 'dratini', 'dragonair', 'dragonite',
    ],
  },
  {
    key: 'sea', icon: '🌊', name: 'Sea',
    mons: [
      'tentacool', 'tentacruel', 'seel', 'dewgong', 'shellder', 'cloyster', 'horsea', 'seadra',
      'staryu', 'starmie', 'lapras', 'omanyte', 'omastar', 'kabuto', 'kabutops',
    ],
  },
  {
    key: 'cave', icon: '🕳', name: 'Cave',
    mons: [
      'zubat', 'golbat', 'diglett', 'dugtrio', 'gastly', 'haunter', 'gengar', 'onix',
    ],
  },
  {
    key: 'mountain', icon: '⛰', name: 'Mountain',
    mons: [
      'charmander', 'charmeleon', 'charizard', 'clefairy', 'clefable', 'mankey', 'primeape',
      'machop', 'machoke', 'machamp', 'geodude', 'graveler', 'golem', 'cubone', 'marowak', 'magmar',
      'aerodactyl', 'snorlax',
    ],
  },
  {
    key: 'rough-terrain', icon: '🏜', name: 'Rough terrain',
    mons: [
      'spearow', 'fearow', 'sandshrew', 'sandslash', 'magnemite', 'magneton', 'rhyhorn', 'rhydon',
    ],
  },
  {
    key: 'urban', icon: '🏙', name: 'Urban',
    mons: [
      'meowth', 'persian', 'abra', 'kadabra', 'alakazam', 'grimer', 'muk', 'voltorb', 'electrode',
      'hitmonlee', 'hitmonchan', 'koffing', 'weezing', 'chansey', 'mrmime', 'jynx', 'ditto', 'eevee',
      'vaporeon', 'jolteon', 'flareon', 'porygon',
    ],
  },
  {
    key: 'rare', icon: '✨', name: 'Rare',
    mons: [
      'articuno', 'zapdos', 'moltres', 'mewtwo', 'mew',
    ],
  },
]

// The habitats every mon of which the dex has caught
export const habitatsDone = (dex) => HABITATS.filter((habitat) => habitat.mons.every((key) => isCaught(dex?.[key]))).map((habitat) => habitat.key)
// A habitat's mons caught, of them all
export const habitatCaught = (habitat, dex) => habitat.mons.filter((key) => isCaught(dex?.[key])).length
