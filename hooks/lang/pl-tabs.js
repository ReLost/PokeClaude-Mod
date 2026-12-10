// The Polish words of the desktop's tabs: the Pokédex, Box, Bag, Party, Gyms, Journal, Garden, Trainer Card, Friends, the year in review, and the pane's Today strip and meters, as lang/pl.js joins them; see there for the form of an entry.

import { plural } from './plural.js'
import { leaderTitled, whom, withWhom } from './cases.js'
import { typePl } from './types-pl.js'

// A count and its word, for both an English word's one and its many, like "1 turn" and "3 turns"
const counted = (one, few, many) => (v) => v.n + ' ' + plural(v.n, one, few, many)
const TURNS = counted('tura', 'tury', 'tur')
const DAYS = counted('dzień', 'dni', 'dni')
const EVOLUTIONS = counted('ewolucja', 'ewolucje', 'ewolucji')
const BADGES = counted('odznaka', 'odznaki', 'odznak')
const BERRIES_EATEN = counted('zjedzona jagoda', 'zjedzone jagody', 'zjedzonych jagód')
const EGGS = counted('jajko', 'jajka', 'jajek')
const NEW_KINDS = counted('nowy gatunek', 'nowe gatunki', 'nowych gatunków')
const NEW_FRIENDSHIPS = counted('nowa przyjaźń', 'nowe przyjaźnie', 'nowych przyjaźni')
const VISITORS = counted('gość', 'gości', 'gości')
const LEVELS = counted('poziom', 'poziomy', 'poziomów')
const RAINS = counted('deszcz', 'deszcze', 'deszczy')
const BUGS_FIXED = counted('naprawiony Bug', 'naprawione Bugi', 'naprawionych Bugów')
const MONS_OF_DAY = counted('mon dnia', 'mony dnia', 'monów dnia')
const MONS_IN_BOX = (v) => v.n + ' ' + plural(v.n, 'mon', 'mony', 'monów') + ' w Twoim Boxie.'
const FAME = (v) => 'Hall of Fame: ' + v.n + ' ' + plural(v.n, 'raz', 'razy', 'razy') + ', ostatnio ' + v.date + ':'

