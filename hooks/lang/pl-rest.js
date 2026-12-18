// The Polish words of the texts the other parts share and build from: a mon's condition and
// friendship, items' and key items' words, Eggs, friends, the garden, the journey and Kanto's
// places, the modes' asides, and the toasts left between the parts; as lang/pl.js joins them.

import { plural } from './plural.js'
import { typePl } from './types-pl.js'
import { leaderTitled, ofWhom } from './cases.js'
import { EVENT_NAMES, eventPresent } from './events-pl.js'

const TURNS = (n) => n + ' ' + plural(n, 'turę', 'tury', 'tur')
const WORK_DAYS = (v) => 'za ' + v.n + ' ' + plural(v.n, 'dzień', 'dni', 'dni') + ' pracy'
const DAYS_AGO = (v) => v.n + ' ' + plural(v.n, 'dzień', 'dni', 'dni') + ' temu'
const BACKUPS = (v) => v.n + ' ' + plural(v.n, 'backup', 'backupy', 'backupów') + ', najnowszy ' + v.ago
const SAVE_SUMMARY = (v) => v.mons + ' ' + plural(v.mons, 'mon', 'mony', 'monów') + ', złapane ' + v.caught + ' ze 151, ' + v.backups
const COLUMNS = (v) => v.n + ' ' + plural(v.n, 'kolumna', 'kolumny', 'kolumn')
const UNREADABLE = 'Nieczytelne wpisy w Boxie, odłożone na bok ({n}): {names}.'
const LOOKING_FOR_YOU = (when) => '{side} szuka Cię, ' + when

