// Johto's places, in the order Gold and Silver go, each as routes.js has Kanto's, its mons as
// Gold and Silver have them there or on the routes by its town: mons at any time of day, and day's
// and night's that come only then, by the mod's clock.

export const JOHTO_ROUTES = [
  { name: 'New Bark Town', icon: '🏠', kind: 'grass', at: [104, 64], label: 'below', mons: ['tentacool', 'magikarp'], day: ['pidgey', 'sentret'], night: ['hoothoot', 'rattata'], fishing: true },
  { name: 'Route 29', icon: '🌿', kind: 'grass', at: [94, 60], mons: ['rattata', 'sentret'], day: ['pidgey'], night: ['hoothoot'] },
  { name: 'Cherrygrove City', icon: '🌊', kind: 'water', at: [84, 66], label: 'below', mons: ['tentacool', 'krabby', 'magikarp', 'shellder'], fishing: true },
  { name: 'Route 30', icon: '🌿', kind: 'grass', at: [86, 54], label: 'right', mons: ['rattata', 'caterpie', 'metapod', 'weedle', 'kakuna', 'poliwag'], day: ['pidgey', 'ledyba'], night: ['hoothoot', 'spinarak'] },
  { name: 'Route 31', icon: '🌿', kind: 'grass', at: [80, 44], label: 'right', mons: ['rattata', 'bellsprout', 'caterpie', 'weedle', 'poliwag'], day: ['pidgey', 'ledyba'], night: ['hoothoot', 'spinarak', 'gastly'] },
  { name: 'Violet City', icon: '🏙️', kind: 'grass', at: [70, 44], mons: ['rattata', 'bellsprout', 'mareep', 'ekans', 'nidoran_male', 'nidoran_female', 'growlithe', 'vulpix'], day: ['hoppip', 'pidgey'], night: ['wooper', 'zubat', 'hoothoot'] },
  { name: 'Sprout Tower', icon: '🗼', kind: 'haunted', at: [70, 36], mons: ['rattata', 'bellsprout'], night: ['gastly'], mood: 'night' },
  { name: 'Ruins of Alph', icon: '🗿', kind: 'grass', at: [58, 50], label: 'left', mons: ['natu', 'smeargle', 'rattata', 'wooper', 'unown'] },
  { name: 'Union Cave', icon: '⛰️', kind: 'cave', at: [66, 58], label: 'right', mons: ['zubat', 'geodude', 'onix', 'sandshrew', 'rattata'], night: ['wooper'] },
  { name: 'Azalea Town', icon: '🏘️', kind: 'grass', at: [60, 72], label: 'below', mons: ['rattata', 'spearow', 'ekans', 'geodude', 'aipom'], day: ['hoppip'], night: ['hoothoot', 'zubat'] },
  { name: 'Slowpoke Well', icon: '🐚', kind: 'cave', at: [70, 78], label: 'below', mons: ['zubat', 'slowpoke', 'magikarp'], fishing: true },
  { name: 'Ilex Forest', icon: '🌲', kind: 'forest', at: [48, 74], label: 'below', mons: ['caterpie', 'metapod', 'weedle', 'kakuna', 'paras', 'pineco'], day: ['pidgey'], night: ['oddish', 'hoothoot', 'zubat'], finds: ['Leaf Stone'] },
  { name: 'Goldenrod City', icon: '🏙️', kind: 'grass', at: [40, 62], label: 'left', mons: ['rattata', 'drowzee', 'snubbull', 'jigglypuff', 'yanma'], day: ['pidgey'], night: ['hoothoot'] },
  { name: 'National Park', icon: '🌳', kind: 'grass', at: [44, 48], label: 'left', mons: ['caterpie', 'metapod', 'weedle', 'kakuna', 'sunkern', 'nidoran_male', 'nidoran_female'], day: ['ledyba', 'pidgey'], night: ['spinarak', 'hoothoot'], finds: ['Sun Stone'] },
  { name: 'Ecruteak City', icon: '🏯', kind: 'grass', at: [48, 34], label: 'left', mons: ['growlithe', 'vulpix', 'stantler', 'tauros', 'miltank', 'magnemite', 'farfetchd', 'snubbull', 'meowth'], day: ['ledyba', 'pidgeotto'], night: ['spinarak', 'hoothoot', 'murkrow'] },
  { name: 'Burned Tower', icon: '🔥', kind: 'haunted', at: [40, 24], mons: ['rattata', 'koffing', 'zubat', 'magmar', 'slugma'], mood: 'embers', finds: ['Fire Stone'] },
  { name: 'Bell Tower', icon: '🔔', kind: 'haunted', at: [54, 22], mons: ['rattata', 'gastly', 'misdreavus'], legend: 'hooh', wing: 'rainbowWing' },
  { name: 'Olivine City', icon: '⚓', kind: 'water', at: [22, 40], mons: ['tauros', 'miltank', 'magnemite', 'farfetchd', 'meowth', 'tentacool', 'krabby', 'shellder', 'chinchou', 'corsola'], fishing: true, finds: ['Thunder Stone'] },
  { name: 'Whirl Islands', icon: '🌀', kind: 'cave', at: [16, 62], label: 'below', mons: ['zubat', 'golbat', 'seel', 'krabby', 'horsea', 'shellder', 'staryu', 'tentacool'], fishing: true, legend: 'lugia', wing: 'silverWing', finds: ['Water Stone'] },
  { name: 'Cianwood City', icon: '🏝️', kind: 'water', at: [2, 52], label: 'below', mons: ['tentacool', 'mantine', 'chinchou', 'shellder', 'corsola', 'qwilfish', 'krabby', 'shuckle'], fishing: true },
  { name: 'Mt. Mortar', icon: '⛰️', kind: 'cave', at: [62, 30], label: 'below', mons: ['zubat', 'geodude', 'machop', 'marill', 'rattata', 'goldeen'], night: ['golbat'], finds: ['Moon Stone'] },
  { name: 'Mahogany Town', icon: '🏘️', kind: 'grass', at: [76, 26], label: 'below', mons: ['spearow', 'ekans', 'mankey', 'mareep', 'flaaffy', 'girafarig', 'pidgeotto', 'farfetchd'], night: ['venonat', 'hoothoot', 'zubat'] },
  { name: 'Lake of Rage', icon: '💧', kind: 'water', at: [76, 12], mons: ['magikarp', 'girafarig', 'pidgeotto', 'remoraid'], night: ['venonat', 'hoothoot'], fishing: true },
  { name: 'Ice Path', icon: '🧊', kind: 'cave', at: [90, 22], mons: ['zubat', 'golbat', 'swinub', 'delibird', 'sneasel'], mood: 'snow' },
  { name: 'Blackthorn City', icon: '🐉', kind: 'grass', at: [100, 30], label: 'right', mons: ['geodude', 'gligar', 'teddiursa', 'skarmory', 'phanpy', 'tangela', 'poliwag', 'bellsprout', 'dunsparce'], night: ['houndour', 'sneasel'] },
  { name: "Dragon's Den", icon: '🐲', kind: 'cave', at: [100, 14], mons: ['magikarp', 'horsea', 'seel'], fishing: true },
  // Mt. Silver, last, where Red waits: the journey goes there once you are Johto's Champion, and
  // the tour, its laps, and Fast Travel count the places before it
  { name: 'Mt. Silver', icon: '🏔️', kind: 'cave', at: [110, 22], label: 'below', champion: true, mons: ['golbat', 'graveler', 'onix', 'machoke', 'teddiursa', 'phanpy', 'larvitar'], night: ['sneasel', 'misdreavus'], mood: 'snow' },
]

