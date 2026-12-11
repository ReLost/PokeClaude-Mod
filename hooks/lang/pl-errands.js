// The Polish words of the people of the errands met along the journey: who they are, what they ask, what they say, and the Traders, as lang/pl.js joins them; see there for the form of an entry.

import { plural } from './plural.js'
import { itemCase } from './items-pl.js'

// A task's count, like "3/25", reads "3 of 25", so its word takes the form its goal gives it
const ofGoal = (count, one, many) => count + ' ' + plural(Number(String(count).split('/')[1]), one, many, many)
// "you did" as Polish says it by who did it
const by = (boy, girl) => ({ boy, girl })

export const PL_ERRANDS = {
  // Who they are; personal names stay, the Trader and the Trainer are pl-tabs.js's
  'Super Nerd Miguel': 'Superkujon Miguel',
  'Museum Scientist': 'Naukowiec z muzeum',
  Museum: 'Muzeum',
  'Cinnabar Lab Scientist': 'Naukowiec z Cinnabar Lab',
  'Girl in Celadon Mansion': 'Dziewczynka z Celadon Mansion',
  'Celadon girl': 'Dziewczynka z Celadon',
  'Karate Master': 'Mistrz Karate',
  'Magikarp Salesman': 'Sprzedawca Magikarpów',
  Salesman: 'Sprzedawca',
  'Girl from Cerulean': 'Dziewczynka z Cerulean',
  'Cerulean girl': 'Dziewczynka z Cerulean',
  'Trainer on Nugget Bridge': 'Trener na Nugget Bridge',
  'Officer Jenny': 'Oficer Jenny',
  'Scientist in Cinnabar Mansion': 'Naukowiec z Cinnabar Mansion',
  'Mr. Psychic': 'Pan Psychic',
  'after your rival on Nugget Bridge': 'po Twoim rywalu na Nugget Bridge',
  'once Silph Co. is freed': 'gdy Silph Co. zostanie uwolnione',
  'Hiya! I\'m a Pokémon! ...No, wait, I\'m Bill! An experiment went wrong and mixed me up with a Clefairy. Could you run my Cell Separation System? ...There, I\'m me again!': 'Hej! Jestem Pokémonem! ...Nie, chwila, jestem Bill! Eksperyment się nie udał i pomieszał mnie z Clefairy. Uruchomisz mój System Rozdzielania Komórek? ...Proszę, znowu jestem sobą!',
  'Thanks a bunch! Take this S.S. Ticket: the S.S. Anne is in Vermilion Harbor, and its captain is a friend of mine.': 'Wielkie dzięki! Weź ten S.S. Ticket: S.S. Anne stoi w Vermilion Harbor, a jej kapitan to mój przyjaciel.',
  'This burnt-out mansion was a lab once. Look what I found in the rubble: the Secret Key to Blaine\'s gym!': 'Ta spalona rezydencja była kiedyś laboratorium. Zobacz, co znalazłem w gruzach: Secret Key do Sali Blaine\'a!',
  'Take it to Blaine. He locks himself in to think up quizzes, they say.': 'Zanieś go Blaine\'owi. Podobno zamyka się, żeby wymyślać quizy.',
  '...I knew you would come. I saw it in a dream: the one who freed Saffron from Team Rocket.': '...Wiedziałem, że przyjdziesz. Widziałem to we śnie: osobę, która uwolniła Saffron od Zespołu R.',
  'Take this TM29 Psychic. My mind told me you would need it.': 'Weź ten TM29 Psychic. Mój umysł podpowiedział mi, że będzie Ci potrzebny.',
  '{who} at {place}': '{who}, {place}',

  // What they ask, with the count so far
  'Dig for fossils: {count} turns of work': (v) => 'Kop skamieniałości: ' + ofGoal(v.count, 'tury', 'tur') + ' pracy',
  'Dig out the other fossil: {count} turns of work': (v) => 'Wykop drugą skamieniałość: ' + ofGoal(v.count, 'tury', 'tur') + ' pracy',
  'Catch Rock-type mons for the Pewter Museum: {count}': 'Złap mony typu kamiennego dla Pewter Museum: {count}',
  'The Cinnabar Lab revives your fossil: {count} of work': 'Cinnabar Lab ożywia Twoją skamieniałość: {count} pracy',
  'Show you care for your mons: {count} pets and feeds': (v) => 'Pokaż, że dbasz o swoje mony: ' + ofGoal(v.count, 'głaskania i karmienia', 'głaskań i karmień'),
  'Prove your strength to the Saffron Dojo: {count} wild mons worn out before they land a hit': (v) =>
    'Udowodnij swoją siłę w Saffron Dojo: ' + ofGoal(v.count, 'dzikiego mona osłabionego, zanim Cię trafi', 'dzikich monów osłabionych, zanim Cię trafią'),
  ', which counts only while wild mons hit back (/pokemon foes)': ', liczone tylko, gdy dzikie mony oddają ciosy (/pokemon foes)',
  'Show Bulbasaur how you care for your mons: {count} pets and feeds': (v) => 'Niech Bulbasaur zobaczy, jak dbasz o swoje mony: ' + ofGoal(v.count, 'głaskania i karmienia', 'głaskań i karmień'),
  'Trade {a} for their {gives}': 'Wymień {mon} na {gives}',

  // What they say when met, and when they thank you
  "Hey, these fossils are mine! ...Fine, they're stuck fast. Dig with me for 25 turns of your work and we'll share.":
    'Hej, te skamieniałości są moje! …No dobra, siedzą na amen. Kop ze mną przez 25 tur swojej pracy, to się podzielimy.',
  'We did it, two fossils! Pick one, and I keep the other for now.': 'Udało się, dwie skamieniałości! Wybierz jedną, a drugą na razie zatrzymam.',
  "You again! I can't get the other fossil out on my own. Another 25 turns of digging?": 'Znowu Ty! Sam nie wyciągnę drugiej skamieniałości. Jeszcze 25 tur kopania?',
  "There, it's out. Take it, it's yours. The Cinnabar Lab can bring it back to life!": 'No, wyszła. Bierz, jest Twoja. Cinnabar Lab może przywrócić ją do życia!',
  'You beat Brock, so you know your rocks! Catch 3 Rock-type mons, and the museum will trust you with one of its finds.':
    'Brock już Ci uległ, więc na skałach się znasz! Złap 3 mony typu kamiennego, a muzeum powierzy Ci jedno ze swoich znalezisk.',
  'Splendid! Take this Old Amber. There is a mon inside, they say. The Cinnabar Lab would know.':
    'Znakomicie! Proszę, oto Stary Bursztyn. Podobno kryje w sobie mona. Cinnabar Lab będzie wiedzieć więcej.',
  "A fossil! I can bring it back to life. Leave it with me, and in 3 hours of your work it's done.":
    'Skamieniałość! Mogę przywrócić ją do życia. Zostaw ją u mnie, a po 3 godzinach Twojej pracy wszystko będzie gotowe.',
  "It's alive! Here, your mon from long ago.": 'Żyje! Proszę, oto Twój mon sprzed wieków.',
  'My Eevee needs a trainer who cares. Pet and feed your mons 10 times, and I will know it should go with you.':
    'Moje Eevee potrzebuje kogoś, kto naprawdę o nie zadba. Pogłaszcz i nakarm swoje mony 10 razy, a będę wiedziała, że może pójść z Tobą.',
  "You're so kind! Eevee, go with them. A stone will show what it becomes.": by(
    'Jesteś taki dobry! Eevee, idź z nim. Kamień pokaże, w co się zmieni.',
    'Jesteś taka dobra! Eevee, idź z nią. Kamień pokaże, w co się zmieni.',
  ),
  'Hwaah! You beat Sabrina, but can you fight? Wear out 10 wild mons before they land a single hit on you, then come to my dojo!':
    'Hwaah! Sabrina padła przed Tobą, ale czy umiesz się bić? Osłab 10 dzikich monów, zanim choć raz Cię trafią, a potem przyjdź do mojego dojo!',
  'Hiyah! You are strong. Take one of my fighting mons!': 'Hiyah! Siły Ci nie brakuje. Weź jednego z moich bojowych monów!',
  'Hello there! A secret deal, just for you: a Magikarp, only 500 ¥! ...No money? Take it anyway. No refunds!':
    'Witam, witam! Tajna okazja, tylko dla Ciebie: Magikarp, jedyne 500 ¥! …Nie masz kasy? Bierz i tak. Zwrotów nie przyjmuję!',
  'Treat it well! It may grow into something big. Maybe.': 'Dbaj o niego! Może wyrośnie na coś wielkiego. Może.',
  "My Bulbasaur won't listen to anyone. If it sees how kind you are to your mons, maybe it will go with you. Pet and feed them 15 times!":
    'Mój Bulbasaur nikogo nie słucha. Jeśli zobaczy, jak troszczysz się o swoje mony, może pójdzie z Tobą. Pogłaszcz je i nakarm 15 razy!',
  'Bulbasaur trusts you now. Please take good care of it!': 'Bulbasaur już Ci ufa. Proszę, dbaj o niego!',
  'This Charmander is too weak for me. I left it here to wait for a trainer who wants it.': 'Ten Charmander jest dla mnie za słaby. Zostawiłem go tu, niech czeka na trenera, który go zechce.',
  "Take it. It'll be happier with you than it ever was with me.": 'Bierz go. Z Tobą będzie szczęśliwszy, niż kiedykolwiek był ze mną.',
  'The Squirtle Squad caused trouble all over town, but their leader has turned over a new leaf.': 'Squirtle Squad narozrabiało w całym mieście, ale ich herszt wyszedł na prostą.',
  'You beat Lt. Surge! Squirtle wants to go with a trainer like you. Take care of it!': 'Lt. Surge przegrał z Tobą! Squirtle chce iść z kimś takim jak Ty. Dbaj o niego!',
  "I'm looking for {a}. Trade me one, and my {gives} goes with you!": 'Szukam mona: {mon}. Oddaj mi swojego, a mój {gives} pójdzie z Tobą!',
  'Thanks, pal! Take good care of my {gives}.': by('Dzięki, kolego! Dbaj dobrze o mojego {gives}.', 'Dzięki, koleżanko! Dbaj dobrze o mojego {gives}.'),
  "Oh, you have {aGives} of your own! I was hoping to trade mine for {a}, but it looks like you're set. Take good care of it!":
    'O, masz już własnego {gives}! Liczyłem, że wymienię swojego na {mon}, ale widzę, że niczego Ci nie brakuje. Dbaj o niego dobrze!',
  "It's ready for you!": 'Gotowe, czeka na Ciebie!',
  'Good choice!': 'Dobry wybór!',

  // Their toasts and journal lines
  '💬 {who}: “{words}”': '💬 {who}: „{words}”',
  '💬 {who}: “{words}”{task}': '💬 {who}: „{words}”{task}',
  '💬 {who}: “{words}” {after}': '💬 {who}: „{words}” {after}',
  "Someone along the way asked you for a hand. Their task moves on as you work, and the Today strip's ▾ lists it.":
    'Ktoś po drodze poprosił Cię o pomoc. Jego zlecenie posuwa się naprzód, gdy pracujesz, a ▾ na pasku Dziś je pokazuje.',
  'Someone along the way asked you for a hand. Their task moves on as you work, and /pokemon today lists it.':
    'Ktoś po drodze poprosił Cię o pomoc. Jego zlecenie posuwa się naprzód, gdy pracujesz, a /pokemon today je pokazuje.',
  'Met {who}': 'Spotkanie: {who}',
  'from {who}': '(od: {who})',
  'back from the Cinnabar Lab': '(zwrot z Cinnabar Lab)',
  'Revived from the {fossil} at the Cinnabar Lab': (v) => 'Ożywiony ze ' + itemCase(v.fossil, 'of') + ' w Cinnabar Lab',
  'A gift from the {who} at {at}': 'Prezent od: {who}, {at}',
  'Given by the {who} at {at}': 'Prezent od: {who}, {at}',
  'Traded for {a} at {at}': 'Z wymiany za {mon}, {at}',
  'Traded {name} to the Trader at {at} for {gives}': 'Wymiana z Handlarzem, {at}: {name} za {gives}',
  'You took the {item}.': by('Wziąłeś {item}.', 'Wzięłaś {item}.'),
  '{name} came back to you!': '{name} wrócił do Ciebie!',
  'You have {a} already? Then take this Rare Candy instead!': 'Masz już {name}? To weź zamiast niego Rare Candy!',
  '{name} is already in your box, so it is marked in your Pokédex.': '{name} jest już w Twoim Boxie, więc zostaje tylko zapisany w Pokédexie.',
  '{name} (Lv. {level}) joined your box!': '{name} (Lv. {level}) dołącza do Twojego Boxa!',

  // Picking what they give, the Bag's lines, and the Take and Trade buttons
  'the {fossil}': '{fossil}',
  // The tip over a person, their task and what it gives
  '{task}. In return: {reward}.': '{task}. W zamian: {reward}.',
  'Trade {a} for their {gives} on their day in the Pokémon tab, or with /pokemon pick {wants}.':
    'Wymień {mon} na {gives}, gdy Handlarz jest na miejscu: w zakładce Pokémon albo przez /pokemon pick {wants}.',
  'Take {rewards} in the Pokémon tab, or with /pokemon pick.': 'Odbierz {rewards} w zakładce Pokémon albo przez /pokemon pick.',
  'Pick {picks} in the Pokémon tab, or with /pokemon pick.': 'Wybierz {picks} w zakładce Pokémon albo przez /pokemon pick.',
  'Trade {a} for their {gives} on their day with /pokemon pick {wants}.': 'Wymień {mon} na {gives}, gdy Handlarz jest na miejscu, przez /pokemon pick {wants}.',
  'Take {rewards} with /pokemon pick.': 'Odbierz {rewards} przez /pokemon pick.',
  'Pick {picks} with /pokemon pick.': 'Wybierz {picks} przez /pokemon pick.',
  trade: 'wymień',
  take: 'odbierz',
  pick: 'wybierz',
  '🎁 Take': '🎁 Odbierz',
  '🎁 Take both': '🎁 Odbierz oba',
  '🎁 Take all {n}': '🎁 Odbierz wszystkie ({n})',
  'All of them are yours, with one Take.': 'Wszystkie są Twoje, jednym Odbierz.',
  Take: 'Weź',
  or: 'albo',
  '🔁 Make the trade': '🔁 Wymień się',
  '🔁 {wants} ➜ {gives}': '🔁 {wants} ➜ {gives}',
  'You give': 'Oddajesz',
  'You get': 'Dostajesz',
  "You don't have one yet. Catch one and come back, the Trader will wait.": 'Nie masz go jeszcze. Złap go i wróć tutaj, Handlarz poczeka.',
  'Yes, trade {mon}': 'Tak, wymień {mon}',

  // /pokemon pick
  'Errands wait while Cozy mode is on.': 'Zlecenia czekają, póki jest włączony tryb Cozy.',
  "That's been taken already.": 'To już zostało odebrane.',
  'Nobody is waiting on a pick of yours.': 'Nikt nie czeka na Twój wybór.',
  'Nothing waiting goes by that name. {hint}': 'Nic z tego, co czeka, nie nazywa się tak. {hint}',
  'Pick {picks}, like /pokemon pick {first}.': 'Wybierz {picks}, np. /pokemon pick {first}.',
  'The {item} waits for your Bag to open.': '{item} czeka na otwarcie Plecaka.',
  '{rewards} waits for your Bag to open.': '{rewards} czeka na otwarcie Plecaka.',
  '{rewards} wait for your Bag to open.': '{rewards} czekają na otwarcie Plecaka.',
  'You took the {item}. The Cinnabar Lab can bring it back to life.': by('Wziąłeś {item}. Cinnabar Lab może ożywić tę skamieniałość.', 'Wzięłaś {item}. Cinnabar Lab może ożywić tę skamieniałość.'),
  'You picked {name}.': by('Wybrałeś {name}.', 'Wybrałaś {name}.'),
  "{wants} isn't in your box. Bring one to trade for {gives}.": 'W Twoim Boxie nie ma: {wants}. Zdobądź takiego, by wymienić go na {gives}.',
  'You have {a} already, so the trade waits.': 'Masz już {name}, więc wymiana poczeka.',
  'Trading {name} away for {gives} takes it out of your box for good. /pokemon pick {wants} confirm trades it.':
    'Wymiana {name} na {gives} zabierze go z Twojego Boxa na zawsze. /pokemon pick {wants} confirm go wymienia.',
  'Trading {name} away for {gives} takes it out of your box for good. Its Yes button trades it.': 'Wymiana {name} na {gives} zabierze go z Twojego Boxa na zawsze. Przycisk Tak go wymienia.',
  'You traded {name} for {gives}.': by('Wymieniłeś {name} na {gives}.', 'Wymieniłaś {name} na {gives}.'),

  // The truck at Vermilion Harbor
  Truck: 'Ciężarówka',
  '🚚 Truck': '🚚 Ciężarówka',
  '🔍 Look under the truck': '🔍 Zajrzyj pod ciężarówkę',
  'An old truck stands by the pier. They say something hides under it...': 'Przy molo stoi stara ciężarówka. Podobno coś się pod nią ukrywa…',
  'The old truck is back by the pier, and something pink glimmers under it!': 'Stara ciężarówka znów stoi przy molo, a pod nią coś różowo połyskuje!',
  '🔩 Under the truck: a rusty bolt, and nothing else.': '🔩 Pod ciężarówką: zardzewiała śruba i nic więcej.',
  'Looked under the truck at Vermilion Harbor: only a rusty bolt': 'Pod ciężarówką w Vermilion Harbor była tylko zardzewiała śruba',
  'Found under the truck at Vermilion Harbor': 'Znaleziony pod ciężarówką w Vermilion Harbor',
  '✨ Something pink zipped out from under the truck: Mew! It played with {mon} a while, then flew off.': '✨ Spod ciężarówki wystrzeliło coś różowego: Mew! {mon} i Mew bawiły się chwilę razem, a potem Mew odleciał.',
  'Mew played with {mon} under the truck at Vermilion Harbor': 'Pod ciężarówką w Vermilion Harbor {mon} i Mew bawiły się razem',
  'where Mew played': 'tam, gdzie bawił się Mew',
  'Someone just looked under the truck.': 'Ktoś właśnie zajrzał pod ciężarówkę.',
  'Your save is being restored: look again in a moment.': 'Twój zapis jest właśnie przywracany: zajrzyj ponownie za chwilę.',
  '✨ Something pink was under the truck: Mew!': '✨ Pod ciężarówką było coś różowego: Mew!',
  'No truck to look under at Vermilion Harbor today.': 'Dziś w Vermilion Harbor nie ma ciężarówki, pod którą można zajrzeć.',
  'The truck at Vermilion Harbor': 'Ciężarówka w Vermilion Harbor',
}