export const PL_REST = {
  '🎓 Trainer Lv. {level}!': '🎓 Poziom trenera {level}!',
  '🎓 Trainer Lv. {level}! Open now: {opens}.': '🎓 Poziom trenera {level}! Odblokowane: {opens}.',
  '🎓 Trainer Lv. {level}! New for you: {rewards}.': '🎓 Poziom trenera {level}! Nowe dla Ciebie: {rewards}.',
  '🔒 The {color} theme comes at Trainer Lv. {level}.': (v) => '🔒 Motyw „' + v.color + '” przyjdzie z poziomem trenera ' + v.level + '.',
  '🏆 Pokémon Master': '🏆 Mistrz Pokémon',
  'Trainer Lv. {level}: {opens}': 'Poziom trenera {level}: {opens}',
  // A mon's condition, and what a command it can't do says
  'ran away': 'uciekł',
  healing: 'w leczeniu',
  '{name} ran away. It may turn up in the wild.': '{name} uciekł. Może jeszcze pojawić się w dziczy.',
  "{name} is resting at the Pokémon Center. It's back in {minutes} min.": '{name} odpoczywa w Centrum Pokémon. Wróci za {minutes} min.',
  '{name} has fainted. /pokemon revive takes it to a Pokémon Center.': '{name} zemdlał. /pokemon revive zabierze go do Centrum Pokémon.',
  ' Wait for it before switching.': ' Poczekaj na niego, zanim zmienisz mona.',
  ' (from {name})': ' (od {name})',

  // What Cozy mode sets aside, and why the mode can't change just now
  '{things} {verb} set aside in Cozy mode. /pokemon mode trainer brings them back as they were.':
    '{things}: tryb Cozy odkłada to na bok. /pokemon mode trainer przywraca wszystko tak, jak było.',
  Items: 'Przedmioty',
  Presents: 'Prezenty',
  'Mystery boxes': 'Tajemnicze prezenty',
  Trades: 'Wymiany',
  'Thanks and cheers': 'Podziękowania i doping',
  'The garden and its berries': 'Ogród i jego jagody',
  'The journal and its notes': 'Dziennik i jego notatki',
  'The Bicycle': 'Rower',
  'Difficulty settings': 'Ustawienia poziomu trudności',
  'Released mons': 'Wypuszczanie monów',
  'Routes and the map': 'Trasy i mapa',
  'The Friends tab': 'Zakładka Znajomi',
  'The Trainer Card tab': 'Zakładka Karta Trenera',
  'The Party tab': 'Zakładka Drużyna',
  'Wait for the Egg to finish hatching.': 'Poczekaj, aż jajko skończy się wykluwać.',
  'Finish the battle with the trainer first, or give it up with /pokemon run.': 'Najpierw dokończ walkę z trenerem albo poddaj ją przez /pokemon run.',
  'Wait for Team Rocket to finish their motto.': 'Poczekaj, aż Zespół R skończy swoje motto.',
  "Professor Oak's quiz is set aside in Cozy mode.": 'Quiz Profesora Oaka jest odłożony w trybie Cozy.',
  'Wait for the present to finish opening.': 'Poczekaj, aż prezent skończy się otwierać.',

  // Choosing a partner
  'Nice to meet you, {name}!': 'Miło Cię poznać, {name}!',
  '{name}! … … … Not much of a talker, are you? Nice to meet you all the same!': '{name}! … … … Niewiele mówisz, co? Miło Cię poznać mimo to!',
  '{name}? Wait a moment… that is MY name! Well then, two Oaks in one lab. Nice to meet you!': '{name}? Chwileczkę… przecież to ja się tak nazywam! No cóż, dwóch Oaków w jednym laboratorium. Miło Cię poznać!',
  '{name}? Why does that name make me think of trouble…?': '{name}? Czemu to imię kojarzy mi się z kłopotami…?',
  'M… Mi… Missing…? Excuse me, my Pokédex seems to be acting up. Nice to meet you, {name}!': 'M… Mi… Missing…? Przepraszam, mój Pokédex chyba się zaciął. Miło Cię poznać, {name}!',
  'Nice to meet you, {name}! That name reminds me of a region to the west of here… but that is a story for another day.': 'Miło Cię poznać, {name}! To imię przypomina mi pewien region na zachód stąd… ale to opowieść na inny dzień.',
  '🔗 A chain of {n} {name}! Its shinies now come {times}× as often.': '🔗 Łańcuch {n}× {name}! Jego shiny pojawiają się teraz {times}× częściej.',
  '🔗 The chain of {n} {name} broke.': '🔗 Łańcuch {n}× {name} się zerwał.',
  'Auto catch skips it to keep your {name} chain ({n}). /pokemon catch still works, but ends the chain.': 'Automatyczne łapanie go pomija, by nie zerwać Twojego łańcucha {name} ({n}). /pokemon catch nadal działa, ale zrywa łańcuch.',
  'Auto catch skips it to keep your {name} chain ({n}). The Catch button still works, but ends the chain.': 'Automatyczne łapanie go pomija, by nie zerwać Twojego łańcucha {name} ({n}). Przycisk Złap nadal działa, ale zrywa łańcuch.',
  '🔗 A chain of {n} {name}: its shinies come {times}× as often, and it comes more often. A plain wild mon of another kind caught, or one of it getting away, ends it.':
    '🔗 Łańcuch {n}× {name}: jego shiny pojawiają się {times}× częściej, a on sam częściej przychodzi. Złapanie zwykłego dzikiego mona innego gatunku albo ucieczka tego zrywa łańcuch.',
  'Version {version} is out! The ✨ Update button in Settings installs it.': 'Wersja {version} już jest! Złoty przycisk ✨ Aktualizuj w Ustawieniach ją zainstaluje.',
  'Looking for a new version already…': 'Już sprawdzam, czy jest nowa wersja…',
  'Version {version} is out! /pokemon update installs it.': 'Wersja {version} już jest! /pokemon update ją zainstaluje.',
  '🔍 Check now': '🔍 Sprawdź teraz',
  "📰 What's new": '📰 Co nowego',
  '🔍 Looking…': '🔍 Sprawdzam…',
  'By number': 'Po numerze',
  'By habitat': 'Po siedlisku',
  'By research': 'Po badaniach',
  '{caught} of {total} caught': 'złapano {caught} z {total}',
  Grassland: 'Łąka',
  Forest: 'Las',
  'Waters-edge': 'Brzeg wody',
  Sea: 'Morze',
  Cave: 'Jaskinia',
  Mountain: 'Góry',
  'Rough terrain': 'Bezdroża',
  Urban: 'Miasto',
  Rare: 'Rzadkie',
  'Professor Oak: every mon of the {habitats} habitat is in your Pokédex! Splendid work!': 'Profesor Oak: wszystkie mony siedliska {habitats} są w Twoim Pokédexie! Wspaniała robota!',
  'Professor Oak: every mon of the {habitats} habitats is in your Pokédex! Splendid work!': 'Profesor Oak: wszystkie mony siedlisk {habitats} są w Twoim Pokédexie! Wspaniała robota!',
  'Every mon of the {habitat} habitat caught': 'Złapane wszystkie mony siedliska {habitat}',
  'for the {habitat} habitat complete': 'za ukończone siedlisko {habitat}',
  '🔁 Switch in from your Party (⭐ super effective):': '🔁 Wymień na mona z Drużyny (⭐ super skuteczne):',
  "can't battle": 'nie może walczyć',
  '{name}? Not the Bill who turned himself into a Clefairy, I hope! Nice to meet you!': '{name}? Mam nadzieję, że nie ten Bill, który zamienił się w Clefairy! Miło Cię poznać!',
  "{name}? Is that what they call you in faraway lands? Nice to meet you!":
    "{name}? Tak mówią na Ciebie w dalekich krajach? Miło Cię poznać!",
  "{name}? But that's a Pokémon, not a name! …Well, if you insist.":
    "{name}? Przecież to Pokémon, nie imię! …No cóż, skoro nalegasz.",
  "{name}? Like the assistant beside you? I hope it likes Pokémon too.":
    "{name}? Jak ten asystent obok Ciebie? Mam nadzieję, że też lubi Pokémony.",
  "{name}? I suppose you've come for a free Pokémon… and you've come to the right place!":
    "{name}? Pewnie chodzi o darmowego Pokémona… To dobry adres!",
  "{name}? Old tombs? Try the Pokémon Tower in Lavender Town.":
    "{name}? Stare grobowce? Spróbuj Wieży Pokémon w Lavender.",
  "{name}? Just don't smash the crates in my lab!":
    "{name}? Tylko nie rozbijaj skrzynek w laboratorium!",
  "{name}? Did a Psyduck walk across your keyboard?":
    "{name}? Czy przez klawiaturę przeszedł Ci Psyduck?",
  "{name}? A plumber? Splendid, the tap in my lab happens to be leaking…":
    "{name}? Hydraulik? Świetnie, w laboratorium akurat cieknie kran…",
  "{name}? Always the second one, eh? Don't worry, here everyone starts with a first Pokémon of their own.":
    "{name}? Wiecznie ten drugi, co? Spokojnie, tu każdy zaczyna od swojego pierwszego Pokémona.",
  "{name}? It's dangerous to go alone! Take… ah, forgive me, your Pokémon comes in a moment.":
    "{name}? Niebezpiecznie iść samemu! Weź… ach, wybacz, Pokémona dostaniesz za chwilę.",
  "{name}? I bet people mix you up with that boy in the green cap all the time.":
    "{name}? Pewnie często mylą Cię z tym chłopcem w zielonej czapce, prawda?",
  "{name}? A princess in Pallet Town! Your castle must be in another region.":
    "{name}? Księżniczka w Pallet Town! Twój zamek jest chyba w innym regionie.",
  "{name}? Leave the princesses alone and get training!":
    "{name}? Zostaw księżniczki w spokoju i weź się za trening!",
  "{name}? No, you can't ride your Pokémon yet… not for now, anyway.":
    "{name}? Nie, na Pokémonie jeszcze nie pojeździsz… przynajmniej na razie.",
  "{name}? We have a Primeape here, you two will get along.":
    "{name}? Mamy tu Primeape'a, dogadacie się.",
  "{name}? Just don't swallow your Pokémon!":
    "{name}? Tylko nie połknij swojego Pokémona!",
  "{name}? Please don't bring any Metroids in here.":
    "{name}? Proszę, nie przywlecz tu żadnego Metroida.",
  "{name}? Hmm… something tells me Team Rocket would gladly have you.":
    "{name}? Hmm… coś mi mówi, że Zespół R chętnie by Cię przyjął.",
  "{name}? Don't run so fast, your Pokémon won't keep up!":
    "{name}? Nie biegnij tak szybko, Twój Pokémon nie nadąży!",
  "{name}? Just don't eat my Pokémon's berries!":
    "{name}? Tylko nie zjadaj jagód moich Pokémonów!",
  "{name}? We don't dig blocks in Kanto… though Diglett would get on with you.":
    "{name}? W Kanto nie kopiemy bloków… choć Diglett by się z Tobą dogadał.",
  "{name}? A witcher in Pallet Town? Hmm… Pokémon aren't monsters, remember.":
    "{name}? Wiedźmin w Pallet Town? Hmm… Pokémony to nie potwory, pamiętaj.",
  "{name}? Don't hide in a cardboard box, the Pokémon will find you anyway.":
    "{name}? Nie chowaj się w kartonie, Pokémony i tak Cię znajdą.",
  "{name}? I was expecting full armor…":
    "{name}? Spodziewałem się pełnej zbroi…",
  "{name}? You don't say much, just like Red.":
    "{name}? Mało mówisz, zupełnie jak Red.",
  "{name}? That sword won't fit in your Bag.":
    "{name}? Ten miecz nie zmieści się do Plecaka.",
  "{name}? Easy, here we battle with Pokémon, not with gods.":
    "{name}? Spokojnie, tu walczymy Pokémonami, nie z bogami.",
  "Nice to meet you, {name}! …Wait, {name}? That is my grandson's name! Or… what was his name again? Never mind, nice to meet you!":
    'Miło Cię poznać, {name}! …Chwila, {name}? Tak ma na imię mój wnuk! Albo… jak on miał na imię? Mniejsza z tym, miło Cię poznać!',
  'Pika pika! Someone wants to come along.': 'Pika pika! Ktoś chce iść z Tobą.',
  'The three are gone: you overslept them. Professor Oak is thinking.': { boy: 'Trzech starterów już nie ma: zaspałeś. Profesor Oak się zastanawia.', girl: 'Trzech starterów już nie ma: zaspałaś. Profesor Oak się zastanawia.' },
  'Choose your partner: /pokemon choose {starters}.': 'Wybierz partnera: /pokemon choose {starters}.',
  'Choose your partner: /pokemon choose {starters}, or any mon, like /pokemon choose eevee.': 'Wybierz partnera: /pokemon choose {starters} albo dowolnego mona, np. /pokemon choose eevee.',
  '📖 OR ANY MON': '📖 ALBO DOWOLNY MON',
  'Click a mon to see it here, with its button to choose it.': 'Kliknij mona, by zobaczyć go tutaj, z przyciskiem do wyboru.',
  '✔ Choose {mon}': '✔ Wybierz {mon}',
  'You chose your partner already. /pokemon box lists your mons.': {
    boy: 'Już wybrałeś partnera. /pokemon box wypisuje Twoje mony.',
    girl: 'Już wybrałaś partnera. /pokemon box wypisuje Twoje mony.',
  },
  'You chose {name} as your partner': { boy: 'Wybrałeś {name} na partnera', girl: 'Wybrałaś {name} na partnera' },
  'Click {name} to pet it, and the berry by its meters feeds it. Keep both meters up and it stays happy.':
    'Kliknij {name}, żeby go pogłaskać, a jagoda przy wskaźnikach go nakarmi. Trzymaj oba wskaźniki wysoko, a będzie szczęśliwy.',
  '🎂 When is your birthday? /pokemon birthday 07-29 saves it, for a party and a present, or /pokemon birthday skip.':
    '🎂 Kiedy masz urodziny? /pokemon birthday 07-29 je zapisze, na imprezę i prezent, albo /pokemon birthday skip.',
  '🎂 When is your birthday? /pokemon birthday 07-29 saves it, for a party, and a present once your Bag opens, or /pokemon birthday skip.':
    '🎂 Kiedy masz urodziny? /pokemon birthday 07-29 je zapisze, na imprezę, a gdy otworzy się Plecak, także na prezent, albo /pokemon birthday skip.',
  "{name}'s meters are its food and its happiness: /pokemon feed and /pokemon pet fill them. Keep both up and it stays happy.":
    '{name} ma dwa wskaźniki, jedzenie i radość: /pokemon feed i /pokemon pet je napełniają. Trzymaj oba wysoko, a będzie szczęśliwy.',
  '{name} is fed and petted for you, up to a berry and a pet short of full. The last berry and pet are yours to give: click it, or the berry by its meters, to top it off.':
    '{name} jest karmiony i głaskany za Ciebie, do jednej jagody i jednego pogłaskania przed pełnym. Ostatnią jagodę i ostatnie pogłaskanie dajesz Ty: kliknij go albo jagodę przy wskaźnikach, by je dopełnić.',
  '{name} is fed and petted for you, up to a berry and a pet short of full. The last berry and pet are yours: /pokemon feed and /pokemon pet top it off.':
    '{name} jest karmiony i głaskany za Ciebie, do jednej jagody i jednego pogłaskania przed pełnym. Ostatnią jagodę i ostatnie pogłaskanie dajesz Ty przez /pokemon feed i /pokemon pet.',
  '{name} is your partner! Raise it, and catch more to show them too.': '{name} jest Twoim partnerem! Wychowuj go i łap kolejne mony, żeby też je pokazywać.',
  '{name} is your partner! Raise it, and catch more for your box. Show, in the Pokédex, puts any mon you have seen on show as a guest.':
    {
      boy: '{name} jest Twoim partnerem! Wychowuj go i łap kolejne mony do Boxa. „Wystaw” w Pokédexie wystawia jako gościa dowolnego mona, którego już widziałeś.',
      girl: '{name} jest Twoim partnerem! Wychowuj go i łap kolejne mony do Boxa. „Wystaw” w Pokédexie wystawia jako gościa dowolnego mona, którego już widziałaś.',
    },
  '{name} is your partner! Raise it, and catch more for your box. /pokemon <mon> shows any mon as a guest.':
    '{name} jest Twoim partnerem! Wychowuj go i łap kolejne mony do Boxa. /pokemon <mon> wystawia dowolnego mona jako gościa.',

  // What each item does, and the Bag in the terminal
  'Evolves {mons}, as a trade would': 'Ewoluuje {mons}, jak zrobiłaby to wymiana',
  ', and {mons} with an item to hold': ', a {mons} z przedmiotem do trzymania',
  'Evolves {mons} in a trade, with a Link Cable': 'Ewoluuje {mons} przez wymianę, razem z Link Cable',
  'Evolves {mons}': 'Ewoluuje {mons}',
  '✨ Evolve into {mon}': '✨ Ewoluuj w {mon}',
  'Raises a mon a level': 'Podnosi mona o poziom',
  "Doubles the XP the mon on show earns, and its buddies' share of it, for {n} turns": (v) => 'Podwaja XP wystawionego mona i udział w nim jego buddy przez ' + TURNS(v.n),
  'Doubles the friendship the mon on show gains for {n} turns': (v) => 'Podwaja przyjaźń, którą zyskuje wystawiony mon, przez ' + TURNS(v.n),
  'Held, it keeps a mon from evolving. Use it again to take it back': 'Trzymany nie pozwala monowi ewoluować. Użyj go ponownie, by go zabrać',
  'Wakes a sleeping Snorlax, and plays on, never used up': 'Budzi śpiącego Snorlaxa i gra dalej, nigdy się nie zużywa',
  'The Cinnabar Lab brings it back to life as {mon}, on a Cinnabar Mansion day': 'Cinnabar Lab przywraca go do życia jako {mon}, w dniu Cinnabar Mansion',
  'Gives a mon back {hp} HP': 'Przywraca monowi {hp} HP',
  'Wakes a fainted mon at once with half its HP, no Pokémon Center needed': 'Od razu cuci zemdlałego mona z połową HP, bez Centrum Pokémon',
  'Wakes a fainted mon at once with all its HP': 'Od razu cuci zemdlałego mona z pełnym HP',
  'Grown in your garden. The next feed uses one, and it fills twice as much as a berry tossed from nowhere':
    'Wyhodowana w Twoim ogrodzie. Następne karmienie zużywa jedną, a syci dwa razy bardziej niż jagoda rzucona znikąd',
  'Shuckle makes it from an Oran Berry once a day. The next feed reaches for it first: it fills three times as much as a berry tossed from nowhere and gives back {hp} HP':
    'Shuckle robi go raz dziennie z Oran Berry. Następne karmienie sięga najpierw po niego: syci trzy razy bardziej niż jagoda rzucona znikąd i przywraca {hp} HP',
  "{from}'s TM. Teaches {move} to a mon that doesn't know it yet": (v) => 'TM ' + (v.from === 'Mr. Psychic' ? 'Pana Psychica' : v.from) + '. Uczy mona ruchu ' + v.move + ', jeśli jeszcze go nie zna',
  "Leader {leader}'s TM. Teaches {move} to a mon that doesn't know it yet": (v) => 'TM ' + ofWhom(leaderTitled(v.leader)) + '. Uczy mona ruchu ' + v.move + ', jeśli jeszcze go nie zna',
  'Your bag is empty. Items turn up from catches, fixed Bugs, hatched Eggs, and Trainer Card unlocks.':
    'Twój Plecak jest pusty. Przedmioty pojawiają się ze złapań, naprawionych Bugów, wyklutych jajek i odblokowań Karty Trenera.',
  'Your bag:': 'Twój Plecak:',
  '/pokemon use <item> [mon] uses one.': '/pokemon use <item> [mon] używa jednego.',
  'from {item}': 'z {item}',

  // Key items and rods: what they do, and when they come
  'Holds a mon half again as well as a Poké Ball': 'Łapie o połowę skuteczniej niż Pokéball',
  'Holds a mon twice as well as a Poké Ball': 'Łapie dwa razy skuteczniej niż Pokéball',
  "Kept for Mewtwo, Mew, and Johto's legends, whom it holds for sure, once": 'Tylko na Mewtwo, Mew i legendy Johto: łapie na pewno, jednorazowo',
  'At places with water, more of their own mons, and now and then a Lapras': 'W miejscach z wodą więcej ich własnych monów, a czasem Lapras',
  'At caves, more of their own mons': 'W jaskiniach więcej ich własnych monów',
  "Pickup finds something every 30 turns, not 50, and a place's own item one time in two, though evolution stones stay rare": 'Pickup znajduje coś co 30 tur, nie co 50, a przedmiot danego miejsca co drugi raz, choć kamienie ewolucji pozostają rzadkie',
  'A wild mon of a species you have is passed over one time in two, so new ones come more': 'Dziki mon gatunku, który już masz, jest pomijany co drugi raz, więc nowe przychodzą częściej',
  "The Safari Zone's rarest mons come on its days": 'Najrzadsze mony Safari Zone przychodzą w jego dni',
  'Wild mons come every 15 to 30 minutes of work, not 20 to 40': 'Dzikie mony przychodzą co 15 do 30 minut pracy, nie co 20 do 40',
  'Shows what the ghosts at the Pokémon Tower are': 'Pokazuje, czym są duchy w Pokémon Tower',
  'with the second badge': 'z drugą odznaką',
  'with the third badge': 'z trzecią odznaką',
  'with the fifth badge': 'z piątą odznaką',
  'with the sixth badge': 'z szóstą odznaką',
  'with the Hall of Fame': 'z Hall of Fame',
  'at 10 species caught': 'przy 10 złapanych gatunkach',
  'at 30 species caught': 'przy 30 złapanych gatunkach',
  'at 50 species caught': 'przy 50 złapanych gatunkach',
  'from the Rocket Hideout': 'z Kryjówki Zespołu R',
  'Lights Rock Tunnel on the way to Erika\'s gym, and at caves brings more of their own mons': 'Oświetla Rock Tunnel w drodze do Sali Eriki, a w jaskiniach sprowadza więcej ich własnych monów',
  'Lets you board the S.S. Anne at Vermilion Harbor, where your rival waits on its day': 'Wpuszcza Cię na pokład S.S. Anne w Vermilion Harbor, gdzie w jej dniu czeka Twój rywal',
  'Takes you to Johto on the S.S. Aqua, from the Gyms tab or /pokemon johto go': 'Zabiera Cię do Johto na S.S. Aqua, z zakładki Sale albo przez /pokemon johto go',
  'Clears the tree before Lt. Surge\'s gym, and once a day of work, at a place with grass, your mon cuts down a bush and finds an item behind it': 'Ścina drzewko przed Salą Lt. Surge\'a, a raz na dzień pracy, w miejscu z trawą, Twój mon ścina krzak i znajduje za nim przedmiot',
  'Opens Blaine\'s gym on Cinnabar Island': 'Otwiera Salę Blaine\'a na Cinnabar Island',
  'from Bill': 'od Billa',
  'from the S.S. Anne\'s captain': 'od kapitana S.S. Anne',
  'from Cinnabar Mansion': 'z Cinnabar Mansion',
  'Master Ball from Silph Co.': 'Master Ball od Silph Co.',
  'Master Ball with the Hall of Fame': 'Master Ball z Hall of Fame',
  'a bite one time in three, mostly a Magikarp': 'branie co trzeci raz, głównie Magikarp',
  "a bite one time in two, the place's Water types": 'branie co drugi raz, mony typu wodnego z danego miejsca',
  'a bite two times in three, now and then a Dratini': 'branie dwa razy na trzy, czasem Dratini',
  '{does}, at {places} on a tool call of a minute or more.': '{does}, w miejscach: {places}, przy wywołaniu narzędzia trwającym minutę lub dłużej.',
  ' The {rod} comes {when}.': ' {rod} przyjdzie {when}.',

  // The Egg
  "Sounds come from inside! It's going to hatch soon!": 'Ze środka dochodzą dźwięki! Zaraz się wykluje!',
  'It wobbles now and then. It may be close to hatching.': 'Czasem się chwieje. Może być blisko wyklucia.',
  'It moves around inside sometimes.': 'Czasem coś się w nim rusza.',
  'It looks like it will take a while to hatch.': 'Wygląda na to, że wyklucie trochę potrwa.',
  'Oh? It is hatching!': 'Oho? Wykluwa się!',
  "It's ready to hatch!": 'Jest gotowe do wyklucia!',
  '1 Egg waits its turn, starting as the one you carry hatches.': '1 jajko czeka na swoją kolej i zacznie się wykluwać, gdy wykluje się to, które nosisz.',
  '{n} Eggs wait their turn, each starting as the one you carry hatches.':
    (v) => v.n + ' ' + plural(v.n, 'jajko', 'jajka', 'jajek') + ' ' + plural(v.n, 'czeka', 'czekają', 'czeka') + ' na swoją kolej; każde zacznie się wykluwać, gdy wykluje się to, które nosisz.',
  'A shiny {name} hatched!': 'Wykluł się shiny {name}!',
  'A {name} hatched!': 'Wykluł się {name}!',

  // Presents
  'Birthday present': 'Prezent urodzinowy',
  'Mystery box': 'Tajemniczy prezent',
  '{event} present': (v) => eventPresent(v.event),
  ...EVENT_NAMES,
  'an Egg': 'jajko',
  '{an}': '{item}',
  ', {n} more waiting': ', czeka jeszcze {n}',
  'Inside was {found}!': 'W środku było: {found}!',
  'Inside: {found}!': 'W środku: {found}!',
  'Opening...': 'Otwieranie…',
  'The ribbon comes undone...': 'Wstążka się rozwiązuje…',
  'What could be inside?': 'Co może być w środku?',
  'Event decorations': 'Dekoracje wydarzenia',
  // The foe named on the one-line band
  'vs. {foe}': 'vs. {foe}',

  // A move's words
  'Coins scattered everywhere!': 'Monety rozsypały się wszędzie!',
  'It started sleeping!': 'Zasnął!',
  'But nothing happened!': 'Ale nic się nie stało!',

  // Friends and bonds
  'Lv. {level} · {badges} 🏅 · {caught} caught': 'Lv. {level} · {badges} 🏅 · złapane: {caught}',
  Acquaintance: 'Znajomy',
  Pal: 'Kumpel',
  acquainted: 'znajomi',
  Pals: 'kumple',
  '💞 You and {name} are {together} now!': (v) => '💞 Ty i ' + v.name + ' – teraz ' + v.together.toLowerCase() + '!',
  "👋 {friend}'s {mon} came to say hi!": '👋 {mon} od {friend} wpadł się przywitać!',
  "left by {friend}'s {mon}": 'zostawiony przez {mon} od {friend}',

  // The journey under the Trainer Card
  Story: 'Fabuła',
  ' places': ' miejsc',
  '⭐ Trainer {words}': '⭐ Trener {words}',
  '📕 {n} species still to catch': (v) => '📕 Jeszcze ' + v.n + ' ' + plural(v.n, 'gatunek', 'gatunki', 'gatunków') + ' do złapania',

  // Kanto's places, and who waits along the way
  'Your journey starts at {place} with your next turn of work.': 'Twoja podróż zaczyna się w miejscu {place} z następną turą pracy.',
  'in {region}': 'w {region}',
  ' The Safari Pass brings more.': ' Wejściówka Safari przyniesie więcej.',
  '✈ On a trip to {place}. ': '✈ Wycieczka: {place}. ',
  'Today: {place}. ': 'Dziś: {place}. ',
  'Not caught here yet: {mons}.': 'Jeszcze tu niezłapane: {mons}.',
  'Every mon of it caught ✓': 'Wszystkie tutejsze mony złapane ✓',
  'today, on your trip': 'dziś, na wycieczce',
  today: 'dziś',
  'in {n} day of work': WORK_DAYS,
  'in {n} days of work': WORK_DAYS,
  ', or ✈ on a trip': ' albo ✈ na wycieczce',
  'Kanto, a place for each day of work:': 'Kanto, jedno miejsce na każdy dzień pracy:',
  '💬 Someone waits at {place}, ': '💬 Ktoś czeka w miejscu {place}, ',
  "after Brock's badge": 'po odznace Brocka',
  "after Sabrina's badge": 'po odznace Sabriny',
  "after Lt. Surge's badge": "po odznace Lt. Surge'a",
  'Your rival Blue': 'Twój rywal Blue',
  'Your rival Silver': 'Twój rywal Silver',
  'A red-haired boy': 'Rudowłosy chłopak',
  'The red-haired boy': 'Rudowłosy chłopak',
  'Team Rocket': 'Zespół R',
  'A restless ghost': 'Niespokojny duch',
  '{side} {is} looking for you, from your next day of work': LOOKING_FOR_YOU('od następnego dnia pracy'),
  '{side} {is} looking for you, any encounter now': LOOKING_FOR_YOU('w każdym spotkaniu od teraz'),
  '{side} waits at {place}, {when}': '{side} czeka w miejscu {place}, {when}',
  '{side} was seen at {place}, {when}': '{side}: widziano w miejscu {place}, {when}',
  'The journey is here today.': 'Podróż jest tu dzisiaj.',
  'The journey comes here the next day of work.': 'Podróż dotrze tu następnego dnia pracy.',
  'The journey comes here in {n} days of work.': 'Podróż dotrze tu za {n} dni pracy.',
  'Someone here could use a hand.': 'Komuś tutaj przyda się pomoc.',
  'A familiar face waits here.': 'Czeka tu znajoma twarz.',
  'Something shady is going on here.': 'Dzieje się tu coś podejrzanego.',
  'Graceful dancers wait here.': 'Czekają tu pełne gracji tancerki.',
  'Something stirs here in the dark.': 'Coś porusza się tu w ciemności.',
  '{place} · {caught}/{total} caught': '{place} · złapane {caught}/{total}',
  'Caught: {mons}': 'Złapane: {mons}',
  'Caught: none yet': 'Złapane: jeszcze żadne',
  'Missing: {mons}': 'Brakuje: {mons}',
  ' 💬 {who} is here.': ' 💬 {who} jest tutaj.',
  ' {side} {is} here.': ' {side} jest tutaj.',

  // The garden
  Empty: 'Pusta',
  ', ripe': ', dojrzała',
  'Your garden:': 'Twój Ogród:',
  '  Plot {n}: {plot}': '  Grządka {n}: {plot}',
  '  🌳 {item} tree: {tree}': '  🌳 Drzewko {item}: {tree}',
  'bearing fruit': 'owocuje',
  'Each tool call that works waters every plot. ': 'Każde udane wywołanie narzędzia podlewa każdą grządkę. ',
  'Auto garden plants and picks them for you; /pokemon autogarden turns it off.': 'Automatyczny ogród sadzi i zbiera za Ciebie; /pokemon autogarden go wyłącza.',
  'Plant and pick them in the Garden tab, or /pokemon autogarden does it for you.': 'Sadź i zbieraj w zakładce Ogród albo /pokemon autogarden zrobi to za Ciebie.',

  // Evolving
  'What? {name} is evolving!': 'Co? {name} ewoluuje!',
  "An evolution plays out over the scene. /pokemon stop calls it off, if you'd rather your mon waited.":
    'Ewolucja rozgrywa się na scenie. /pokemon stop ją przerywa, jeśli wolisz, żeby Twój mon poczekał.',
  '{name} evolved into {into}': '{name} ewoluował w {into}',
  'back, as the evolution stopped': 'z powrotem, bo ewolucja została przerwana',
  'back, as {name} evolved another way': 'z powrotem, bo {name} wyewoluował inaczej',
  'back, as {into} came to your box another way': 'z powrotem, bo {into} trafił do Twojego Boxa inaczej',

  // Your trainer's look
  'That look is a preset already.': 'Ten wygląd już jest presetem.',
  '{nth} anniversary': '{n}. rocznica',
  '{mon} vs. {foe}': '{mon} kontra {foe}',
  'Preset {n}': 'Preset {n}',
  '{n} presets are kept already: ✕ one to make room.': (v) => 'Masz już ' + v.n + ' ' + plural(v.n, 'preset', 'presety', 'presetów') + ': usuń jeden ✕, by zrobić miejsce.',
  'Make your trainer in the Your Trainer tab.': 'Stwórz trenera w zakładce Twój trener.',

  // The save's check, for /pokemon check and Settings
  'just now': 'przed chwilą',
  '{n} min ago': '{n} min temu',
  '{n} h ago': '{n} h temu',
  '{n} day ago': DAYS_AGO,
  '{n} days ago': DAYS_AGO,
  'The box holds no mons.': 'W Boxie nie ma żadnych monów.',
  '{n} box entry is unreadable and left aside: {names}.': UNREADABLE,
  '{n} box entries are unreadable and left aside: {names}.': UNREADABLE,
  'The Pokédex is unreadable.': 'Pokédex jest nieczytelny.',
  'No backups yet: /pokemon backup makes one.': 'Brak backupów: /pokemon backup zrobi pierwszy.',
  'The newest backup is {ago}: /pokemon backup makes a fresh one.': 'Najnowszy backup powstał {ago}: /pokemon backup zrobi świeży.',
  'no backups': 'brak backupów',
  '{n} backup, newest {ago}': BACKUPS,
  '{n} backups, newest {ago}': BACKUPS,
  '{mons} mon, {caught} of 151 caught, {backups}': SAVE_SUMMARY,
  '{mons} mons, {caught} of 151 caught, {backups}': SAVE_SUMMARY,
  '✅ Your save is healthy: ': '✅ Twój save jest w porządku: ',
  '⚠ Your save: ': '⚠ Twój save: ',

  // A photo, the Shiny Charm, the pane's width, a Pokédex entry
  'No home folder to save the photo in.': 'Brak folderu domowego na zdjęcie.',
  '📷 Photo saved to {path} and opened.': '📷 Zdjęcie zapisane w {path} i otwarte.',
  '📷 Photo saved to {path}.': '📷 Zdjęcie zapisane w {path}.',
  '✨ Every Pokémon but Mew caught! Professor Oak gives you the Shiny Charm: shiny Pokémon turn up three times as often.':
    '✨ Złapane wszystkie Pokémony poza Mew! Profesor Oak daje Ci Shiny Charm: shiny Pokémony pojawiają się trzy razy częściej.',
  'Got the Shiny Charm for a Pokédex complete but for Mew': 'Shiny Charm za Pokédex pełny poza Mew',
  'The Ranch reached Lv. {level}: {brings}': 'Ranczo osiągnęło Lv. {level}: {brings}',
  'The Ranch opened at {n} species caught': 'Ranczo otwarte przy {n} złapanych gatunkach',
  '{n} columns (auto)': (v) => COLUMNS(v) + ' (auto)',
  '{n} columns': COLUMNS,
  ', drawn at {n}': ', rysowany na {n}',
  'Pane width: {width}{drawn}. Change it with /pokemon width <columns|auto>.': 'Szerokość panelu: {width}{drawn}. Zmienisz ją przez /pokemon width <columns|auto>.',
  'Pane width must be a whole number of columns, or auto.': 'Szerokość panelu musi być całkowitą liczbą kolumn albo auto.',
  'Pane width set to {width}.': 'Szerokość panelu ustawiona na {width}.',
  'Reading its entry…': 'Wczytuję wpis…',
  "Its entry couldn't be read. Click it to try again.": 'Nie udało się wczytać wpisu. Kliknij, by spróbować ponownie.',

  // The pane's and the band's replies, the buttons' tips and replies, the special mons' stories, the mon of the day,
  // the League's fixes, the welcome in the terminal, Professor Oak's name, and /pokemon new's failures
  // The mon moving between the band and its pane
  '{name} is above the prompt, where it shows once you send your next message.': '{name} jest nad polem wiadomości, gdzie pokaże się, gdy wyślesz kolejną wiadomość.',
  '{name} is back above the prompt, where it shows once you send your next message.': '{name} wraca nad pole wiadomości, gdzie pokaże się, gdy wyślesz kolejną wiadomość.',
  '{name} is back above the prompt.': '{name} wraca nad pole wiadomości.',
  "{name}'s pane is open but waits for a wider terminal. /pokemon pane brings it back to the band.":
    'Panel mona {name} jest otwarty, ale czeka na szerszy terminal. /pokemon pane przenosi go z powrotem na pasek.',
  '{name} moved to a pane above the prompt. It docks beside the transcript in the fullscreen layout. /pokemon pane brings it back to the band.':
    '{name} przenosi się do panelu nad polem wiadomości. W układzie pełnoekranowym panel staje obok rozmowy. /pokemon pane przenosi go z powrotem na pasek.',
  '{name} moved to a pane beside the transcript. /pokemon pane brings it back to the band.': '{name} przenosi się do panelu obok rozmowy. /pokemon pane przenosi go z powrotem na pasek.',
  Band: 'Pasek',
  Pane: 'Panel',
  Oak: 'Oak',
  // The mon of the day, in the Pokédex
  '🌟 Mon of the day: {name}, caught ✓': '🌟 Mon dnia: {name}, złapany ✓',
  '🌟 Mon of the day: {name}, turning up more often today.': '🌟 Mon dnia: {name}, dziś pojawia się częściej.',
  // Why a special mon came, kept with its first catch
  'the skill {name}': 'skilla {name}',
  'the MCP tool {name} ({server})': 'narzędzia MCP {name} ({server})',
  'Came to sleep in the way with the context {percent}% full': 'Przyszedł spać na drodze, gdy kontekst był pełny w {percent}%',
  'Came on answered turn {turns}': 'Przyszedł w turze z odpowiedzią nr {turns}',
  'Came as the last one left': 'Przyszedł jako ostatni',
  'Came when Claude first used {tool}': 'Przyszedł, gdy Claude pierwszy raz użył {tool}',
  'Came after Claude thought for {time}': 'Przyszedł, gdy Claude myślał przez {time}',
  'Dug up from {file}, untouched since {day}': 'Wykopany z {file}, nieruszanego od {day}',
  'Came after {time} of work with no failed call': 'Przyszedł po {time} pracy bez nieudanego wywołania',
  'Came in the rain': 'Przyszedł w deszczu',
  'Came in the calm after deep focus': 'Przyszedł w ciszy po głębokim skupieniu',
  'Came in a heat wave': 'Przyszedł w upale',
  'Came on a Friday afternoon': 'Przyszedł w piątkowe popołudnie',
  'Came in a downpour of {n} errors': (v) => 'Przyszedł w ulewie ' + v.n + ' ' + plural(v.n, 'błędu', 'błędów', 'błędów'),
  'Hid as a wild {name} until it was found out': 'Udawał dzikiego {name}, dopóki go nie przejrzano',
  'Came at {place}': 'Przyszedł w miejscu {place}',
  ', in {project}': ', w projekcie {project}',
  ', as you asked: "{prompt}"': ', na Twoją prośbę: „{prompt}”',
  // The League's fixes to the team, as buttons
  'Swap {from} → {to}': 'Zamień {from} → {to}',
  'Show {name}': 'Wystaw {name}',
  'Add {name}': 'Dodaj {name}',
  // The buttons' tips and replies
  'Photo of the scene': 'Zdjęcie sceny',
  '{minutes} min of focus left, click to stop': 'Zostało {minutes} min skupienia, kliknij, by zakończyć',
  'Focus for {minutes} min': 'Skupienie na {minutes} min',
  Catch: 'Złap',
  Attack: 'Atak',
  'No photos yet: a 📷 or a saved card makes the folder.': 'Nie ma jeszcze zdjęć: folder powstanie po 📷 albo zapisaniu karty.',
  'No home folder to keep pictures in.': 'Brak folderu domowego na obrazki.',
  'That was asked a while ago. Press it again to be sure.': 'To pytanie padło jakiś czas temu. Naciśnij jeszcze raz, by mieć pewność.',
  'That Restore was a while ago. Press it again to be sure.': '„Przywróć” było jakiś czas temu. Naciśnij je jeszcze raz, by mieć pewność.',
  'That backup was written over since. Pick one again.': 'Ten backup został w międzyczasie nadpisany. Wybierz jeszcze raz.',
  "{name} holds an Everstone, so it won't evolve.": '{name} trzyma Everstone, więc nie ewoluuje.',
  '{name} is busy right now. Try again in a moment.': '{name} jest teraz zajęty. Spróbuj za chwilę.',
  'Your friend code is on your clipboard.': 'Twój kod znajomego jest w schowku.',
  'The line to send is on your clipboard.': 'Linijka do wysłania jest w schowku.',
  'The code to send is on your clipboard.': 'Kod do wysłania jest w schowku.',
  'The thank-you to send is on your clipboard.': 'Podziękowanie do wysłania jest w schowku.',
  'The cheer to send is on your clipboard.': 'Doping do wysłania jest w schowku.',
  'Nothing to copy yet.': 'Na razie nie ma czego skopiować.',
  // The mon's colors, before its name: "Now showing default Pikachu."
  default: 'zwykłego',
  // Professor Oak, his Egg, and the welcome in the terminal
  'Professor Oak': 'Profesor Oak',
  'Professor Oak sends you an Egg as a gift!': 'Profesor Oak przysyła Ci jajko w prezencie!',
  'Welcome to the world of Pokémon! Professor Oak has three Pokémon for you.': 'Witaj w świecie Pokémonów! Profesor Oak ma dla Ciebie trzy Pokémony.',
  'How to play: Trainer, the full story (recommended); Free, any mon; or Cozy, idle and with no fights. /pokemon mode free or /pokemon mode cozy switches.':
    'Tryb gry: Trainer – pełna fabuła (polecany), Free – dowolny mon, Cozy – na spokojnie, bez walk. Zmienisz go przez /pokemon mode free albo cozy.',
  'Free mode opens the features with your Trainer level, as Trainer mode does, or all at once with /pokemon showall on.':
    'Tryb Free otwiera funkcje wraz z poziomem trenera, tak jak tryb Trainer, albo wszystkie naraz przez /pokemon showall on.',
  'Welcome to the world of Pokémon! Professor Oak has a partner for you: one of three starters, or any mon you like.':
    'Witaj w świecie Pokémonów! Profesor Oak ma dla Ciebie partnera: jednego z trzech starterów albo dowolnego mona.',
  'Pallet Town is gentle, Indigo League a challenge: /pokemon difficulty indigo picks it, and you can change it any time.':
    'Pallet Town to łagodny poziom, Indigo League to wyzwanie: /pokemon difficulty indigo go wybiera, a zmienisz go w każdej chwili.',
  'Your name for your Trainer Card: /pokemon name Ash.': 'Twoje imię na Kartę Trenera: /pokemon name Ash.',
  'Once your partner is chosen, /pokemon look girl or boy picks your gender.': 'Gdy wybierzesz partnera, /pokemon look girl albo boy ustawi Twoją płeć.',
  // The rest
  '{name} came in a trade from {from}': '{name} przybył z wymiany od {from}',
  'The ghost': 'Duch',
  'What the marks on the map mean': 'Co oznaczają znaki na mapie',
  Present: 'Prezent',
  // /pokemon new's failures
  "GitHub's hourly limit for anonymous requests is used up. Try again in a while.": 'Godzinny limit GitHuba na anonimowe zapytania się wyczerpał. Spróbuj za jakiś czas.',
  'GitHub answered {status}.': 'GitHub odpowiedział kodem {status}.',
  '{name} is missing some of its GIFs.': 'Monowi {name} brakuje części GIF-ów.',
  'No mon named "{name}" in generations {gens}.': 'Nie ma mona o nazwie „{name}” w generacjach {gens}.',

  // The /pokemon command as the command menu lists it, and a grunt in the narrow trainer row
  'Pick the Pokémon above the prompt, pet it, feed it, put it to sleep, make it attack, list its moves, evolve it, or check your Pokédex':
    'Wybierz Pokémona nad polem wiadomości, pogłaszcz go, nakarm, połóż spać, każ mu atakować, wypisz jego ruchy, ewoluuj go albo zajrzyj do Pokédexu',
  Grunt: 'Członek Zespołu R',

  // An unlock's name in the toast, the journal, and its reward: a ribbon, and a Type Medal at its tier
  '{ribbon} Ribbon': 'wstęga {ribbon}',
  '{tier} {type} Medal': (v) => ({ Bronze: 'brązowy', Silver: 'srebrny', Gold: 'złoty' }[v.tier] ?? v.tier) + ' medal typu ' + typePl(v.type, 'of'),
  // The full moon's night in the Journal
  'A full moon tonight. Clefairy and Jigglypuff come out under it.': 'Dziś pełnia. Clefairy i Jigglypuff wychodzą w jej świetle.',
  // Johto's key items, and the Kimono Girls in the story
  'from the Kimono Girls': 'od Tancerek w kimonach',
  "Calms the whirlpools on the way to Chuck's gym in Cianwood City": 'Ucisza wiry w drodze do Sali Chucka w Cianwood City',
  "from Cianwood City's pharmacy, past Chuck": 'z apteki w Cianwood City, po Chucku',
  "Cures the lighthouse's sick Ampharos, so Jasmine comes back to her gym": 'Leczy chorego Ampharosa z latarni, więc Jasmine wraca do swojej Sali',
  "from a sailor in Olivine City's café": 'od marynarza z kawiarni w Olivine City',
  "Pushes the Ice Path's boulders aside on the way to Clair's gym": 'Odsuwa głazy z Ice Path w drodze do Sali Clair',
  "from the Radio Tower's director": 'od dyrektora Radio Tower',
  'A shining silver feather: with it, the legend of Whirl Islands may show itself': 'Lśniące srebrne pióro: z nim legenda Whirl Islands może się ukazać',
  "from a sage of the Bell Tower, with Johto's eighth badge": 'od mędrca z Bell Tower, z ósmą odznaką Johto',
  'A feather of seven colors: with it, the legend of the Bell Tower may show itself': 'Pióro w siedmiu kolorach: z nim legenda Bell Tower może się ukazać',
  'A Kimono Girl': 'Tancerka w kimonie',
  'The Kimono Girls': 'Tancerki w kimonach',
  'Made at the ice cream stand on the Ranch, up to {most} in the Bag. The next time you pet your mon, it gets it first: it fills twice as much happiness as a pet alone and grows a little friendship':
    'Robi go lodziarnia na Ranczu, najwyżej {most} w Plecaku. Przy następnym głaskaniu Twój mon najpierw dostaje jeden: lód w wafelku daje dwa razy więcej szczęścia niż samo głaskanie i trochę przyjaźni',
  'Picked from a tree in Johto. Kurt in Azalea Town makes a {ball} of it': 'Zerwany z drzewa w Johto. Kurt z Azalea Town robi z niego {ball}',
  'Made by Kurt. {does}. Thrown by itself at a wild mon it suits, new to your Box': 'Robota Kurta. {does}. Leci sam w dzikiego mona, do którego pasuje, nowego w Twoim Boxie',
  'Made by Kurt. {does}. Thrown by itself at a wild mon it suits, new to your Box or one there still in a plain ball and never in your party': 'Robota Kurta. {does}. Leci sam w dzikiego mona, do którego pasuje: nowego w Twoim Boxie albo takiego, który ma tam wciąż zwykłą piłkę i nigdy nie był w Twojej drużynie',
  "Holds a mon of a lower level than your mon's twice as well, three times one of half its level or less": 'Trzyma dwa razy lepiej mona o niższym poziomie niż Twój mon, a trzy razy lepiej takiego, który ma najwyżej połowę jego poziomu',
  'Holds a mon hooked by a rod three times as well': 'Trzyma mona złowionego na wędkę trzy razy lepiej',
  "Holds a mon of the Moon Stone's families four times as well, six under a full moon": 'Trzyma cztery razy lepiej mona z rodziny ewoluującej przez Moon Stone, a przy pełni sześć razy',
  'The mon it holds is friends with you at once': 'Złapany w niego mon od razu się z Tobą przyjaźni',
  'Holds a mon of the same family as yours fighting it four times as well': 'Trzyma cztery razy lepiej mona z tej samej rodziny co Twój mon, który z nim walczy',
  'Holds a heavy mon, over 100 kg, three times as well': 'Trzyma ciężkiego mona, ponad 100 kg, trzy razy lepiej',
  'Holds a quick mon four times as well': 'Trzyma szybkiego mona cztery razy lepiej',
  'Caught in {a} {ball}': 'Złapany w {ball}',
}
