// The calendar's events in Polish, keyed by the English name events.js gives each: its name,
// whether Polish takes it as many (Walentynki, Urodziny: "trwają"), and what its present is
// called. Halloween stays Halloween.

const EVENTS_PL = {
  'New Year': { name: 'Nowy Rok', present: 'Prezent noworoczny' },
  Halloween: { name: 'Halloween', present: 'Prezent na Halloween' },
  Winter: { name: 'Zima', present: 'Prezent zimowy' },
  "Valentine's Day": { name: 'Walentynki', many: true, present: 'Prezent na Walentynki' },
  'Pokémon Day': { name: 'Dzień Pokémon', present: 'Prezent na Dzień Pokémon' },
  'April Fools': { name: 'Prima aprilis', present: 'Prezent na Prima aprilis' },
  'Fat Thursday': { name: 'Tłusty czwartek', present: 'Prezent na Tłusty czwartek' },
  'Dyngus Day': { name: 'Śmigus-dyngus', present: 'Prezent na Śmigus-dyngus' },
  "Children's Day": { name: 'Dzień Dziecka', present: 'Prezent na Dzień Dziecka' },
  "Programmers' Day": { name: 'Dzień Programisty', present: 'Prezent na Dzień Programisty' },
  Birthday: { name: 'Urodziny', many: true, present: 'Prezent urodzinowy' },
}

// Each event's name alone, as t takes it
export const EVENT_NAMES = Object.fromEntries(Object.entries(EVENTS_PL).map(([english, polish]) => [english, polish.name]))

export const eventName = (name) => EVENTS_PL[name]?.name ?? name
export const eventMany = (name) => EVENTS_PL[name]?.many === true
export const eventPresent = (name) => EVENTS_PL[name]?.present ?? 'Prezent: ' + name