// The roads between neighboring places of Johto, as the map draws them
export const JOHTO_ROADS = [
  ['New Bark Town', 'Route 29'], ['Route 29', 'Cherrygrove City'], ['Cherrygrove City', 'Route 30'], ['Route 30', 'Route 31'], ['Route 31', 'Violet City'],
  ['Violet City', 'Sprout Tower'], ['Violet City', 'Ruins of Alph'], ['Ruins of Alph', 'Union Cave'], ['Violet City', 'Union Cave'], ['Union Cave', 'Azalea Town'],
  ['Azalea Town', 'Slowpoke Well'], ['Azalea Town', 'Ilex Forest'], ['Ilex Forest', 'Goldenrod City'], ['Goldenrod City', 'National Park'], ['National Park', 'Ecruteak City'],
  ['Ecruteak City', 'Burned Tower'], ['Ecruteak City', 'Bell Tower'], ['Ecruteak City', 'Olivine City'], ['Olivine City', 'Whirl Islands'], ['Whirl Islands', 'Cianwood City'],
  ['Olivine City', 'Cianwood City'], ['Ecruteak City', 'Mt. Mortar'], ['Mt. Mortar', 'Mahogany Town'], ['Mahogany Town', 'Lake of Rage'], ['Mahogany Town', 'Ice Path'],
  ['Ice Path', 'Blackthorn City'], ['Blackthorn City', "Dragon's Den"], ['Blackthorn City', 'Mt. Silver'],
]
