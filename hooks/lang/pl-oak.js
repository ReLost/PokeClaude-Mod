// The Polish words of Professor Oak's news, what a happening means, the tabs' first looks, his week's call and ratings, and the outfits and what earns them, as lang/pl.js joins them; see there for the form of an entry.

import { plural } from './plural.js'
import { leaderTitled, whom } from './cases.js'
import { typePl } from './types-pl.js'
import { itemCase } from './items-pl.js'

// Who gave a reward or a key item, as Polish says "from" them: a place, or a person
const GIVERS = {
  'the Rocket Hideout': 'z Kryjówki Zespołu R',
  Channeler: 'od Channelerki',
  'Mr. Fuji': 'od pana Fuji',
  'Silph Co. Worker': 'od pracownika Silph Co.',
  'the President of Silph Co.': 'od prezesa Silph Co.',
  'the Game Corner': 'z Game Corner',
  'the old mansion': 'ze starej rezydencji',
  Giovanni: 'od Giovanniego',
  "the S.S. Anne's captain": 'od kapitana S.S. Anne',
  Kurt: 'od Kurta',
  Lance: "od Lance'a",
  'the Kimono Girls': 'od Tancerek w kimonach',
  "the Radio Tower's director": 'od dyrektora Radio Tower',
  Tracey: 'od Traceya',
  "Mandarin Island's Pokémon Center": 'z Centrum Pokémon na Mandarin Island North',
}
const fromWho = (who) => GIVERS[who] ?? 'od ' + who
// A number of years, as Polish counts them, "rok" for one
const yearsPl = (n) => (n === 1 ? 'Rok' : n + ' ' + plural(n, 'rok', 'lata', 'lat'))
const daysPl = (n) => n + ' ' + plural(n, 'dzień', 'dni', 'dni')
const monthsPl = (n) => n + ' ' + plural(n, 'miesiąc', 'miesiące', 'miesięcy')

// A Bug's lore, its last words hanging on the mode and the Bag
const BUG = 'A Bug crawled out of a failed command! Each command that works hits it, and each one that fails heals it. Wear it out, then catch it.'
const BUG_PL = 'Z nieudanego polecenia wypełzł Bug! Każde udane polecenie go rani, a każde nieudane leczy. Osłab go, a potem złap.'

