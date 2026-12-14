// The items Polish gives names of its own, keyed by the English name the code has for each: the
// Poké Ball, the Poké Flute, the fossils, the rods, the Safari Pass, the Bicycle, the Legend Radar, and the Ice Cream. Every other item keeps its English
// name, as the games' Polish fans say it. Each name in its nominative, genitive, dative,
// accusative, and instrumental, so a sentence can take it in its case. Imported by i18n.js and
// the lang files, it imports nothing.

const ITEMS_PL = {
  'Poké Ball': ['Pokéball', 'Pokéballa', 'Pokéballowi', 'Pokéball', 'Pokéballem'],
  'Poké Flute': ['Poké flet', 'Poké fletu', 'Poké fletowi', 'Poké flet', 'Poké fletem'],
  'Helix Fossil': ['Skamieniałość Helix', 'Skamieniałości Helix', 'Skamieniałości Helix', 'Skamieniałość Helix', 'Skamieniałością Helix'],
  'Dome Fossil': ['Skamieniałość Dome', 'Skamieniałości Dome', 'Skamieniałości Dome', 'Skamieniałość Dome', 'Skamieniałością Dome'],
  'Old Amber': ['Stary Bursztyn', 'Starego Bursztynu', 'Staremu Bursztynowi', 'Stary Bursztyn', 'Starym Bursztynem'],
  'Old Rod': ['Stara wędka', 'Starej wędki', 'Starej wędce', 'Starą wędkę', 'Starą wędką'],
  'Good Rod': ['Dobra wędka', 'Dobrej wędki', 'Dobrej wędce', 'Dobrą wędkę', 'Dobrą wędką'],
  'Super Rod': ['Super wędka', 'Super wędki', 'Super wędce', 'Super wędkę', 'Super wędką'],
  'Safari Pass': ['Wejściówka Safari', 'Wejściówki Safari', 'Wejściówce Safari', 'Wejściówkę Safari', 'Wejściówką Safari'],
  Bicycle: ['Rower', 'Roweru', 'Rowerowi', 'Rower', 'Rowerem'],
  'Legend Radar': ['Radar legend', 'Radaru legend', 'Radarowi legend', 'Radar legend', 'Radarem legend'],
  'Ice Cream': ['Lód w wafelku', 'Lodu w wafelku', 'Lodowi w wafelku', 'Lód w wafelku', 'Lodem w wafelku'],
}

// An item's Polish name, or its name as it is with none
export const itemPl = (item) => (Object.hasOwn(ITEMS_PL, item) ? ITEMS_PL[item][0] : item)

// The cases a sentence takes an item in: 'of' (genitive, "ze Skamieniałości Helix"), 'to'
// (dative, "dzięki Wejściówce Safari"), 'whom' (accusative, "zdobywasz Super wędkę"), 'with'
// (instrumental, "Super wędką")
const FORMS = { of: 1, to: 2, whom: 3, with: 4 }
const NAMES = Object.values(ITEMS_PL)
const NAMED = new RegExp(NAMES.map(([name]) => name).join('|'), 'g')

// A text in Polish with each item's Polish name in it put in the case asked, the rest as it is
export const itemCase = (text, form) => String(text).replace(NAMED, (name) => NAMES.find(([nominative]) => nominative === name)[FORMS[form]])