export const PL_TABS = {
  // The Trainer Card's History, what the archive remembers
  'Work rhythm · {n}': 'Rytm pracy · {n}',
  'Nothing counted yet: a month of work fills this in.': 'Jeszcze nic nie policzone: miesiąc pracy to wypełni.',
  '{turns} turns so far': (v) => v.turns + ' ' + plural(v.turns, 'tura', 'tury', 'tur') + ' jak dotąd',
  'about the same': 'mniej więcej tyle samo',
  '{turns} turns, {change} on {month}': (v) => v.turns + ' ' + plural(v.turns, 'tura', 'tury', 'tur') + ', {change} względem {month}',
  '+{n}%': 'o {n}% więcej',
  '-{n}%': 'o {n}% mniej',
  '{from} to {to}': 'od {from} do {to}',
  'Mostly at work between {from} and {to}': 'Pracujesz głównie między {from} a {to}',
  'Busiest day: {date}, {turns} turns': (v) => 'Najbardziej pracowity dzień: {date}, ' + v.turns + ' ' + plural(v.turns, 'tura', 'tury', 'tur'),
  'Best month: {month}, {turns} turns': (v) => 'Najlepszy miesiąc: {month}, ' + v.turns + ' ' + plural(v.turns, 'tura', 'tury', 'tur'),
  '{n} tool calls': (v) => v.n + ' ' + plural(v.n, 'wywołanie', 'wywołania', 'wywołań') + ' narzędzi',
  '{n}% went through': '{n}% przeszło',
  'Longest without an error: {parts}': 'Najdłużej bez błędu: {parts}',
  '{time} of work': '{time} pracy',
  '{n} calls in a row': (v) => v.n + ' ' + plural(v.n, 'wywołanie', 'wywołania', 'wywołań') + ' z rzędu',
  'Most errors in a row: {n}': 'Najwięcej błędów z rzędu: {n}',
  '{n} you turned down': (v) => v.n + ' ' + plural(v.n, 'odmowa', 'odmowy', 'odmów'),
  // Of turns, a tura, so feminine; and of calls, a wywołanie, so neuter
  '{n} you stopped': (v) => v.n + ' ' + plural(v.n, 'przerwana', 'przerwane', 'przerwanych'),
  '{n} broke off': (v) => v.n + ' ' + plural(v.n, 'zerwana', 'zerwane', 'zerwanych'),
  '{n} cut short': (v) => v.n + ' ' + plural(v.n, 'przerwane', 'przerwane', 'przerwanych'),
  '{n} tokens': '{n} tokenów',
  '{n}% from the cache': '{n}% z cache',
  'Mostly {model}': 'Najczęściej {model}',
  // Wtorek alone takes "we" rather than "w", as Polish does before two consonants
  'Most often on {day}': (v) => 'Najczęściej ' + (v.day === 'wtorki' ? 'we ' : 'w ') + v.day,
  '{time} a day, over {days} days of work': (v) => v.time + ' dziennie, przez ' + v.days + ' ' + plural(v.days, 'dzień', 'dni', 'dni') + ' pracy',
  // The days of the week in the plural, as "w środy" takes them
  Sundays: 'niedziele',
  Mondays: 'poniedziałki',
  Tuesdays: 'wtorki',
  Wednesdays: 'środy',
  Thursdays: 'czwartki',
  Fridays: 'piątki',
  Saturdays: 'soboty',
  'Months counted since {date}': 'Miesiące liczone od {date}',
  '{month} in review: {parts}': 'Podsumowanie miesiąca {month}: {parts}',
  // The card's bonds, and where a kind was first met
  'Bonds · {n}': 'Więzi · {n}',
  '{n} day with you': (v) => v.n + ' dzień z Tobą',
  '{n} days with you': (v) => v.n + ' dni z Tobą',
  'let go {date}': 'wypuszczony {date}',
  'No days counted yet: a mon out while you work builds its days with you.':
    'Jeszcze nic nie policzone: mon wystawiony podczas pracy zbiera dni spędzone z Tobą.',
  'First seen {at}, at {place}': 'Pierwszy raz widziany {at}, w miejscu {place}',
  // The buttons paused while the desktop is busy
  'Buttons paused: the app is busy.': 'Przyciski wstrzymane: aplikacja jest zajęta.',
  'The app is busy, so the buttons are paused. They come back in a moment.': 'Aplikacja jest zajęta, więc przyciski są wstrzymane. Wrócą za chwilę.',
  // The welcome's second intro
  'Or in a slightly different version:': 'Lub trochę w innej wersji:',
  '▶ Another take': '▶ Inna wersja',
  // Professor Oak's news still waiting, the Pokédex's filter, and the way to the next Trainer level
  '✔ Got all': '✔ Wszystko przeczytane',
  '{n} more waiting': (v) => 'czeka jeszcze ' + v.n,
  Missing: 'Brakujące',
  'Every kind is caught!': 'Wszystkie gatunki złapane!',
  'None caught yet.': 'Jeszcze żadnego nie złapano.',
  'Every kind seen is researched!': 'Wszystkie widziane gatunki zbadane!',
  'None researched yet.': 'Jeszcze żadnego nie zbadano.',
  '{left} XP to Lv. {level}: {opens}': '{left} XP do poziomu {level}: {opens}',
  // The Your Trainer tab's new choices, all marked seen at once
  '✨ {n} new to try': (v) => '✨ ' + v.n + ' ' + plural(v.n, 'nowość', 'nowości', 'nowości') + ' do wypróbowania',
  '✔ Mark all as seen': '✔ Oznacz wszystkie jako obejrzane',
  // The streak's line behind the Today strip, and its note on the card
  '{n} days of work in a row. A weekend off never breaks it, and a weekend day worked counts too.': (v) => v.n + ' ' + plural(v.n, 'dzień', 'dni', 'dni') + ' pracy z rzędu. Weekend bez pracy go nie przerywa, a przepracowany też się liczy.',
  'a weekend off never breaks it': 'weekend bez pracy go nie przerywa',
  // The Legend Radar's lines
  '{mon} is near': '{mon} krąży w pobliżu',
  'Something legendary is near': 'Coś legendarnego krąży w pobliżu',
  'or in the rain': 'albo w deszczu',
  'or in the calm after deep focus': 'albo w ciszy po głębokim skupieniu',
  'or in a heat wave': 'albo w upale',
  "or when it's the last one left": 'albo gdy zostanie ostatnim',
  '{place} after the Hall of Fame': '{place} po Hall of Fame',
  '{place} today': '{place} dziś',
  '{place} the next day of work': '{place} w następny dzień pracy',
  '{place} in {n} days of work': (v) => v.place + ' za ' + v.n + ' ' + plural(v.n, 'dzień', 'dni', 'dni') + ' pracy',
  'comes once in a great many answered turns': 'przychodzi raz na bardzo wiele odpowiedzi',
  'Something legendary hides somewhere in Kanto': 'Coś legendarnego kryje się gdzieś w Kanto',
  'Something legendary hides somewhere in Johto': 'Coś legendarnego kryje się gdzieś w Johto',
  'Something legendary sleeps under the Burned Tower': 'Coś legendarnego śpi pod Burned Tower',
  'Something legendary roams Johto': 'Coś legendarnego wędruje po Johto',
  'roams Johto, today at {place}': 'wędruje po Johto, dziś: {place}',
  '{place}, once the {item} is yours': '{place}, gdy zdobędziesz {item}',
  'They say it visits only the most persistent': 'Mówią, że odwiedza tylko najbardziej wytrwałych',
  'It shows itself only to the very best trainers': 'Pokazuje się tylko najlepszym z najlepszych trenerów',
  'caught ✓': 'złapany ✓',
  seen: 'widziany',
  'Legends: {caught} of {total} caught': 'Legendy: złapane {caught} z {total}',
  'Legends:': 'Legendy:',
  '{mon} lives here, caught ✓': 'Mieszka tu {mon}, złapany ✓',
  '{mon} lives here': 'Mieszka tu {mon}',
  'Something legendary lives here': 'Mieszka tu coś legendarnego',
  'A legendary mon lives there': 'Mieszka tam legendarny mon',
  // Words of many tabs
  'Page {n} of {total}': 'Strona {n} z {total}',
  All: 'Wszystkie',
  Show: 'Wystaw',
  'On show': 'Wystawiony',
  Cancel: 'Anuluj',
  '📋 Copy': '📋 Kopiuj',
  Partner: 'Partner',
  // Your room
  'Set up your room': 'Urządź pokój',
  Rug: 'Dywan',
  Console: 'Konsola',
  Posters: 'Plakaty',
  Shelf: 'Półka',
  'No console': 'Bez konsoli',
  'Plain rug': 'Zwykły dywan',
  'The shelf holds {n} plushes.': 'Na półce mieszczą się {n} pluszaki.',
  'The wall holds {n} posters.': 'Na ścianie mieszczą się {n} plakaty.',
  Automatically: 'Automatycznie',
  'What you set stays; left on Automatically, the room puts what you earned: the best rug and console, and the plush of your favorite first.': 'To, co ustawisz, zostaje; przy Automatycznie pokój stawia to, co zdobyte: najlepszy dywan i konsolę, a pluszaka Twojego ulubionego mona na początku.',
  Room: 'Pokój',
  'Your room': 'Twój pokój',
  'Next to earn': 'Do zdobycia',
  '🧸 Decorations · {n} of {total}': '🧸 Ozdoby · {n} z {total}',
  'None yet: they come as you play.': 'Jeszcze żadnych: przychodzą same, gdy grasz.',
  '{name} plush': 'Pluszowy {name}',
  'Catch every one of its family': 'Złap całą jego linię ewolucyjną',
  'League poster': 'Plakat Ligi',
  'Become Champion': { boy: 'Zostań Mistrzem', girl: 'Zostań Mistrzynią' },
  "Work a day at each of Kanto's 25 places": 'Przepracuj dzień w każdym z 25 miejsc Kanto',
  'Poké Ball rug': 'Dywan Pokéball',
  'Great Ball rug': 'Dywan Great Ball',
  'Ultra Ball rug': 'Dywan Ultra Ball',
  'Work {n} days in a row': (v) => 'Pracuj ' + v.n + ' dni z rzędu',
  'Reach Trainer Lv. {n}': 'Osiągnij Lv. {n} trenera',
  'Berry bush': 'Krzak jagód',
  'Open the garden': 'Otwórz ogród',
  'Battle Tower cup': 'Puchar Battle Tower',
  Bedding: 'Pościel',
  '{n} new plushes': (v) => v.n + ' ' + plural(v.n, 'nowy pluszak', 'nowe pluszaki', 'nowych pluszaków'),
  '{n} new posters': (v) => v.n + ' ' + plural(v.n, 'nowy plakat', 'nowe plakaty', 'nowych plakatów'),
  '{n} new rugs': (v) => v.n + ' ' + plural(v.n, 'nowy dywan', 'nowe dywany', 'nowych dywanów'),
  '{n} new consoles': (v) => v.n + ' ' + plural(v.n, 'nowa konsola', 'nowe konsole', 'nowych konsol'),
  '{n} new wallpapers': (v) => v.n + ' ' + plural(v.n, 'nowa tapeta', 'nowe tapety', 'nowych tapet'),
  '{n} new floors': (v) => v.n + ' ' + plural(v.n, 'nowa podłoga', 'nowe podłogi', 'nowych podłóg'),
  '{n} new beddings': (v) => v.n + ' ' + plural(v.n, 'nowa pościel', 'nowe pościele', 'nowych pościeli'),
  'Your bookcase is full: no more books to come.': 'Regał jest już pełny: więcej książek nie przybędzie.',
  'Red bedding': 'Czerwona pościel',
  '{type} bedding': 'Pościel typu {type}',
  'Catch half of all {type} kinds': 'Złap połowę gatunków typu {type}',
  'Half of all {type} kinds caught! I sewed you bedding in their colors.': 'Połowa gatunków typu {type} złapana! Uszyłam Ci pościel w ich barwach.',
  'So much has come to your room! {looks}.': 'Tyle przybyło w Twoim pokoju! {looks}.',
  'Have a look, and set it up as you like.': 'Zajrzyj i urządź go po swojemu.',
  'I baked cookies. Here, for you and {name}!': 'Upiekłam ciasteczka. Proszę, dla Ciebie i dla: {name}!',
  "{name} ate Mom's cookies.": '{name} zjada ciasteczka od Mamy.',
  '🐾 {name}: a pet': '🐾 {name}: pogłaszcz',
  '📺 TV: another channel': '📺 Telewizor: inny kanał',
  '📚 Pokédex bookcase': '📚 Regał Pokédexu',
  '💤 Your party, resting': '💤 Twoja drużyna odpoczywa',
  '{event}': '{event}',
  'The TV is off: the whole house is asleep till morning.': 'Telewizor jest wyłączony: cały dom śpi aż do rana.',
  '📺 TV': '📺 Telewizor',
  'A click on the TV turns to another channel.': 'Kliknięcie w telewizor przełącza na inny kanał.',
  'Your Pokédex: {n} of {total} kinds caught.': 'Twój Pokédex: złapane {n} z {total} gatunków.',
  'A new book every {n} kinds caught: the next at {next}.': 'Nowa książka co {n} złapane gatunki: następna przy {next}.',
  'Resting: {names}.': 'Odpoczywają: {names}.',
  'They come out to work beside yours as Claude starts a subagent.': 'Wychodzą pracować obok Twojego, gdy Claude uruchamia subagenta.',
  'It grows as your garden does: plant a berry there.': 'Rośnie tak jak Twój ogród: posadź w nim jagodę.',
  'A sprout, as in your garden.': 'Sadzonka, jak w Twoim ogrodzie.',
  'A bush, as in your garden.': 'Krzak, jak w Twoim ogrodzie.',
  'In flower, as in your garden.': 'Kwitnie, jak w Twoim ogrodzie.',
  'Ripe berries, as in your garden: pick them there.': 'Dojrzałe jagody, jak w Twoim ogrodzie: zbierz je tam.',
  '🪟 Window: the curtains': '🪟 Okno: zasłony',
  '🚪 Door: do not disturb': '🚪 Drzwi: nie przeszkadzać',
  '🎒 From your journey': '🎒 Z Twojej podróży',
  '🥚 Your Egg': '🥚 Twoje jajko',
  "👋 A friend's partner": '👋 Partner znajomego',
  '🎁 From your friends': '🎁 Od znajomych',
  "A Mystery box a friend sent you. Mom keeps it safe till Trainer Lv. {level}, when your Bag comes to hold what's inside.":
    'Tajemniczy prezent od znajomego. Mama przechowa go do poziomu trenera {level}, kiedy dostaniesz Plecak na to, co jest w środku.',
  "{n} Mystery boxes your friends sent you. Mom keeps them safe till Trainer Lv. {level}, when your Bag comes to hold what's inside.": (v) =>
    v.n + ' ' + plural(v.n, 'tajemniczy prezent', 'tajemnicze prezenty', 'tajemniczych prezentów') + ' od Twoich znajomych. Mama przechowa je do poziomu trenera ' + v.level + ', kiedy dostaniesz Plecak na to, co jest w środku.',
  'Do not disturb: Mom and visitors stay away, and your mon stays on the rug. A click takes the sign down.': 'Nie przeszkadzać: Mama i goście nie zaglądają, a Twój mon zostaje na dywanie. Kliknięcie zdejmuje tabliczkę.',
  'A click hangs a sign: do not disturb. Mom and visitors stay away, and your mon stays on the rug.': 'Kliknięcie wiesza tabliczkę „Nie przeszkadzać”: Mama i goście nie zaglądają, a Twój mon zostaje na dywanie.',
  '{n}% of the way to hatching.': '{n}% drogi do wyklucia.',
  'Ready to hatch!': 'Gotowe do wyklucia!',
  "{friend}'s {mon} came to say hi!": '{mon} od {friend} wpadł się przywitać!',
  'The curtains are drawn. A click opens them.': 'Zasłony są zaciągnięte. Kliknięcie je odsłania.',
  'A click draws the curtains.': 'Kliknięcie zaciąga zasłony.',
  'Open your room first.': 'Najpierw otwórz swój pokój.',
  'Photo of your room': 'Zdjęcie Twojego pokoju',
  Walls: 'Ściany',
  'Your room and its decorations': 'Twój pokój i jego ozdoby',
  '👆 Click what is in your room for a closer look.': '👆 Kliknij, co jest w pokoju, by przyjrzeć się bliżej.',
  '🏠 See your room': '🏠 Zobacz pokój',
  '👩 Mom: {says}': '👩 Mama: {says}',
  'Pick it in Set up your room.': 'Wybierz to w „Urządź pokój”.',
  "You said Mt. Moon's cave glitters like a night full of stars, so I found starry wallpaper for your room!": 'Mówisz, że jaskinia Mt. Moon mieni się jak noc pełna gwiazd? Znalazłam dla Ciebie tapetę w gwiazdki!',
  "A Karate Master on Route 5 told you of the Saffron Dojo's tatami? I got some for your floor!": 'Mistrz Karate z Route 5 opowiedział Ci o tatami w Dojo w Saffron? Kupiłam trochę na Twoją podłogę!',
  "The S.S. Anne's cabins are papered in stripes, you said? I found the same wallpaper for you!": 'Kajuty S.S. Anne mają tapety w paski, mówisz? Znalazłam dla Ciebie taką samą!',
  'You liked the checkered floor of the Pokémon Center by Rock Tunnel? I got the same tiles for you!': 'Spodobała Ci się podłoga w kratkę w Centrum Pokémon przy Rock Tunnel? Mam dla Ciebie takie same kafelki!',
  "I saw Poké Ball wallpaper at Celadon's Department Store and thought of you right away!": 'Zobaczyłam tapetę w Pokéballe w domu towarowym w Celadon i od razu pomyślałam o Tobie!',
  'You caught the whole {name} family! I sewed you a {name} plush for your room.': 'Masz już całą rodzinę {name}! Uszyłam Ci do pokoju pluszowego {name}.',
  "Champion of the League! I framed a League poster for your wall. I'm so proud of you!": {
    boy: 'Mistrz Ligi! Oprawiłam Ci plakat Ligi na ścianę. Jestem z Ciebie taka dumna!',
    girl: 'Mistrzyni Ligi! Oprawiłam Ci plakat Ligi na ścianę. Jestem z Ciebie taka dumna!',
  },
  "You've worked a day at every place of Kanto! I hung a map of it in your room.": 'Dzień pracy w każdym miejscu Kanto! Powiesiłam Ci w pokoju jego mapę.',
  '{n} days of work in a row! I found you a {rug}, nice and soft.': (v) => v.n + ' dni pracy z rzędu! Znalazłam Ci coś miękkiego i puszystego: ' + v.rug + '.',
  "Trainer Lv. {n}! I got you a {console}, it's by the TV. Not all night, all right?": 'Lv. {n} trenera! Kupiłam Ci konsolę {console}, stoi przy telewizorze. Tylko nie całą noc, dobrze?',
  "Your garden's open! I potted a little berry bush for your room.": 'Twój ogród już otwarty! Posadziłam w doniczce mały krzak jagód do Twojego pokoju.',
  '{n} wins in a row at the Battle Tower! I put a cup for it on your shelf.': '{n} wygranych z rzędu w Battle Tower! Postawiłam Ci za to puchar na półce.',
  "You've told me so much about your journey that your room has new looks: {looks}.": 'Tyle mi opowiadasz o swojej podróży, że Twój pokój dostał nowe wzory: {looks}.',
  "You've told me so much about your journey that your room has a new look: {looks}.": 'Tyle mi opowiadasz o swojej podróży, że Twój pokój dostał nowy wzór: {looks}.',
  'Pick them in Set up your room!': 'Wybierz je w „Urządź pokój”!',
  'Pick it in Set up your room!': 'Wybierz go w „Urządź pokój”!',
  'Your room in Pallet Town: the decorations you earned and those nearest, what is on TV, and your week. Mom tells you as something new comes to it.': 'Twój pokój w Pallet Town: zdobyte ozdoby i te najbliższe, program w telewizji i Twój tydzień. Mama da znać, gdy przybędzie coś nowego.',
  '👕 Wardrobe: change your look': '👕 Szafa: zmień wygląd',
  '🪪 You: your Trainer Card': '🪪 Ty: Twoja Karta Trenera',
  '📞 Mom: give her a call': '📞 Mama: zadzwoń do niej',
  '🏅 Badges': '🏅 Odznaki',
  '🏆 Hall of Fame': '🏆 Hall of Fame',
  '🗼 Battle Tower cup': '🗼 Puchar Battle Tower',
  '🦴 Fossils': '🦴 Skamieniałości',
  '💎 Legends': '💎 Legendy',
  '🧸 Plushes': '🧸 Pluszaki',
  '🖼️ Posters': '🖼️ Plakaty',
  '🟠 Rug': '🟠 Dywan',
  '🎮 Console': '🎮 Konsola',
  '🌿 Berry bush': '🌿 Krzak jagód',
  '🖥️ Your week': '🖥️ Twój tydzień',
  '🛏️ Bed': '🛏️ Łóżko',
  'Leader {leader}': (v) => leaderTitled(v.leader),
  'Days of work in a row: {run} now, {best} at best': 'Dni pracy z rzędu: teraz {run}, najwięcej {best}',
  'Your Trainer level: {n}': 'Twój poziom trenera: {n}',
  "It's day.": 'Jest dzień.',
  "It's dawn.": 'Świta.',
  "It's dusk.": 'Zmierzcha.',
  "It's night.": 'Jest noc.',
  'Rain: several tool calls failed close together.': 'Pada: w krótkim czasie nie powiodło się kilka wywołań narzędzi.',
  'A heat wave: test run after test run passed.': 'Upał: testy przechodzą raz za razem.',
  'From {from}:00 till {to}:00 you sleep here, {name} beside you.': 'Od {from}:00 do {to}:00 śpisz tutaj, a obok Ciebie śpi {name}.',
  Floor: 'Podłoga',
  'Sky blue': 'Błękit',
  Lilac: 'Lila',
  Cream: 'Krem',
  'Light planks': 'Jasne deski',
  'Dark planks': 'Ciemne deski',
  'Sand carpet': 'Piaskowa wykładzina',
  'Blue carpet': 'Niebieska wykładzina',
  'Pink carpet': 'Różowa wykładzina',
  'Starry wallpaper': 'Tapeta w gwiazdki',
  Tatami: 'Tatami',
  'Striped wallpaper': 'Tapeta w paski',
  'Checkered tiles': 'Kafelki w kratkę',
  'Poké Ball wallpaper': 'Tapeta w Pokéballe',
  'Work a day at {place}': 'Przepracuj dzień w miejscu {place}',
  "Dinner's ready, sweetie!": 'Kolacja gotowa, kochanie!',
  'Did you remember to feed {name}?': '{name} czeka na swoją porcję, pamiętasz?',
  "Don't stay up too late, all right?": 'Tylko nie siedź do późna, dobrze?',
  'I washed your cap. And your socks.': 'Uprałam Ci czapkę. I skarpetki.',
  'Professor Oak called. Or was it the wrong number again?': 'Dzwonił Profesor Oak. A może znowu ktoś pomylił numer?',
  'Your room looks lovely today!': 'Ale ładnie dziś u Ciebie w pokoju!',
  'Take a jacket if you go out!': 'Weź kurtkę, jak będziesz wychodzić!',
  "On today's Pokémon Show: {name} learns to bake a cake.": 'Dziś w „Pokémon Show”: {name} uczy się piec ciasto.',
  'On the Pokémon Show: a documentary on Snorlax, six hours of it asleep.': 'W „Pokémon Show”: dokument o Snorlaksie, sześć godzin snu.',
  'Today on TV: Magikarp Splash, the championship. Nothing happens, beautifully.': 'Dziś w telewizji: mistrzostwa w Splashu Magikarpa. Nic się nie dzieje, i to pięknie.',
  'On the Pokémon Show: how {name} keeps fit, with tips for trainers.': 'W „Pokémon Show”: jak {name} dba o formę, z poradami dla trenerów.',
  "Tonight's film: Mewtwo Strikes Back, again.": 'Dziś wieczorem film: „Mewtwo Strikes Back”. Znowu.',
  'On the news: a Psyduck has a headache. Experts are puzzled.': 'W wiadomościach: Psyducka boli głowa. Eksperci bezradni.',
  'On the Pokémon Show: Clefairy dancing under the full moon.': 'W „Pokémon Show”: Clefairy tańczące przy pełni księżyca.',
  "Today on TV: Professor Oak's radio hour, now with pictures.": 'Dziś w telewizji: audycja Profesora Oaka, tym razem z obrazem.',
  'Your room in Pallet Town: you and your mon at home, Mom now and then, your trophies, and decorations that come as you play. Set it up as you like below.': 'Twój pokój w Pallet Town: Ty i Twój mon w domu, czasem Mama, Twoje trofea i ozdoby, które przychodzą same, gdy grasz. Niżej urządź go po swojemu.',
  'Your room in Pallet Town: the decorations you earned and those nearest, what is on TV, and your week. On the desktop it also opens the Your room tab': 'Twój pokój w Pallet Town: zdobyte ozdoby, te najbliżej zdobycia, to, co leci w telewizji, i Twój tydzień. Na desktopie otwiera też zakładkę Twój pokój',
  '🏆 Champion · the Plateau waits for another run': { boy: '🏆 Mistrz · Plateau czeka na kolejne podejście', girl: '🏆 Mistrzyni · Plateau czeka na kolejne podejście' },
  '✋ Stop': '✋ Przerwij',
  '🏥 Center': '🏥 Centrum',
  Records: 'Rekordy',
  Badges: 'Odznaki',
  Favorite: 'Ulubiony',
  New: 'Nowy',
  Next: 'Co dalej',
  Today: 'Dziś',
  Yesterday: 'Wczoraj',

  // The Gyms tab
  '🏟  Gym {n} of {total} · {leader}': '🏟  Sala {n} z {total} · {leader}',
  '🏆  Indigo Plateau · {n} of {total} · {leader}': '🏆  Indigo Plateau · {n} z {total} · {leader}',
  '🏟 Challenge {leader}': (v) => '🏟 Wyzwij ' + whom(v.leader),
  '🏆 Face {leader}': (v) => '🏆 Zmierz się z ' + withWhom(v.leader),
  'Leader {leader}, the {badge} Badge': (v) => leaderTitled(v.leader) + ', odznaka ' + v.badge,
  'A gym still to beat': 'Sala jeszcze do pokonania',
  'Your team': 'Twoja drużyna',
  '{mon} Lv. {level} · fully evolved': '{mon} Lv. {level} · w pełni wyewoluowany',
  '{mon} Lv. {level} · can still evolve': '{mon} Lv. {level} · może jeszcze ewoluować',
  'A mon not seen yet': 'Mon jeszcze niewidziany',
  'Their team': 'Drużyna przeciwnika',
  'Your best picks': 'Twoje najlepsze wybory',
  'A click puts one on show:': 'Kliknij, by wystawić go na pokaz:',
  beaten: 'pokonano',
  'A trainer still to meet': 'Trener jeszcze do spotkania',
  'Hall of Fame: {n} time, the latest on {date}:': FAME,
  'Hall of Fame: {n} times, the latest on {date}:': FAME,
  ' · CHAMPION': { boy: ' · MISTRZ', girl: ' · MISTRZYNI' },
  'The Elite Four, then the Champion, one after another. Your mons keep their HP between battles, and a loss starts the run again.':
    'Elitarna Czwórka, a potem Mistrz, jeden po drugim. Twoje mony zachowują HP między walkami, a porażka zaczyna podejście od nowa.',
  'The Elite Four and the Champion wait for a trainer with all eight badges and a mon at Lv. {level}.':
    'Elitarna Czwórka i Mistrz czekają na trenera ze wszystkimi ośmioma odznakami i monem na Lv. {level}.',
  'Gyms · Badges {n} / {total}': 'Sale · Odznaki {n} / {total}',
  "Your mon on show fights the leader's mons one by one with your work, and types matter: show one with the edge.":
    'Twój wystawiony mon walczy z monami Lidera po kolei, gdy pracujesz, a typy mają znaczenie: wystaw takiego, który ma przewagę.',

  // The Pokédex tab, its map, and Fast Travel
  'By type: {caught} of {total} complete': 'Według typu: ukończone {caught} z {total}',
  'A click on a place shows its card here, ringed in white on the map.': 'Kliknij miejsce, by zobaczyć tu jego kartę; na mapie dostanie białą obwódkę.',
  'On a trip to {trip} today: its wild Pokémon and fishing, and the story and the errands waiting there. The journey waits at {journey}.':
    'Dzisiejsza wycieczka: {trip}, z tamtejszymi dzikimi Pokémonami i wędkowaniem, fabułą i zleceniami. Podróż czeka na Ciebie tu: {journey}.',
  'On a trip to {trip} today: its wild Pokémon and fishing, and the story and the errands waiting there.':
    'Dzisiejsza wycieczka: {trip}, z tamtejszymi dzikimi Pokémonami i wędkowaniem, fabułą i zleceniami.',
  '↩ Back to the journey': '↩ Wróć do podróży',
  "Once a day, travel to a place you've worked a day at; the others are pale on the map. Its wild Pokémon, fishing, story, and errands are yours till the day ends.": { boy: 'Raz dziennie możesz pojechać do miejsca, w którym przepracowałeś już dzień; pozostałe są blade na mapie. Jego dzikie Pokémony, wędkowanie, fabuła i zlecenia są Twoje do końca dnia.', girl: 'Raz dziennie możesz pojechać do miejsca, w którym przepracowałaś już dzień; pozostałe są blade na mapie. Jego dzikie Pokémony, wędkowanie, fabuła i zlecenia są Twoje do końca dnia.' },
  '✈ Travel to {place}': '✈ Wycieczka: {place}',
  'The Pokédex grid shows on the desktop. /pokemon dex lists it here.': 'Siatka Pokédexu jest na desktopie. /pokemon dex wypisuje go tutaj.',
  'Click a mon to see its entry.': 'Kliknij mona, by zobaczyć jego wpis.',
  '🗺 Map & Fast Travel': '🗺 Mapa i Szybka Podróż',
  '✈ FAST TRAVEL': '✈ SZYBKA PODRÓŻ',
  'Seen {seen}, caught {caught} of {total}.': 'Widziane {seen}, złapane {caught} z {total}.',
  ' ✨ Shiny Charm: shinies come three times as often.': ' ✨ Shiny Charm: shiny pojawiają się trzy razy częściej.',
  '{n} seen but not caught yet. Click one to see how to get it.': 'Widziane, ale jeszcze nie złapane: {n}. Kliknij jednego, by zobaczyć, jak go zdobyć.',
  'Type: {types}': 'Typ: {types}',
  'Types: {types}': 'Typy: {types}',
  'Found in the wild, rarely': 'Spotykany na wolności, rzadko',
  'Found in the wild': 'Spotykany na wolności',
  'Found in the wild in Johto, rarely': 'Spotykany na wolności w Johto, rzadko',
  'Found in the wild in Johto': 'Spotykany na wolności w Johto',
  'A gift from Professor Elm, one of his three': 'Prezent od Profesora Elma, jeden z jego trzech',
  '{found}, once you have caught {mon}': '{found}, gdy złapiesz {mon}',
  'Evolve {mon} into {how}': 'Ewoluuj {mon} w {how}',
  'Its baby {baby} hatches from Eggs': 'Jego maluch {baby} wykluwa się z jajek',
  '{name} colors:': 'Kolory {name}:',
  '{evolve}, or {given}': '{evolve} albo {given}',
  'Found at: {places}': 'Spotykany w: {places}',
  'Family: {family}': 'Rodzina: {family}',
  'Catch it to read its Pokédex entry.': 'Złap go, by przeczytać jego wpis w Pokédexie.',

  // The Garden tab
  'Auto garden plants the empty plots and picks the ripe berries for you. Auto garden in Settings turns it off.':
    'Automatyczny ogród sadzi na pustych grządkach i zbiera dojrzałe jagody za Ciebie. Wyłączysz go opcją Automatyczny ogród w Ustawieniach.',
  'Plant:': 'Posadź:',
  '🧺 Pick the ripe berries': '🧺 Zbierz dojrzałe jagody',
  'Each tool call that works waters every plot. Ripe berries go to the bag, and the next feed uses one: it fills twice as much.':
    'Każde udane wywołanie narzędzia podlewa wszystkie grządki. Dojrzałe jagody trafiają do Plecaka, a następne karmienie zużywa jedną: syci dwa razy bardziej.',

  // Tabs that show on the desktop alone
  'Your trainer is made on the desktop.': 'Trenera tworzysz na desktopie.',
  'The Friends tab shows on the desktop. /pokemon friend and /pokemon gift do the same.': 'Zakładka Znajomi jest na desktopie. /pokemon friend i /pokemon gift robią to samo.',
  'The Trainer Card shows on the desktop. /pokemon card saves it as a page.': 'Karta Trenera jest na desktopie. /pokemon card zapisuje ją jako stronę.',
  'Ranch': 'Ranczo',
  // Mom's card binder
  "📒 Mom's card binder": '📒 Segregator od Mamy',
  "Mom's card binder": 'Segregator od Mamy',
  "Abra's line, a pocket for each:": 'Rodzina Abry, po kieszonce dla każdego:',
  'Abra: an empty pocket': 'Abra: pusta kieszonka',
  'Kadabra: the card Mom found': 'Kadabra: karta, którą znalazła Mama',
  'Kadabra: an empty pocket, its card withdrawn long ago': 'Kadabra: pusta kieszonka, jej kartę dawno wycofano',
  'Alakazam: an empty pocket': 'Alakazam: pusta kieszonka',
  "📒 Mom sent you a card binder! It stands in your bookcase, a page for Abra's line.": '📒 Mama przysłała Ci segregator na karty! Stoi w Twojej biblioteczce, ze stroną dla rodziny Abry.',
  'Mom sent a card binder for your bookcase': 'Mama przysłała segregator na karty do Twojej biblioteczki',
  "📦 Mom sent a parcel: Kadabra's card! She found it after all these years.": '📦 Mama przysłała paczkę: kartę Kadabry! Znalazła ją po tylu latach.',
  "Kadabra's card came from Mom, after all these years": 'Karta Kadabry przyszła od Mamy, po tylu latach',
  // Mom's sandwich on a late night, and Professor Oak at dawn
  "🥪 Mom's sandwich": '🥪 Kanapka od Mamy',
  'Mom left a sandwich and a note on your desk.': 'Mama zostawiła Ci na biurku kanapkę i liścik.',
  "Mom's sandwich from the night: eaten, and {name} had a bite.": 'Nocna kanapka od Mamy zjedzona, a {name} dostaje kęs.',
  "On your desk, Mom's sandwich and her note:": 'Na Twoim biurku kanapka od Mamy i jej liścik:',
  "“Don't stay up too late. There's milk in the fridge. Love, Mom”": '„Nie siedź za długo. W lodówce jest mleko. Całuję, Mama”',
  'Worked through the night, and Professor Oak noticed at dawn': 'Praca przez całą noc, a o świcie zauważył to Profesor Oak',
  'Once meant to evolve into Gorochu, cut from the games': 'Miał ewoluować w Gorochu, wyciętego z gier',
  'Once taken for a blue Pikachu, called Pikablu': 'Kiedyś brany za niebieskiego Pikachu, zwanego Pikablu',
  'Its 1997 TV episode was never shown again': 'Jego odcinka z 1997 roku już nigdy nie pokazano',
  'This episode will not air. Porygon is fast asleep instead.': 'Ten odcinek nie zostanie wyemitowany. Zamiast niego Porygon smacznie śpi.',
  'Watching TV at night? Keep the lights on, and sit far from the screen.': 'Oglądasz telewizję w nocy? Zapal światło i usiądź daleko od ekranu.',
  'Photo of the truck at Vermilion Harbor': 'Zdjęcie ciężarówki z Vermilion Harbor',
  'Look under the truck at Vermilion Harbor': 'Zajrzyj pod ciężarówkę w Vermilion Harbor',
  'A photo of an old truck? With a pink glimmer under it... I framed it for your wall anyway!': 'Zdjęcie starej ciężarówki? Z różowym błyskiem pod spodem… I tak oprawiłam je w ramkę na Twoją ścianę!',
  "Lenny's rumours: what Lenny the legend fan heard about Pokémon. Look into each one, and he stamps it TRUE, MYTH, or UNSETTLED, with Professor Oak's note on what really happened.": 'Plotki Lenny’ego: co Lenny, fan legend, słyszał o Pokémonach. Sprawdź każdą, a Lenny ją ostempluje: PRAWDA, MIT albo NIEROZSTRZYGNIĘTE, z notką Profesora Oaka o tym, jak było naprawdę.',
  '🏡 Ranch': '🏡 Ranczo',
  '🌷 a flower bed and 5 mons out at once': '🌷 rabata kwiatowa i 5 monów naraz',
  '🪑 a bench and 2 finds a day': '🪑 ławka i 2 znaleziska dziennie',
  '🪑 a bench': '🪑 ławka',
  '🫐 a berry bush, with a berry every minute, and a bigger barn': '🫐 krzak jagód z jagodą co minutę i większa stodoła',
  '🏡 a mon of your choosing kept on the Ranch for good, from its card in the Box, and 🔥 a campfire by the barn, where fire mons warm the night': '🏡 wybrany przez Ciebie mon może zostać na Ranczu na stałe (przycisk na jego karcie w Boxie), a do tego 🔥 ognisko przy stodole, przy którym ogniste mony ogrzewają noc',
  '🪣 a well and 6 mons out at once': '🪣 studnia i 6 monów naraz',
  '🐝 a beehive, a silo by the barn, and 3 finds a day, turning up more often': '🐝 ul, silos przy stodole i 3 znaleziska dziennie, trafiające się częściej',
  '🐝 a beehive and a silo by the barn': '🐝 ul i silos przy stodole',
  '🫐 a bigger berry bush: a berry brings twice the friendship, a favorite one four times': '🫐 większy krzak jagód: jagoda daje dwa razy więcej przyjaźni, a ulubiona cztery razy więcej',
  '🎃 evolution stones in the grass, a scarecrow, and 7 mons out at once': '🎃 kamienie ewolucji w trawie, strach na wróble i 7 monów naraz',
  '🎃 a scarecrow and 7 mons out at once': '🎃 strach na wróble i 7 monów naraz',
  '🌬 a windmill, a weathervane on the barn, 8 mons out at once, and 4 finds a day': '🌬 wiatrak, wiatrowskaz na stodole, 8 monów naraz i 4 znaleziska dziennie',
  '🌬 a windmill, a weathervane on the barn, and 8 mons out at once': '🌬 wiatrak, wiatrowskaz na stodole i 8 monów naraz',
  '🧺 Extras': '🧺 Dodatki',
  'Show or put away what the Ranch earned, and set its biomes': 'Pokaż albo schowaj to, co zdobyło Ranczo, i ustaw jego biomy',
  '🌷 Flower bed': '🌷 Rabata kwiatowa',
  '🪑 Bench': '🪑 Ławka',
  '🫐 Berry bush': '🫐 Krzak jagód',
  '🪣 Well': '🪣 Studnia',
  '🔥 Campfire': '🔥 Ognisko',
  '🐝 Beehive': '🐝 Ul',
  '🎃 Scarecrow': '🎃 Strach na wróble',
  '🌬 Windmill': '🌬 Wiatrak',
  '🏅 Badge cases on the barn': '🏅 Gabloty z odznakami na stodole',
  '🗿 Hall of Fame statues': '🗿 Posągi Hall of Fame',
  "Nothing earned for the meadow yet: the Ranch's levels bring things for it.": 'Ranczo nie zdobyło jeszcze nic na łąkę: przynoszą to kolejne poziomy.',
  '🏅 Badges: {n} / {all}': '🏅 Odznaki: {n} / {all}',
  '🗿 Hall of Fame': '🗿 Hall of Fame',
  'No room for it on this Ranch': 'Brak miejsca na tym Ranczu',
  'On': 'Wł.',
  'Start size': 'Startowy',
  '🧺 Close the Extras': '🧺 Zamknij Dodatki',
  "🌿 Tends the berries: they come sooner": "🌿 Dba o jagody: pojawiają się szybciej",
  "💧 Waters the meadow: a berry brings a friendship point more": "💧 Podlewa łąkę: każda jagoda daje punkt przyjaźni więcej",
  "⚡ Powers the barn: a point more every other minute": "⚡ Zasila stodołę: co drugą minutę punkt więcej",
  "💪 Moves the rocks: finds turn up more often": "💪 Przenosi kamienie: znaleziska trafiają się częściej",
  "🔥 Warms the night: the sleepers grow fonder of you too": "🔥 Ogrzewa noc: śpiące mony też się do Ciebie przywiązują",
  "{a} and {b} became friends on the Ranch.": "{a} i {b} to teraz przyjaciele na Ranczu.",
  "A wild {name} dropped by the Ranch: {zone}.": "Na Ranczo zajrzał dziki {name}: {zone}.",
  "🤝 Friends with {names}": "🤝 Przyjaźni się z: {names}",
  "{name}, wild": "{name}, dziki",
  "Just dropping by": "Wpadł tylko na chwilę",
  '🌷 Decorations': '🌷 Dekoracje',
  '🗺️ Biomes': '🗺️ Biomy',
  "What the Ranch earned shows by itself: turn each on or off here, the meadow below as it changes.": 'To, co zdobyło Ranczo, pojawia się samo: włączaj i wyłączaj je tutaj, a łąka poniżej od razu pokaże zmianę.',
  "New biomes get a place at the Ranch's Lv. 3, 5, 7, and 9, off at first; they grow with your Pokédex, or by hand.": 'Nowe biomy dostają miejsce na Lv. 3, 5, 7 i 9 Rancza, na start wyłączone; rosną razem z Twoim Pokédexem albo ręcznie.',
  'Biome sizes': 'Wielkość biomów',
  'By the Pokédex': 'Według Pokédexu',
  'By hand': 'Ręcznie',
  'Points to share: {n} of {pool}': 'Punkty do rozdzielenia: {n} z {pool}',
  'No room to grow': 'Bez miejsca, by urosnąć',
  'Your Pokédex earned the Ranch a biome point: share it out in 🧺 Extras.': 'Twój Pokédex zdobył dla Rancza punkt biomu: rozdziel go w 🧺 Dodatkach.',
  'Next level': 'Następny poziom',
  'Points': 'Punkty',
  'Next out of the barn': 'Następny ze stodoły',
  'On the band': 'Na pasku',
  'Night': 'Noc',
  'They sleep by the barn till 6:00.': 'Śpią przy stodole do 6:00.',
  'What the levels hold': 'Co kryją poziomy',
  'A minute by day with this tab open': 'Minuta za dnia z otwartą zakładką',
  '{n} pts, a quarter as fast on the band': '{n} pkt, na pasku cztery razy wolniej',
  'A berry eaten': 'Zjedzona jagoda',
  'A mon petted now and then': 'Pogłaskany mon, raz na jakiś czas',
  'A find': 'Znalezisko',
  'An Egg': 'Jajko',
  'Each kind new to the Ranch': 'Każdy nowy gatunek na Ranczu',
  '{n} pts': '{n} pkt',
  '{n} pt': '{n} pkt',
  '{n} pt, a quarter as fast on the band': '{n} pkt, na pasku cztery razy wolniej',
  '{words}, and a place for a new biome': '{words}; do tego miejsce na nowy biom',
  '🌷 Something colorful takes root, and one more comes out to play': '🌷 Coś kolorowego zapuści korzenie, a na łąkę wyjdzie ktoś jeszcze',
  '🪑 Somewhere to sit and watch, and the land stirs': '🪑 Miejsce, by przysiąść i popatrzeć, a ziemia się poruszy',
  '🪑 Somewhere to sit and watch, the grass gives up a little more, and the land stirs': '🪑 Miejsce, by przysiąść i popatrzeć, trawa odda trochę więcej, a ziemia się poruszy',
  '🫐 Something sweet to snack on, and the barn stretches': '🫐 Coś słodkiego na przekąskę, a stodoła trochę urośnie',
  '🏡 One of them may stay for good, something glows warm at night, and the land stirs': '🏡 Ktoś będzie mógł zostać na dobre, nocą coś ciepło zalśni, a ziemia się poruszy',
  '🪣 Water from deep down, and another friend comes out': '🪣 Woda z głębi ziemi i kolejny przyjaciel na łące',
  '🐝 A busy buzzing, a tower by the barn, and the land stirs': '🐝 Pracowite brzęczenie, wieża przy stodole, a ziemia się poruszy',
  '🐝 A busy buzzing, a tower by the barn, a more generous grass, and the land stirs': '🐝 Pracowite brzęczenie, wieża przy stodole, hojniejsza trawa, a ziemia się poruszy',
  '🫐 The sweet thing grows sweeter': '🫐 To, co słodkie, stanie się słodsze',
  '🎃 Someone keeps watch over the field, one more comes out, and the land stirs': '🎃 Ktoś stanie na straży pola, wyjdzie jeszcze jeden mon, a ziemia się poruszy',
  '🔒 Comes at Ranch Lv. {level}': '🔒 Pojawi się na Lv. {level} Rancza',
  'A new biome can come to the Ranch: {biome}. It starts off; turn it on in 🧺 Extras.': 'Na Ranczu może pojawić się nowy biom: {biome}. Na start jest wyłączony; włącz go w 🧺 Dodatkach.',
  'Winners': 'Zwycięzcy',
  'Whole team': 'Cała drużyna',
  'The whole team stands from your next Hall of Fame on; till then, the mons that won its battles.': 'Cała drużyna stanie od Twojego następnego wpisu do Hall of Fame; do tego czasu stoją mony, które wygrały walki.',
  'Grown size': 'Pełny',
  '🌲 Forest': '🌲 Las',
  '🪨 Rocks': '🪨 Skały',
  '💧 Pond': '💧 Staw',
  '❄️ Snow': '❄️ Śnieg',
  '🌋 Volcano': '🌋 Wulkan',
  '🌊 Beach': '🌊 Plaża',
  '🏙️ City': '🏙️ Miasto',
  '{points}/{goal} pts': '{points}/{goal} pkt',
  'Lv. {level}': 'Lv. {level}',
  'Lv. {level}, the highest': 'Lv. {level}, najwyższy',
  'At Lv. {level}: {brings}.': 'Na Lv. {level}: {brings}.',
  '🏡 Keep on the Ranch': '🏡 Zatrzymaj na Ranczu',
  '🏡 Back to taking turns': '🏡 Znów wychodzi na zmianę',
  'The Ranch': 'Ranczo',
  'A click brings one back as it was.': 'Kliknięcie przywraca go takim, jaki był.',
  '📜 Show every update': '📜 Pokaż wszystkie aktualizacje',
  'Older updates: /pokemon news all lists every one.': 'Starsze aktualizacje: /pokemon news all wypisuje wszystkie.',
  '🔒 Ranch · {n}/{goal} species': '🔒 Ranczo · {n}/{goal} gatunków',
  '🔒 The Ranch opens at {goal} species caught: {n}/{goal} so far. Each new species you catch brings it closer.':
    '🔒 Ranczo otworzy się przy {goal} złapanych gatunkach: na razie {n}/{goal}. Każdy nowy złapany gatunek je przybliża.',
  '📌 Put on the band': '📌 Przypnij do paska',
  '📌 Take off the band': '📌 Odepnij od paska',
  'The Ranch on the band while your mon is in the pane': 'Ranczo na pasku, gdy Twój mon jest w panelu',
  'On the band too while your mon is in the pane: to look at and pet only.': 'Widać je też na pasku, gdy Twój mon jest w panelu: tylko do oglądania i głaskania.',
  'The Ranch shows on the desktop.': 'Ranczo widać na desktopie.',
  '🔒 The Ranch opens with your Box, at Trainer Lv. 2.': '🔒 Ranczo otworzy się razem z Boxem, na poziomie trenera 2.',
  'No mon of your box can come out right now: the one on show, buddies, and fainted or healing mons stay off the Ranch.':
    'Żaden mon z Twojego Boxa nie może teraz wyjść na Ranczo: wystawiony, buddy oraz mony zemdlałe albo w trakcie leczenia zostają poza nim.',
  'Mons of your box live here, a few at a time. Point at one for its card, click to pet it.': 'Mieszkają tu mony z Twojego Boxa, po kilka naraz. Najedź na mona, by zobaczyć jego kartę, kliknij, by go pogłaskać.',
  'While this tab is open they grow fonder of you.': 'Gdy ta zakładka jest otwarta, przywiązują się do Ciebie.',
  'While this tab is open they grow fonder of you, and may find an item or an Egg.': 'Gdy ta zakładka jest otwarta, przywiązują się do Ciebie i mogą znaleźć przedmiot albo jajko.',
  'Back to the meadow': 'Wróć na łąkę',
  'What the Ranch is, and who comes out next': 'Czym jest Ranczo i kto następny wyjdzie ze stodoły',
  'Every level of the Ranch reached.': 'Ranczo ma już wszystkie poziomy.',
  'Stays out while none waits in the barn': 'Zostaje na łące, póki nikt nie czeka w stodole',
  'On its way into the barn': 'Idzie do stodoły',
  'Asleep here till 6:00': 'Śpi tu do 6:00',
  'What the Ranch is, and what earns its points': 'Czym jest Ranczo i za co zdobywa punkty',
  'Photo of the Ranch': 'Zdjęcie Rancza',
  'Open the Ranch first.': 'Najpierw otwórz Ranczo.',
  'Since you last looked: {list}.': 'Od Twojej ostatniej wizyty: {list}.',
  '+{n} pts': '+{n} pkt',
  '+{n} pt': '+{n} pkt',
  '🎃 Someone keeps watch over the field, the grass may hide what changes a mon, one more comes out, and the land stirs': '🎃 Ktoś stanie na straży pola, w trawie może się kryć coś, co odmienia mona, wyjdzie jeszcze jeden mon, a ziemia się poruszy',
  '🌬 The wind gets to work, the barn is crowned, and one more comes out': '🌬 Wiatr weźmie się do pracy, stodoła dostanie koronę, a na łąkę wyjdzie jeszcze jeden mon',
  '🌬 The wind gets to work, the barn is crowned, one more comes out, and the grass is at its most generous': '🌬 Wiatr weźmie się do pracy, stodoła dostanie koronę, wyjdzie jeszcze jeden mon, a trawa będzie najhojniejsza',
  '{n} berry eaten': BERRIES_EATEN,
  '{n} berries eaten': BERRIES_EATEN,
  'found: {items}': 'znalezione: {items}',
  '{n} Eggs': EGGS,
  '{n} new kind': NEW_KINDS,
  '{n} new kinds': NEW_KINDS,
  '{n} new friendship': NEW_FRIENDSHIPS,
  '{n} new friendships': NEW_FRIENDSHIPS,
  '{n} visitor': VISITORS,
  '{n} visitors': VISITORS,
  'Friendships': 'Przyjaźnie',
  '📍 Favorite spot: {where}': '📍 Ulubione miejsce: {where}',
  'by the pond': 'nad stawem',
  'by the barn': 'przy stodole',
  'under a tree': 'pod drzewem',
  'by a boulder': 'przy głazie',
  'by a house': 'przy domku',
  'by the flower bed': 'przy rabacie kwiatowej',
  'by the bench': 'przy ławce',
  'by the berry bush': 'przy krzaku jagód',
  'by the campfire': 'przy ognisku',
  'by the well': 'przy studni',
  'by the beehive': 'przy ulu',
  'by the scarecrow': 'przy strachu na wróble',
  'by the windmill': 'przy wiatraku',
  'by the statues': 'przy posągach',
  'in the meadow': 'na łące',
  'in the forest': 'w lesie',
  'among the rocks': 'wśród skał',
  'in the snow': 'na śniegu',
  'on the volcano': 'na wulkanie',
  'on the beach': 'na plaży',
  'in the city': 'w mieście',
  '🌼 Meadow': '🌼 Łąka',
  '🏡 Kept on the Ranch for good': '🏡 Zostaje na Ranczu na stałe',
  '🌙 Up all night': '🌙 Czuwa całą noc',
  'Back in the barn in about {n} min': 'Wróci do stodoły za około {n} min',
  '❤ Fonder of you today': '❤ Dziś przyjaźń wzrosła',
  'The box grid shows on the desktop. /pokemon box lists it here.': 'Siatka Boxa jest na desktopie. /pokemon box wypisuje go tutaj.',

  // The Box tab
  'Your box is empty. Catch a wild mon, or finish a turn, to start raising one.': 'Twój Box jest pusty. Złap dzikiego mona albo skończ turę, by zacząć go wychowywać.',
  'All types': 'Wszystkie typy',
  Unbuddy: 'Odwołaj buddy',
  Buddy: 'Buddy',
  '➖ Party': '➖ Drużyna',
  '➕ Party': '➕ Drużyna',
  '🕊 Release': '🕊 Wypuść',
  '🕊 Yes, release': '🕊 Tak, wypuść',
  "Release {mon} for good? It won't wait in Released lately, so there's no bringing it back.": 'Wypuścić {mon} na dobre? Nie trafi do Niedawno wypuszczonych, więc nie da się go przywrócić.',
  'Release {mon}? Released lately, under the box, can bring it back within a week.': 'Wypuścić {mon}? Niedawno wypuszczone, pod Boxem, mogą go przywrócić w ciągu tygodnia.',
  'A nickname, up to {max} characters': 'Pseudonim, do {max} znaków',
  '✏️ Set nickname': '✏️ Ustaw pseudonim',
  '/pokemon nickname <name> names the mon on show.': '/pokemon nickname <imię> nadaje pseudonim monowi na pokazie.',
  'Your name on the card:': 'Twoje imię na karcie:',
  '✏️ Set name': '✏️ Ustaw imię',
  '/pokemon name <name> changes it.': '/pokemon name <imię> je zmienia.',
  '🔁 Trade': '🔁 Wymiana',
  'Trade {mon} away for good? Its code, on your clipboard, is the only way back.': 'Oddać {mon} w wymianie na zawsze? Jego kod w Twoim schowku to jedyna droga powrotu.',
  '🔁 Yes, trade': '🔁 Tak, wymień',
  'Click a mon to see its card. ★ on show, ☆ buddy, ⚑ picked for the party, ◆ holds an Everstone, ✨ can evolve now.':
    'Kliknij mona, by zobaczyć jego kartę. ★ wystawiony, ☆ buddy, ⚑ wybrany do drużyny, ◆ trzyma Everstone, ✨ może teraz ewoluować.',
  Level: 'Poziom',
  Friendship: 'Przyjaźń',
  Newest: 'Najnowsze',
  '✨ Can evolve': '✨ Może ewoluować',
  'No {type}-type mon in your box can evolve now.': (v) => 'Żaden mon typu ' + typePl(v.type, 'of') + ' w Twoim Boxie nie może teraz ewoluować.',
  'No mon in your box can evolve now.': 'Żaden mon w Twoim Boxie nie może teraz ewoluować.',
  '↩ RELEASED LATELY': '↩ NIEDAWNO WYPUSZCZONE',
  '🔁 TRADES': '🔁 WYMIANY',
  "Paste a friend's code to bring their mon in. A mon's card has a Trade button to send one.":
    'Wklej kod znajomego, by sprowadzić jego mona. Karta mona ma przycisk „🔁 Wymiana”, by wysłać swojego.',
  'Paste a PKMN-… code': 'Wklej kod PKMN-…',
  '📥 Bring in': '📥 Sprowadź',
  '/pokemon trade import <code> brings a mon in.': '/pokemon trade import <code> sprowadza mona.',
  'Sent lately, a click copies the code again:': 'Wysłane niedawno, kliknięcie znów kopiuje kod:',
  '{n} mon in your box.': MONS_IN_BOX,
  '{n} mons in your box.': MONS_IN_BOX,
  'Order:': 'Kolejność:',
  'Filter:': 'Filtr:',
  'Type:': 'Typ:',

  // The Bag tab
  'Play it': 'Zagraj',
  'Use on {mon}': 'Użyj na: {mon}',
  'Take from {mon} Lv. {level}': 'Zabierz od: {mon} Lv. {level}',
  'No mon in your box can use it now.': 'Żaden mon w Twoim Boxie nie może teraz tego użyć.',
  'Use it on:': 'Użyj na:',
  '🗝 EARNED AS YOU GO': '🗝 ZDOBYTE PO DRODZE',
  'Still to come: {items}': 'Jeszcze przed Tobą: {items}',
  'Your bag is empty. Items turn up from catches, fixed Bugs, hatched Eggs, quests, presents, and Mystery boxes.':
    'Twój Plecak jest pusty. Przedmioty pojawiają się ze złapań, naprawionych Bugów, wyklutych jajek, zadań, prezentów i tajemniczych prezentów.',
  'Click an item to see what it does and use it.': 'Kliknij przedmiot, by zobaczyć, co robi, i go użyć.',
  Evolution: 'Ewolucja',
  Medicine: 'Lekarstwa',
  Training: 'Trening',
  TMs: 'TM-y',
  'Key items': 'Przedmioty kluczowe',
  Berries: 'Jagody',

  // The Party tab
  'at the Pokémon Center': 'w Centrum Pokémon',
  fainted: 'zemdlały',
  '☆ buddy, beside {mon}': '☆ buddy, obok: {mon}',
  ' · bond {n}': ' · więź {n}',
  free: 'wolny',
  'comes out for {types}': 'wychodzi dla: {types}',
  ' and ': ' i ',
  working: 'pracuje',
  thinking: 'myśli',
  '☆ Buddy': '☆ Buddy',
  'Drop preset {n}? It cannot be put back.': 'Usunąć preset {n}? Nie da się go przywrócić.',
  '✕ Yes, drop it': '✕ Tak, usuń',
  'Close': 'Zamknij',
  '✕ Send off': '✕ Odeślij',
  '↩ Call them back': '↩ Przywołaj',
  '{who} still has something for you. Sent off, they come back tomorrow, and the Bag calls them back sooner.': '{who} wciąż ma coś dla Ciebie. Po odesłaniu wróci jutro, a Plecak przywoła tę osobę wcześniej.',
  '☆ Unbuddy': '☆ Odwołaj buddy',
  none: 'brak',
  'Comes out of every subagent of type:': 'Wychodzi z każdego subagenta typu:',
  'Knows {moves}': 'Zna: {moves}',
  'Next TM from its work: {move}, {calls}/{most} tool calls': 'Następny TM z jego pracy: {move}, {calls}/{most} wywołań narzędzi',
  'Teach from the Bag:': 'Naucz z Plecaka:',
  '⚔ Moves': '⚔ Ruchy',
  '✅ your team is ready': '✅ Twoja drużyna jest gotowa',
  'Party · {n} of {most}': 'Drużyna · {n} z {most}',
  "They come out of subagents' Poké Balls to work beside {mon}, in this order; a ☆ buddy walks beside it instead. From Lv. {level} one can be a buddy.":
    'Wychodzą z Pokéballi subagentów, by pracować obok: {mon}, w tej kolejności; ☆ buddy chodzi zamiast tego przy nim. Od Lv. {level} mon może zostać buddy.',
  "They come out of subagents' Poké Balls to work beside {mon}, in this order.": 'Wychodzą z Pokéballi subagentów, by pracować obok: {mon}, w tej kolejności.',
  "Auto: the box's best": 'Auto: najlepsze z Boxa',
  Picked: 'Wybrane',
  'No one picked yet.': 'Nikogo jeszcze nie wybrano.',
  'No other mon can work yet: catch more, and they join here.': 'Żaden inny mon nie może jeszcze pracować: złap kolejne, a dołączą tutaj.',
  'Add to the party:': 'Dodaj do drużyny:',
  BUDDIES: 'BUDDY',

  // The Friends tab
  '📣 Cheer': '📣 Kibicuj',
  'Your code: {code}': 'Twój kod: {code}',
  'Send it to a friend, and their partner drops by your scene once a day at most while you work. Paste below what a friend sends you: their code adds them, and a Mystery box, a thank-you, or a cheer opens.':
    'Wyślij go znajomemu, a jego partner wpadnie na Twoją scenę najwyżej raz dziennie, gdy pracujesz. Poniżej wklej to, co przysłał Ci znajomy: jego kod doda go do znajomych, a tajemniczy prezent, podziękowanie albo doping się otworzy.',
  "A friend's code, or what they sent": 'Kod znajomego albo to, co przysłał',
  '📥 Add or open': '📥 Dodaj lub otwórz',
  '/pokemon friend <code> adds a friend, and /pokemon redeem <code> opens what a friend sent.': '/pokemon friend <code> dodaje znajomego, a /pokemon redeem <code> otwiera to, co przysłał znajomy.',
  'No friends yet.': 'Na razie brak znajomych.',
  'Making Mystery boxes for friends opens with the Bag, at Trainer Lv. {level}. You can take one a friend sends you already: Mom keeps it till then.':
    'Tajemnicze prezenty dla znajomych zrobisz razem z Plecakiem, na poziomie trenera {level}. Prezent od znajomego możesz odebrać już teraz: do tego czasu przechowa go Mama.',
  'Mom keeps a Mystery box from a friend for you.': 'Mama przechowuje dla Ciebie tajemniczy prezent od znajomego.',
  'Mom keeps {n} Mystery boxes from friends for you.': (v) => 'Mama przechowuje dla Ciebie ' + v.n + ' ' + plural(v.n, 'tajemniczy prezent', 'tajemnicze prezenty', 'tajemniczych prezentów') + ' od znajomych.',
  "Today's box: {code}": 'Dzisiejszy prezent: {code}',
  '🎁 MYSTERY GIFT': '🎁 TAJEMNICZY PREZENT',
  'One box a day to send a friend, a note with it if you like.': 'Jeden tajemniczy prezent dziennie do wysłania znajomemu, z liścikiem, jeśli chcesz.',
  'A note to send with it': 'Liścik do wysłania z nim',
  '💌 Set note': '💌 Ustaw liścik',
  '/pokemon gift <words> sets a note.': '/pokemon gift <words> ustawia liścik.',
  'The note is too long, cut at {n} characters': 'Liścik jest za długi, zostanie ucięty po {n} znakach',
  '📋 Copy line': '📋 Kopiuj tekst',
  '📋 Copy code': '📋 Kopiuj kod',
  'Remove {name} from your friends?': 'Usunąć {name} ze znajomych?',
  '✕ Yes, remove': '✕ Tak, usuń',
  "🎁 Make today's box": '🎁 Przygotuj dzisiejszy prezent',
  "💌 Copy a thank-you for today's box": '💌 Kopiuj podziękowanie za dzisiejszy prezent',
  '💌 FRIENDS': '💌 ZNAJOMI',

  // The Trainer Card tab
  '{n} gold': counted('złoty', 'złote', 'złotych'),
  '{n} silver': counted('srebrny', 'srebrne', 'srebrnych'),
  '{n} bronze': counted('brązowy', 'brązowe', 'brązowych'),
  'No Pokémon raised yet.': 'Nie wychowano jeszcze żadnego Pokémona.',
  'Your trainer': 'Twój trener',
  'Trainer emblem': 'Emblemat trenera',
  'Trainer Lv. {level} · Badges {n} / {total}': 'Trener Lv. {level} · Odznaki {n} / {total}',
  '🎨 Change look': '🎨 Zmień wygląd',
  '🎨 Make your trainer': '🎨 Stwórz trenera',
  '{badge} Badge': 'Odznaka {badge}',
  'A badge still to win': 'Odznaka jeszcze do zdobycia',
  'Ribbons · {done} / {total}': 'Wstęgi · {done} / {total}',
  '👆 Click your trainer or your partner to see them move.': '👆 Kliknij trenera albo partnera, żeby zobaczyć, jak się ruszają.',
  '👆 Click your trainer to see them move.': '👆 Kliknij trenera, żeby zobaczyć, jak się rusza.',
  '👆 Click your partner to see it move.': '👆 Kliknij partnera, żeby zobaczyć, jak się rusza.',
  '⭐ Pick the partner your card shows': '⭐ Wybierz partnera, którego pokazuje Twoja karta',
  "{name} is your partner on the card now. The ⭐ button on a mon's card in the Box changes it.": '{name} to teraz Twój partner na karcie. Zmienisz go przyciskiem ⭐ na karcie mona w Boxie.',
  '⭐ Card partner': '⭐ Partner Karty',
  '⭐ Make Card partner': '⭐ Ustaw na Karcie',
  '{name} is your partner on the card now. /pokemon favorite <mon> changes it.': '{name} to teraz Twój partner na karcie. /pokemon favorite <mon> go zmienia.',
  'none yet': 'jeszcze brak',
  Default: 'Domyślny',
  Red: 'Czerwony',
  Blue: 'Niebieski',
  Yellow: 'Żółty',
  "The card's frame:": 'Kolor ramki:',
  '🌐 Open the full card': '🌐 Otwórz pełną kartę',
  '🖼 Save it as a picture': '🖼 Zapisz jako obrazek',
  '📂 Open the photos': '📂 Otwórz zdjęcia',
  '🧭 JOURNEY': '🧭 PODRÓŻ',

  // The Trainer Card's records
  'Pokédex seen': 'Pokédex: widziane',
  'Pokédex caught': 'Pokédex: złapane',
  'Shiny caught': 'Złapane shiny',
  'Pokémon raised': 'Wychowane Pokémony',
  'Total XP': 'Łączne XP',
  'Highest level': 'Najwyższy poziom',
  Pets: 'Głaskania',
  'Berries fed': 'Zjedzone jagody',
  'Eggs hatched': 'Wyklute jajka',
  'Bugs fixed': 'Naprawione Bugi',
  'Work streak': 'Seria pracy',
  'Best friend': 'Najlepszy przyjaciel',
  'Lost in a nuzlocke': 'Stracone w Nuzlocke',
  '{n} days, best {best}': (v) => v.n + ' ' + plural(v.n, 'dzień', 'dni', 'dni') + ', najlepsza ' + v.best,
  Trainer: 'Trener',

  // The Trainer Card's page: its ribbons, achievements, and medals
  'First Catch': 'Pierwsze złapanie',
  'Catch a wild Pokémon': 'Złap dzikiego Pokémona',
  Collector: 'Kolekcjoner',
  'Catch 10 Pokémon': 'Złap 10 Pokémonów',
  Veteran: 'Weteran',
  'Raise a Pokémon to Lv. 30': 'Wychowaj Pokémona do Lv. 30',
  'Have an evolved Pokémon in your box': 'Miej w Boxie Pokémona po ewolucji',
  'Pet your Pokémon 100 times': 'Pogłaszcz swojego Pokémona 100 razy',
  'Bug Catcher': 'Łowca Bugów',
  'Catch a Bug-type Pokémon': 'Złap Pokémona typu robaczego',
  Expert: 'Ekspert',
  'Raise a Pokémon to Lv. 50': 'Wychowaj Pokémona do Lv. 50',
  'Great Collector': 'Wielki kolekcjoner',
  'Catch 50 Pokémon': 'Złap 50 Pokémonów',
  'Kanto Tour': 'Podróż po Kanto',
  "Work a day at each of Kanto's {n} places": (v) => 'Przepracuj dzień w każdym z ' + v.n + ' miejsc Kanto',
  Rival: 'Rywal',
  'Beat your rival Blue at each of his {n} stops': 'Pokonaj rywala Blue na każdym z jego {n} przystanków',
  'Rocket Buster': 'Pogromca Zespołu R',
  'Drive Team Rocket out of Silph Co.': 'Wypędź Zespół R z Silph Co.',
  'Become Best Friends with another trainer': 'Zdobądź poziom Najlepsi Przyjaciele z innym trenerem',
  'Pokédex Master': 'Mistrz Pokédexu',
  'Catch all {n} kinds of the Pokédex': 'Złap wszystkie {n} gatunków z Pokédexu',
  Builder: 'Budowniczy',
  'Make {n} edits with Claude': 'Wykonaj {n} edycji z Claude',
  Explorer: 'Odkrywca',
  'Read or search {n} times with Claude': 'Czytaj lub szukaj {n} razy z Claude',
  Tester: 'Tester',
  'Run the tests {n} times with Claude': 'Uruchom testy {n} razy z Claude',
  // The Pokédex completed: the diploma in its tab, and the line on the Trainer Card
  '🎓 Pokédex Diploma': '🎓 Dyplom Pokédexu',
  '🎓 Pokédex Master': '🎓 Mistrz Pokédexu',
  'Professor Oak certifies that you caught all {n} kinds of the Kanto Pokédex, completing it on {date}, {year}.':
    'Profesor Oak zaświadcza, że Twój Pokédex Kanto jest pełny: wszystkie {n} gatunków złapane, ukończony {date} {year}.',
  'Egg Hatcher': 'Wykluwacz jajek',
  'Hatch 10 Eggs': 'Wykluj 10 jajek',
  'Best Friends': 'Najlepsi Przyjaciele',
  'Reach a friendship of 255': 'Osiągnij przyjaźń 255',
  'Bug Fixer': 'Tępiciel Bugów',
  'Fix 25 Bugs': 'Napraw 25 Bugów',
  'Shiny Hunter': 'Łowca shiny',
  'Catch 3 shiny Pokémon': 'Złap 3 shiny Pokémony',
  'Type Master': 'Mistrz typów',
  'Win a gold Type Medal': 'Zdobądź złoty medal dowolnego typu',
  Researcher: 'Badacz',
  'See 100 Pokémon': 'Zobacz 100 Pokémonów',
  'Raise a Pokémon to Lv. 100': 'Wychowaj Pokémona do Lv. 100',
  Caretaker: 'Opiekun',
  'Pet and feed 500 times': 'Pogłaszcz i nakarm 500 razy',
  'Mystery Gift': 'Tajemniczy prezent',
  "Make a Mystery Gift for a friend and open a friend's": 'Przygotuj tajemniczy prezent dla znajomego i otwórz jeden od znajomego',
  Trader: 'Handlarz',
  'Trade a Pokémon away and take one in': 'Oddaj Pokémona w wymianie i przyjmij innego',
  Done: 'Gotowe',
  'No items yet. They turn up from catches, fixed Bugs, hatched Eggs, and unlocks.': 'Na razie brak przedmiotów. Pojawiają się ze złapań, naprawionych Bugów, wyklutych jajek i odblokowań.',
  '{mon}, at {place}': '{mon}, miejsce: {place}',
  Complete: 'Ukończone',
  '{tier} at {n}': '{tier} przy {n}',
  'Hall of Fame · {n}': 'Hall of Fame · {n}',
  'A gym to beat': 'Sala do pokonania',
  'Type Medals': 'Medale typów',
  'Achievements · {done} / {total}': 'Osiągnięcia · {done} / {total}',
  'Shiny gallery': 'Galeria shiny',
  'In memory': 'Na zawsze w pamięci',
  "{trainer}'s Trainer Card": 'Karta Trenera: {trainer}',
  'Trainer Lv. {level}': 'Trener Lv. {level}',
  'Badges {n} / {total}': 'Odznaki {n} / {total}',
  'Top of the box': 'Najlepsze z Boxa',
  Ribbons: 'Wstęgi',
  'Kanto · {tour} / {places} places · {legends} / {allLegends} legends': 'Kanto · miejsca {tour} / {places} · legendy {legends} / {allLegends}',
  'Pokédex · {caught} caught, {seen} seen of {total}': 'Pokédex · złapane {caught}, widziane {seen} z {total}',
  'Made with PokéClaude Mod for Claude Code on {date}.': 'Zrobione w PokéClaude Mod dla Claude Code, {date}.',

  // The Today strip and the pane
  '{n} days': DAYS,
  'an even match': 'wyrównana walka',
  '⚔️ Wild {mon} Lv. {level}, {types} · {edge}': '⚔️ Dziki {mon} Lv. {level}, {types} · {edge}',
  '✈ Trip': '✈ Wycieczka',
  '🔁 Switch to {mon}, who has the edge': '🔁 Zmień na: {mon}, ma przewagę',
  '🥚 Hatch!': '🥚 Wykluj!',
  '🎁 Open!': '🎁 Otwórz!',

  // The Journal
  Catches: 'Złapania',
  Growth: 'Rozwój',
  Unlocks: 'Odblokowania',
  Days: 'Dni',
  Letters: 'Listy',
  Oak: 'Oak',
  'Page {n} of {total}, newest first': 'Strona {n} z {total}, od najnowszych',
  'Nothing here yet.': 'Na razie nic tu nie ma.',
  'No entries of this kind yet. All shows every one.': 'Na razie brak takich wpisów. „Wszystkie” pokazuje każdy.',
  'Showing {n} of {total} entries.': 'Pokazane wpisy: {n} z {total}.',
  '{n} entries in your journal.': (v) => v.n + ' ' + plural(v.n, 'wpis', 'wpisy', 'wpisów') + ' w Twoim Dzienniku.',
  'Your journal is empty. What happens to your mons shows up here.': 'Twój Dziennik jest pusty. Tu pojawi się to, co spotka Twoje mony.',
  '…and {n} older entries.': (v) => '…i ' + v.n + ' ' + plural(v.n, 'starszy wpis', 'starsze wpisy', 'starszych wpisów') + '.',
  'Journal, latest first:': 'Dziennik, od najnowszych:',
  'Caught a shiny {mon}': { boy: 'Złapałeś shiny {mon}', girl: 'Złapałaś shiny {mon}' },
  'Caught a wild {mon}': { boy: 'Złapałeś dzikiego {mon}', girl: 'Złapałaś dzikiego {mon}' },

  // A day's and a week's summaries
  '{n} turn': TURNS,
  '{n} turns': TURNS,
  '{n} day': DAYS,
  '{n} evolution': EVOLUTIONS,
  '{n} evolutions': EVOLUTIONS,
  '{n} badge': BADGES,
  '{n} badges': BADGES,
  '{n} level': LEVELS,
  '{n} levels': LEVELS,
  '{n} rain': RAINS,
  '{n} rains': RAINS,
  '{n} caught': counted('złapany', 'złapane', 'złapanych'),
  '{n} hatched': counted('wykluty', 'wyklute', 'wyklutych'),
  '{n} shiny': '{n} shiny',
  '{mon} +{n} lv': '{mon} +{n} poz.',
  'Day at {place}: {parts}': 'Dzień, {place}: {parts}',
  'Day: {parts}': 'Dzień: {parts}',
  'Mon of the week: {mon}, {time}': 'Mon tygodnia: {mon}, {time}',
  '{n} mon of the day': MONS_OF_DAY,
  '{n} mons of the day': MONS_OF_DAY,
  'Week: {parts}': 'Tydzień: {parts}',

  // The year in review
  ' (counted since {date})': ' (liczone od {date})',
  '{n} new species': counted('nowy gatunek', 'nowe gatunki', 'nowych gatunków'),
  '{turns} over {days}': (v) => v.turns + ' w ciągu ' + String(v.days).replace(/ dzień$/, ' dnia'),
  '{time} with Claude': '{time} z Claude',
  '{days} in a row': '{days} z rzędu',
  '{n} Bug fixed': BUGS_FIXED,
  '{n} Bugs fixed': BUGS_FIXED,
  '; busiest {day}': '; najwięcej: {day}',
  'Nothing counted for this year yet. Finish a turn to start.': 'W tym roku nic jeszcze nie policzono. Skończ turę, by zacząć.',
  'Favorite: {mon}': 'Ulubiony: {mon}',
  '{year} in review: {text}': 'Twój rok {year}: {text}',
  Mons: 'Mony',
  Work: 'Praca',
  Streak: 'Seria',
  Tools: 'Narzędzia',
  Projects: 'Projekty',
  Specials: 'Wyjątkowe',
  Weather: 'Pogoda',
  Caught: 'Złapane',
  Hatched: 'Wyklute',
  Evolved: 'Ewolucje',
  Turns: 'Tury',
  Time: 'Czas',
  Busiest: 'Rekordowy dzień',
  'Your version before: {version}': 'Twoja poprzednia wersja: {version}',
  // Johto: the Gyms tab's panel, the map's regions, the Pokédex's, the ribbon
  'Johto Tour': 'Podróż po Johto',
  "Work a day at each of Johto's {n} places": (v) => 'Przepracuj dzień w każdym z ' + v.n + ' miejsc Johto',
  '⛵ Yes, set off': '⛵ Tak, wyruszam',
  'Not yet': 'Jeszcze nie',
  'Professor Elm waits in his lab in New Bark Town with three Pokémon, and one is yours to keep.': 'Profesor Elm czeka w swoim laboratorium w New Bark Town z trzema Pokémonami, a jeden z nich może być Twój.',
  "Set off for Johto? The S.S. Aqua sails with the next day, and your journey goes on there, a place a day, Kanto waiting where you left it: the map takes you back for a day or for good. Johto's ways with types start at once: Dark and Steel join them.":
    'Wyruszyć do Johto? S.S. Aqua odpływa następnego dnia, a Twoja podróż ruszy dalej tam, jedno miejsce dziennie, a Kanto zaczeka tam, gdzie je zostawisz: mapa zabierze Cię z powrotem na dzień albo na stałe. Zwyczaje typów z Johto obowiązują od razu: dochodzą do nich Mroczny i Stalowy.',
  'Professor Elm calls from New Bark Town, in Johto to the west: a hundred Pokémon not seen in Kanto live there. Your S.S. Aqua Ticket takes you.': 'Profesor Elm dzwoni z New Bark Town w Johto, na zachód stąd: żyje tam sto Pokémonów, których nie ma w Kanto. Twój S.S. Aqua Ticket Cię tam zabierze.',
  "🧪 Professor Elm's Pokémon": '🧪 Pokémony Profesora Elma',
  '⛵ Johto waits': '⛵ Johto czeka',
  'waits!': 'czeka!',
  'Professor Elm calls from New Bark Town, and your S.S. Aqua Ticket takes you.': 'Profesor Elm dzwoni z New Bark Town, a Twój S.S. Aqua Ticket Cię tam zabierze.',
  'The S.S. Aqua sailing west to Johto': 'S.S. Aqua płynie na zachód, do Johto',
  'Map of Johto': 'Mapa Johto',
  '🏠 Back to Kanto for good': '🏠 Na stałe do Kanto',
  '⛵ Back to Johto for good': '⛵ Na stałe do Johto',
  'A day trip here, and the journey goes on in Johto the next day of work where it was; back for good, it goes on in Kanto from here, and Johto waits for you the same way.':
    'Wycieczka tutaj trwa dzień, a następnego dnia pracy podróż rusza dalej w Johto, tam gdzie była; po powrocie na stałe rusza dalej w Kanto stąd, a Johto czeka na Ciebie tak samo.',
  'A day trip here, and the journey goes on in Kanto the next day of work where it was; back for good, it goes on in Johto from here, and Kanto waits for you the same way.':
    'Wycieczka tutaj trwa dzień, a następnego dnia pracy podróż rusza dalej w Kanto, tam gdzie była; po powrocie na stałe rusza dalej w Johto stąd, a Kanto czeka na Ciebie tak samo.',
  'Region:': 'Region:',
  'Kanto + Johto': 'Kanto + Johto',
  'Professor Elm certifies that you caught all {n} kinds of the Johto Pokédex, completing it on {date}, {year}.':
    'Profesor Elm zaświadcza, że Twój Pokédex Johto jest pełny: wszystkie {n} gatunków złapane, ukończony {date} {year}.',
  // Johto in the Gyms tab and on the Trainer Card
  'Johto badges': 'Odznaki Johto',
  'Johto story': 'Fabuła Johto',
  'Johto badges · {n} / {total}': 'Odznaki Johto · {n} / {total}',
  'Red beaten on Mt. Silver': 'Red pokonany na Mt. Silver',
  'Red beaten on Mt. Silver ×{n}': 'Red pokonany na Mt. Silver ×{n}',
  "Johto's Elite Four and its Champion wait for a trainer with Johto's eight badges and a mon at Lv. {level}.": 'Elitarna Czwórka Johto i jej Mistrz czekają na trenera z ośmioma odznakami Johto i monem na Lv. {level}.',
  '🏆 INDIGO PLATEAU · JOHTO': '🏆 INDIGO PLATEAU · JOHTO',
  '🏔️ Face Red': '🏔️ Zmierz się z Redem',
  '📖 About Johto': '📖 O Johto',
  '⛵ Open Johto': '⛵ Otwórz Johto',
  'Johto': 'Johto',
  '⛵ Johto': '⛵ Johto',
  '🌿 Johto comes to Kanto': '🌿 Johto przychodzi do Kanto',
  "The Pokémon of Johto turn up in Kanto now, and Johto's ways with types come with them.": 'Pokémony z Johto pojawiają się teraz w Kanto, a z nimi zwyczaje typów z Johto.',
  "Johto lies west of Kanto, and Professor Elm waits in New Bark Town. Here's what it brings.": 'Johto leży na zachód od Kanto, a w New Bark Town czeka Profesor Elm. Oto, co przynosi ten region.',
  '🐾 Pokémon to catch': '🐾 Pokémony do złapania',
  '{n} Pokémon never seen in Kanto live in Johto, some only by day and some only by night.': 'W Johto żyje {n} Pokémonów niespotykanych w Kanto, niektóre tylko za dnia, a niektóre tylko nocą.',
  '{n} Pokémon never seen in Kanto turn up in its wild now, some only by day and some only by night.': 'W dziczy Kanto pojawia się teraz {n} Pokémonów, których wcześniej tu nie było, niektóre tylko za dnia, a niektóre tylko nocą.',
  '{caught} of {n} caught so far.': 'Złapane do tej pory: {caught} z {n}.',
  '🌑 New types: {types}': '🌑 Nowe typy: {types}',
  'Hits hard': 'Mocno bije',
  'Hit hard by': 'Mocno obrywa od',
  'Nothing from': 'Odporny na',
  '📊 Type chart changes': '📊 Zmiany w tabeli typów',
  "Johto's trainers know some types hit differently than Kanto's books say, and once Johto opens to you, so do yours:": 'Trenerzy z Johto wiedzą, że niektóre typy biją inaczej, niż piszą księgi z Kanto, a gdy Johto stanie przed Tobą otworem, Twoje też tak zaczną:',
  'Attacking': 'Atakujący',
  'Defending': 'Broniący się',
  '🔁 Kanto mons evolve further': '🔁 Mony z Kanto ewoluują dalej',
  '{n} Kanto mons evolve further, in more ways than Kanto knew, among them:': (v) => v.n + ' ' + plural(v.n, 'mon z Kanto ewoluuje', 'mony z Kanto ewoluują', 'monów z Kanto ewoluuje') + ' dalej, na więcej sposobów, niż znało Kanto, a wśród nich:',
  '• {mon} gained an evolution.': '• {mon} dostał ewolucję.',
  '• {mon} can now evolve in different ways.': '• {mon} ma teraz różne warianty ewolucji.',
  '• {mon} has new evolutions.': '• {mon} ma nowe ewolucje.',
  '…and many more.': '…i wiele innych.',
  'A few new babies hatch from Eggs too.': 'Z jajek wykluwa się też kilka nowych maluchów.',
  '🗺 The region': '🗺 Region',
  '📋 Left to do in Kanto': '📋 Do zrobienia w Kanto',
  '🚀 Stop Team Rocket digging for fossils in Mt. Moon.': '🚀 Powstrzymaj Zespół R, który wykopuje skamieniałości w Mt. Moon.',
  "🚀 Find Team Rocket's hideout under Celadon City's Game Corner.": '🚀 Znajdź Kryjówkę Zespołu R pod Game Corner w Celadon City.',
  "👻 Solve the mystery of the Pokémon Tower's restless ghost.": '👻 Rozwiąż zagadkę niespokojnego ducha w Pokémon Tower.',
  '🚀 Free Mr. Fuji from Team Rocket at the Pokémon Tower.': '🚀 Uwolnij pana Fuji z rąk Zespołu R w Pokémon Tower.',
  '🚀 Drive Team Rocket out of Silph Co.': '🚀 Przegoń Zespół R z Silph Co.',
  '🚀 Team Rocket is back: stop its grunts in Celadon City.': '🚀 Zespół R wrócił: powstrzymaj jego członków w Celadon City.',
  "🚀 Track Team Rocket's Executive down to Cinnabar Mansion.": '🚀 Wytrop Dyrektora Zespołu R w Cinnabar Mansion.',
  '🚀 Face Giovanni once more on Route 23.': '🚀 Zmierz się jeszcze raz z Giovannim na Route 23.',
  'Blue waits for a battle at {place}.': 'Blue czeka na walkę w miejscu {place}.',
  'Blue waits for a battle at {places}, one after another.': 'Blue czeka na walkę kolejno w miejscach: {places}.',
  '{icon} Your rival': '{icon} Rywal',
  '🔍 Puzzles': '🔍 Zagadki',
  '🚀 Team Rocket': '🚀 Zespół R',
  '📕 Pokédex': '📕 Pokédex',
  '🔁 Trades and requests': '🔁 Wymiany i prośby',
  '{gives} for {wants}': '{gives} za {wants}',
  '🔁 {place}: a Trader gives {deals}.': '🔁 {place}: Trader da {deals}.',
  '🔁 {place}: Traders give {deals}.': '🔁 {place}: Traderzy dadzą {deals}.',
  '{icon} {mon} still waits to be caught at {place}.': '{icon} {mon} wciąż czeka na złapanie w miejscu {place}.',
  '{icon} A legendary Pokémon waits at {place}.': '{icon} W miejscu {place} czeka legendarny Pokémon.',
  '{icon} Mew still roams free, coming by once in a great many answered turns.': '{icon} Mew wciąż wędruje wolny i zagląda raz na bardzo wiele odpowiedzianych tur.',
  '❔ A legendary Pokémon still hides somewhere in Kanto.': '❔ Gdzieś w Kanto wciąż ukrywa się legendarny Pokémon.',
  '❔ {n} legendary Pokémon still hide somewhere in Kanto.': (v) => '❔ Gdzieś w Kanto wciąż ' + plural(v.n, 'ukrywa', 'ukrywają', 'ukrywa') + ' się ' + v.n + ' ' + plural(v.n, 'legendarny Pokémon', 'legendarne Pokémony', 'legendarnych Pokémonów') + '.',
  '📕 1 Kanto species still to catch.': '📕 Jeszcze 1 gatunek z Kanto do złapania.',
  '📕 {n} Kanto species still to catch.': (v) => '📕 Jeszcze ' + counted('gatunek', 'gatunki', 'gatunków')(v) + ' z Kanto do złapania.',
  '💬 {who} at {place} still waits on your help.': '💬 {who} ({place}) wciąż czeka na Twoją pomoc.',
  '💬 Someone at {place} could use a hand.': '💬 Komuś w miejscu {place} przyda się pomoc.',
  '🌫 1 place in Kanto still under fog.': '🌫 Jeszcze 1 miejsce w Kanto pod mgłą.',
  '🌫 {n} places in Kanto still under fog.': (v) => '🌫 Jeszcze ' + counted('miejsce', 'miejsca', 'miejsc')(v) + ' w Kanto pod mgłą.',
  '✔ Nothing left: Kanto is all done!': '✔ Nic nie zostało: Kanto ukończone!',
  '{n} places to find, a place a day of work.': (v) => v.n + ' ' + plural(v.n, 'miejsce', 'miejsca', 'miejsc') + ' do odkrycia, jedno miejsce na dzień pracy.',
  '{n} gyms: {leaders}.': '{n} Sal: {leaders}.',
  'Then the Johto League: {four}, and Champion {champion}.': 'Potem Liga Johto: {four}, a na koniec Mistrz {champion}.',
  "Johto's Pokémon come to Kanto later in your journey.": 'Pokémony z Johto przyjdą do Kanto później w Twojej podróży.',
  '/pokemon johto go sets off, and the ship sails with the next day.': '/pokemon johto go i wyruszasz, a statek odpływa następnego dnia.',
  // The Unown Report in the Pokédex, on the Trainer Card, and framed in your room
  'Click a letter you caught, and your Unown shows it.':
    'Kliknij złapaną literę, a Twój Unown ją pokaże.',
  'Unown Report':
    'Raport Unown',
  '🗿 The Unown Report':
    '🗿 Raport Unown',
  '🗿 A carving of Ho-Oh':
    '🗿 Płaskorzeźba Ho-Oh',
  'From the wall of the Ho-Oh chamber at the Ruins of Alph, read on {date}.':
    'Ze ściany komnaty Ho-Oh w Ruins of Alph, odczytanej {date}.',
  'Every one of the 26 Unown letters, caught at the Ruins of Alph.':
    'Wszystkie 26 liter Unown, złapane w Ruins of Alph.',
  '! and ? too: all 28 in it.':
    'Także ! i ?: są w nim wszystkie 28.',
  '💌 A postcard from Hoenn':
    '💌 Pocztówka z Hoenn',
  'From Professor Birch of Hoenn, far to the south: the sea, the sun, and an island.':
    'Od Profesora Bircha z Hoenn, daleko na południu: morze, słońce i wyspa.',
  'He sent it as the relief in the inner chamber of the Ruins of Alph came to light.':
    'Przysłał ją, gdy w wewnętrznej komnacie Ruins of Alph odsłoniła się płaskorzeźba.',
  'Full since {date}':
    'Pełny od {date}',
  'Professor Elm':
    'Profesor Elm',
  "Professor Elm's line":
    'Telefon od Profesora Elma',
  "Professor Elm's riddle":
    'Zagadka Profesora Elma',
  'The name, as you read it':
    'Imię, tak jak je odczytujesz',
  '🔍 Read':
    '🔍 Odczytaj',
  '/pokemon unown read <name> answers it.':
    '/pokemon unown read <imię> na nią odpowiada.',
  'Tries left this week: {n}.':
    'Pozostałe próby w tym tygodniu: {n}.',
  'The {panel} panel':
    'Panel {panel}',
  "🧩 I'll take it on":
    '🧩 Podejmę się',
  'Not this week':
    'Nie w tym tygodniu',
  'The gap':
    'Puste pole',
  'Tile {n}':
    'Kafelek {n}',
  'Click a tile beside the gap to slide it in. Moves: {n}':
    'Kliknij kafelek obok pustego pola, by go tam przesunąć. Ruchy: {n}',
  'Whole, it looks like this:':
    'Ułożony wygląda tak:',
  'Whole again! Moves: {n}. The panel calls one of its letters: pick it.':
    'Znów cały! Ruchy: {n}. Panel przywoła jedną ze swoich liter: wybierz ją.',
  'Ruins of Alph':
    'Ruins of Alph',
  'Ruins':
    'Ruiny',
  'The Ruins of Alph open with your first Unown letter caught.':
    'Ruins of Alph otwierają się wraz z pierwszą złapaną literą Unown.',
  '🗿 The Ruins of Alph':
    '🗿 Ruins of Alph',
  '🗿 The {chamber} chamber: click to see its wall':
    '🗿 Komnata {chamber}: kliknij, by zobaczyć jej ścianę',
  '🔤 Letters {letters}/{all} · 🚪 Chambers awake {awake}/{chambers} · 📜 Words read {read}/{chambers}':
    '🔤 Litery {letters}/{all} · 🚪 Przebudzone komnaty {awake}/{chambers} · 📜 Odczytane słowa {read}/{chambers}',
  "Click a chamber's door, or its button, to see its wall.":
    'Kliknij drzwi komnaty albo jej przycisk, by zobaczyć jej ścianę.',
  'Inner chamber':
    'Wewnętrzna komnata',
  'The inner chamber':
    'Wewnętrzna komnata',
  '🗿 The inner chamber':
    '🗿 Wewnętrzna komnata',
  "🗿 A stone slab with Unown's eye carved in it":
    '🗿 Kamienna płyta z wyrytym okiem Unowna',
  '🗿 The inner chamber: click to see its wall':
    '🗿 Wewnętrzna komnata: kliknij, by zobaczyć jej ścianę',
  "A stone slab set in the grass, Unown's eye carved in it. It won't budge. Perhaps with every letter of the Unown Report caught...":
    'Kamienna płyta w trawie, z wyrytym okiem Unowna. Ani drgnie. Może gdy w Raporcie Unown będą wszystkie litery...',
  'The niches hold: {signs}':
    'W niszach: {signs}',
  "Two niches over a stone sealed with Unown's eye: the ! and the ? belong in them. Professor Elm's radio signal brings them, and now and then one turns up wild.":
    'Dwie nisze nad kamieniem zapieczętowanym okiem Unowna: to miejsca na ! i ?. Sprowadza je sygnał radiowy Profesora Elma, a czasem któryś pojawia się jako dziki.',
  'The stone fell away from a relief of an old legend from far to the south: a titan of the land, who raised the continents under a blazing sun; a titan of the sea, who swelled the oceans with endless rain; and above them both, a great serpent of the sky, come down to end their clash. Professor Birch of Hoenn wrote to Professor Elm about it.':
    'Kamień odpadł, odsłaniając płaskorzeźbę starej legendy z dalekiego południa: tytana lądu, który pod palącym słońcem wypiętrzał kontynenty; tytana morza, który bezustannym deszczem poszerzał oceany; a nad nimi obu wielkiego węża niebios, który zstąpił, by zakończyć ich starcie. Profesor Birch z Hoenn napisał o niej do Profesora Elma.',
  'The wall reads: {word}':
    'Na ścianie widnieje: {word}',
  'Read on {date}. A niche opened behind it, holding {items}.':
    'Odczytane {date}. Za ścianą otworzyła się nisza, a w niej: {items}.',
  'A carving of Ho-Oh came with them; it hangs in your room now.':
    'Była tam też płaskorzeźba Ho-Oh; wisi teraz w Twoim pokoju.',
  'Sealed. Its panel wakes once you catch {mon}.':
    'Zapieczętowana. Jej panel budzi się, gdy złapiesz {mon}.',
  'Catch the letters still missing, and the wall reads itself whole. Something waits behind it.':
    'Złap brakujące litery, a ściana odczyta się cała. Coś czeka za nią.',
  '🗿 The {chamber} chamber':
    '🗿 Komnata {chamber}',
  'The {chamber} chamber':
    'Komnata {chamber}',
  'sealed':
    'zapieczętowana',
  'The wall of the {chamber} chamber at the Ruins of Alph reads {word}':
    'Na ścianie komnaty {chamber} w Ruins of Alph odczytano słowo {word}',
  'in a niche of the {chamber} chamber at the Ruins of Alph':
    'w niszy komnaty {chamber} w Ruins of Alph',
  "🗿 I'll help":
    '🗿 Pomogę',
  'Not {guess} either... Careful: one more wrong reading, and the Ruins fall silent for the week!': 'To też nie {guess}... Ostrożnie: jeszcze jedno złe odczytanie i Ruiny ucichną na ten tydzień!',
  "{guess}? Hmm, that doesn't fit the letters on the wall. Look again at the ones you know!": '{guess}? Hmm, to nie pasuje do liter na ścianie. Przyjrzyj się jeszcze raz tym, które znasz!',
  "The Unown on the walls went still: the Ruins stay silent till next week's riddle, tomorrow.": 'Unowny na ścianach znieruchomiały: Ruiny milczą aż do zagadki z przyszłego tygodnia, czyli do jutra.',
  "The Unown on the walls went still: the Ruins stay silent till next week's riddle, in about {n} days.": 'Unowny na ścianach znieruchomiały: Ruiny milczą aż do zagadki z przyszłego tygodnia, za jakieś {n} dni.',
  "So it read {name}... {gate} I'll call you then!":
    'Czyli to było {name}... {gate} Wtedy do Ciebie zadzwonię!',
  "{name}! That's it! The Unown here stirred as you read it, and a wild {unown} is on its way. Catch it in the scene. Thank you!":
    { boy: '{name}! Właśnie tak! Unowny poruszyły się, gdy to odczytywałeś, i dziki {unown} jest już w drodze. Złap go na scenie. Dziękuję Ci!', girl: '{name}! Właśnie tak! Unowny poruszyły się, gdy to odczytywałaś, i dziki {unown} jest już w drodze. Złap go na scenie. Dziękuję Ci!' },
  'The {panel} panel is whole again, thanks to you! It called a wild {unown} out to you. Catch it in the scene!':
    'Panel {panel} znów jest cały, dzięki Tobie! Przywołał dla Ciebie dzikiego Unowna: {unown}. Złap go na scenie!',
  'The {panel} panel is whole again, thanks to you! Every letter it calls is in your Unown Report already.':
    'Panel {panel} znów jest cały, dzięki Tobie! Każdą literę, którą przywołuje, masz już w Raporcie Unown.',
  '👋 Bye, Professor!':
    '👋 Do usłyszenia, Profesorze!',
  "Professor Elm's riddle is done for this week; a new one comes on Monday.": 'Zagadka Profesora Elma na ten tydzień jest już za Tobą; nowa przyjdzie w poniedziałek.',
  'Every letter is caught: the wall reads itself in a moment.': 'Wszystkie litery złapane: za chwilę ściana odczyta się sama.',
  "Professor Elm's riddle waits: /pokemon unown read shows it.": 'Czeka zagadka Profesora Elma: /pokemon unown read ją pokaże.',
  'The Ruins of Alph':
    'Ruins of Alph',
  // The dig at the Ruins of Alph, its finds, its helper, and the ornaments in your room
  '⛏️ The dig site':
    '⛏️ Wykopaliska',
  '{n}% of the way to the next find':
    '{n}% drogi do następnego znaleziska',
  'Latest finds: {finds}':
    'Ostatnie znaleziska: {finds}',
  'Nothing found yet: something turns up about every three days of work.':
    'Jeszcze nic nie znaleziono: coś wychodzi na wierzch mniej więcej co trzy dni pracy.',
  'Ancient ornaments {n}/{all}':
    'Starożytne ozdoby {n}/{all}',
  'Stone carved with {letter}':
    'Kamień z literą {letter}',
  'The helper you pick keeps to the dig now, resting as it tires.':
    'Od teraz wybrany przez Ciebie pomocnik zostaje przy wykopaliskach i odpoczywa, gdy się zmęczy.',
  'Each one found stands in the glass case in your room too.':
    'Każda znaleziona stoi też w szklanej gablocie w Twoim pokoju.',
  'Ancient mosaic {n}/{all}':
    'Starożytna mozaika {n}/{all}',
  'Each find on the ancient floor uncovers a piece of it.':
    'Każde znalezisko na starożytnej posadzce odsłania jej kawałek.',
  'The whole mosaic is uncovered: an Unown eye between the waves, a sun at each end.':
    'Cała mozaika odsłonięta: oko Unowna między falami i słońce na każdym końcu.',
  'A helper steps in as your next turn ends.':
    'Pomocnik wkroczy, gdy skończy się Twoja następna tura.',
  'Every helper is resting; the first one rested steps in as a turn ends.':
    'Wszyscy pomocnicy odpoczywają; pierwszy wypoczęty wkroczy pod koniec tury.',
  '{name} is away from the dig; it helps again once it can.':
    '{name} jest z dala od wykopalisk; wróci do pomocy, gdy znów będzie to możliwe.',
  '{name} is resting; the dig goes at its own pace meanwhile.':
    '{name} odpoczywa; w tym czasie wykopaliska idą swoim tempem.',
  'Digging now: {name} {bar}':
    'Teraz kopie: {name} {bar}',
  '🔄 Your helpers take turns by themselves; /pokemon dig <mon> picks one by hand, /pokemon dig none digs alone.':
    '🔄 Twoi pomocnicy sami się zmieniają; /pokemon dig <mon> wybiera jednego ręcznie, a /pokemon dig none zostawia wykopaliska bez pomocnika.',
  '✋ Your helper is picked by hand; /pokemon dig auto has them take turns, /pokemon dig none digs alone.':
    '✋ Pomocnika wybierasz ręcznie; /pokemon dig auto sprawia, że sami się zmieniają, a /pokemon dig none zostawia wykopaliska bez pomocnika.',
  '🚫 No helper: /pokemon dig auto has your Ground or Rock mons take turns at the dig, or /pokemon dig <mon> picks one.':
    '🚫 Bez pomocnika: /pokemon dig auto sprawia, że Twoje mony typu ziemnego albo kamiennego zmieniają się przy wykopaliskach, a /pokemon dig <mon> wybiera jednego.',
  'Your helpers take turns at the dig now, each resting as it tires.':
    'Od teraz Twoi pomocnicy zmieniają się przy wykopaliskach, a każdy odpoczywa, gdy się zmęczy.',
  '{name} helps at the dig now.':
    '{name} pomaga teraz przy wykopaliskach.',
  '🔄 Take turns by themselves':
    '🔄 Sami się zmieniają',
  '✋ Picked by hand':
    '✋ Wybór ręczny',
  '🚫 No helper':
    '🚫 Bez pomocnika',
  'A Ground or Rock mon in your Box, out of your party, could help at the dig.':
    'Mon typu ziemnego albo kamiennego z Twojego Boxa, spoza drużyny, mógłby pomóc przy wykopaliskach.',
  '{name} rises to {rank} at the dig of the Ruins of Alph!':
    '{name} awansuje na wykopaliskach w Ruins of Alph: {rank}!',
  'Sand':
    'Piasek',
  'Clay':
    'Glina',
  'Bedrock':
    'Skała',
  'Ancient floor':
    'Starożytna posadzka',
  'Layer {n}/{all}: {layer}':
    'Warstwa {n}/{all}: {layer}',
  'next, {layer}, after one more find':
    'następna, {layer}, po jeszcze jednym znalezisku',
  'next, {layer}, after {n} more finds':
    'następna, {layer}, po jeszcze {n} znaleziskach',
  'the deepest':
    'najgłębsza',
  'Evolution stones and Rare Candy turn up more often here, ornaments less often.':
    'Tu częściej trafiają się kamienie ewolucyjne i Rare Candy, a rzadziej ozdoby.',
  'A little of everything turns up here.':
    'Tu trafia się wszystkiego po trochu.',
  'Fossils and Old Amber turn up twice as often here.':
    'Tu skamieniałości i Stary Bursztyn trafiają się dwa razy częściej.',
  'Ornaments, letter stones and Old Amber turn up twice as often here.':
    'Tu ozdoby, kamienie z literami i Stary Bursztyn trafiają się dwa razy częściej.',
  'The dig at the Ruins of Alph reached a new layer: {layer}!':
    'Wykopaliska w Ruins of Alph dotarły do nowej warstwy: {layer}!',
  "📒 Diggers' register {n}/{all}":
    '📒 Rejestr kopaczy {n}/{all}',
  'away from the dig':
    'poza wykopaliskami',
  '⛏️ power · 💪 stamina · 😴 rest · 🎯 knack':
    '⛏️ siła kopania · 💪 wytrzymałość · 😴 regeneracja · 🎯 specjalność',
  '{n} more Ground or Rock kinds still to find for the register.':
    'Gatunki typu ziemnego albo kamiennego, których jeszcze brakuje w rejestrze: {n}.',
  'One more Ground or Rock kind still to find for the register.':
    'Brakuje jeszcze jednego gatunku typu ziemnego albo kamiennego w rejestrze.',
  'evolution stones':
    'kamienie ewolucyjne',
  'fossils':
    'skamieniałości',
  'ornaments':
    'ozdoby',
  'Novice':
    'Nowicjusz',
  'Digger':
    'Kopacz',
  'Archaeologist':
    'Archeolog',
  'Sort by:':
    'Sortuj według:',
  '📖 Pokédex':
    '📖 Pokédex',
  '⛏️ Power':
    '⛏️ Siła kopania',
  '💪 Stamina':
    '💪 Wytrzymałość',
  '😴 Rest':
    '😴 Regeneracja',
  '🎯 Knack':
    '🎯 Specjalność',
  '🏅 Rank':
    '🏅 Ranga',
  'The register sorts by {sorts}.':
    'Rejestr możesz posortować według: {sorts}.',
  'The dig goes on without a helper.':
    'Wykopaliska idą dalej bez pomocnika.',
  "{mon} can't help at the dig now: a Ground or Rock mon in your Box can, while it's out of your party, off the show, and not down.":
    '{mon} nie może teraz pomóc przy wykopaliskach: może mon typu ziemnego albo kamiennego z Twojego Boxa, o ile jest spoza drużyny, nie jest pokazywany, nie zemdlał i nie jest w Centrum Pokémon.',
  'at the dig site of the Ruins of Alph':
    'na wykopaliskach w Ruins of Alph',
  'The dig at the Ruins of Alph turned up an ancient ornament: {ornament}! It stands in the case in your room now.':
    'Wykopaliska w Ruins of Alph odsłoniły starożytną ozdobę: {ornament}! Stoi teraz w gablocie w Twoim pokoju.',
  'A stone carved with the letter {letter} came up at the dig at the Ruins of Alph... and a wild {unown} is on its way!':
    'Na wykopaliskach w Ruins of Alph wyszedł na wierzch kamień z wyrytą literą {letter}... i dziki {unown} jest już w drodze!',
  '🏺 Ornaments from the Ruins of Alph':
    '🏺 Ozdoby z Ruins of Alph',
  '{ornament}: dug up on {date}':
    '{ornament}: wykopano {date}',
  'Found at the dig of the Ruins of Alph: {n} of {all}.':
    'Znalezione na wykopaliskach w Ruins of Alph: {n} z {all}.',
  'Clay pot':
    'Gliniany dzban',
  'Stone tablet':
    'Kamienna tabliczka',
  'Bronze bell':
    'Brązowy dzwonek',
  'Stone mask':
    'Kamienna maska',
  'Jade Kabuto':
    'Nefrytowy Kabuto',
  'Clay bowl':
    'Gliniana misa',
  'Golden Unown idol':
    'Złota figurka Unowna',
  'Golden feather':
    'Złote pióro',
  // The researchers' notebook at the Ruins of Alph, and the words the Unown letters spell in the sky
  "📓 Researchers' notebook":
    '📓 Notatnik badaczy',
  'The researchers write their first entry on Monday.':
    'Badacze zrobią pierwszy wpis w poniedziałek.',
  'Older entries ({n}) ▸':
    'Starsze wpisy ({n}) ▸',
  '◂ Newer entries':
    '◂ Nowsze wpisy',
  '⛏️ The dig turned up: {finds}':
    '⛏️ Wykopaliska odsłoniły: {finds}',
  '🔤 Unown caught: {letters}':
    '🔤 Złapane Unowny: {letters}',
  '🌌 The letters spelled in the sky: {words}':
    '🌌 Słowa ułożone z liter na niebie: {words}',
  'and {n} more':
    'i jeszcze {n}',
  'A quiet week at the Ruins: nothing new to note.':
    'Cichy tydzień w Ruinach: nic nowego do zanotowania.',
  'A quiet stretch at the Ruins: nothing new to note.':
    'Cichy czas w Ruinach: nic nowego do zanotowania.',
  '🌌 The Unown letters line up in the sky: {words}':
    '🌌 Litery Unown układają się na niebie: {words}',
  '🌟 Once ever, the letters spelled POKE in the sky and CLAUDE under the buildings!':
    '🌟 Raz w życiu litery ułożyły na niebie POKE, a pod budynkami CLAUDE!',
  '📖 Unown dictionary, words seen: {n}':
    '📖 Słownik Unown, zobaczone słowa: {n}',
  '🧩 Pieces of the ancient mosaic uncovered: {n}':
    '🧩 Odsłonięte kawałki starożytnej mozaiki: {n}',
  "🧩 The ancient mosaic on the dig's floor is whole!":
    '🧩 Starożytna mozaika na dnie wykopu jest cała!',
  'Perhaps the Unown are not shaped like our letters: our letters are shaped like the Unown, copied by people long ago.':
    'Może to nie Unowny wyglądają jak nasze litery, tylko nasze litery jak Unowny, przerysowane przez ludzi dawno temu.',
  'Perhaps the chambers were built by people who lived alongside Kabuto, Omastar and Aerodactyl, and honored them.':
    'Może komnaty zbudowali ludzie, którzy żyli obok Kabuto, Omastara i Aerodactyla, i oddawali im cześć.',
  'Perhaps the Unown live in a world of their own and slip into ours only where someone writes.':
    'Może Unowny żyją we własnym świecie i przenikają do naszego tylko tam, gdzie ktoś pisze.',
  'Perhaps the Unown gather wherever people read and write a lot. Someone nearby must write a great deal.':
    'Może Unowny gromadzą się tam, gdzie ludzie dużo czytają i piszą. Ktoś w pobliżu musi pisać naprawdę sporo.',
  'Perhaps the Ruins are older than the towers of Ecruteak City, and the carving of Ho-Oh came first.':
    'Może Ruiny są starsze niż wieże Ecruteak City, a płaskorzeźba Ho-Oh powstała przed nimi.',
  "Perhaps Ho-Oh's chamber is the biggest because its builders saw it fly over Johto every day.":
    'Może komnata Ho-Oh jest największa, bo jej budowniczowie codziennie widzieli, jak przelatuje nad Johto.',
  "Perhaps the Unown's shapes follow the language of whoever watches them. That would explain the words in the sky.":
    'Może kształty Unownów dopasowują się do języka tego, kto na nie patrzy. To by tłumaczyło słowa na niebie.',
  'Perhaps one Unown alone can do little, but many together can change what is real.':
    'Może jeden Unown niewiele może, ale wiele razem potrafi zmienić rzeczywistość.',
  'Perhaps the ancient floor at the dig was a market, and the ornaments were traded all over Johto.':
    'Może starożytna posadzka na wykopaliskach była targowiskiem, a ozdoby rozchodziły się po całym Johto.',
  'Perhaps the Old Amber found here means the builders kept Aerodactyl as companions.':
    'Może Stary Bursztyn znaleziony tutaj znaczy, że budowniczowie mieli Aerodactyle za towarzyszy.',
  "Perhaps Professor Elm's strange radio signal is the Unown calling to each other across the Ruins.":
    'Może dziwny sygnał radiowy Profesora Elma to Unowny nawołujące się w Ruinach.',
  'Perhaps Ground and Rock types dig better here because they hear the hollows under the stone.':
    'Może mony typu ziemnego i kamiennego kopią tu lepiej, bo słyszą puste przestrzenie pod kamieniem.',
  'Perhaps ESCAPE, WATER, LIGHT and HO-OH were never stories, but instructions for opening the chambers.':
    'Może ESCAPE, WATER, LIGHT i HO-OH nigdy nie były opowieściami, tylko instrukcją otwierania komnat.',
  "Perhaps the Unown come closer to the Research Center's lights at night.":
    'Może nocą Unowny podlatują bliżej świateł Centrum Badawczego.',
  'Perhaps the letters floating over the grass watch us as closely as we watch them.':
    'Może litery unoszące się nad trawą obserwują nas równie uważnie jak my je.',
  'Perhaps the last pages of the Unown Report were left empty on purpose, for signs nobody had seen yet.':
    'Może ostatnie strony Raportu Unown zostawiono puste celowo, dla znaków, których nikt jeszcze nie widział.',
  "Perhaps ! and ? are the Unown's own marks: one for wonder, one for doubt.":
    'Może ! i ? to własne znaki Unownów: jeden na zachwyt, drugi na wątpliwość.',
  "Perhaps Professor Elm's coffee keeps more researchers awake than the Unown do.":
    'Może to kawa Profesora Elma, a nie Unowny, nie daje badaczom spać.',
  'Perhaps whoever reads every wall will one day hear the Ruins speak.':
    'Może ten, kto odczyta każdą ścianę, usłyszy kiedyś, jak Ruiny mówią.',
  "Perhaps the relief shows the very titans of Hoenn's oldest legends, and the builders once traveled far to the south.":
    'Może płaskorzeźba przedstawia tych samych tytanów, o których mówią najstarsze legendy Hoenn, a budowniczowie podróżowali kiedyś daleko na południe.',
  'Perhaps the serpent of the sky lives so high above Hoenn that nobody sees it from the ground.':
    'Może wąż niebios żyje tak wysoko nad Hoenn, że nikt nie widzi go z ziemi.',
  'Perhaps the titans of land and sea still sleep somewhere in Hoenn, one under the earth, one under the sea.':
    'Może tytani lądu i morza wciąż śpią gdzieś w Hoenn, jeden pod ziemią, drugi pod morzem.',
  'Professor Birch suspects the Unown carved the relief themselves, as a message for whoever gathers all 28.':
    'Profesor Birch podejrzewa, że Unowny same wyrzeźbiły płaskorzeźbę, jako wiadomość dla tego, kto zbierze wszystkie 28.',
}