export const PL_OAK = {
  // A legend come at its place
  '{name}, a legendary mon! One like it comes once in a long while: wear it out, then throw the best ball you have.':
    '{name}, legendarny mon! Taki trafia się raz na długi czas: osłab go i rzuć najlepszym ballem, jaki masz.',
  // A heat wave of passing tests
  'A heat wave! Your work is on fire. Something fiery stirs in weather like this.':
    'Upał! Twoja praca aż płonie. W taką pogodę budzi się coś ognistego.',
  // The streak's weekends
  "Your streak counts your days of work. A weekend off never breaks it, so rest easy, and a Saturday or Sunday you do sit down to work counts too.":
    'Twój streak liczy dni pracy. Weekend bez pracy nigdy go nie przerywa, więc odpoczywaj spokojnie, a sobota czy niedziela, w którą jednak usiądziesz do pracy, też się liczy.',
  // The legendary mons: Oak's word of the one ahead, and the Legend Radar
  "A Legend Radar, for the legend you met! It marks where the legendary mons live on the map, lists each in the Pokédex with when and where it may come, and the Today strip tells when one is near.":
    "Radar legend za spotkaną legendę! Zaznacza na mapie, gdzie mieszkają legendarne mony, wypisuje każdego w Pokédexie z tym, kiedy i gdzie może przyjść, a pasek Dziś mówi, gdy któryś jest w pobliżu.",
  "A Legend Radar, for the legend you met! /pokemon dex lists each legendary mon with when and where it may come, and /pokemon today tells when one is near.":
    "Radar legend za spotkaną legendę! /pokemon dex wypisuje każdego legendarnego mona z tym, kiedy i gdzie może przyjść, a /pokemon today mówi, gdy któryś jest w pobliżu.",
  "Tomorrow the journey comes to {place}. They say something legendary lives there…":
    "Jutro podróż dotrze do miejsca {place}. Podobno mieszka tam coś legendarnego…",
  "with the first legendary mon you meet":
    "z pierwszym spotkanym legendarnym monem",
  "Shows where the legendary mons live and when they may come: on the map, in the Pokédex, and in the Today strip":
    "Pokazuje, gdzie mieszkają legendarne mony i kiedy mogą przyjść: na mapie, w Pokédexie i na pasku Dziś",
  'Tomorrow the journey comes to {place}, where {mon} was seen. Keep working there, and it may come!':
    'Jutro podróż dotrze do miejsca {place}, gdzie mieszka {mon}. Pracuj tam, a może się pojawić!',
  // Oak offering the first buddy
  '{name} is Lv. {level}, strong enough to be your buddy! As a buddy it walks beside {lead} in a row of its own, plays with it, and helps it in battle.':
    '{name} ma Lv. {level} i jest dość silny, by zostać Twoim buddy! Jako buddy będzie chodzić obok {lead} w swoim rzędzie, bawić się z nim i pomagać mu w walce.',
  '{name} is Lv. {level}, strong enough to be your buddy! /pokemon buddy {key} makes it walk beside {lead} in the Pokémon pane, which /pokemon pane opens, play with it, and help it in battle.':
    '{name} ma Lv. {level} i jest dość silny, by zostać Twoim buddy! /pokemon buddy {key} sprawi, że będzie chodzić obok {lead} w panelu Pokémon, który otwiera /pokemon pane, bawić się z nim i pomagać mu w walce.',
  '☆ Make {name} your buddy': '☆ {name} jako buddy',
  // His buttons to the tabs
  '📕 Open the Pokédex': '📕 Otwórz Pokédex',
  '🪪 Open the Trainer Card': '🪪 Otwórz Kartę Trenera',
  '🎒 Open the Bag': '🎒 Otwórz Plecak',
  '🌱 Open the Garden': '🌱 Otwórz Ogród',
  '📓 Open the Journal': '📓 Otwórz Dziennik',
  '👥 Open the Party': '👥 Otwórz Drużynę',
  '⚙ Open Settings': '⚙ Otwórz Ustawienia',
  '🗺 Open the map': '🗺 Otwórz mapę',
  '📦 Open the Box': '📦 Otwórz Box',
  '💌 Open Friends': '💌 Otwórz Znajomych',
  '🏟 Open the Gyms': '🏟 Otwórz Sale',
  '🎨 Try it on': '🎨 Przymierz',

  // Each Trainer level as it opens, Fast Travel, and the Bag and Journal moved
  'Your Box and Pokédex are open! The Box keeps every mon you raise, and the Pokédex counts each kind you have seen and caught.':
    'Twój Box i Pokédex są otwarte! Box przechowuje każdego mona, którego wychowasz, a Pokédex liczy każdy widziany i złapany gatunek.',
  "The Bicycle is yours, for your 15-day streak! On it, wild mons come every 15 to 30 minutes of work, not 20 to 40, and once an afternoon you ride it across the scene. Rather walk? Settings puts it away, and brings it back.":
    "Rower jest Twój, za 15-dniową serię! Na rowerze dzikie mony pojawiają się co 15–30 minut pracy, a nie co 20–40, a raz po południu przejeżdżasz nim przez scenę. Wolisz chodzić? Ustawienia go odkładają i przywracają.",
  "The Bicycle is yours, for your 15-day streak! On it, wild mons come every 15 to 30 minutes of work, not 20 to 40, and once an afternoon you ride it across the scene. Rather walk? /pokemon bicycle off puts it away, and on brings it back.":
    "Rower jest Twój, za 15-dniową serię! Na rowerze dzikie mony pojawiają się co 15–30 minut pracy, a nie co 20–40, a raz po południu przejeżdżasz nim przez scenę. Wolisz chodzić? /pokemon bicycle off go odkłada, a on przywraca.",
  'Your Trainer Card is ready, with Friends and the Gyms! The Card shows your records, your next goals, and the Card partner you pick, and a gym opens once a mon of yours is strong enough.':
    'Twoja Karta Trenera jest gotowa, a z nią Znajomi i Sale! Karta pokazuje Twoje rekordy, kolejne cele i wybranego przez Ciebie Partnera Karty, a Sala otwiera się, gdy któryś z Twoich monów jest dość silny.',
  'Your Bag is open! Items come from catches, Bugs, and presents, and key items come as you go.':
    'Twój Plecak jest otwarty! Przedmioty przynoszą złapania, Bugi i prezenty, a przedmioty kluczowe przychodzą z czasem.',
  'A Garden for you! Plant berries, your work waters them, and a ripe berry fills twice as much. And now and then I will borrow a mon of your Box for a day of study, sending it back with a gift.': 'Ogród dla Ciebie! Sadź jagody, Twoja praca je podlewa, a dojrzała jagoda syci dwa razy bardziej. A od czasu do czasu pożyczę mona z Twojego Boxa na dzień badań i odeślę go z prezentem.',
  'A Garden for you! Your work waters its berries, auto garden plants and picks them, and a ripe berry fills twice as much; /pokemon garden shows it. And now and then I will borrow a mon of your Box for a day of study, sending it back with a gift.':
    'Ogród dla Ciebie! Twoja praca podlewa jagody, automatyczny ogród je sadzi i zbiera, a dojrzała jagoda syci dwa razy bardziej; /pokemon garden go pokazuje. A od czasu do czasu pożyczę mona z Twojego Boxa na dzień badań i odeślę go z prezentem.',
  'Your Journal is open! It has written down your days with your mons from the start, and sums each one up.': 'Twój Dziennik jest otwarty! Od początku zapisuje Twoje dni z monami i podsumowuje każdy z nich.',
  'Buddies! A mon of Lv. 30 or more can walk beside yours and play with it. Buddy, on its card in the Box, picks one.':
    'Buddy! Mon na Lv. 30 lub wyższym może chodzić obok Twojego i bawić się z nim. Wybierasz go przyciskiem Buddy na jego karcie w Boxie.',
  'Buddies! A mon of Lv. 30 or more can walk beside yours, play with it, and help it in battle. The Party tab picks them. And my incubator is yours: an Egg beside the one you carry, warmed as you work.':
    'Buddy! Mon na Lv. 30 lub wyższym może chodzić obok Twojego, bawić się z nim i pomagać mu w walce. Wybierasz go w zakładce Drużyna. A mój inkubator jest do Twojej dyspozycji: jajko obok tego, które nosisz, ogrzewane Twoją pracą.',
  'Buddies! A mon of Lv. 30 or more can walk beside yours in the Pokémon pane, which /pokemon pane opens, and play with it. /pokemon buddy <mon> picks one.':
    'Buddy! Mon na Lv. 30 lub wyższym może chodzić obok Twojego w panelu Pokémon (otwiera go /pokemon pane) i bawić się z nim. Wybierasz go przez /pokemon buddy <mon>.',
  'Buddies! A mon of Lv. 30 or more can walk beside yours in the Pokémon pane, which /pokemon pane opens, play with it, and help it in battle. /pokemon buddy <mon> picks one. And my incubator is yours: an Egg beside the one you carry, warmed as you work.':
    'Buddy! Mon na Lv. 30 lub wyższym może chodzić obok Twojego w panelu Pokémon (otwiera go /pokemon pane), bawić się z nim i pomagać mu w walce. Wybierasz go przez /pokemon buddy <mon>. A mój inkubator jest do Twojej dyspozycji: jajko obok tego, które nosisz, ogrzewane Twoją pracą.',
  'Daily quests! Three small goals a day, in /pokemon today and /pokemon quests.': 'Dzienne zadania! Trzy małe cele dziennie, w /pokemon today i /pokemon quests.',
  'Challenge is yours now! /pokemon rematch takes on a leader you beat again, once a day each, /pokemon tower starts a Battle Tower streak, and /pokemon nuzlocke turns on Nuzlocke, where a mon that faints is lost for good.':
    'Wyzwanie należy teraz do Ciebie! /pokemon rematch to rewanż z pokonanym Liderem, raz dziennie z każdym, /pokemon tower zaczyna serię w Battle Tower, a /pokemon nuzlocke włącza Nuzlocke, w którym mon, który zemdleje, przepada na dobre.',
  "Fast Travel is open! Once a day /pokemon travel flies you to any place you've worked a day at, for its wild Pokémon and whoever waits there; /pokemon map lists them.": {
    boy: 'Szybka Podróż otwarta! Raz dziennie /pokemon travel zabierze Cię do każdego miejsca, w którym przepracowałeś dzień, po jego dzikie Pokémony i tych, którzy tam czekają; /pokemon map je wypisuje.',
    girl: 'Szybka Podróż otwarta! Raz dziennie /pokemon travel zabierze Cię do każdego miejsca, w którym przepracowałaś dzień, po jego dzikie Pokémony i tych, którzy tam czekają; /pokemon map je wypisuje.',
  },
  "📋 Show today's quests": '📋 Pokaż dzisiejsze zadania',
  "Daily quests! Three small goals a day, in the Today strip's ▾.": 'Dzienne zadania! Trzy małe cele dziennie, pod ▾ na pasku Dziś.',
  'Challenge is yours now! The leaders you beat take rematches, once a day each, and the Battle Tower waits for a streak: both in the Gyms tab. And Nuzlocke waits in Settings, where a mon that faints is lost for good.':
    'Wyzwanie należy teraz do Ciebie! Pokonani Liderzy przyjmą rewanż, raz dziennie każdy, a Battle Tower czeka na Twoją serię: jedno i drugie w zakładce Sale. A w Ustawieniach czeka Nuzlocke, w którym mon, który zemdleje, przepada na dobre.',
  "Fast Travel is open! Once a day you can fly to any place you've worked a day at, for its wild Pokémon and whoever waits there.": {
    boy: 'Szybka Podróż otwarta! Raz dziennie możesz polecieć do każdego miejsca, w którym przepracowałeś dzień, po jego dzikie Pokémony i tych, którzy tam czekają.',
    girl: 'Szybka Podróż otwarta! Raz dziennie możesz polecieć do każdego miejsca, w którym przepracowałaś dzień, po jego dzikie Pokémony i tych, którzy tam czekają.',
  },
  'Your Bag opens at Trainer Lv. 5 now, and it is yours! The Journal now opens at Lv. 7. It still writes your days down meanwhile, all there for you once it opens.':
    'Plecak otwiera się teraz na poziomie trenera 5 i już jest Twój! Dziennik otwiera się teraz na poziomie 7. Do tego czasu nadal zapisuje Twoje dni i wszystko będzie na Ciebie czekać, gdy się otworzy.',

  // A level that opens more than one tab, a word for each
  'Trainer Lv. 2! Your Box is open: it keeps every mon you raise, and a click on one shows it, or trades it to a friend as a code.':
    'Poziom trenera 2! Twój Box jest otwarty: przechowuje każdego mona, którego wychowasz, a kliknięcie w jednego pokazuje go albo wysyła go znajomemu jako kod.',
  'Trainer Lv. 2! Your Box is open: it keeps every mon you raise, and a click on one shows it.':
    'Poziom trenera 2! Twój Box jest otwarty: przechowuje każdego mona, którego wychowasz, a kliknięcie w jednego go pokazuje.',
  'Trainer Lv. 2! Your Box is open: /pokemon box lists every mon you raise, /pokemon <mon> shows one, and /pokemon trade <mon> trades one to a friend as a code.':
    'Poziom trenera 2! Twój Box jest otwarty: /pokemon box wypisuje każdego mona, którego wychowasz, /pokemon <mon> pokazuje wybranego, a /pokemon trade <mon> wysyła go znajomemu jako kod.',
  'Trainer Lv. 2! Your Box is open: /pokemon box lists every mon you raise, and /pokemon <mon> shows one.':
    'Poziom trenera 2! Twój Box jest otwarty: /pokemon box wypisuje każdego mona, którego wychowasz, a /pokemon <mon> pokazuje wybranego.',
  'And your Party: up to five mons of your Box come out of their Poké Balls to work beside yours as Claude starts a subagent.':
    'A także Twoja Drużyna: do pięciu monów z Twojego Boxa wychodzi ze swoich Pokéballi, by pracować obok Twojego, gdy Claude uruchamia subagenta.',
  'And your Party: up to five mons of your Box come out of their Poké Balls to work beside yours as Claude starts a subagent. /pokemon party picks them.':
    'A także Twoja Drużyna: do pięciu monów z Twojego Boxa wychodzi ze swoich Pokéballi, by pracować obok Twojego, gdy Claude uruchamia subagenta. Wybierasz ich przez /pokemon party.',
  'And your Pokédex is open: it counts each kind you have seen and caught, and the mon of the day is one to look out for.':
    'A Twój Pokédex jest otwarty: liczy każdy widziany i złapany gatunek, a za monem dnia warto się rozglądać.',
  'And your Pokédex is open: /pokemon dex counts each kind you have seen and caught, and the mon of the day is one to look out for.':
    'A Twój Pokédex jest otwarty: /pokemon dex liczy każdy widziany i złapany gatunek, a za monem dnia warto się rozglądać.',
  'Trainer Lv. 3! Your Trainer Card is ready: your records, your ribbons, and your next goals.': 'Poziom trenera 3! Twoja Karta Trenera jest gotowa: Twoje rekordy, wstęgi i kolejne cele.',
  'Friends are open too: swap codes with other trainers, and their partners drop by with a gift now and then.':
    'Otwiera się też zakładka Znajomi: wymieniaj się kodami z innymi trenerami, a ich partnerzy od czasu do czasu wpadną z prezentem.',
  'Trainer Lv. 3! Your Trainer Card is ready: /pokemon card shows your records, your ribbons, and your next goals.':
    'Poziom trenera 3! Twoja Karta Trenera jest gotowa: /pokemon card pokazuje Twoje rekordy, wstęgi i kolejne cele.',
  'Friends are open too: /pokemon friend swaps codes with other trainers, and their partners drop by with a gift now and then.':
    'Otwiera się też zakładka Znajomi: przez /pokemon friend wymieniasz się kodami z innymi trenerami, a ich partnerzy od czasu do czasu wpadną z prezentem.',
  'Welcome back! What your Trainer level opened while you were in Cozy mode is yours now: {opens}.':
    'Witaj z powrotem! To, co Twój poziom trenera otworzył w trybie Cozy, jest teraz Twoje: {opens}.',
  'And the Gyms: each opens once a mon of yours is strong enough, and the Gyms tab tells who to bring.': 'I Sale: każda otwiera się, gdy któryś z Twoich monów jest dość silny, a zakładka Sale podpowiada, kogo zabrać.',
  'And the Gyms: each opens once a mon of yours is strong enough, and /pokemon gyms tells who to bring.': 'I Sale: każda otwiera się, gdy któryś z Twoich monów jest dość silny, a /pokemon gyms podpowiada, kogo zabrać.',

  // What was won along the way: a story beat's reward, a badge, and the Hall of Fame
  'the {item}': '{item}',
  // The first focus, told once
  'Focus! Nothing wild will come while it lasts, and your rival and Team Rocket keep their distance; only the big news still toasts. The pane goes quiet too: its buttons shrink to icons, the Today strip comes down to Today alone, and the minutes left stand over the 🎧. It ends by itself, or with focus off.': 'Skupienie! Dopóki trwa, nie przyjdzie nic dzikiego, a Twój rywal i Zespół R trzymają się z daleka; powiadomienia dostaniesz już tylko o ważnych wieściach. Panel też cichnie: przyciski kurczą się do ikon, pasek Dziś zostaje sam, a nad 🎧 widać pozostałe minuty. Skupienie kończy się samo albo przez focus off.',
  'Focus! Nothing wild will come while it lasts, and your rival and Team Rocket keep their distance; only the big news still toasts. It ends by itself, or with /pokemon focus off.':
    'Skupienie! Dopóki trwa, nie przyjdzie nic dzikiego, a Twój rywal i Zespół R trzymają się z daleka; powiadomienia dostaniesz już tylko o ważnych wieściach. Skupienie kończy się samo albo przez /pokemon focus off.',
  'Focus! Nothing wild will come while it lasts; only the big news still toasts. It ends by itself, or with /pokemon focus off.':
    'Skupienie! Dopóki trwa, nie przyjdzie nic dzikiego; powiadomienia dostaniesz już tylko o ważnych wieściach. Skupienie kończy się samo albo przez /pokemon focus off.',
  // Who's that Pokémon? once a week
  "Who's that Pokémon? Look at this shadow!": 'Co to za Pokémon? Spójrz na ten cień!',
  "Who's that Pokémon? A hint: it's {types} type.": 'Co to za Pokémon? Podpowiedź: to typ {types}.',
  'Pick its name below.': 'Wybierz jego imię poniżej.',
  '/pokemon guess <name> answers: {names}.': 'Odpowiedz przez /pokemon guess <imię>: {names}.',
  "Correct! It's {mon}! Here, a berry for a sharp eye.": 'Brawo! To {mon}! Proszę, jagoda za bystre oko.',
  "Ah, not quite! It's {mon}. You'll get the next one.": 'Ach, niezupełnie! To {mon}. Następnym razem się uda.',
  "Last time's Who's that Pokémon? It was {mon}!": 'Ostatnie „Co to za Pokémon?”: to był {mon}!',
  "Professor Oak has no Who's that Pokémon? waiting for you now.": 'Profesor Oak nie ma teraz dla Ciebie zagadki „Co to za Pokémon?”.',
  'Pick one of the names Professor Oak gave: {names}.': 'Wybierz jedno z imion od Profesora Oaka: {names}.',
  "Right, it's {mon}!": 'Dobrze, to {mon}!',
  "Not quite: it's {mon}.": 'Niezupełnie: to {mon}.',
  "for Professor Oak's quiz": 'za zagadkę Profesora Oaka',
  "Who's that Pokémon?": 'Co to za Pokémon?',
  "Professor Oak's quiz": 'Quiz Profesora Oaka',
  // Professor Oak's monthly slip of the name, and his apology
  'Ah, Blue! Good to see you working so hard. Keep it up!': 'Ach, Blue! Miło widzieć, że tak ciężko pracujesz. Tak trzymaj!',
  'Wait, did I call you Blue earlier? That is my grandson! Forgive me, {name}, so many trainers in my head.': 'Chwileczkę, czy ja nazwałem Cię wcześniej Blue? Przecież to mój wnuk! Wybacz, {name}, tylu trenerów mam w głowie.',
  'How is your {wrong} doing? Taking good care of it, I hope!': 'Jak się miewa Twój {wrong}? Mam nadzieję, że dobrze o niego dbasz!',
  'Hm, {wrong}? I meant {mon}, of course! Forgive an old professor, so many Pokémon in my head.': 'Hm, {wrong}? Chodziło mi oczywiście o: {mon}! Wybacz staremu profesorowi, tyle Pokémonów mam w głowie.',
  // The journey's anniversary
  '{years} since you reached Trainer Lv. {level}. You have come a long way.': (v) =>
    yearsPl(v.n) + ' od zdobycia poziomu trenera {level}. Kawał drogi za Tobą.',
  // Back after days away, and the one who remembers you
  'Welcome back! {days} since you were last here, and your mon has been waiting.': (v) =>
    'Witaj z powrotem! Od Twojej ostatniej wizyty minęło ' + daysPl(v.n) + ', a Twój mon czekał.',
  '{n} berry ripened in your garden while you were away.': (v) => 'W Twoim ogrodzie dojrzała przez ten czas ' + v.n + ' jagoda.',
  '{n} berries ripened in your garden while you were away.': (v) => 'W Twoim ogrodzie dojrzały przez ten czas ' + v.n + ' ' + plural(v.n, 'jagoda', 'jagody', 'jagód') + '.',
  "Well, if it isn't you! We met at {place}, {months} ago. I never forget a trainer.": (v) =>
    'No proszę, kogo ja widzę! Poznaliśmy się w miejscu {place}, ' + monthsPl(v.n) + ' temu. Nigdy nie zapominam trenera.',
  'You were just starting out then. {badges} of the eight badges now! Good for you.': (v) =>
    'To był dopiero początek Twojej drogi. A teraz ' + v.badges + ' z ośmiu odznak! Gratulacje.',
  'You were just starting out then, and here you still are. That is the part most trainers skip.':
    'To był dopiero początek Twojej drogi, a wciąż tu jesteś. Tego akurat większość trenerów nie potrafi.',
  '{who} dropped by, {months} after you met': (v) => 'Wizyta: {who}, ' + monthsPl(v.n) + ' po Waszym poznaniu',
  '{years} since your journey began!': (v) => yearsPl(v.n) + ' od początku Twojej przygody!',
  '{years} since your journey began': (v) => yearsPl(v.n) + ' od początku Twojej przygody',
  'Since then: answered turns {turns}, kinds caught {caught} of {all}, badges {badges} of 8, Trainer Lv. {level}': 'Od tego czasu: tury z odpowiedzią {turns}, złapane gatunki {caught} z {all}, odznaki {badges} z 8, poziom trenera {level}',
  'Champion × {n}': 'Mistrz × {n}',
  'legends caught: {n}': 'złapane legendy: {n}',
  "Here's to the next year!": 'Za kolejny rok!',
  '{n} Rare Candies for the anniversary of your journey!': '{n} Rare Candy na rocznicę Twojej przygody!',
  // A trainer battle picked up after a restart
  '{trainer}: the battle goes on.': '{trainer}: walka trwa dalej.',
  'A reward from {from}: {gifts}!': (v) => 'Nagroda ' + fromWho(v.from) + ': ' + v.gifts + '!',
  ' And from {from}, the {item}!': (v) => ' A ' + fromWho(v.from) + ': ' + v.item + '!',
  ' The Bag tells what each does.': ' W Plecaku sprawdzisz, do czego każdy służy.',
  ' The Bag tells what it does.': ' W Plecaku sprawdzisz, do czego służy.',
  ' /pokemon bag tells what each does.': ' /pokemon bag mówi, do czego każdy służy.',
  ' /pokemon bag tells what it does.': ' /pokemon bag mówi, do czego służy.',
  'The {badge} Badge is yours, and its {tm} waits for your Bag to open!': 'Odznaka {badge} jest Twoja, a {tm} czeka, aż otworzy się Twój Plecak!',
  'The {badge} Badge is yours, and with it {tm}!': 'Odznaka {badge} jest Twoja, a z nią {tm}!',
  ' All eight badges: the Indigo Plateau waits for you.': ' Wszystkie osiem odznak: Indigo Plateau czeka na Ciebie.',
  ' The next gym opens once a mon of yours is strong enough and its way is open.': ' Następna Sala otworzy się, gdy któryś z Twoich monów będzie dość silny, a droga do niej stanie otworem.',
  'You are the Champion! Your team entered the Hall of Fame, a laurel crowns your Trainer emblem, and a Master Ball is yours.': {
    boy: 'Jesteś Mistrzem! Twoja drużyna weszła do Hall of Fame, wieniec laurowy zdobi Twój emblemat trenera, a Master Ball jest Twój.',
    girl: 'Jesteś Mistrzynią! Twoja drużyna weszła do Hall of Fame, wieniec laurowy zdobi Twój emblemat trenera, a Master Ball jest Twój.',
  },

  // Key items and rods as they come
  'from {giver}': (v) => fromWho(v.giver),
  'New key items: {items}! The Bag tells what each does.': 'Nowe przedmioty kluczowe: {items}! W Plecaku sprawdzisz, do czego każdy służy.',
  'New key items: {items}! The Bag tells what each does once it opens.': 'Nowe przedmioty kluczowe: {items}! Gdy Plecak się otworzy, sprawdzisz w nim, do czego każdy służy.',
  'New key items: {items}! /pokemon bag tells what each does.': 'Nowe przedmioty kluczowe: {items}! /pokemon bag mówi, do czego każdy służy.',
  'New key items: {items}! /pokemon bag tells what each does once it opens.': 'Nowe przedmioty kluczowe: {items}! Gdy Plecak się otworzy, /pokemon bag powie, do czego każdy służy.',
  'You got {item} {when}! {does}.': {
    boy: (v) => 'Zdobyłeś ' + itemCase(v.item, 'whom') + ' {when}! {does}.',
    girl: (v) => 'Zdobyłaś ' + itemCase(v.item, 'whom') + ' {when}! {does}.',
  },
  'Got {item} {when}': (v) => 'Zdobyto ' + itemCase(v.item, 'whom') + ' {when}',

  // The tabs' first looks
  'The Pokédex: every mon you have seen or caught. Click one for its entry and how to get it.': 'Pokédex: wszystkie widziane i złapane mony. Kliknij jednego, by zobaczyć jego wpis i jak go zdobyć.',
  'Your Box: every mon you caught, hatched, or raised. Click one for its card, and to put it on show.': 'Twój Box: każdy złapany, wykluty albo wychowany mon. Kliknij jednego, by zobaczyć jego kartę i wystawić go na pokaz.',
  'Your Party: up to five mons that come out as Claude starts a subagent, and from Trainer Lv. 8 your buddies, who walk beside your mon.':
    'Twoja Drużyna: do pięciu monów, które wychodzą, gdy Claude uruchamia subagenta, a od poziomu trenera 8 także Twoje buddy, które chodzą obok Twojego mona.',
  'Your Bag: items from catches, Bugs, and presents. Click one to see what it does and use it; key items come as you go.':
    'Twój Plecak: przedmioty ze złapań, Bugów i prezentów. Kliknij jeden, by zobaczyć, co robi, i go użyć; przedmioty kluczowe przychodzą z czasem.',
  'Your Garden: plant berries, and your work waters them. A ripe berry fills twice as much at its feed.': 'Twój Ogród: sadź jagody, a Twoja praca je podlewa. Dojrzała jagoda przy karmieniu syci dwa razy bardziej.',
  'The Gyms: beat the eight leaders one by one with your work, for badges and TMs. Each opens once a mon of yours is strong enough.':
    'Sale: pokonuj swoją pracą ośmiu Liderów po kolei, po odznaki i TM-y. Każda otwiera się, gdy któryś z Twoich monów jest dość silny.',
  'Your Journal: your days with your mons, written down for you, each day summed up as it ends.': 'Twój Dziennik: Twoje dni z monami, spisane dla Ciebie, a każdy dzień podsumowany, gdy się kończy.',
  'Friends: swap codes with friends, and their partner visits you. Send a thank-you or a cheer, and a Mystery box once your Bag opens.':
    'Znajomi: wymieniaj się kodami ze znajomymi, a ich partner Cię odwiedzi. Wyślij podziękowanie albo doping, a gdy otworzy się Plecak, także tajemniczy prezent.',
  'Your Trainer Card: your records, badges, ribbons, and medals, and under them your journey and next goals.': 'Twoja Karta Trenera: rekordy, odznaki, wstęgi i medale, a pod nimi Twoja podróż i kolejne cele.',
  'Kanto: your journey moves on a place a day of work. Click a place for its mons and who waits there.': 'Kanto: Twoja podróż posuwa się o jedno miejsce na dzień pracy. Kliknij miejsce, by zobaczyć jego mony i kto tam czeka.',
  'Settings: how the mod looks and plays. Anything here can be changed again any time.': 'Ustawienia: jak mod wygląda i jak się w niego gra. Wszystko tu możesz zmienić w każdej chwili.',
  // The same in a terminal, ahead of the first reply of the tab's command
  'The Pokédex: every mon you have seen or caught. /pokemon dex <mon> tells its entry and how to get it.':
    'Pokédex: wszystkie widziane i złapane mony. /pokemon dex <mon> pokazuje wpis mona i jak go zdobyć.',
  'Your Box: every mon you caught, hatched, or raised. /pokemon <mon> puts one on show.': 'Twój Box: każdy złapany, wykluty albo wychowany mon. /pokemon <mon> pokazuje wybranego.',
  'Your Bag: items from catches, Bugs, and presents. /pokemon use <item> uses one; key items come as you go.':
    'Twój Plecak: przedmioty ze złapań, Bugów i prezentów. /pokemon use <item> go użyje; przedmioty kluczowe przychodzą z czasem.',
  'Kanto: your journey moves on a place a day of work, and 💬 marks who waits where.': 'Kanto: Twoja podróż posuwa się o jedno miejsce na dzień pracy, a 💬 oznacza, kto gdzie czeka.',
  // His news told in a terminal's toast
  '🧑‍🔬 Professor Oak: {says}': '🧑‍🔬 Profesor Oak: {says}',

  // The next level's unlocks, in the Today line and the Trainer Card's Journey
  'Lv. {level} in {xp} XP: {unlocks}': 'Lv. {level} za {xp} XP: {unlocks}',
  'Lv. 2 with your first wild catch: {unlocks}': 'Lv. 2 po pierwszym złapaniu dzikiego mona: {unlocks}',
  'Catch a wild mon for Lv. 2: {opens}': 'Złap dzikiego mona, by dostać Lv. 2: {opens}',
  ', a wild mon to catch for Lv. 2': ', do Lv. 2 brakuje złapania dzikiego mona',
  'Give {name} its last pet and berry yourself': 'Własnoręcznie pogłaszcz {name} i daj mu ostatnią jagodę',
  'Pet {name} and give it a berry': 'Pogłaszcz {name} i daj mu jagodę',
  'Catch your first wild mon': 'Złap swojego pierwszego dzikiego mona',
  'Open the Box, where your mons live': 'Otwórz Box, w którym mieszkają Twoje mony',
  'Open the Pokédex and look at your mons': 'Otwórz Pokédex i obejrzyj swoje mony',
  'First steps:': 'Pierwsze kroki:',
  'Wild mons turn up while Claude works: catch one, and Lv. 2 opens at once. Trainer XP takes you on from there.': 'Dzikie mony pojawiają się, gdy Claude pracuje: złap jednego, a Lv. 2 otworzy się od razu. Dalej poprowadzi Cię XP trenera.',
  'Trainer XP comes from the turns Claude answers, catches, levels, evolutions, Eggs hatched, pets and feeds, badges, and the story.':
    'XP trenera dają tury, na które odpowiada Claude, złapania, poziomy, ewolucje, wyklute jajka, głaskanie i karmienie, odznaki i fabuła.',
  'Trainer XP comes from the turns Claude answers, catches, levels, evolutions, and pets and feeds.':
    'XP trenera dają tury, na które odpowiada Claude, złapania, poziomy, ewolucje oraz głaskanie i karmienie.',

  // What a happening means, told the first time it comes
  'Professor Elm called: Unown come in 26 shapes, one for each letter, and the Unown Report in your Pokédex keeps every letter you catch.':
    'Dzwonił Profesor Elm: Unowny mają 26 kształtów, po jednym na każdą literę, a Raport Unown w Twoim Pokédexie zapisze każdą, którą złapiesz.',
  'Only A has shown itself so far.':
    'Na razie pokazała się tylko litera A.',
  'Four panels on the walls of the Ruins each carry a carved Pokémon, and the Unown seem to wake as someone finds that Pokémon again. Three of them are ancient creatures no one has seen alive for thousands of years; the fourth, a great bird in rainbow colors...':
    'Na ścianach Ruin są cztery panele z wyrytymi Pokémonami. Wygląda na to, że Unowny budzą się, gdy ktoś znów odnajdzie Pokémona z panelu. Trzy z nich to pradawne stworzenia, których od tysięcy lat nikt nie widział żywych. Czwarty to wielki ptak w barwach tęczy...',
  'It seems your ancient Pokémon have woken three panels already!':
    'Zdaje się, że Twoje pradawne Pokémony już obudziły trzy panele!',
  'You know what? Those carvings look just like the fossils from Mt. Moon and the amber from the museum! If the Cinnabar Lab brought them back to life...':
    'Wiesz co? Te rysunki wyglądają zupełnie jak skamieniałości z Mt. Moon i bursztyn z muzeum! Gdyby Cinnabar Lab przywróciło je do życia...',
  'Maybe something of them is left in the rocks?':
    'Może coś po nich zostało w skałach?',
  'Click a letter in the Report, and your Unown shows it.':
    'Kliknij literę w Raporcie, a Twój Unown ją pokaże.',
  '/pokemon unown <letter> shows one on your Unown, and /pokemon dex unown lists the Report.':
    '/pokemon unown <litera> pokazuje ją na Twoim Unownie, a /pokemon dex unown wypisuje Raport.',
  'Professor Elm called: Johto awaits! Eggs may hold baby Pokémon now too, the first forms of mons you know, like Pichu, Cleffa, and Igglybuff. Babies come only from Eggs, so keep one with you.':
    'Dzwonił Profesor Elm: Johto czeka! W jajkach mogą się teraz trafiać także maluchy, pierwsze formy znanych Ci Pokémonów, jak Pichu, Cleffa i Igglybuff. Maluchy biorą się tylko z jajek, więc warto mieć jakieś przy sobie.',
  'A blue Pikachu! The Pikablu from the rumours, at last! Wait till I tell the other professors!': 'Niebieski Pikachu! Nareszcie Pikablu z plotek! Muszę o tym powiedzieć innym profesorom!',
  "Forgive me! That was a Marill, a water mouse, not a Pikachu. Marill appeared in the 1998 anime short Pikachu's Vacation, a year before Gold and Silver, and fans who saw it took it for a blue Pikachu and called it Pikablu. It seems I did too!":
    'Wybacz! To był Marill, wodna mysz, a nie Pikachu. Marill pojawił się w krótkim filmie anime „Pikachu’s Vacation” z 1998 roku, rok przed Gold i Silver, a fani, którzy go zobaczyli, wzięli go za niebieskiego Pikachu i nazwali Pikablu. Jak widać, ja też!',
  'A Raichu! Watch it closely: my notes say it evolves once more, into a mighty Gorochu!': 'Raichu! Obserwuj go uważnie: według moich notatek ewoluuje jeszcze raz, w potężnego Gorochu!',
  "About Gorochu: forget what I said! Those were notes from an old draft. Gorochu was planned as Raichu's evolution and turns up in a 1997 test version of Gold and Silver, but it was cut. Raichu is as far as it goes.":
    'Co do Gorochu: zapomnij, co mówiłem! To były notatki ze starego szkicu. Gorochu miał być ewolucją Raichu i pojawia się w testowej wersji Gold i Silver z 1997 roku, ale go wycięto. Na Raichu ewolucja się kończy.',
  "A Porygon, the first Pokémon made by people out of computer code! It's known for an old TV episode from 1997 that was never shown again: its flashing lights made many viewers feel unwell. That was never Porygon's fault, so be kind to it. And when you watch TV, keep the lights on and sit back a little!":
    'Porygon, pierwszy Pokémon stworzony przez ludzi z kodu komputerowego! Słynie ze starego odcinka z 1997 roku, którego już nigdy nie pokazano: migające w nim światła sprawiły, że wielu widzów źle się poczuło. To nigdy nie była wina Porygona, więc traktuj go łagodnie. A gdy oglądasz telewizję, zapal światło i usiądź trochę dalej!',
  'Professor Elm called: your first baby Pokémon hatched! Babies are a mystery we are only starting to understand. Raise it well: some evolve once they trust you, others as they grow stronger.':
    'Dzwonił Profesor Elm: wykluł się Twój pierwszy maluch! Maluchy to zagadka, którą dopiero zaczynamy rozumieć. Dbaj o niego: jedne ewoluują, gdy Ci zaufają, inne, gdy urosną w siłę.',
  "Professor Elm called: all 26 Unown letters! Your Unown Report is full, the first I've ever seen. Take this Master Ball, and look in your room: the Report hangs there now, framed in gold. Odd, though: two more shapes turned up at the end of the Report, a ! and a ?. Keep your eyes open at the Ruins.":
    'Dzwonił Profesor Elm: wszystkie 26 liter Unown! Twój Raport Unown jest pełny, pierwszy, jaki w życiu widziałem. Weź ten Master Ball i zajrzyj do swojego pokoju: Raport wisi tam teraz w złotej ramce. Dziwne tylko, że na końcu Raportu pojawiły się jeszcze dwa znaki: ! i ?. Miej oczy szeroko otwarte w Ruinach.',
  "Professor Elm called: all 26 Unown letters! Your Unown Report is full, the first I've ever seen. Take this Master Ball! Odd, though: two more shapes turned up at the end of the Report, a ! and a ?. Keep your eyes open: Unown turn up anywhere.":
    'Dzwonił Profesor Elm: wszystkie 26 liter Unown! Twój Raport Unown jest pełny, pierwszy, jaki w życiu widziałem. Weź ten Master Ball! Dziwne tylko, że na końcu Raportu pojawiły się jeszcze dwa znaki: ! i ?. Miej oczy szeroko otwarte: Unowny pojawiają się wszędzie.',
  "Professor Elm called: the ! and the ? too, all 28! The stone in the inner chamber fell away from a relief of an old legend of Hoenn, far to the south: a titan of the land, a titan of the sea, and a great serpent of the sky above them. I sent a sketch to my old friend Professor Birch there, who knows the tale like no one else, and he wrote back at once, with a postcard for you: it's pinned up in your room now.":
    'Dzwonił Profesor Elm: także ! i ?, wszystkie 28! Kamień w wewnętrznej komnacie odpadł, odsłaniając płaskorzeźbę starej legendy Hoenn, dalekiej krainy na południu: tytana lądu, tytana morza i wielkiego węża niebios ponad nimi. Wysłałem szkic mojemu staremu przyjacielowi, Profesorowi Birchowi, który zna tę legendę jak nikt, a on od razu odpisał, dołączając pocztówkę dla Ciebie: wisi już w Twoim pokoju.',
  'Three legendary Pokémon woke under the Burned Tower and ran off across Johto! Each roams a new place every day. Meet one, and the Legend Radar follows it from then on.':
    'Pod Burned Tower obudziły się trzy legendarne Pokémony i rozbiegły się po Johto! Każdy codziennie wędruje gdzie indziej. Spotkaj któregoś, a Radar legend będzie go odtąd śledził.',
  "Your journey begins! While Claude works, your mon grows and wild mons turn up: catch one, and Lv. 2 opens at once. Each Trainer level opens something new, and I'll tell you of each as it comes.":
    'Twoja podróż się zaczyna! Gdy Claude pracuje, Twój mon rośnie, a dzikie mony się pojawiają: złap jednego, a Lv. 2 otworzy się od razu. Każdy poziom trenera otwiera coś nowego, a ja opowiem Ci o każdej nowości, gdy przyjdzie.',
  "It's all yours! While Claude works, your mon grows and wild mons turn up. Every feature is open already, and any mon can go on show, as a guest until you catch one.":
    'Wszystko w Twoich rękach! Gdy Claude pracuje, Twój mon rośnie, a dzikie mony się pojawiają. Wszystkie funkcje są już otwarte, a wystawić możesz dowolnego mona, jako gościa, dopóki go nie złapiesz.',
  "It's all yours! While Claude works, your mon grows and wild mons turn up. Any mon can go on show, as a guest until you catch one, and the features open with your Trainer level, or all at once from Settings.":
    'Wszystko w Twoich rękach! Gdy Claude pracuje, Twój mon rośnie, a dzikie mony się pojawiają. Wystawić możesz dowolnego mona, jako gościa, dopóki go nie złapiesz, a funkcje otwierają się wraz z poziomem trenera albo wszystkie naraz w Ustawieniach.',
  "It's all yours! While Claude works, your mon grows and wild mons turn up. Any mon can go on show, as a guest until you catch one, and the features open with your Trainer level, or all at once with /pokemon showall on.":
    'Wszystko w Twoich rękach! Gdy Claude pracuje, Twój mon rośnie, a dzikie mony się pojawiają. Wystawić możesz dowolnego mona, jako gościa, dopóki go nie złapiesz, a funkcje otwierają się wraz z poziomem trenera albo wszystkie naraz przez /pokemon showall on.',
  "A subagent! As Claude starts one, a mon of your party comes to help: its Poké Ball drops in at the left of the strip, and once the pane has room, the mon steps out of it to work beside yours. On a narrow pane it waits in its ball. The Party tab picks who comes.":
    'Subagent! Gdy Claude go uruchamia, na pomoc przychodzi mon z Twojej drużyny: jego Pokéball spada po lewej stronie paska, a gdy w panelu jest miejsce, mon z niego wychodzi i pracuje obok Twojego. Na wąskim panelu czeka w swoim Pokéballu. Zakładka Drużyna wybiera, kto przychodzi.',
  'A subagent! As Claude starts one, a mon of your party comes to help: its Poké Ball drops in at the left of the strip, and once the pane has room, the mon steps out of it to work beside yours. On a narrow pane it waits in its ball.':
    'Subagent! Gdy Claude go uruchamia, na pomoc przychodzi mon z Twojej drużyny: jego Pokéball spada po lewej stronie paska, a gdy w panelu jest miejsce, mon z niego wychodzi i pracuje obok Twojego. Na wąskim panelu czeka w swoim Pokéballu.',
  "A subagent! As Claude starts one, a mon of your party comes to help: its Poké Ball drops in at the left of the strip, and once the pane has room, the mon steps out of it to work beside yours. On a narrow pane it waits in its ball. /pokemon party picks who comes.":
    'Subagent! Gdy Claude go uruchamia, na pomoc przychodzi mon z Twojej drużyny: jego Pokéball spada po lewej stronie paska, a gdy w panelu jest miejsce, mon z niego wychodzi i pracuje obok Twojego. Na wąskim panelu czeka w swoim Pokéballu. /pokemon party wybiera, kto przychodzi.',
  "Sit back and enjoy! While Claude works, your mon grows and wild mons turn up. You needn't do a thing: your mon is looked after, wild mons never hit back, and I'll speak up only when it's worth it.":
    'Rozsiądź się wygodnie! Gdy Claude pracuje, Twój mon rośnie, a dzikie mony się pojawiają. Nic nie musisz robić: Twój mon jest pod opieką, dzikie mony nigdy nie oddają ciosów, a ja odezwę się tylko wtedy, gdy będzie warto.',
  'Cozy mode! Your mon is fed and petted up to a berry and a pet short of full, it evolves on its own, and wild mons never hit back. The Journal, items, Eggs, quests, gyms, the story, and the research tasks wait for you, kept as they were.':
    'Tryb Cozy! Twój mon jest karmiony i głaskany za Ciebie, do jednej jagody i jednego pogłaskania przed pełnym, ewoluuje sam, a dzikie mony nigdy nie oddają ciosów. Dziennik, przedmioty, jajka, zadania, Sale, fabuła i zadania badawcze czekają na Ciebie bez zmian.',
  'Free mode! Any mon can go on show now, as a guest until you catch one. The rest stays as it was, and Settings can open every feature at once.':
    'Tryb Free! Możesz teraz wystawić dowolnego mona, jako gościa, dopóki go nie złapiesz. Reszta zostaje bez zmian, a Ustawienia mogą otworzyć wszystkie funkcje naraz.',
  'Free mode! Any mon can go on show now, as a guest until you catch one. The rest stays as it was, and /pokemon showall on opens every feature at once.':
    'Tryb Free! Możesz teraz wystawić dowolnego mona, jako gościa, dopóki go nie złapiesz. Reszta zostaje bez zmian, a /pokemon showall on otwiera wszystkie funkcje naraz.',
  'Trainer mode! Only the mons in your box go on show, and the features open with your Trainer level alone.':
    'Tryb Trainer! Wystawiasz tylko mony ze swojego Boxa, a funkcje otwierają się wyłącznie wraz z poziomem trenera.',
  'Free mode! The Journal, items, Eggs, quests, gyms, and the story are back as you left them, wild mons can hit back again, and your own auto settings are back. Any mon can still go on show, as a guest until you catch one.':
    'Tryb Free! Dziennik, przedmioty, jajka, zadania, Sale i fabuła wróciły bez zmian, dzikie mony znów mogą oddawać ciosy, a Twoje własne ustawienia automatów wróciły. Nadal możesz wystawić dowolnego mona, jako gościa, dopóki go nie złapiesz.',
  'Back to Trainer mode! The Journal, items, Eggs, quests, gyms, and the story are back as you left them, wild mons can hit back again, and your own auto settings are back. Only the mons in your box go on show.':
    'Wracasz do trybu Trainer! Dziennik, przedmioty, jajka, zadania, Sale i fabuła wróciły bez zmian, dzikie mony znów mogą oddawać ciosy, a Twoje własne ustawienia automatów wróciły. Wystawiasz tylko mony ze swojego Boxa.',
  'Rain! It comes when a few commands fail close together, and clears in a few minutes, or at once when the tests pass. They say something rare flies in on the rain.':
    'Deszcz! Przychodzi, gdy kilka poleceń zawiedzie jedno po drugim, i przechodzi po kilku minutach albo od razu, gdy testy przejdą. Mówią, że z deszczem przylatuje coś rzadkiego.',
  'A downpour! The errors kept coming in the rain. Something big and angry stirs in weather like this.': 'Ulewa! W deszczu wciąż sypały się błędy. W taką pogodę budzi się coś wielkiego i rozgniewanego.',
  'A rainbow! Tests passing clear the rain away at once.': 'Tęcza! Testy, które przechodzą, od razu przeganiają deszcz.',
  [BUG]: BUG_PL,
  [BUG + ' A Bug fixed always leaves an item in the Bag.']: BUG_PL + ' Naprawiony Bug zawsze zostawia przedmiot w Plecaku.',
  [BUG + ' Once your Bag opens, a Bug fixed leaves an item in it.']: BUG_PL + ' Gdy otworzy się Twój Plecak, naprawiony Bug zostawi w nim przedmiot.',
  'The way to Misty is taking long: Team Rocket at Mt. Moon will come to you now, wherever you work.': 'Droga do Misty się przeciąga: Zespół R z Mt. Moon przyjdzie teraz do Ciebie, gdziekolwiek pracujesz.',
  'The way to Lt. Surge is taking long: Bill and the S.S. Anne will come to you now, wherever you work.': 'Droga do Lt. Surge\'a się przeciąga: Bill i S.S. Anne przyjdą teraz do Ciebie, gdziekolwiek pracujesz.',
  'Still in the dark? Take my own HM Flash: Rock Tunnel is lit, and Erika awaits you in Celadon City.': 'Wciąż po ciemku? Weź mój własny HM Flash: Rock Tunnel jest oświetlony, a Erika czeka na Ciebie w Celadon City.',
  'The way to Koga is taking long: Team Rocket in Celadon City and at the Pokémon Tower will come to you now, wherever you work.': 'Droga do Kogi się przeciąga: Zespół R z Celadon City i z Pokémon Tower przyjdzie teraz do Ciebie, gdziekolwiek pracujesz.',
  'The way to Sabrina is taking long: Team Rocket, all the way to Silph Co., will come to you now, wherever you work.': 'Droga do Sabriny się przeciąga: Zespół R, aż po Silph Co., przyjdzie teraz do Ciebie, gdziekolwiek pracujesz.',
  'The way to Blaine is taking long: the scientist from Cinnabar Mansion will come to you now, wherever you work, with the Secret Key.': 'Droga do Blaine\'a się przeciąga: naukowiec z Cinnabar Mansion przyjdzie teraz do Ciebie, gdziekolwiek pracujesz, z Secret Key.',
  'HM Cut at work! Once a day of work, at a place with grass, your mon cuts down a bush and finds what lies behind it.': 'HM Cut w akcji! Raz na dzień pracy, w miejscu z trawą, Twój mon ścina krzak i znajduje to, co za nim leży.',
  'from Professor Oak': 'od Profesora Oaka',
  '🏡 Open the Ranch': '🏡 Otwórz Ranczo',
  '🎯 Turn on Auto catch': '🎯 Włącz automatyczne łapanie',
  '⚙ Arrange buttons': '⚙ Ustaw przyciski',
  'Your pane in the desktop app has gathered quite a few buttons! Its Settings tab has a Buttons section: put the ones you use most on the top row, tuck the rest into the corner as icons, order them, and turn some off.':
    'Na Twoim panelu w aplikacji desktopowej zebrało się sporo przycisków! W zakładce Ustawienia jest sekcja Przyciski: te, których używasz najczęściej, postaw w górnym rzędzie, resztę schowaj jako ikonki w rogu, ustaw ich kolejność, a niektóre wyłącz.',
  'Your pane has gathered quite a few buttons! Settings has a Buttons section: put the ones you use most on the top row with their names, tuck the rest into the corner as icons, and order them with ▲▼. The Ranch, the Lab, Friends, the photo, and your room can be turned off too.':
    'Na Twoim panelu zebrało się sporo przycisków! W Ustawieniach jest sekcja Przyciski: te, których używasz najczęściej, postaw w górnym rzędzie z nazwą, resztę schowaj jako ikonki w rogu, a strzałkami ▲▼ ustaw ich kolejność. Ranczo, Laboratorium, Przyjaciół, zdjęcie i Twój pokój możesz też całkiem wyłączyć.',
  'While you were away, Auto catch caught {mons}. They wait in your Box.': 'Pod Twoją nieobecność automatyczne łapanie złapało: {mons}. Czekają w Twoim Boxie.',
  'While you were away, Auto catch caught {mons}. /pokemon box lists them.': 'Pod Twoją nieobecność automatyczne łapanie złapało: {mons}. /pokemon box je wypisze.',
  '🆕 marks a kind new to your Pokédex.': '🆕 oznacza gatunek nowy w Twoim Pokédexie.',
  'Two worn out wild mons got away before a ball came! Auto catch throws one for you as soon as a wild mon is worn out. The button below turns it on, and Settings turns it off again.':
    'Dwa osłabione dzikie mony uciekły, zanim poleciał Pokéball! Automatyczne łapanie rzuca go za Ciebie, gdy tylko dziki mon jest osłabiony. Przycisk niżej je włącza, a w Ustawieniach wyłączysz je z powrotem.',
  'Two worn out wild mons got away before a ball came! Auto catch throws one for you as soon as a wild mon is worn out: /pokemon autocatch turns it on, and off again.':
    'Dwa osłabione dzikie mony uciekły, zanim poleciał Pokéball! Automatyczne łapanie rzuca go za Ciebie, gdy tylko dziki mon jest osłabiony: /pokemon autocatch je włącza i z powrotem wyłącza.',
  "Your Box opened the Ranch too! Mons of your box live on its meadow a few at a time, taking turns. With its tab open, time there, berries, and pets make them fonder of you. It grows in levels as you look after it, each bringing it something. The pane's 🏡 Ranch button opens it, and its 📌 button shows it on the band.":
    'Razem z Boxem otworzyło się Ranczo! Na jego łące mieszka na zmianę po kilka monów z Twojego Boxa. Przy otwartej zakładce czas na Ranczu, jagody i głaskanie zbliżają je do Ciebie. Ranczo zdobywa kolejne poziomy, gdy o nie dbasz, a każdy z nich przynosi mu coś nowego. Otwiera je przycisk 🏡 Ranczo w panelu, a jego przycisk 📌 pokazuje je na pasku.',
  "{n} species caught: the Ranch is open! Mons of your box live on its meadow a few at a time, taking turns. With its tab open, time there, berries, and pets make them fonder of you, and they may find an item or an Egg. It grows in levels as you look after it, each bringing it something. Its 📌 button shows it on the band.":
    'Masz {n} złapanych gatunków: Ranczo jest otwarte! Na jego łące mieszka na zmianę po kilka monów z Twojego Boxa. Przy otwartej zakładce czas na Ranczu, jagody i głaskanie zbliżają je do Ciebie, a mony czasem znajdą przedmiot albo jajko. Ranczo zdobywa kolejne poziomy, gdy o nie dbasz, a każdy z nich przynosi mu coś nowego. Przycisk 📌 pokazuje je na pasku.',
  'Your Ranch grew to Lv. 2! Time with its tab open, its berries, its pets, its finds, its Eggs, and each new kind living there raise its level, and each level brings it something: more mons out, things on its meadow, more finds. Its tab says what comes next.':
    'Twoje Ranczo urosło do Lv. 2! Czas na Ranczu, jagody, głaskanie, znaleziska, jajka i każdy nowy gatunek, który tam zamieszka, podnoszą jego poziom, a każdy poziom coś mu przynosi: więcej monów naraz, rzeczy na łące, więcej znalezisk. Zakładka mówi, co będzie dalej.',
  "The Ranch's land changes with your Pokédex: each biome grows as you catch more of its kinds, and new ones, snow, a volcano, a beach, and a city, get a place at the Ranch's Lv. 3, 5, 7, and 9 once a few of theirs are caught, off till you turn them on in 🧺 Extras, which also sets a biome back to its start size.":
    'Teren Rancza zmienia się razem z Twoim Pokédexem: każdy biom rośnie, gdy łapiesz więcej jego gatunków, a nowe, śnieg, wulkan, plaża i miasto, dostają miejsce na Lv. 3, 5, 7 i 9 Rancza, gdy złapiesz kilka ich gatunków, na start wyłączone, dopóki nie włączysz ich w 🧺 Dodatkach, które przywracają też biomowi rozmiar startowy.',
  'Your Ranch grew to Lv. 2! Time with its tab open, its berries, its pets, and each new kind living there raise its level, and each level brings it something: more mons out, things on its meadow. Its tab says what comes next.':
    'Twoje Ranczo urosło do Lv. 2! Czas na Ranczu, jagody, głaskanie i każdy nowy gatunek, który tam zamieszka, podnoszą jego poziom, a każdy poziom coś mu przynosi: więcej monów naraz, rzeczy na łące. Zakładka mówi, co będzie dalej.',
  '{n} species caught: the Ranch is open in the desktop app! Mons of your box live on its meadow a few at a time, taking turns, and grow fonder of you there.':
    'Masz {n} złapanych gatunków: Ranczo jest otwarte w aplikacji desktopowej! Na jego łące mieszka na zmianę po kilka monów z Twojego Boxa i tam zbliżają się do Ciebie.',
  'Your Box opened the Ranch too, in the desktop app! Mons of your box live on its meadow a few at a time, taking turns, and grow fonder of you there.':
    'Razem z Boxem otworzyło się Ranczo, w aplikacji desktopowej! Na jego łące mieszka na zmianę po kilka monów z Twojego Boxa i tam zbliżają się do Ciebie.',
  'Your Ranch grew to Lv. 2! Each level brings it something, and its tab in the desktop app says what comes next.':
    'Twoje Ranczo urosło do Lv. 2! Każdy poziom coś mu przynosi, a jego zakładka w aplikacji desktopowej mówi, co będzie dalej.',
  "The Ranch's land changes with your Pokédex: each biome grows as you catch more of its kinds, and new ones, snow, a volcano, a beach, and a city, get a place at the Ranch's Lv. 3, 5, 7, and 9 once a few of theirs are caught, off till you turn them on in the desktop app.":
    'Teren Rancza zmienia się razem z Twoim Pokédexem: każdy biom rośnie, gdy łapiesz więcej jego gatunków, a nowe, śnieg, wulkan, plaża i miasto, dostają miejsce na Lv. 3, 5, 7 i 9 Rancza, gdy złapiesz kilka ich gatunków, na start wyłączone, dopóki nie włączysz ich w aplikacji desktopowej.',
  'Lv. 3 already! A kind of mon that never lived on the Ranch before counts extra, so the more kinds your box holds, the faster it grows. At Lv. 5 you can keep a mon you like there for good, in the desktop app.':
    'Już Lv. 3! Gatunek, który jeszcze nigdy nie mieszkał na Ranczu, liczy się dodatkowo, więc im więcej gatunków w Twoim Boxie, tym szybciej rośnie Ranczo. Na Lv. 5 możesz zatrzymać tam ulubionego mona na stałe, w aplikacji desktopowej.',
  "Lv. 3 already! A kind of mon that never lived on the Ranch before counts extra, so the more kinds your box holds, the faster it grows. At Lv. 5 you can keep a mon you like there for good, from its card in the Box.":
    'Już Lv. 3! Gatunek, który jeszcze nigdy nie mieszkał na Ranczu, liczy się dodatkowo, więc im więcej gatunków w Twoim Boxie, tym szybciej rośnie Ranczo. Na Lv. 5 możesz zatrzymać tam ulubionego mona na stałe, z jego karty w Boxie.',
  'Professor Oak may know more.': 'Profesor Oak może wiedzieć więcej.',
  "The clink of pickaxes echoes out of Mt. Moon. Someone digs there night and day, and nobody gets through to Cerulean while they do.":
    "Z Mt. Moon niesie się huk kilofów. Ktoś kopie tam po nocach i nikt nie przejdzie do Cerulean, póki tam siedzą.",
  "Team Rocket has dug in at Mt. Moon, and the way to Cerulean City and Misty runs right through it. Someone has to send them packing.":
    "Zespół R okopał się na Mt. Moon, a droga do Cerulean City i Misty biegnie prosto przez nią. Ktoś musi ich stamtąd przegonić.",
  "A small, stubborn tree grows right in front of the gym's door. No hand will move it; something sharper might…":
    "Przed drzwiami Sali rośnie małe, uparte drzewko. Ręką go nie ruszysz. Przydałoby się coś ostrzejszego…",
  "A stubborn little tree guards Lt. Surge's door. Bill the Pokémaniac has friends aboard the S.S. Anne, and her captain is said to keep an HM that cuts.":
    "Drzwi Lt. Surge'a strzeże uparte drzewko. Pokémaniak Bill ma przyjaciół na pokładzie S.S. Anne, a jej kapitan podobno trzyma HM, który tnie.",
  "Rock Tunnel is as black as tar. You can't see your own hand, let alone the way to Celadon.":
    "Rock Tunnel jest czarny jak smoła. Nie widać własnej ręki, a co dopiero drogi do Celadon.",
  "Rock Tunnel is as dark as night, and HM Flash would light it. Catch a few more kinds of mons, and one may well come your way.":
    "Rock Tunnel jest ciemny jak noc, a HM Flash by go oświetlił. Złap jeszcze kilka gatunków monów, a pewnie trafi do Ciebie.",
  "A huge Snorlax snores across the road to Fuchsia. Only some tune could wake it, surely.":
    "W poprzek drogi do Fuchsii chrapie ogromny Snorlax. Obudziłaby go chyba tylko jakaś melodia.",
  "A Snorlax sleeps across the road to Fuchsia, and only the Poké Flute wakes it. Mr. Fuji has one, but Team Rocket keeps him in the Pokémon Tower, where the ghosts are not what they seem.":
    "W poprzek drogi do Fuchsii śpi Snorlax, a budzi go tylko Poké flet. Ma go pan Fuji, ale Zespół R więzi go w Pokémon Tower, gdzie duchy nie są tym, czym się wydają.",
  "Saffron's gates are shut, and its guards keep glancing up at the Silph Co. tower.":
    "Bramy Saffron są zamknięte, a strażnicy nerwowo zerkają na wieżowiec Silph Co.",
  "Team Rocket has taken Silph Co., and Saffron City has shut its gates with it. Until someone frees Silph Co., Sabrina's gym stays out of reach.":
    "Zespół R zajął Silph Co., a Saffron City zamknęło przez to bramy. Dopóki ktoś nie uwolni Silph Co., Sala Sabriny pozostanie poza zasięgiem.",
  "Blaine's door won't budge. The key went missing, they say, somewhere in the old burnt-out mansion.":
    "Drzwi Sali Blaine'a ani drgną. Podobno klucz przepadł gdzieś w starej, spalonej rezydencji.",
  "Blaine locked his gym and lost the key, they say, in the old Cinnabar Mansion. A scientist sifts through the rubble there.":
    "Blaine zamknął swoją Salę i, jak mówią, zgubił klucz w starej Cinnabar Mansion. Jakiś naukowiec przeszukuje tam gruzy.",
  'Your mon dug something up! Like Pickup in the games, it finds an item every 50 answers, and with the Itemfinder every 30.':
    'Twój mon coś wykopał! Jak Pickup w grach, znajduje przedmiot co 50 odpowiedzi, a z Itemfinderem co 30.',
  'A bite! At a place with water, a tool call running a minute or more casts a line, and a better rod bites more often.':
    'Bierze! W miejscu z wodą wywołanie narzędzia trwające minutę lub dłużej zarzuca wędkę, a na lepszą wędkę bierze częściej.',
  'A new PokéClaude Mod is out, version {version}! The button installs it, and it comes with the next start of Claude Code.':
    'Wyszedł nowy PokéClaude Mod, wersja {version}! Przycisk go instaluje, a wejdzie przy następnym uruchomieniu Claude Code.',
  'A new PokéClaude Mod is out, version {version}! /pokemon update installs it, and it comes with the next start of Claude Code.':
    'Wyszedł nowy PokéClaude Mod, wersja {version}! /pokemon update go instaluje, a wejdzie przy następnym uruchomieniu Claude Code.',
  "Ha! Your Pikachu won't go back in its Poké Ball, will it? A wilful one, that. It walks beside your mon as a buddy instead, whatever its level or yours. Unbuddy in the Box puts it away.":
    'Ha! Twój Pikachu nie chce wrócić do Pokéballa, co? Uparciuch z niego. Zamiast tego chodzi obok Twojego mona jako buddy, niezależnie od swojego i Twojego poziomu. Przycisk Odwołaj buddy w Boxie go chowa.',
  "Ha! Your Pikachu won't go back in its Poké Ball, will it? A wilful one, that. It walks beside your mon as a buddy instead, whatever its level or yours. /pokemon buddy off pikachu puts it away.":
    'Ha! Twój Pikachu nie chce wrócić do Pokéballa, co? Uparciuch z niego. Zamiast tego chodzi obok Twojego mona jako buddy, niezależnie od swojego i Twojego poziomu. /pokemon buddy off pikachu go chowa.',
  "Ha! Your Pikachu won't go back in its Poké Ball, will it? A wilful one, that. It walks beside your mon as a buddy in the Pokémon pane instead, whatever its level or yours. /pokemon buddy off pikachu puts it away.":
    'Ha! Twój Pikachu nie chce wrócić do Pokéballa, co? Uparciuch z niego. Zamiast tego chodzi obok Twojego mona jako buddy w panelu Pokémon, niezależnie od swojego i Twojego poziomu. /pokemon buddy off pikachu go chowa.',
  'Your buddies found an Egg together! Two friendly buddies out together now and then find one of their own family.':
    'Twoje buddy razem znalazły jajko! Dwa zaprzyjaźnione buddy, gdy są razem, od czasu do czasu znajdują jajko ze swojej rodziny.',
  "Your mon is getting tired: this session's context is filling up. It only looks so, and /compact or /clear wakes it refreshed.":
    'Twój mon robi się zmęczony: kontekst tej sesji się zapełnia. To tylko na pokaz, a /compact albo /clear budzi go wypoczętego.',
  'Your mon woke up refreshed! Once a tired mon has its context cleared, by /compact or /clear, it earns half again the XP for a while.':
    'Twój mon obudził się wypoczęty! Gdy zmęczony mon ma wyczyszczony kontekst, przez /compact albo /clear, przez jakiś czas zdobywa o połowę więcej XP.',
  'Your mon fainted. In Cozy mode a fainted mon goes to a Pokémon Center on its own, and comes back healed.':
    'Twój mon zemdlał. W trybie Cozy zemdlały mon sam trafia do Centrum Pokémon i wraca wyleczony.',
  "A wild mon hit back! Each hit takes some of your mon's HP, shown over it in battle, and HP comes back on its own over time.":
    'Dziki mon oddał cios! Każdy cios zabiera Twojemu monowi trochę HP, widocznego nad nim w walce, a HP z czasem wraca samo.',
  "A wild mon hit back! Each hit takes some of your mon's HP, shown over it in battle and in the Party tab, and HP comes back on its own over time.":
    'Dziki mon oddał cios! Każdy cios zabiera Twojemu monowi trochę HP, widocznego nad nim w walce i w zakładce Drużyna, a HP z czasem wraca samo.',
  'The Pokémon Center heals it in full: 🏥 Center in the Party tab, or /pokemon center.': 'Centrum Pokémon leczy go do pełna: „🏥 Centrum” w zakładce Drużyna albo /pokemon center.',
  'The Pokémon Center heals it in full: /pokemon center.': 'Centrum Pokémon leczy go do pełna: /pokemon center.',
  'A Potion from the Bag heals it at once.': 'Potion z Plecaka leczy go od razu.',
  'Once your Bag opens, a Potion heals it at once.': 'Gdy otworzy się Twój Plecak, Potion wyleczy go od razu.',
  'A Potion heals it at once: /pokemon use potion.': 'Potion leczy go od razu: /pokemon use potion.',
  'With no HP left, a mon faints.': 'Bez HP mon mdleje.',
  "Your rival Blue is on the road too, and Team Rocket is up to no good in Kanto! They come in place of a wild mon at places along your journey, and your work battles them as it does a gym's leader. Each one beaten moves the story on.":
    'Twój rywal Blue też jest w drodze, a Zespół R knuje coś w Kanto! Przychodzą zamiast dzikiego mona w miejscach na Twojej trasie, a Twoja praca walczy z nimi tak jak z Liderem Sali. Każde zwycięstwo popycha fabułę naprzód.',
  'Your mon fainted: its meters ran out, or a fight wore it down. 🏥 Center in the Party tab takes it to a Pokémon Center to heal, and one left fainted a day runs away.': 'Twój mon zemdlał: jego wskaźniki się wyczerpały albo walka go wykończyła. 🏥 Centrum w zakładce Drużyna zabiera go do Centrum Pokémon na leczenie, a mon zostawiony w omdleniu na dzień ucieka.',
  'Your mon fainted: its meters ran out, or a fight wore it down. /pokemon revive takes it to a Pokémon Center to heal, and one left fainted a day runs away.':
    'Twój mon zemdlał: jego wskaźniki się wyczerpały albo walka go wykończyła. /pokemon revive zabiera go do Centrum Pokémon na leczenie, a mon zostawiony w omdleniu na dzień ucieka.',
  'Your buddy came over to play! Buddies drop by for a game now and then, cheer your mon on, and keep it company when things go wrong. Some types have a game of their own, which comes up most: hide-and-seek for a Ghost, floating for a Psychic, splashing for a Water, and sparks for an Electric.':
    'Twój buddy przyszedł się pobawić! Buddy wpadają czasem na zabawę, dopingują Twojego mona i dotrzymują mu towarzystwa, gdy coś idzie nie tak. Niektóre typy mają własną zabawę, która wypada najczęściej: zabawa w chowanego dla typu duchowego, unoszenie się dla psychicznego, chlapanie dla wodnego i iskry dla elektrycznego.',
  'Your buddy came over to play! Every game they finish grows their bond: at 10 they dance together, at 25 one gives the other a piggyback ride, and at 50 the buddy teaches your mon a move. Now and then they race, or spar for a little XP. Some types have a game of their own, which comes up most: hide-and-seek for a Ghost, floating for a Psychic, splashing for a Water, and sparks for an Electric.':
    'Twój buddy przyszedł się pobawić! Każda skończona zabawa wzmacnia ich więź: przy 10 tańczą razem, przy 25 jeden nosi drugiego na barana, a przy 50 buddy uczy Twojego mona ruchu. Czasem się ścigają albo sparują dla odrobiny XP. Niektóre typy mają własną zabawę, która wypada najczęściej: zabawa w chowanego dla typu duchowego, unoszenie się dla psychicznego, chlapanie dla wodnego i iskry dla elektrycznego.',
  'Your buddy and your mon are close enough to dance together! At 25 games, piggyback rides come next.': 'Twój buddy i Twój mon są już tak blisko, że tańczą razem! Przy 25 zabawach przyjdzie czas na jazdę na barana.',
  'Piggyback rides! Their bond keeps growing: at 50 games, the buddy starts teaching your mon its moves.': 'Jazda na barana! Ich więź wciąż rośnie: przy 50 zabawach buddy zacznie uczyć Twojego mona swoich ruchów.',
  'Their bond is at its strongest: now and then, once a day at most, the buddy teaches your mon one of its own moves.':
    'Ich więź jest najsilniejsza: od czasu do czasu, najwyżej raz dziennie, buddy uczy Twojego mona jednego ze swoich ruchów.',
  'Your buddies cheer your mon on in a fight: each lends a Helping Hand, 10% more to its moves.': 'Twoje buddy dopingują Twojego mona w walce: każdy podaje mu Helping Hand, 10% więcej mocy jego ruchów.',
  'Your buddies cheer your mon on in a fight: each lends a Helping Hand, 10% more to its moves, and a buddy close to it and to you may join in with a move of its own.':
    'Twoje buddy dopingują Twojego mona w walce: każdy podaje mu Helping Hand, 10% więcej mocy jego ruchów, a buddy bliski jemu i Tobie może dołączyć własnym ruchem.',
  'With a buddy out, your mon eats the edges of its berry, still a full feed, and drops the middle for its buddy, split in two when two are out.':
    'Gdy buddy jest obok, Twój mon zjada brzegi swojej jagody, wciąż jako pełne karmienie, a środek zostawia buddy, a gdy są dwa, dzielą go na pół.',
  'A present from your buddy! Once a day a buddy may bring something for the Bag when it comes over to play.': 'Prezent od Twojego buddy! Raz dziennie buddy może przynieść coś do Plecaka, gdy przychodzi się pobawić.',
  "Not every mon evolves by level: some need a friendship of 220, some an evolution stone or a trade. Its card tells how far it is, and a ✨ Evolve button shows under its meters once it's ready.":
    'Nie każdy mon ewoluuje przez poziom: niektóre potrzebują przyjaźni 220, inne kamienia ewolucji albo wymiany. Jego karta pokazuje, ile mu brakuje, a gdy będzie gotowy, pod wskaźnikami pojawi się przycisk „✨ Ewoluuj”.',
  "Not every mon evolves by level: some need a friendship of 220, some an evolution stone or a trade. /pokemon stats tells how far it is, and /pokemon evolve evolves it once it's ready.":
    'Nie każdy mon ewoluuje przez poziom: niektóre potrzebują przyjaźni 220, inne kamienia ewolucji albo wymiany. /pokemon stats pokazuje, ile mu brakuje, a gdy będzie gotowy, /pokemon evolve go ewoluuje.',
  "Your herbarium is complete! A hundred of every berry, each pressed and dated. A true gardener's book: keep it on your shelf, and keep growing!":
    'Twój zielnik jest kompletny! Po sto jagód każdego rodzaju, każda zasuszona i opatrzona datą. Prawdziwa księga ogrodnika: trzymaj ją na półce i dalej dbaj o ogród!',
  "Shuckle stores berries in its shell, and they ferment into Berry Juice! It makes one from an Oran Berry a day while it's with you. A feed reaches for the juice first: it fills three times as much and heals a little.":
    'Shuckle chowa jagody w skorupie, a te fermentują i zmieniają się w Berry Juice! Póki jest z Tobą, raz dziennie robi go z Oran Berry. Karmienie sięga najpierw po sok: syci trzy razy bardziej i trochę leczy.',
  'Your mon found its favorite berry! Each kind of mon has one, and it grows friendship twice as fast.': 'Twój mon znalazł ulubioną jagodę! Każdy gatunek ma swoją, a ona buduje przyjaźń dwa razy szybciej.',
  'A trick! As a mon grows fond of you it learns the spin, the dance, and the flip, and plays one now and then when petted.':
    'Sztuczka! Gdy mon coraz bardziej Cię lubi, uczy się obrotu, tańca i salta, a czasem pokazuje któreś z nich, gdy go głaszczesz.',
  'A shiny! Its colors are rare among wild mons, and some events make them twice as likely. Catch it while you can.':
    'Shiny! Takie kolory są rzadkie wśród dzikich monów, a niektóre wydarzenia podwajają ich szansę. Złap go, póki możesz.',
  'That was a Ditto in disguise! Now and then a wild mon is one, until a ball or a move gives it away.': 'To był przebrany Ditto! Od czasu do czasu Ditto udaje dzikiego mona, dopóki Pokéball albo ruch go nie zdradzi.',
  'The mon of the day! Each day one mon comes more often, marked with a 🌟 in the Pokédex.': 'Mon dnia! Każdego dnia jeden mon przychodzi częściej, oznaczony 🌟 w Pokédexie.',
  "Let me get a look at you! Make your trainer: your gender, hair, cap, clothes, and backpack. You'll stand on your Trainer Card, and now and then beside your mon.":
    'Pokaż się! Stwórz swojego trenera: płeć, włosy, czapkę, ubranie i plecak. Staniesz na swojej Karcie Trenera, a czasem obok swojego mona.',
  "Let me get a look at you! There you are, ready for the road; you'll walk beside your mon now and then. /pokemon look roll rolls another look, and on the desktop /pokemon look lets you pick each part.": {
    boy: 'Pokaż się! No proszę, gotowy do drogi. Od czasu do czasu staniesz obok swojego mona. /pokemon look roll wylosuje Ci inny wygląd, a na desktopie /pokemon look pozwoli wybrać każdą część.',
    girl: 'Pokaż się! No proszę, gotowa do drogi. Od czasu do czasu staniesz obok swojego mona. /pokemon look roll wylosuje Ci inny wygląd, a na desktopie /pokemon look pozwoli wybrać każdą część.',
  },
  // A special mon, and how each comes
  'A wild {name}! It {how}.': 'Dziki {name}! {told}.',
  'Comes in the rain, now and then': 'Przychodzi czasem w deszczu',
  'Comes now and then in the calm after deep focus': 'Przychodzi czasem w ciszy po głębokim skupieniu',
  'Comes in a heat wave, now and then': 'Przychodzi czasem w upale',
  'Comes once in a great many answered turns': 'Przychodzi raz na bardzo wiele odpowiedzi',
  'Shows itself only to the very best trainers': 'Pokazuje się tylko najlepszym z najlepszych trenerów',
  'Comes to sleep in the way when the context is nearly full': 'Przychodzi spać na drodze, gdy kontekst jest prawie pełny',
  'Comes when Claude first uses a new MCP tool or skill': 'Przychodzi, gdy Claude pierwszy raz użyje nowego narzędzia MCP albo skilla',
  'Comes after Claude thinks a long while without a break': 'Przychodzi, gdy Claude myśli długo bez przerwy',
  'Comes after two hours of work with no failed call': 'Przychodzi po dwóch godzinach pracy bez nieudanego wywołania',
  'Comes when Claude digs into a file untouched for over a year': 'Przychodzi, gdy Claude zagląda do pliku nieruszanego od ponad roku',
  'Comes on Friday afternoons, now and then': 'Przychodzi czasem w piątkowe popołudnia',
  'Comes in a downpour, when the errors keep coming in the rain': 'Przychodzi w ulewie, gdy w deszczu wciąż sypią się błędy',
  'Hides as another wild mon, now and then, until a ball or a move gives it away': 'Czasem udaje innego dzikiego mona, dopóki Pokéball albo ruch go nie zdradzi',

  // His week's call and his ratings of the Pokédex, with a hint of what's missing
  ' Not many {type} types caught yet: try {place}.': (v) => ' Wciąż mało złapanych monów typu ' + typePl(v.type, 'of') + '. Spróbuj tutaj: {place}.',
  ' Not many {type} types caught yet.': (v) => ' Wciąż mało złapanych monów typu ' + typePl(v.type, 'of') + '.',
  'A quiet week: no new kinds, {total} in all. Rest is good for a trainer too.': 'Spokojny tydzień: żadnych nowych gatunków, razem {total}. Trenerowi też należy się odpoczynek.',
  'Ah, {fresh} new {kinds} last week, {total} in all!': (v) =>
    'Ach, ' + v.fresh + ' ' + plural(Number(v.fresh), 'nowy gatunek', 'nowe gatunki', 'nowych gatunków') + ' w zeszłym tygodniu, razem ' + v.total + '!',
  'Impressive!': 'Imponujące!',
  'Good going.': 'Tak trzymaj.',
  ' The Pokédex is complete, and every week with you is a pleasure.': ' Pokédex jest kompletny, a każdy tydzień z Tobą to przyjemność.',
  "Ten kinds already! You're getting the hang of it. Each new place has mons of its own, so keep moving.": 'Już dziesięć gatunków! Łapiesz, o co chodzi. Każde nowe miejsce ma własne mony, więc ruszaj dalej.',
  "25 kinds! Your Pokédex is filling up nicely. Caves and water hold kinds you won't find in the grass.": '25 gatunków! Twój Pokédex ładnie się zapełnia. W jaskiniach i w wodzie żyją gatunki, których nie znajdziesz w trawie.',
  '50 kinds! Some mons come only in the rain, at night, or for a reason of their own. Keep your eyes open.': '50 gatunków! Niektóre mony przychodzą tylko w deszczu, nocą albo z własnego powodu. Miej oczy szeroko otwarte.',
  "75 kinds! That's half of Kanto. Trades and Eggs bring the ones the wild never will.": '75 gatunków! To połowa Kanto. Wymiany i jajka przyniosą te, których dzicz nigdy nie da.',
  "100 kinds! Now that's a real Pokédex. The rarest show themselves only at special places, or to a trainer who has faced Team Rocket and entered the Hall of Fame.": '100 gatunków! To jest prawdziwy Pokédex. Najrzadsze pokazują się tylko w wyjątkowych miejscach albo trenerowi, który stawił czoła Zespołowi R i wszedł do Hall of Fame.',
  '125 kinds! Only a few remain, legends and gifts most of them.': '125 gatunków! Zostało tylko kilka, głównie legendy i prezenty.',
  "Every one of the 151! Your Pokédex is complete. I couldn't be prouder.": 'Wszystkie 151! Twój Pokédex jest kompletny. Nie mógłbym być bardziej dumny.',

  // The outfits: Oak's word as one is earned, and the creator's Next to earn, each a name and a goal
  "Try it on in your trainer's look.": 'Przymierz w zakładce Twój trener.',
  '/pokemon look roll may bring the new look, and on the desktop /pokemon look lets you try it.': '/pokemon look roll może Ci to wylosować, a na desktopie /pokemon look pozwala to przymierzyć.',
  "Your journey so far has earned you new looks for your trainer! Each one shines with a ✨ in your trainer's look.":
    'Twoja dotychczasowa podróż przyniosła Twojemu trenerowi nowe stroje! Każdy lśni ✨ w zakładce Twój trener.',
  "{name}'s look": 'Wygląd: {name}',
  'Beat {name}': (v) => 'Pokonaj ' + whom(leaderTitled(v.name)),
  'Messy and braided hair': 'Rozczochrane włosy i warkocze',
  'New hairstyles for a new Trainer level: messy, and braided.': 'Nowe fryzury na nowy poziom trenera: rozczochrane i warkocze.',
  'Pink, teal, and grey': 'Różowy, morski i szary',
  'Pink, teal, and grey for your clothes, with your Trainer level.': 'Różowy, morski i szary dla Twoich ubrań, razem z poziomem trenera.',
  Glasses: 'Okulary',
  'A Trainer of your level spends whole days out in the sun. Here, sunglasses!': 'Trener na Twoim poziomie spędza całe dni na słońcu. Proszę, okulary przeciwsłoneczne!',
  'A scarf': 'Szalik',
  "A scarf for the road, in your cap's color.": 'Szalik na drogę, w kolorze Twojej czapki.',
  'Gold and silver': 'Złoto i srebro',
  'Trainer Lv. 10! Gold and silver for your clothes.': 'Poziom trenera 10! Złoto i srebro dla Twoich ubrań.',
  'Lime, magenta, and cyan': 'Limonkowy, purpurowy i błękitny',
  'Lime, magenta, and cyan for your clothes, with your Trainer level.': 'Limonkowy, purpurowy i błękitny dla Twoich ubrań, razem z poziomem trenera.',
  'A Master Ball pin': 'Przypinka z Master Ballem',
  'A Master Ball pin, for a Trainer of your level.': 'Przypinka z Master Ballem dla trenera na Twoim poziomie.',
  'Mint, lavender, and peach': 'Miętowy, lawendowy i brzoskwiniowy',
  'Mint, lavender, and peach for your clothes, with your Trainer level.': 'Miętowy, lawendowy i brzoskwiniowy dla Twoich ubrań, razem z poziomem trenera.',
  // The Trainer levels past the Challenge's, told together
  'Trainer Lv. {level}! New for you: {rewards}.': 'Poziom trenera {level}! Nowe dla Ciebie: {rewards}.',
  "Trainer Lv. {level}! New for you: {rewards}. Your Trainer Card and your trainer's look have them.":
    'Poziom trenera {level}! Nowe dla Ciebie: {rewards}. Znajdziesz je na Karcie trenera i w wyglądzie Twojego trenera.',
  'Trainer Lv. {level}! New for you: {rewards}. /pokemon card theme and /pokemon look have them.':
    'Poziom trenera {level}! Nowe dla Ciebie: {rewards}. Wypróbujesz je przez /pokemon card theme i /pokemon look.',
  "Brock's look is yours: his steady squint, and his style as a preset.": 'Wygląd Brocka jest Twój: jego spokojnie zmrużone oczy i jego styl jako preset.',
  "Misty's look is yours: her side ponytail, suspenders, and her style as a preset.": 'Wygląd Misty jest Twój: jej boczny kucyk, szelki i jej styl jako preset.',
  "Lt. Surge's look is yours: his camo, and his style as a preset.": "Wygląd Lt. Surge'a jest Twój: jego moro i jego styl jako preset.",
  "Erika's look is yours: a kimono, a headband, and her style as a preset.": 'Wygląd Eriki jest Twój: kimono, opaska i jej styl jako preset.',
  "Koga's look is yours: a ninja's mask, and his style as a preset.": 'Wygląd Kogi jest Twój: maska ninja i jego styl jako preset.',
  "Sabrina's look is yours: long straight hair, and her style as a preset.": 'Wygląd Sabriny jest Twój: długie proste włosy i jej styl jako preset.',
  "Blaine's look is yours, hah! Bald, a moustache, and his style as a preset.": "Wygląd Blaine'a jest Twój, ha! Łysina, wąsy i jego styl jako preset.",
  "Giovanni's look is yours: a sharp suit, and his style as a preset.": 'Wygląd Giovanniego jest Twój: elegancki garnitur i jego styl jako preset.',
  Goggles: 'Gogle',
  'Beat Team Rocket at Mt. Moon': 'Pokonaj Zespół R na Mt. Moon',
  'You stood up to Team Rocket at Mt. Moon! Take these goggles, for the caves ahead.': {
    boy: 'Stawiłeś czoła Zespołowi R na Mt. Moon! Weź te gogle na jaskinie, które przed Tobą.',
    girl: 'Stawiłaś czoła Zespołowi R na Mt. Moon! Weź te gogle na jaskinie, które przed Tobą.',
  },
  'A Team Rocket uniform': 'Mundur Zespołu R',
  'Clear the Rocket Hideout': 'Oczyść Kryjówkę Zespołu R',
  'A Team Rocket uniform from their hideout, red R and all. Wear it as a joke!': 'Mundur Zespołu R z ich kryjówki, z czerwonym R i całą resztą. Noś go dla żartu!',
  "A medium's robe": 'Szata medium',
  'Free the Pokémon Tower': 'Uwolnij Pokémon Tower',
  "The Channelers of the Pokémon Tower gave you a medium's robe.": 'Channelerki z Pokémon Tower dały Ci szatę medium.',
  'A lab coat': 'Fartuch laboratoryjny',
  'Free Silph Co.': 'Uwolnij Silph Co.',
  "Silph Co.'s thanks: a lab coat like mine!": 'Podziękowanie od Silph Co.: fartuch laboratoryjny, taki jak mój!',
  "Blue's look": 'Wygląd: Blue',
  'Beat your rival at each stop': 'Pokonaj rywala na każdym przystanku',
  'You beat your rival for good! His sweater, and his style as a preset.': {
    boy: 'Pokonałeś rywala na dobre! Jego sweter i jego styl jako preset.',
    girl: 'Pokonałaś rywala na dobre! Jego sweter i jego styl jako preset.',
  },
  "The Champion's cap and cape": 'Czapka i peleryna Mistrza',
  'Enter the Hall of Fame': 'Wejdź do Hall of Fame',
  "A Champion should look the part! The Champion's cap, gold to the brim, and a cape.": 'Mistrz powinien wyglądać jak Mistrz! Czapka Mistrza, złota aż po daszek, i peleryna.',
  'A Safari outfit': 'Strój Safari',
  'Five badges': 'Pięć odznak',
  'The Safari Pass comes with a Safari outfit: a khaki helmet, and khaki for your clothes.': 'Do Wejściówki Safari dołączony jest strój Safari: kask w kolorze khaki i kolor khaki dla Twoich ubrań.',
  'A bronze Pokédex patch': 'Brązowa naszywka Pokédexu',
  'Catch 50 kinds': 'Złap 50 gatunków',
  '50 kinds caught! A bronze Pokédex patch for your backpack.': '50 złapanych gatunków! Brązowa naszywka Pokédexu na Twój plecak.',
  'A silver Pokédex patch': 'Srebrna naszywka Pokédexu',
  'Catch 100 kinds': 'Złap 100 gatunków',
  '100 kinds caught! A silver Pokédex patch for your backpack.': '100 złapanych gatunków! Srebrna naszywka Pokédexu na Twój plecak.',
  'The gold Pokédex patch': 'Złota naszywka Pokédexu',
  'Catch all 151': 'Złap wszystkie 151',
  'Every one of the 151! The gold Pokédex patch is yours.': 'Wszystkie 151! Złota naszywka Pokédexu jest Twoja.',
  'A shiny cap': 'Czapka shiny',
  'Catch a shiny': 'Złap shiny',
  'Your first shiny! A cap that shines in its colors.': 'Twój pierwszy shiny! Czapka, która lśni jego kolorami.',
  'A bike helmet': 'Kask rowerowy',
  'A 15-day streak': 'Seria 15 dni',
  'A Bicycle needs a helmet!': 'Rower potrzebuje kasku!',
  "A fisher's hat": 'Kapelusz wędkarza',
  'Six badges, for the Super Rod': 'Sześć odznak i Super wędka',
  "With the Super Rod comes a fisher's bucket hat.": 'Z Super wędką przychodzi kapelusz wędkarza.',
  "An explorer's hat and a map": 'Kapelusz odkrywcy i mapa',
  'Work a day at each place in Kanto': 'Przepracuj dzień w każdym miejscu Kanto',
  "You've worked a day at every place in Kanto! An explorer's hat, and a map for your backpack.": {
    boy: 'Przepracowałeś dzień w każdym miejscu Kanto! Kapelusz odkrywcy i mapa do plecaka.',
    girl: 'Przepracowałaś dzień w każdym miejscu Kanto! Kapelusz odkrywcy i mapa do plecaka.',
  },
  "An Ace Trainer's look": 'Wygląd Ace Trainera',
  'A 30-day streak': 'Seria 30 dni',
  'A 30-day streak! You train like an Ace Trainer: their uniform, and their style as a preset.': 'Seria 30 dni! Trenujesz jak Ace Trainerzy: ich mundur i ich styl jako preset.',
  "A witch's hat": 'Kapelusz wiedźmy',
  'Play during Halloween, Oct 24 to Nov 1': 'Graj w Halloween, od 24 października do 1 listopada',
  "Happy Halloween! A witch's hat, yours for good.": 'Wesołego Halloween! Kapelusz wiedźmy, Twój na zawsze.',
  'A bobble hat and mittens': 'Czapka z pomponem i rękawiczki',
  'Play in winter, Dec 20 to 31': 'Graj podczas Zimy, od 20 do 31 grudnia',
  'Winter is here! A bobble hat and mittens, yours for good.': 'Nadeszła Zima! Czapka z pomponem i rękawiczki, Twoje na zawsze.',
  'A party hat': 'Czapka imprezowa',
  'Play on your birthday': 'Graj w swoje urodziny',
  'Save your birthday, then play on it': 'Zapisz swoje urodziny i zagraj w ten dzień',
  'Happy birthday! A party hat, yours for good.': 'Wszystkiego najlepszego! Czapka imprezowa, Twoja na zawsze.',
  'A Poké Ball pin': 'Przypinka z Pokéballem',
  'A year with a mon': 'Rok z monem',
  'A year together! A Poké Ball pin to wear for it.': 'Rok razem! Przypinka z Pokéballem na tę okazję.',
  'A heart pin': 'Przypinka z sercem',
  'Become Best Friends with a friend': 'Zdobądź poziom Najlepsi Przyjaciele ze znajomym',
  'Best Friends with another trainer! A heart pin for the two of you.': 'Najlepsi Przyjaciele z innym trenerem! Przypinka z sercem dla Was dwojga.',
  'A Link Cable': 'Link Cable',
  'Trade a mon': 'Wymień mona',
  'Your first trade! A Link Cable to wear over your shoulder.': 'Twoja pierwsza wymiana! Link Cable do noszenia przez ramię.',
  'The {type} color': (v) => 'Kolor typu ' + typePl(v.type, 'of'),
  'A gold {type} Medal: every {type} kind caught': (v) => 'Złoty medal typu ' + typePl(v.type, 'of') + ': każdy gatunek tego typu złapany',
  "A gold {type} Medal! The {type} type's color for your clothes.": (v) => 'Złoty medal typu ' + typePl(v.type, 'of') + '! Kolor tego typu dla Twoich ubrań.',
  // The rematches and the Battle Tower, told once to a save at Lv. 10 before they came
  'Something new for a trainer at your level! The leaders you beat now take rematches, once a day each, and the Battle Tower waits for a streak: both in the Gyms tab.':
    'Coś nowego dla trenera na Twoim poziomie! Pokonani Liderzy przyjmują teraz rewanże, raz dziennie każdy, a Battle Tower czeka na Twoją serię: jedno i drugie w zakładce Sale.',
  'Something new for a trainer at your level! /pokemon rematch takes on a leader you beat again, once a day each, and /pokemon tower starts a Battle Tower streak.':
    'Coś nowego dla trenera na Twoim poziomie! /pokemon rematch to rewanż z pokonanym Liderem, raz dziennie z każdym, a /pokemon tower zaczyna serię w Battle Tower.',
  // Johto's gates, and who gives the story's rewards there
  'Azalea Town is too quiet: its Slowpoke are gone, and Bugsy has gone looking for whoever took them.': "W Azalea Town jest za cicho: zniknęły tamtejsze Slowpoke, a Bugsy poszedł szukać tego, kto je zabrał.",
  "Team Rocket is at the Slowpoke Well by Azalea Town, cutting off the Slowpoke's tails to sell. Bugsy won't open his gym while that goes on.": "Zespół R siedzi w Slowpoke Well przy Azalea Town i obcina Slowpoke'om ogony na sprzedaż. Bugsy nie otworzy Sali, dopóki to trwa.",
  'The way to Bugsy is taking long: Team Rocket at the Slowpoke Well will come to you now, wherever you work.': "Droga do Bugsy'ego się przeciąga: Zespół R ze Slowpoke Well przyjdzie teraz do Ciebie, gdziekolwiek pracujesz.",
  "Morty's gym is empty. A note on its door says he went to the old Burned Tower, to see what woke there.": "Sala Morty'ego jest pusta. Kartka na drzwiach mówi, że poszedł do starej Burned Tower zobaczyć, co się tam przebudziło.",
  "Morty is at the Burned Tower, where three legendary beasts are said to have woken. Spend a day of work there, and you'll find him.": 'Morty jest w Burned Tower, gdzie podobno przebudziły się trzy legendarne bestie. Przepracuj tam dzień, a go znajdziesz.',
  'The way to Morty is taking long: he came back from the Burned Tower himself, and his gym in Ecruteak City is open.': "Droga do Morty'ego się przeciąga: sam wrócił z Burned Tower, a jego Sala w Ecruteak City jest otwarta.",
  'Cianwood City lies across the sea, past the Whirl Islands, and no boat dares their whirlpools.': 'Cianwood City leży za morzem, za Whirl Islands, a żadna łódź nie odważy się na ich wiry.',
  "The Kimono Girls dance at Ecruteak City's theater, and whoever beats all five of them is given HM Whirlpool, which calms the sea on the way to Chuck.": 'Tancerki w kimonach tańczą w teatrze Ecruteak City, a kto pokona całą piątkę, dostaje HM Whirlpool, który ucisza morze w drodze do Chucka.',
  'The way to Chuck is taking long: the Kimono Girls will come to you now, wherever you work.': 'Droga do Chucka się przeciąga: Tancerki w kimonach przyjdą teraz do Ciebie, gdziekolwiek pracujesz.',
  "Jasmine won't leave the lighthouse: the Ampharos that lights the sea is sick, and nothing in Olivine helps it.": 'Jasmine nie opuszcza latarni: Ampharos, który oświetla morze, jest chory, a nic w Olivine mu nie pomaga.',
  'Jasmine tends the sick Ampharos at Olivine\'s lighthouse. The pharmacy in Cianwood City makes a SecretPotion for it, for a trainer who beat Chuck there.': 'Jasmine opiekuje się chorym Ampharosem w latarni Olivine. Apteka w Cianwood City robi dla niego SecretPotion, dla trenera, który pokonał tam Chucka.',
  "Still no medicine for Ampharos? Cianwood's pharmacist sent you the SecretPotion: Jasmine is back in her gym.": 'Wciąż brak lekarstwa dla Ampharosa? Aptekarz z Cianwood przysłał Ci SecretPotion: Jasmine wróciła do swojej Sali.',
  "A strange signal hums over Mahogany Town, and the road to Pryce's gym is shut while it does.": "Nad Mahogany Town buczy dziwny sygnał, a droga do Sali Pryce'a jest zamknięta, dopóki brzmi.",
  "Team Rocket hides under a shop in Mahogany Town, and its signal drives the Lake of Rage's Magikarp wild. Clear them out, and Pryce's gym opens.": "Zespół R ukrywa się pod sklepem w Mahogany Town, a jego sygnał doprowadza Magikarpy z Lake of Rage do szału. Przegoń ich, a Sala Pryce'a się otworzy.",
  'The way to Pryce is taking long: Team Rocket, all the way to Mahogany Town, will come to you now, wherever you work.': "Droga do Pryce'a się przeciąga: Zespół R, aż po Mahogany Town, przyjdzie teraz do Ciebie, gdziekolwiek pracujesz.",
  'Boulders block the Ice Path to Blackthorn City, too heavy for anyone to push.': 'Głazy blokują Ice Path do Blackthorn City, zbyt ciężkie, by ktokolwiek je przesunął.',
  "The Ice Path is blocked by boulders, and HM Strength moves them. A sailor in Olivine City's café teaches it to trainers passing through.": 'Ice Path blokują głazy, a HM Strength je przesuwa. Marynarz z kawiarni w Olivine City uczy go przechodzących trenerów.',
  "Still stuck at the Ice Path? The sailor from Olivine's café sent you HM Strength: Clair awaits you in Blackthorn City.": 'Wciąż stoisz przed Ice Path? Marynarz z kawiarni w Olivine przysłał Ci HM Strength: Clair czeka na Ciebie w Blackthorn City.',
  'Type /pokemon unown read to help him.':
    'Wpisz /pokemon unown read, żeby mu pomóc.',
  "I'm at the Ruins of Alph, and there's a name carved in Unown on the wall that I can't read alone! It takes {minutes} minutes at most. Have you got the time?":
    'Jestem w Ruins of Alph, a na ścianie jest imię wyryte Unownami, którego sam nie odczytam! To zajmie najwyżej {minutes} min. Masz czas?',
  "Here in the Ruins of Alph I'm standing before a word in Unown, and I'm stuck. Would you help me read it? {minutes} minutes, no more.":
    'Stoję w Ruins of Alph przed słowem zapisanym Unownami i utknąłem. Pomożesz mi je odczytać? {minutes} min, nie dłużej.',
  "The Ruins of Alph have a new inscription, a Pokémon's name, I think. Help me make it out? {minutes} minutes at most.": 'W Ruins of Alph jest nowy napis, chyba imię jakiegoś Pokémona. Pomożesz mi go rozszyfrować? Najwyżej {minutes} min.',
  "I've been staring at a line of Unown in the Ruins of Alph for ages! Read it with me? It's {minutes} minutes at most.": 'Od dawna wpatruję się w rząd Unownów w Ruins of Alph! Odczytasz go ze mną? To najwyżej {minutes} min.',
  'Hello from the Ruins of Alph! The Unown spelled out a name overnight, and two pairs of eyes read faster than one. {minutes} minutes at most. Will you help?': 'Pozdrowienia z Ruins of Alph! Unowny ułożyły w nocy imię, a dwie pary oczu czytają szybciej niż jedna. Najwyżej {minutes} min. Pomożesz?',
  'New Unown writing turned up on a wall of the Ruins of Alph! Reading it with me takes {minutes} minutes at most. Can you spare them?':
    'Na ścianie w Ruins of Alph pojawił się nowy napis Unownami! Odczytanie go ze mną zajmie najwyżej {minutes} min. Znajdziesz chwilę?',
  'At the Ruins of Alph the {panel} panel was just uncovered, its tiles all slid apart. Putting it back takes {minutes} minutes at most. Would you have the time?':
    'W Ruins of Alph właśnie odsłonięto panel {panel}, a jego kafelki się rozsypały. Ułożenie go zajmie najwyżej {minutes} min. Masz czas?',
  "I've got the {panel} panel here in the Ruins of Alph, in pieces. Will you slide it back together with me? It's {minutes} minutes at most.":
    'Mam tu w Ruins of Alph panel {panel} w kawałkach. Ułożysz go ze mną z powrotem? To najwyżej {minutes} min.',
  'The tiles of the {panel} panel in the Ruins of Alph have shifted again. Will you help me put it back? It takes {minutes} minutes at most.': 'Kafelki panelu {panel} w Ruins of Alph znów się poprzesuwały. Pomożesz mi go ułożyć? To najwyżej {minutes} min.',
  "I'm in a chamber of the Ruins of Alph with the {panel} panel in pieces. With you sliding too, it's {minutes} minutes at most. Shall we?": 'Jestem w jednej z komnat Ruins of Alph, a panel {panel} leży w kawałkach. Jeśli pomożesz, zajmie to najwyżej {minutes} min. Zaczynamy?',
  'Someone bumped the {panel} panel in the Ruins of Alph, and now its tiles are all mixed up! Help me set them right? {minutes} minutes at most.': 'Ktoś potrącił panel {panel} w Ruins of Alph i kafelki całkiem się pomieszały! Pomożesz mi je poukładać? Najwyżej {minutes} min.',
  "The {panel} panel in the Ruins of Alph! Its tiles are scattered. Give me {minutes} minutes at most, and we'll have it whole. Can you?":
    'Panel {panel} w Ruins of Alph! Kafelki są porozrzucane. Daj mi najwyżej {minutes} min, a złożymy go w całość. Dasz radę?',
  // The Orange Islands: Professor Ivy's call, and the way home with the Winner's Trophy
  "Champion, Professor Ivy called from her lab on Valencia Island, south of Kanto in the Orange Islands: she has something she wants you to see. The islands' Orange Crew hold four trials and a League of their own. Your journey sails there with the next day of work!":
    'Profesor Ivy dzwoniła ze swojego laboratorium na Valencia Island, na południe od Kanto, na Orange Islands: chce Ci coś pokazać. Orange Crew z tych wysp prowadzi cztery próby i własną Ligę. Twoja podróż wypływa tam z następnym dniem pracy!',
  'Orange League Champion! Tracey stays on at my lab as my assistant, sketching every Pokémon you bring. Your journey comes home to Pallet Town with the next day of work, and Johto waits, whenever you are ready: your S.S. Aqua Ticket takes you.':
    'Tytuł mistrzowski Orange League! Tracey zostaje w moim laboratorium jako mój asystent i szkicuje każdego Pokémona, którego przyniesiesz. Twoja podróż wraca do Pallet Town z następnym dniem pracy, a Johto czeka, kiedy tylko zechcesz: zabierze Cię tam Twój S.S. Aqua Ticket.',
  'Orange League Champion! Tracey stays on at my lab as my assistant, sketching every Pokémon you bring. Your journey comes home to Pallet Town with the next day of work.':
    'Tytuł mistrzowski Orange League! Tracey zostaje w moim laboratorium jako mój asystent i szkicuje każdego Pokémona, którego przyniesiesz. Twoja podróż wraca do Pallet Town z następnym dniem pracy.',
  // What is particular to each island, told as you reach it
  'Team Rocket is after a young Lapras off Tangelo Island. They step out in place of a wild Pokémon: beat them, and Lapras is safe.':
    'Zespół R poluje na młody okaz Pokémona Lapras u brzegów Tangelo Island. Pojawią się zamiast dzikiego Pokémona: pokonaj ich, a Lapras będzie bezpieczny.',
  "Someone has put the Pokémon of Mandarin Island North under a spell, and I'd wager it's Team Rocket. They step out in place of a wild Pokémon, so keep a strong mon on show, and beat them to break the spell.":
    'Ktoś rzucił czar na Pokémony z Mandarin Island North i założę się, że to Zespół R. Pojawią się zamiast dzikiego Pokémona, więc wystaw silnego mona i pokonaj ich, żeby czar prysł.',
  "Mikan Island tests your aim before your strength: with each answer your best Water mon (or Lapras, if you have none) shoots at one of Cissy's five targets, and every hit wears her mons down before the battle.":
    'Na Mikan Island najpierw liczy się celność, a dopiero potem siła: z każdą odpowiedzią Twój najlepszy mon typu wodnego (albo Lapras, gdy takiego nie masz) strzela do jednego z pięciu celów Cissy, a każde trafienie osłabia jej mony przed walką.',
  "The glassblowers of Sunburst Island tell of an Onix made of crystal. If something glitters among the rocks, battle it till it's worn out: a ball only bounces off its body.":
    'Szklarze z Sunburst Island opowiadają, że żyje tu Onix z kryształu. Jeśli coś zalśni wśród skał, walcz, aż opadnie z sił: piłka tylko odbije się od jego ciała.',
  "The berries of Pinkan Island turn all who eat them pink, your Pokémon too, just for the day! Officer Jenny guards the island: battle its pink Pokémon all you like, but any ball you throw comes flying back. One worn out counts for the day's quests as a catch would. One in its own colors only strayed here, and that one you may catch.":
    'Od jagód z Pinkan Island różowieje każdy, kto je zje, Twoje Pokémony też, ale tylko na jeden dzień! Wyspy pilnuje oficer Jenny: z różowymi Pokémonami walcz do woli, ale każda rzucona piłka się odbije i wróci. Osłabiony różowy mon liczy się do zadań dnia tak jak złapany. Mon w swoich zwykłych kolorach tylko tu zabłądził i jego można złapać.',
  "A Snorlax is eating the Grapefruit Islands bare in its sleep, a fruit with each of your answers, six in all. Once the last one is gone it gets up, and then you can battle it and catch it. Should it get away, the islanders won't let you leave empty-handed. If the day is too short, a trip back finds everything as you left it.":
    'Snorlax przez sen objada Grapefruit Islands, po jednym owocu z każdą Twoją odpowiedzią, razem sześć. Gdy zniknie ostatni, wstanie i wtedy można z nim walczyć i go złapać. A jeśli ucieknie, wyspiarze i tak nie puszczą Cię z pustymi rękami. Jeśli zabraknie dnia, podczas wycieczki z powrotem wszystko będzie tak, jak było.',
  "Danny's trial on Navel Island starts on foot: each answer is a step up the peak, ten in all. At the top your best Ice mon (or Lapras, if you have none) freezes the geyser, its ice makes two sleds, and you race Danny down. Each stretch won wears his team down before the battle, and a happy mon sleds faster!":
    'Próba Danny’ego na Navel Island zaczyna się pieszo: każda odpowiedź to krok w górę szczytu, razem dziesięć. Na górze Twój najlepszy mon typu lodowego (albo Lapras, gdy takiego nie masz) zamraża gejzer, z lodu powstają dwie pary sań i ścigasz się z Dannym w dół. Każdy wygrany odcinek osłabia jego drużynę przed walką, a szczęśliwy mon zjeżdża szybciej!',
  "Rudy battles out at sea, your mon on Lapras's back. Electric and Grass mons wear his team down faster there, Fire ones slower, so think about who you send out.":
    'Rudy walczy na morzu, a Twój mon stoi na grzbiecie Pokémona Lapras. Mony typu elektrycznego i trawiastego szybciej osłabiają tam jego drużynę, a ognistego wolniej, więc dobrze wybierz, kogo wystawiasz.',
  'Luana battles two against two, so pick a buddy before you take her on. The stronger the bond between your mon and that buddy, the sooner her mons fall.':
    'Luana walczy dwa na dwa, więc przed walką wybierz buddy. Im silniejsza więź Twojego mona z buddy, tym szybciej padają jej mony.',
  'Three spheres are hidden on Shamouti Island: fire, ice, and lightning. Your mon finds one with each answer. Once all three are found, work a while after 18:00, when the islanders play their old song, and keep an eye on the sea. If the day is too short, a trip back finds everything as you left it.':
    'Na Shamouti Island ukryto trzy kule: ognia, lodu i błyskawicy. Twój mon znajduje jedną z każdą odpowiedzią. Gdy będą wszystkie trzy, popracuj chwilę po 18:00, kiedy wyspiarze grają swoją starą melodię, i miej oko na morze. Jeśli zabraknie dnia, podczas wycieczki z powrotem wszystko będzie tak, jak było.',
  "Drake's Orange League on Pummelo Island is a long battle: the mon on show and your Party after it, six at most. When one can't go on, the next steps in, so fill your Party before you face him. Buddies only cheer, so put them back first.":
    'Orange League Drake’a na Pummelo Island to długa walka: wystawiony mon, a po nim Twoja Drużyna, najwyżej sześć monów. Gdy jeden opadnie z sił, wchodzi następny, więc przed walką uzupełnij Drużynę. Buddy tylko kibicują, więc najpierw ich odwołaj.',
  'Your mon picks up a shell on every island you reach! They hang on a necklace on the door in your room: twelve islands, twelve shells. A click on it tells where each one is from.':
    'Twój mon znajduje muszlę na każdej wyspie, do której dopłyniesz! Muszle wiszą na naszyjniku na drzwiach w Twoim pokoju: dwanaście wysp, dwanaście muszli. Kliknięcie pokazuje, skąd jest każda.',
  'Your mon picks up a shell on every island you reach! They hang on a necklace on the door in your room: twelve islands, twelve shells. /pokemon room tells where each one is from.':
    'Twój mon znajduje muszlę na każdej wyspie, do której dopłyniesz! Muszle wiszą na naszyjniku na drzwiach w Twoim pokoju: dwanaście wysp, dwanaście muszli. /pokemon room mówi, skąd jest każda.',
  // At dawn, after a night of work
  "Wait... have you been here since yesterday?! Even I got some sleep. A proper meal now, and a nap later!":
    'Chwileczkę… siedzisz tu od wczoraj?! Nawet ja się trochę przespałem. Teraz porządny posiłek, a potem drzemka!',
}
