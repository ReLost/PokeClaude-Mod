// The Polish words of the replies of /pokemon's commands and the text views they print, as lang/pl.js joins them; see there for the form of an entry.

import { plural } from './plural.js'

// Counts with their word, as Polish takes them after "przez" and alone
const turnsFor = (n) => n + ' ' + plural(n, 'turę', 'tury', 'tur')
const monsCount = (n) => n + ' ' + plural(n, 'mon', 'mony', 'monów')
// records.js's RAN_AWAY_HELD, said in Polish
const RAN_AWAY = 'uciekł, ale Box zachowuje dla niego miejsce, dopóki go nie złapiesz z powrotem albo nie wypuścisz'
const BY_TIME = { day: 'za dnia', night: 'nocą' }
const NOW_TIME = { day: 'dzień', night: 'noc' }

export const PL_REPLIES = {
  // Joining names
  ' or ': ' albo ',
  ', or ': ' albo ',
  ' and ': ' i ',
  ', and ': ' i ',

  // Dates and times
  '{month} {day}': '{day} {month}',
  Jan: 'sty',
  Feb: 'lut',
  Mar: 'mar',
  Apr: 'kwi',
  May: 'maj',
  Jun: 'cze',
  Jul: 'lip',
  Aug: 'sie',
  Sep: 'wrz',
  Oct: 'paź',
  Nov: 'lis',
  Dec: 'gru',
  'under a minute': 'mniej niż minuta',

  // Waiting, evolving, caring
  '{name} is evolving! /pokemon stop cancels it.': '{name} ewoluuje! /pokemon stop to przerywa.',
  '{name} is busy eating. Try again in a moment.': '{name} właśnie je. Spróbuj za chwilę.',
  '{name} is enjoying the pets. Try again in a moment.': '{name} cieszy się głaskaniem. Spróbuj za chwilę.',
  'The wild Snorlax is fast asleep. /compact, or a Poké Flute from your bag, would wake it.': 'Dziki Snorlax śpi twardo. Obudzi go /compact albo Poké flet z Plecaka.',
  'PokéClaude Mod is still starting. Try again in a moment.': 'PokéClaude Mod jeszcze się uruchamia. Spróbuj za chwilę.',

  // Releasing and taking back
  'Name the mon to release, like /pokemon release {mon}. /pokemon box lists yours.': 'Podaj mona do wypuszczenia, np. /pokemon release {mon}. /pokemon box wypisuje Twoje.',
  'Unknown mon "{mon}". /pokemon box lists yours.': 'Nieznany mon „{mon}”. /pokemon box wypisuje Twoje.',
  "{name} isn't in your box.": '{name} nie ma w Twoim Boxie.',
  'You release {name}. Bye-bye, {name}!': '{name} wraca na wolność. Pa, pa, {name}!',
  'You release {name}. Bye-bye, {name}! A fresh {species} takes its place.': '{name} wraca na wolność. Pa, pa, {name}! Jego miejsce zajmuje świeży {species}.',
  " The Box's Released lately brings it back within a week.": ' Niedawno wypuszczone w Boxie przywrócą go w ciągu tygodnia.',
  ' /pokemon release undo {mon} brings it back within a week.': ' /pokemon release undo {mon} przywróci go w ciągu tygodnia.',
  ' The bin keeps your further grown {name} from before, so this one is gone for good.': ' W koszu jest już Twój wcześniejszy, bardziej rozwinięty {name}, więc ten odchodzi na zawsze.',
  'Not now, {name} is in the middle of a battle.': 'Nie teraz, {name} jest w środku walki.',
  '{n} day left': 'został {n} dzień',
  '{n} days left': (v) => plural(v.n, 'został', 'zostały', 'zostało') + ' ' + v.n + ' ' + plural(v.n, 'dzień', 'dni', 'dni'),
  'No mon released in the last {days} days waits to come back.': 'Żaden mon wypuszczony w ostatnich {days} dniach nie czeka na powrót.',
  'Released lately, /pokemon release undo <mon> brings one back: {list}.': 'Ostatnio wypuszczone, /pokemon release undo <mon> przywraca jednego: {list}.',
  'No {what} released in the last {days} days waits to come back.': 'Żaden {what} wypuszczony w ostatnich {days} dniach nie czeka na powrót.',
  'Finish what is going on first, then bring {name} back.': 'Najpierw dokończ to, co się dzieje, potem przywróć {name}.',
  'Your {mon} {held}.': 'Twój {mon} ' + RAN_AWAY + '.',
  'You have {name} already, and your box holds one of each kind. Release that one first, and the bin keeps the further grown of the two.':
    'Masz już {name}, a w Twoim Boxie może być tylko jeden mon każdego gatunku. Najpierw wypuść tamtego, a kosz zachowa bardziej rozwiniętego z dwóch.',
  '{name} comes back to your box in place of the fresh one, just as it was.': '{name} wraca do Twojego Boxa na miejsce świeżego, dokładnie taki, jaki był.',
  '{name} comes back to your box, just as it was.': '{name} wraca do Twojego Boxa, dokładnie taki, jaki był.',

  // Nicknames
  '{species} goes by {nickname}. ': '{species} nazywa się {nickname}. ',
  'Name it with /pokemon nickname <name>, up to {max} characters.': (v) => 'Nadaj mu przezwisko przez /pokemon nickname <name>, do ' + v.max + ' ' + plural(v.max, 'znaku', 'znaków', 'znaków') + '.',
  "That's too long. A nickname fits {max} characters.": (v) => 'Za długie. Przezwisko mieści ' + v.max + ' ' + plural(v.max, 'znak', 'znaki', 'znaków') + '.',
  '{species} has no nickname.': '{species} nie ma przezwiska.',
  '{old} is just {species} again.': '{old} to znowu po prostu {species}.',
  '{old} is now {nickname}!': '{old} to teraz {nickname}!',

  // Moves and attacks
  ' Next TM: {move}, {calls}/{uses} calls.': ' Następny TM: {move}, {calls}/{uses} wywołań.',
  '{name} knows {moves}.': '{name} zna: {moves}.',
  'Nothing touches the Ghost. The Silph Scope, from the Rocket Hideout in Celadon City, would show what it is.':
    'Nic nie dosięga Ducha. Silph Scope z Kryjówki Zespołu R w Celadon City pokazałby, czym jest.',
  '{name} is still attacking.': '{name} wciąż atakuje.',
  '{name} is busy eating.': '{name} właśnie je.',
  '{name} doesn\'t know "{move}". Its moves: {moves}.': '{name} nie zna ruchu „{move}”. Jego ruchy: {moves}.',
  '{name} used {move}!': '{name} używa {move}!',
  "{name} isn't ready to face the {wild} yet.": '{name} nie jest jeszcze gotów na walkę. Przeciwnik: {wild}.',
  '{name} can\'t reach the foe with "{move}". Moves that can: {moves}.': '{name} nie sięgnie przeciwnika ruchem „{move}”. Ruchy, które sięgają: {moves}.',
  "There's no wild Pokémon here.": 'Nie ma tu dzikiego Pokémona.',
  'Got away safely!': 'Udało się uciec!',

  // The Trainer level
  '🔒 That opens at Trainer Lv. {level}. /pokemon trainer shows what each level opens.': '🔒 To otworzy się na poziomie trenera {level}. /pokemon trainer pokazuje, co otwiera każdy poziom.',
  'Trainer Lv. {level}, {xp} XP': 'Trener Lv. {level}, {xp} XP',
  ', {left} to Lv. {level}': ', {left} do Lv. {level}',
  ', the top level': ', najwyższy poziom',
  "Your mon, petting and feeding, wild mons to catch, levels and evolutions, and the calendar's events": 'Twój mon, głaskanie i karmienie, dzikie mony do złapania, poziomy i ewolucje oraz wydarzenia z kalendarza',
  '📦 Box, 📕 Pokédex, and 👥 Party': '📦 Box, 📕 Pokédex i 👥 Drużyna',
  '📦 Box and 📕 Pokédex': '📦 Box i 📕 Pokédex',
  '🪪 Trainer Card, with its ribbons and long goals, 💌 Friends, 🏟 Gyms, the gyms opening as your mons grow strong enough, and 📞 the phone, to call Professor Oak, Mom, and people you meet':
    '🪪 Karta Trenera ze wstęgami i długimi celami, 💌 Znajomi, 🏟 Sale, otwierane, gdy Twoje mony nabiorą sił, i 📞 telefon do Profesora Oaka, Mamy i poznanych osób',
  '🎒 Bag: items from catches, Bugs, unlocks, and presents, and the stone Evolve button': '🎒 Plecak: przedmioty ze złapań, Bugów, odblokowań i prezentów oraz przycisk ewolucji kamieniem',
  '🎒 Bag: items from catches, Bugs, unlocks, and presents, and evolving with a stone by /pokemon evolve': '🎒 Plecak: przedmioty ze złapań, Bugów, odblokowań i prezentów oraz ewolucja kamieniem przez /pokemon evolve',
  '📓 Journal': '📓 Dziennik',
  '🐾 Buddies': '🐾 Buddy',
  '📜 Daily quests': '📜 Dzienne zadania',
  // The Trainer levels past the Challenge's, each a look
  '🎨 The Green card theme': '🎨 Zielony motyw karty',
  '🏅 A gold rim for your emblem': '🏅 Złota obwódka emblematu',
  '👕 Lime, magenta, and cyan for your clothes': '👕 Limonkowy, purpurowy i błękitny dla Twoich ubrań',
  '🎨 The Silver card theme': '🎨 Srebrny motyw karty',
  '🏅 A halo for your emblem': '🏅 Aureola nad emblematem',
  '📌 A Master Ball pin': '📌 Przypinka z Master Ballem',
  '🎨 The Crystal card theme': '🎨 Kryształowy motyw karty',
  "🏅 Gems in your emblem's wreath": '🏅 Klejnoty w wieńcu emblematu',
  '👕 Mint, lavender, and peach for your clothes': '👕 Miętowy, lawendowy i brzoskwiniowy dla Twoich ubrań',
  '🏆 The Pokémon Master emblem and title': '🏆 Emblemat i tytuł Mistrza Pokémon',
  '⚔️ Challenge: rematches with the leaders, the Battle Tower, and Nuzlocke, where a mon that faints is lost for good': '⚔️ Wyzwanie: rewanże z Liderami, Battle Tower i Nuzlocke – zemdlały mon przepada na dobre',

  // Items
  'Use what? /pokemon bag lists your items.': 'Użyć czego? /pokemon bag wypisuje Twoje przedmioty.',
  "Kurt makes his balls of Apricorns, and each is thrown by itself at a wild mon it suits: /pokemon kurt.": 'Kurt robi swoje piłki z Apricornów, a każda leci sama w dzikiego mona, do którego pasuje: /pokemon kurt.',
  "Your garden's berries and Shuckle's juice go to the next feed: /pokemon feed.": 'Jagody z ogrodu i sok od Shuckle’a idą na następne karmienie: /pokemon feed.',
  'You have no {item}.': 'Nie masz: {item}.',
  'You have no {item}. /pokemon bag lists your items.': 'Nie masz: {item}. /pokemon bag wypisuje Twoje przedmioty.',
  'You play the Poké Flute. A lovely tune, but nothing near is asleep.': 'Grasz na Poké flecie. Piękna melodia, ale nic w pobliżu nie śpi.',
  'You play the Poké Flute.': 'Grasz na Poké flecie.',
  'You take the Everstone back from {name}.': 'Zabierasz Everstone, który trzymał {name}.',
  '{name} knows {move} already.': '{name} zna już {move}.',
  '💿 {name} learned {move} from {item}!': '💿 {name} uczy się {move} z {item}!',
  '{name} has fainted. A Revive, or /pokemon revive, brings it back.': '{name} zemdlał. Revive albo /pokemon revive go przywróci.',
  '{name} is at the Pokémon Center already.': '{name} jest już w Centrum Pokémon.',
  '{name} is in full health already.': '{name} ma już pełne zdrowie.',
  'You use {anItem}. {name} is back to {hp}.': 'Używasz: {item}. {name} ma znów {hp}.',
  "{name} hasn't fainted.": '{name} nie zemdlał.',
  'Under nuzlocke a fainted mon is gone for good. Nothing brings it back.': 'W Nuzlocke zemdlały mon odchodzi na zawsze. Nic go nie przywróci.',
  'You use {anItem}. {name} is back on its feet with {hp}!': 'Używasz: {item}. {name} znów stoi na nogach, {hp}!',
  "{name} holds the Everstone. It won't evolve until you take it back.": '{name} trzyma Everstone. Nie będzie ewoluować, dopóki go nie zabierzesz.',
  'You use {anItem}. {name} earns double the XP for {turns} turns.': (v) => 'Używasz: ' + v.item + '. ' + v.name + ' zdobywa podwójne XP przez ' + turnsFor(v.turns) + '.',
  'You use {anItem}. {name} warms to you twice as fast for {turns} turns.': (v) =>
    'Używasz: ' + v.item + '. ' + v.name + ' przez ' + turnsFor(v.turns) + ' przywiązuje się do Ciebie dwa razy szybciej.',
  'Show {name} first, then use the {item}: /pokemon {mon}.': 'Najpierw wystaw {name}, potem użyj {item}: /pokemon {mon}.',
  '{anItem} does nothing for {name}.': '{item} nic nie da monowi {name}.',
  '{name} is at the top level already.': '{name} jest już na najwyższym poziomie.',
  'You give {name} a Rare Candy.': '{name} dostaje od Ciebie Rare Candy.',

  // Evolving
  "{name} isn't evolving.": '{name} nie ewoluuje.',
  'Huh? {name} stopped evolving!': 'Co? {name} przestał ewoluować!',
  "{name} doesn't evolve.": '{name} nie ewoluuje.',
  '{name} is busy right now.': '{name} jest teraz zajęty.',
  '{name} can become {list}. Try /pokemon evolve {example}.': '{name} może stać się: {list}. Spróbuj /pokemon evolve {example}.',
  "{name} can't evolve into {into}: your {into} {held}.": '{name} nie może ewoluować w {into}: Twój {into} ' + RAN_AWAY + '.',
  "{name} can't evolve into {into}: you have one already, and your box holds one of each kind. Trade or release yours first.":
    '{name} nie może ewoluować w {into}: już takiego masz, a w Twoim Boxie może być tylko jeden mon każdego gatunku. Najpierw wymień albo wypuść swojego.',
  "{name} holds an Everstone, so it won't evolve. The Bag's Everstone takes it back.": '{name} trzyma Everstone, więc nie ewoluuje. Everstone odbierzesz mu w Plecaku.',
  "{name} holds an Everstone, so it won't evolve. /pokemon use everstone takes it back.": '{name} trzyma Everstone, więc nie ewoluuje. /pokemon use everstone go zabiera.',
  "{name} evolves into {into} at Lv. {need}. It's Lv. {level}.": '{name} ewoluuje w {into} na Lv. {need}. Teraz ma Lv. {level}.',
  "{name} becomes {into} only by {time}, and it's {now} now.": (v) =>
    v.name + ' staje się ' + v.into + ' tylko ' + (BY_TIME[v.time] ?? v.time) + ', a teraz jest ' + (NOW_TIME[v.now] ?? v.now) + '.',
  "{name} needs a friendship of {need} to evolve into {into}. It's {now}.": '{name} potrzebuje przyjaźni {need}, by ewoluować w {into}. Teraz ma {now}.',
  '{name} needs {anItem} and {another} to evolve into {into}. Items turn up from catches, fixed Bugs, Eggs, and unlocks.':
    '{name} potrzebuje: {item} i {other}, by ewoluować w {into}. Przedmioty trafiają się przy złapaniach, naprawionych Bugach, w jajkach i odblokowaniach.',
  '{name} needs {anItem} to evolve into {into}. Evolution stones are rare: your mon finds one now and then at a place that has it.':
    '{name} potrzebuje: {item}, by ewoluować w {into}. Kamienie ewolucji są rzadkie: Twój mon czasem znajduje je w miejscach, gdzie leżą.',
  '{name} needs {anItem} to evolve into {into}. Items turn up from catches, fixed Bugs, Eggs, and unlocks.':
    '{name} potrzebuje: {item}, by ewoluować w {into}. Przedmioty trafiają się przy złapaniach, naprawionych Bugach, w jajkach i odblokowaniach.',
  'The trade sets something off: {name} is evolving!': 'Wymiana coś uruchamia: {name} ewoluuje!',
  '{name} evolves without {anItem}, as Cozy mode lets it.': '{name} ewoluuje bez {item}, bo tryb Cozy na to pozwala.',
  'You use a {item} on {name}.': 'Używasz {item} na {name}.',
  'You trade {name} to a friend, and they trade it right back.': 'Wymieniasz {name} ze znajomym, a on od razu oddaje go z powrotem.',
  'You trade {name} to a friend with {anItem} to hold, and they trade it right back.': 'Wymieniasz {name} trzymającego {item} ze znajomym, a on od razu oddaje go z powrotem.',
  '{name} looks at you, glowing with trust.': '{name} patrzy na Ciebie, promieniejąc zaufaniem.',
  'You let {name} evolve.': 'Pozwalasz, by {name} ewoluował.',

  // How a mon evolves, and how far it is
  ' by {time}': (v) => ' ' + (BY_TIME[v.time] ?? v.time),
  '{into} with a {item}': '{into} dzięki {item}',
  '{into} with high friendship': '{into} przy wysokiej przyjaźni',
  '{into} by trade': '{into} przez wymianę',
  '{into} by trade holding {anItem}': '{into} przez wymianę z {item}',
  '{into} at Lv. {level}': '{into} na Lv. {level}',
  ', one in three': ', raz na trzy',
  'Fully evolved': 'W pełni wyewoluowany',
  "Holds an Everstone, so it won't evolve": 'Trzyma Everstone, więc nie ewoluuje',
  'Can become {list}': 'Może stać się: {list}',
  'Would evolve into {into}, but {held}': 'Ewoluowałby w {into}, ale {held}',
  'yours ran away': 'Twój uciekł',
  'you have one already': 'już takiego masz',
  'Ready to evolve into {into}': 'Może już ewoluować w {into}',
  'Ready to evolve into {into}. /pokemon evolve lets it': 'Może już ewoluować w {into}. Pozwala na to /pokemon evolve',
  'Evolves into {into} in {levels}': (v) => 'Ewoluuje w ' + v.into + ' za ' + v.n + ' ' + plural(v.n, 'poziom', 'poziomy', 'poziomów'),
  'Evolves into {into} at friendship {need}: {now}/{need}': 'Ewoluuje w {into} przy przyjaźni {need}: {now}/{need}',
  'Evolves into {into}': 'Ewoluuje w {into}',
  ', its button from Lv. {level}': ', przycisk od Lv. {level}',
  ' (one in your Bag)': ' (jeden w Plecaku)',
  ' (none in your Bag yet)': ' (w Plecaku jeszcze brak)',
  ' (both in your Bag)': ' (oba w Plecaku)',
  ' (no {item} in your Bag yet)': ' (w Plecaku jeszcze brak: {item})',
  ', no {item} needed in Cozy mode': ', w trybie Cozy bez {item}',
  ', no {item} or {other} needed in Cozy mode': ', w trybie Cozy bez {item} i {other}',
  ' with a {item}': ' dzięki {item}',
  ' with {anItem} and {another}': ' dzięki {item} i {other}',

  // Stats
  ' /pokemon <mon> picks another.': ' /pokemon <mon> wybiera innego.',
  ', {xp} to Lv. {level}': ', {xp} do Lv. {level}',
  Food: 'Jedzenie',
  Happiness: 'Radość',
  Needs: 'Potrzeby',
  Off: 'Wył.',
  Evolution: 'Ewolucja',
  Status: 'Stan',
  Friendship: 'Przyjaźń',
  Tricks: 'Sztuczki',
  'the {trick}': '{trick}',
  spin: 'obrót',
  dance: 'taniec',
  flip: 'salto',
  Context: 'Kontekst',
  Rested: 'Wypoczynek',
  'Half again the XP for {turns}': (v) => 'O połowę więcej XP przez ' + turnsFor(v.n),
  'Rested: half again the XP for {turns}': (v) => 'Wypoczęty: o połowę więcej XP przez ' + turnsFor(v.n),
  'Double the XP for {turns}': (v) => 'Podwójne XP przez ' + turnsFor(v.n),
  'Double the friendship for {turns}': (v) => 'Podwójna przyjaźń przez ' + turnsFor(v.n),
  Holds: 'Trzyma',
  "An Everstone, so it won't evolve": 'Everstone, więc nie ewoluuje',
  Egg: 'Jajko',
  '{mons} are getting along': '{mons} dobrze się dogadują',
  Care: 'Opieka',
  '{pets} pets, {feeds} feeds': (v) => v.pets + ' ' + plural(v.pets, 'pogłaskanie', 'pogłaskania', 'pogłaskań') + ', ' + v.feeds + ' ' + plural(v.feeds, 'karmienie', 'karmienia', 'karmień'),
  'Wide awake': 'Rozbudzony',
  Sleepy: 'Śpiący',
  'Very sleepy': 'Bardzo śpiący',
  'Dozing off': 'Przysypia',
  '{tired}, context {percent}% full': '{tired}, kontekst pełny w {percent}%',
  'Egg: {words}': 'Jajko: {words}',
  '{xp} XP to Lv. {level}': '{xp} XP do Lv. {level}',
  'Top level': 'Najwyższy poziom',
  'Came in a trade from {from}': 'Z wymiany od {from}',
  'Met on {date}, {year}': 'Poznaliście się {date} {year}',
  'Together: {hours} of work over {days}, {turns}': (v) =>
    'Razem: ' + v.hours + ' pracy przez ' + v.dayCount + ' ' + plural(v.dayCount, 'dzień', 'dni', 'dni') + ', ' + v.turnCount + ' ' + plural(v.turnCount, 'tura', 'tury', 'tur'),
  'Favorite place: {place}': 'Ulubione miejsce: {place}',

  // The box and the Pokédex
  'Your box is empty. Pet or feed {name}, or finish a turn, to start raising it.': 'Twój Box jest pusty. Pogłaszcz albo nakarm {name} albo zakończ turę, by zacząć go wychowywać.',
  'Your box is empty, {name} on show as a guest. Catch a wild mon to start filling it.': 'Twój Box jest pusty, a {name} jest wystawiony jako gość. Złap dzikiego mona, żeby zacząć go zapełniać.',
  active: 'aktywny',
  '{n} mon in your box:': '{n} mon w Twoim Boxie:',
  '{n} mons in your box:': (v) => monsCount(v.n) + ' w Twoim Boxie:',
  'Only {name} so far. /pokemon <mon> picks another.': 'Na razie tylko {name}. /pokemon <mon> wybiera innego.',
  ' (ran away)': ' (uciekł)',
  '{mon}, Lv. {level}, on {date}': '{mon}, Lv. {level}, {date}',
  'Rest well: {list}.': 'Pamiętamy: {list}.',
  'Unknown mon "{mon}". See /pokemon list for every mon.': 'Nieznany mon „{mon}”. Wszystkie mony: /pokemon list.',
  "{name} isn't in the Pokédex. Only gen 1 mons appear in the wild.": '{name} nie ma w Pokédexie. W dziczy pojawiają się tylko mony z 1. generacji.',
  "{name} is Johto's: Professor Oak's research covers Kanto's {n} kinds.": '{name} pochodzi z Johto: badania Profesora Oaka obejmują {n} gatunków z Kanto.',
  'Caught ◓': 'Złapany ◓',
  'Seen, not caught yet.': 'Widziany, jeszcze nie złapany.',
  'Not seen yet.': 'Jeszcze nie widziany.',
  ' Gone for good †. Catch a new one to raise it again.': ' Odszedł na zawsze †. Złap nowego, by znów go wychowywać.',
  ' Ran away. It may turn up in the wild.': ' Uciekł. Może pojawić się w dziczy.',
  common: 'pospolity',
  uncommon: 'niepospolity',
  rare: 'rzadki',
  legendary: 'legendarny',
  'Pokédex: seen {seen}, caught {caught} of {total}': 'Pokédex: widziane {seen}, złapane {caught} z {total}',
  'Johto: seen {seen}, caught {caught} of {total}.': 'Johto: widziane {seen}, złapane {caught} z {total}.',
  ' No wild mons met yet.': ' Nie spotkano jeszcze dzikich monów.',
  'Seen: {list}': 'Widziane: {list}',
  'First seen {at}': 'Pierwszy raz widziany {at}',
  'First caught {at}': 'Pierwszy raz złapany {at}',
  'Last caught {at}': 'Ostatnio złapany {at}',
  'Caught at least once': 'Złapany co najmniej raz',
  'Caught {n} time': 'Złapany {n} raz',
  'Caught {n} times': 'Złapany {n} razy',
  'In your box: {list}': 'W Twoim Boxie: {list}',
  '{n} mons: {list}': (v) => monsCount(v.n) + ': ' + v.list,

  // Backups and restoring
  'no mon': 'brak mona',
  '{n} mon': '{n} mon',
  '{n} mons': (v) => monsCount(v.n),
  'No home folder to keep backups in.': 'Brak folderu domowego na backupy.',
  'No backups in {dir} yet. /pokemon backup makes one.': 'W {dir} nie ma jeszcze backupów. /pokemon backup tworzy jeden.',
  '/pokemon restore <backup> brings one back, like /pokemon restore {slot}. The save as it stands is backed up first.':
    '/pokemon restore <backup> przywraca jeden, np. /pokemon restore {slot}. Obecny save najpierw trafia do backupu.',
  'Backups in {dir}, newest first:': 'Backupy w {dir}, od najnowszych:',
  'Backed up the save to {dir}/{slot}.json.': 'Save trafił do backupu {dir}/{slot}.json.',
  'The newest backup holds the save as it stands already. /pokemon restore lists them.': 'Najnowszy backup ma już obecny save. /pokemon restore je wypisuje.',
  'Wait for {name} to finish evolving.': 'Poczekaj, aż {name} skończy ewoluować.',
  'Wait for the Egg to hatch first.': 'Najpierw poczekaj, aż jajko się wykluje.',
  'Wait for the present to open first.': 'Najpierw poczekaj, aż prezent się otworzy.',
  'Restoring stopped partway: {error}. The save as it was is in {savedTo}, so /pokemon restore {savedTo} takes it back.':
    'Przywracanie przerwało się w połowie: {error}. Poprzedni save jest w {savedTo}, więc /pokemon restore {savedTo} go przywróci.',
  'No backup named "{name}". /pokemon restore lists them.': 'Nie ma backupu o nazwie „{name}”. /pokemon restore je wypisuje.',
  'Restored {backup}. The save as it was is in {savedTo}, so /pokemon restore {savedTo} takes it back. Other open sessions load it within seconds.':
    'Przywrócono {backup}. Poprzedni save jest w {savedTo}, więc /pokemon restore {savedTo} go przywróci. Inne otwarte sesje wczytają go w kilka sekund.',

  // Settings as text
  'Settings, /pokemon <option> to change one:': 'Ustawienia, /pokemon <opcja> zmienia jedno:',

  // The Trainer Card and the favorite
  '{name} is your Card partner.': '{name} to Twój Partner Karty.',
  'No Card partner picked, so your Trainer Card shows your highest level mon.': 'Nie wybrano Partnera Karty, więc Karta Trenera pokazuje Twojego mona o najwyższym poziomie.',
  ' /pokemon favorite <mon> picks one.': ' /pokemon favorite <mon> go wybiera.',
  '{name} is your Card partner now.': '{name} to teraz Twój Partner Karty.',
  '{name} is your Card partner now. /pokemon card shows it on your Trainer Card.': '{name} to teraz Twój Partner Karty. /pokemon card pokaże go na Karcie Trenera.',
  'No home folder to save the Trainer Card in.': 'Brak folderu domowego na Kartę Trenera.',
  'Saved your simple Trainer Card to {path}. Ask Claude to publish it as an Artifact to share it.':
    "Zapisano Twoją prostą Kartę Trenera w {path}. Poproś Claude'a, by opublikował ją jako Artifact, żeby się nią podzielić.",
  'A backup is dated ahead of the clock: the next backup writes over it.': 'Jeden z backupów ma datę z przyszłości: następny backup go nadpisze.',
  'Finish the battle first.': 'Najpierw dokończ walkę.',
  'Another session is restoring a backup right now. Try again in a moment.': 'Inna sesja właśnie przywraca kopię zapasową. Spróbuj za chwilę.',
  'Saved your Trainer Card to {path}. Ask Claude to publish it as an Artifact to share it.':
    "Zapisano Twoją Kartę Trenera w {path}. Poproś Claude'a, by opublikował ją jako Artifact, żeby się nią podzielić.",
  'It is in the name of {name} now.': 'Od teraz jest wystawiona na imię {name}.',
  '🖼 Saved your Trainer Card as a picture: {path}.': '🖼 Zapisano Twoją Kartę Trenera jako obrazek: {path}.',
  "Couldn't take a picture with a browser, so the card is saved as a page: {path}.": 'Nie udało się zrobić obrazka przeglądarką, więc karta jest zapisana jako strona: {path}.',
  'Pick a theme of {themes}, like /pokemon card theme blue.': 'Wybierz motyw: {themes}, np. /pokemon card theme blue.',
  'Your Trainer Card is framed in {color} now.': 'Twoja Karta Trenera ma teraz ramkę w kolorze: {color}.',
  "Couldn't open {dir}": 'Nie udało się otworzyć {dir}',
  'Opened your Trainer Card, saved at {path}.': 'Otwarto Twoją Kartę Trenera, zapisaną w {path}.',
  "Saved your Trainer Card to {path}, but couldn't open it.": 'Zapisano Twoją Kartę Trenera w {path}, ale nie udało się jej otworzyć.',

  // Trades
  'Trade a mon of your box away with /pokemon trade <mon>, or bring one in with /pokemon trade import <code>.':
    'Wymień mona ze swojego Boxa przez /pokemon trade <mon> albo przyjmij jednego przez /pokemon trade import <code>.',
  'Sent lately:': 'Wysłane ostatnio:',
  'That code is gone from the list.': 'Tego kodu nie ma już na liście.',
  "{mon}'s code is on your clipboard.": 'Kod mona {mon} jest w Twoim schowku.',
  "{mon}'s code is {code}.": 'Kod mona {mon}: {code}.',
  'A trade is on its way already.': 'Wymiana jest już w drodze.',
  '🔁 {name} is ready to travel, its code on your clipboard: {code}. Your friend brings it in with /pokemon trade import <code>.':
    '🔁 {name} jest gotowy do drogi, jego kod jest w Twoim schowku: {code}. Znajomy przyjmie go przez /pokemon trade import <code>.',
  '🔁 {name} is ready to travel: {code}. Your friend brings it in with /pokemon trade import <code>.': '🔁 {name} jest gotowy do drogi: {code}. Znajomy przyjmie go przez /pokemon trade import <code>.',
  'Show another mon first: {name} is on show.': 'Najpierw wystaw innego mona: {name} jest wystawiony.',
  'Put {name} away as a buddy first: its Unbuddy button in the Box.': 'Najpierw odeślij buddy {name}: przycisk Odwołaj buddy w Boxie.',
  'Put {name} away as a buddy first: /pokemon buddy off {mon}.': 'Najpierw odeślij buddy {name}: /pokemon buddy off {mon}.',
  '{name} has to be back on its feet first.': '{name} musi najpierw stanąć na nogi.',
  '{name} is out working for a subagent. Trade it once it is back.': '{name} pracuje teraz dla subagenta. Wymień go, gdy wróci.',
  'Only the 151 of gen 1 can be traded.': 'Wymieniać można tylko 151 monów z 1. generacji.',
  'Trading {name} away takes it out of your box for good: the code is the only way back. /pokemon trade {mon} confirm sends it.':
    'Wymiana zabierze {name} z Twojego Boxa na zawsze: kod to jedyna droga powrotu. /pokemon trade {mon} confirm go wysyła.',
  'Something went wrong making the code, so {name} stays in your box.': 'Coś poszło nie tak przy tworzeniu kodu, więc {name} zostaje w Twoim Boxie.',
  "That trade code doesn't look right. Check it against the one you were sent.": 'Ten kod wymiany wygląda źle. Porównaj go z tym, który przyszedł do Ciebie.',
  'That mon came in already.': 'Ten mon już przybył.',
  'Finish what is going on first, then bring the mon in.': 'Najpierw dokończ to, co się dzieje, potem przyjmij mona.',
  'You have {mon} already, and your box holds one of each kind. Trade or release yours first.':
    'Masz już {mon}, a w Twoim Boxie może być tylko jeden mon każdego gatunku. Najpierw wymień albo wypuść swojego.',
  'a trainer': 'trenera',
  '🔁 {name} arrived from {from}!': '🔁 {name} przybywa od {from}!',
  ' It joined your box.': ' Dołącza do Twojego Boxa.',
  'your {mon} {held}': 'Twój {mon} ' + RAN_AWAY,
  'you have {mon} already': 'masz już {mon}',
  ' It would evolve in a trade, but {held}, so it joined your box as it is.': ' Ewoluowałby przy wymianie, ale {held}, więc dołącza do Twojego Boxa taki, jaki jest.',
  ' It evolves in the trade as soon as it is free.': ' Ewoluuje w wymianie, gdy tylko będzie wolny.',

  // Friends
  ' Your friends: {friends}.': ' Twoi znajomi: {friends}.',
  '👥 Your friend code: {code}. Send it to a friend; /pokemon friend <code> adds theirs, and their partner drops by now and then.':
    '👥 Twój kod znajomego: {code}. Wyślij go znajomemu; /pokemon friend <code> dodaje jego kod, a jego partner od czasu do czasu wpada z wizytą.',
  'No friend named "{name}".': 'Nie masz znajomego o imieniu „{name}”.',
  'Taken off your friends.': 'Usunięto ze znajomych.',
  "That doesn't look like a friend code. It starts FRND-, like the one /pokemon friend gives you.": 'To nie wygląda na kod znajomego. Zaczyna się od FRND-, jak ten z /pokemon friend.',
  "That's your own code. Send it to a friend.": 'To Twój własny kod. Wyślij go znajomemu.',
  'You have {n} friends already. /pokemon friend remove <name> makes room.': (v) =>
    'Masz już ' + v.n + ' ' + plural(v.n, 'znajomego', 'znajomych', 'znajomych') + '. /pokemon friend remove <name> robi miejsce.',
  '👥 {friend} is your friend now. Their partner drops by now and then while you work.': '👥 {friend} to teraz Twój znajomy. Jego partner od czasu do czasu wpada, gdy pracujesz.',

  // Mystery boxes
  'They open it with /pokemon redeem {code} within {days} days.': (v) => 'Znajomy otworzy go przez /pokemon redeem ' + v.code + ' w ciągu ' + v.days + ' ' + plural(v.days, 'dnia', 'dni', 'dni') + '.',
  ' Your note is hidden in the code, read as the box opens.': ' Twój liścik jest ukryty w kodzie i zostanie odczytany przy otwarciu tajemniczego prezentu.',
  "Today's Mystery box for a friend is {code}. ": 'Dzisiejszy tajemniczy prezent dla znajomego to {code}. ',
  ' A new one comes tomorrow.': ' Nowy będzie jutro.',
  '🎁 A Mystery box for a friend: {code}. ': '🎁 Tajemniczy prezent dla znajomego: {code}. ',
  ' The note field under it adds a note.': ' Liścik dodasz w polu pod nim.',
  ' /pokemon gift <words> adds a note to it.': ' /pokemon gift <words> dodaje do niego liścik.',
  ' One code a day.': ' Jeden kod dziennie.',
  'Opening it already.': 'Już się otwiera.',
  'Type the code a friend sent you, like /pokemon redeem ABCD-EFGH-JKMN-PQRS.': 'Wpisz kod od znajomego, np. /pokemon redeem ABCD-EFGH-JKMN-PQRS.',
  "That code doesn't look right. Check it against the one your friend sent.": 'Ten kod wygląda źle. Porównaj go z tym od znajomego.',
  "That's your own code. Send it to a friend, and they open the box.": 'To Twój własny kod. Wyślij go znajomemu, a on otworzy tajemniczy prezent.',
  'That code ran out: a code opens within {days} days of being made.': (v) => 'Ten kod wygasł: kod otwiera się w ciągu ' + v.days + ' ' + plural(v.days, 'dnia', 'dni', 'dni') + ' od utworzenia.',
  'You opened that box already.': { boy: 'Ten tajemniczy prezent już otworzyłeś.', girl: 'Ten tajemniczy prezent już otworzyłaś.' },
  'You opened a box from a friend today. One a day, so come back tomorrow.': {
    boy: 'Dziś już otworzyłeś tajemniczy prezent od znajomego. Jeden dziennie, więc wróć jutro.',
    girl: 'Dziś już otworzyłaś tajemniczy prezent od znajomego. Jeden dziennie, więc wróć jutro.',
  },
  " The note after its code didn't read, so it's left out.": ' Liścika po kodzie nie dało się odczytać, więc go pominięto.',
  "That's a friend code: /pokemon friend <code> adds them as a friend.": 'To kod znajomego: /pokemon friend <code> doda go do znajomych.',
  "That's a trade code: paste it in the Box's Trades section to bring the mon in.": 'To kod wymiany: wklej go w sekcji Wymiany w Boxie, aby sprowadzić mona.',
  "That's a trade code: /pokemon trade import <code> brings the mon in.": 'To kod wymiany: /pokemon trade import <code> sprowadzi mona.',
  "A Mystery box came for you! Mom takes it in for now and keeps it safe till Trainer Lv. {level}, when your Bag comes to hold what's inside.":
    'Przyszedł do Ciebie tajemniczy prezent! Na razie zaopiekuje się nim Mama i przechowa go do poziomu trenera {level}, kiedy dostaniesz Plecak na to, co jest w środku.',
  ' A note came with it: you read it as you open the box.': ' Dołączony jest do niego liścik: przeczytasz go, gdy otworzysz prezent.',
  "Your Bag has come! Here's the Mystery box a friend sent you. I kept it safe till you had somewhere to put what's inside.":
    'Masz już Plecak! Oto tajemniczy prezent, który przysłał Ci znajomy. Przechowałam go, aż będziesz mieć gdzie schować to, co jest w środku.',
  "Your Bag has come! Here are the {n} Mystery boxes your friends sent you. I kept them safe till you had somewhere to put what's inside.": (v) =>
    'Masz już Plecak! Oto ' + v.n + ' ' + plural(v.n, 'tajemniczy prezent', 'tajemnicze prezenty', 'tajemniczych prezentów') + ' od Twoich znajomych. Przechowałam je, aż będziesz mieć gdzie schować to, co jest w środku.',
  " It's by your mon: press Open.": ' Czeka obok Twojego Pokémona: naciśnij „🎁 Otwórz!”.',
  ' /pokemon open opens it.': ' Otworzy go /pokemon open.',
  " They're by your mon: press Open.": ' Czekają obok Twojego Pokémona: naciśnij „🎁 Otwórz!”.',
  ' /pokemon open opens them.': ' Otworzy je /pokemon open.',

  // Thanks and cheers
  "Open a friend's Mystery box first, and a thank-you goes back for it.": 'Najpierw otwórz tajemniczy prezent od znajomego, a za niego wróci podziękowanie.',
  '💌 Send your friend this line to thank them for the box: {line} Opening it warms their mon to them for {turns} turns.': (v) =>
    '💌 Wyślij znajomemu ten tekst, by podziękować za tajemniczy prezent: ' + v.line + ' Gdy go otworzy, jego mon przez ' + turnsFor(v.turns) + ' będzie się do niego szybciej przywiązywał.',
  'Cheer whom? /pokemon cheer <friend>, a friend from /pokemon friend.': 'Komu kibicować? /pokemon cheer <friend>, znajomemu z /pokemon friend.',
  'No friend named "{name}". /pokemon friend lists them.': 'Nie masz znajomego o imieniu „{name}”. /pokemon friend ich wypisuje.',
  "{name}'s code is from before cheers. Ask them for a new one: /pokemon friend gives it.": 'Kod znajomego {name} jest sprzed kibicowania. Poproś o nowy: daje go /pokemon friend.',
  '📣 Send {name} this line to cheer them on: {line} One a day, and opening it warms their mon to them for {turns} turns.': (v) =>
    '📣 Wyślij znajomemu ' + v.name + ' ten tekst, by mu kibicować: ' + v.line + ' Jeden dziennie, a gdy go otworzy, jego mon przez ' + turnsFor(v.turns) + ' będzie się do niego szybciej przywiązywał.',
  "That one's for another trainer.": 'Ten jest dla innego trenera.',
  "That's your own. Send it to a friend.": 'To Twój własny. Wyślij go znajomemu.',
  'That one ran out: it opens within {days} days of being sent.': (v) => 'Ten wygasł: otwiera się w ciągu ' + v.days + ' ' + plural(v.days, 'dnia', 'dni', 'dni') + ' od wysłania.',
  'You opened that one already.': { boy: 'Ten już otworzyłeś.', girl: 'Ten już otworzyłaś.' },
  'A friend': 'Znajomy',
  '💌 {who} thanks you for the Mystery box!': '💌 {who} dziękuje Ci za tajemniczy prezent!',
  '📣 {who} cheers you on!': '📣 {who} Ci kibicuje!',
  ' {name} warms to you twice as fast for {turns} turns.': (v) => ' ' + v.name + ' przez ' + turnsFor(v.turns) + ' przywiązuje się do Ciebie dwa razy szybciej.',

  // /pokemon and its settings
  "{name} isn't in your box. In Trainer mode you show only the mons you've caught, hatched, or raised: /pokemon box lists them.":
    '{name} nie ma w Twoim Boxie. W trybie Trainer pokazujesz tylko mony złapane, wyklute albo wychowane przez Ciebie: wypisuje je /pokemon box.',
  '{name} is gone. Catch a new one in the wild to raise it again.': '{name} odszedł. Złap nowego w dziczy, by znów go wychowywać.',
  'Fetching mons is for free mode. In Trainer mode new mons come from the wild and from Eggs. /pokemon mode free switches.':
    'Pobieranie monów jest dla trybu Free. W trybie Trainer nowe mony przychodzą z dziczy i z jajek. /pokemon mode free przełącza.',
  'In Trainer mode a mon shows shiny only once you caught or hatched one shiny. {name} stays in its colors.':
    'W trybie Trainer mon jest shiny dopiero, gdy złapiesz albo wyklujesz shiny. {name} zostaje w swoich kolorach.',
  '{name} is free to wander.': '{name} może swobodnie spacerować.',
  '{name} is heading home.': '{name} wraca do domu.',
  '{name} wakes up.': '{name} się budzi.',
  "{name} can't sleep while Claude is working.": '{name} nie może spać, gdy Claude pracuje.',
  '{name} curls up and falls asleep. Its meters drain slower until Claude starts working.': '{name} zwija się w kłębek i zasypia. Jego wskaźniki spadają wolniej, dopóki Claude nie zacznie pracować.',
  " It's still fainted, so 🏥 Center in the Party tab takes it to a Pokémon Center.": ' Wciąż jest zemdlały, więc 🏥 Centrum w zakładce Drużyna zabierze go do Centrum Pokémon.',
  " It's still fainted, so /pokemon revive takes it to a Pokémon Center.": ' Wciąż jest zemdlały, więc /pokemon revive zabierze go do Centrum Pokémon.',
  'Needs are on. Keep {name} fed and happy.': 'Potrzeby włączone. Dbaj, by {name} był najedzony i szczęśliwy.',
  "Needs are off. {name} won't get hungry or lonely.": 'Potrzeby wyłączone. {name} nie zgłodnieje ani nie poczuje się samotny.',
  'The meters show emoji: {icons}': 'Wskaźniki pokazują emoji: {icons}',
  'The meters show text icons: {icons}': 'Wskaźniki pokazują ikony tekstowe: {icons}',
  'The band is {size}. Sizes: {sizes}.': 'Rozmiar paska: {size}. Rozmiary: {sizes}.',
  'Unknown size "{size}". Try one of: {sizes}.': 'Nieznany rozmiar „{size}”. Wybierz jeden z: {sizes}.',
  'The band is {size}.': 'Rozmiar paska: {size}.',
  'On the desktop the mon grows at most {size}. Sizes: {sizes}.': 'Maksymalny rozmiar mona na desktopie: {size}. Rozmiary: {sizes}.',
  'On the desktop the mon grows at most {size}.': 'Maksymalny rozmiar mona na desktopie: {size}.',
  'Motion is {motion}. Choices: {motions}.': 'Płynność: {motion}. Do wyboru: {motions}.',
  'Unknown motion "{motion}". Try one of: {motions}.': 'Nieznana płynność „{motion}”. Wybierz jedną z: {motions}.',
  'Motion is {motion}.': 'Płynność: {motion}.',
  'half blocks': 'półbloki',
  images: 'obrazki',
  'Images are {mode}, so the band draws {drawn}. Modes: {modes}.': 'Obrazki: {mode}, więc pasek rysuje {drawn}. Tryby: {modes}.',
  'Unknown mode "{mode}". Try one of: {modes}.': 'Nieznany tryb „{mode}”. Wybierz jeden z: {modes}.',
  'Images are {mode}, so the band draws {drawn}.': 'Obrazki: {mode}, więc pasek rysuje {drawn}.',
  'Only {names} are out to {verb}. /pokemon {verb} cares for {name}.': 'Na zewnątrz są tylko {names}. /pokemon {verb} zajmuje się monem {name}.',
  'Only {names} is out to {verb}. /pokemon {verb} cares for {name}.': 'Na zewnątrz jest tylko {names}. /pokemon {verb} zajmuje się monem {name}.',
  'Sync is off. Each session keeps the mon picked in it.': 'Sync wyłączony. Każda sesja zachowuje wybranego w niej mona.',
  'Sync is on. Every open session shows {name}, and follows the next mon you pick.': 'Sync włączony. Każda otwarta sesja pokazuje {name} i podąża za następnym monem, którego wybierzesz.',
  'Events are on: the days of the year that change the wild mons and dress the scene, your birthday too.':
    'Wydarzenia włączone: dni w roku, które zmieniają dzikie mony i stroją scenę, także Twoje urodziny.',
  'Events are off.': 'Wydarzenia wyłączone.',
  'Weather is on. The scene shows the time of day, and rain after a run of errors.': 'Pogoda włączona. Scena pokazuje porę dnia i deszcz po serii błędów.',
  'Weather is off. The sky stays clear.': 'Pogoda wyłączona. Niebo pozostaje czyste.',
  'Professor Oak tells you of each new version of the mod.': 'Profesor Oak powie Ci o każdej nowej wersji moda.',
  'Professor Oak keeps new versions to himself.': 'Profesor Oak zachowa nowe wersje dla siebie.',
  'Professor Oak keeps new versions to himself; Settings and /pokemon update still look for one.': 'Profesor Oak zachowa nowe wersje dla siebie; Ustawienia i /pokemon update nadal ich szukają.',
  'PokéClaude Mod {version} is installed! It comes with the next start of Claude Code, or /reload-plugins brings it now.': 'PokéClaude Mod {version} jest zainstalowany! Wejdzie przy następnym uruchomieniu Claude Code albo od razu po /reload-plugins.',
  'This PokéClaude Mod runs from its own folder, so it is always as new as that folder.': 'Ten PokéClaude Mod działa z własnego folderu, więc jest zawsze tak nowy jak ten folder.',
  "Couldn't look for a new version: {why}": 'Nie udało się sprawdzić, czy jest nowa wersja: {why}',
  'You have the newest PokéClaude Mod, version {version}.': 'Masz najnowszy PokéClaude Mod, wersję {version}.',
  'it ended with code {code}': 'zakończyło się kodem {code}',
  "Couldn't update from here ({why}).": 'Nie udało się zaktualizować stąd ({why}).',
  "PokéClaude Mod {version} is installed! /reload-plugins brings it now, or it comes with the next start of Claude Code.": "PokéClaude Mod {version} jest zainstalowany! /reload-plugins wczyta go od razu, a jeśli nie, wczyta się sam przy następnym uruchomieniu Claude Code.",
  "Try again with the button, or update from Claude Code itself:": "Spróbuj jeszcze raz przyciskiem albo zaktualizuj z samego Claude Code:",
  "Try /pokemon update again, or update from Claude Code itself:": "Spróbuj jeszcze raz /pokemon update albo zaktualizuj z samego Claude Code:",
  "Claude Code kept PokéClaude Mod as it was rather than install {version}: {why}": "Claude Code zostawił PokéClaude Mod bez zmian, zamiast zainstalować {version}: {why}",
  "PokéClaude Mod {version} couldn't be installed.": "Nie udało się zainstalować PokéClaude Mod {version}.",
  "A newer Claude Code may be what it needs; update Claude Code, then try again.": "Być może potrzebny jest nowszy Claude Code: zaktualizuj Claude Code i spróbuj jeszcze raz.",
  "Claude Code said: “{why}”.": "Claude Code odpowiedział: „{why}”.",
  "Update from Claude Code itself:": "Zaktualizuj z samego Claude Code:",
  "/plugin, then Marketplaces, {marketplace}, Update marketplace, and the plugin's update there, then /reload-plugins.": "/plugin, potem Marketplaces, {marketplace}, Update marketplace i tam aktualizacja pluginu, a na koniec /reload-plugins.",
  "✨ Try again": "✨ Spróbuj jeszcze raz",
  '/pokemon update tries again; /plugin, then Marketplaces, {marketplace}, and Update marketplace does it too, as does claude plugin update {id} in a terminal.':
    '/pokemon update spróbuje jeszcze raz; zrobi to też /plugin, potem Marketplaces, {marketplace} i Update marketplace, albo claude plugin update {id} w terminalu.',
  '/pokemon update tries again, or /plugin, then Marketplaces, {marketplace}, and Update marketplace.':
    '/pokemon update spróbuje jeszcze raz; zrobi to też /plugin, potem Marketplaces, {marketplace} i Update marketplace.',
  "Claude Code's command isn't on this computer, nor anywhere Claude Code is installed as a rule.": 'Polecenia Claude Code nie ma na tym komputerze ani w żadnym z miejsc, w których Claude Code zwykle się instaluje.',
  "Claude Code ended the update well, but its record of what's installed couldn't be read; /reload-plugins shows the version.": 'Claude Code zakończył aktualizację bez błędu, ale nie udało się odczytać jego listy zainstalowanych wtyczek; /reload-plugins pokaże wersję.',
  "Claude Code's command on this computer doesn't start, as an update of it left half done leaves it; installing Claude Code again mends it.":
    'Polecenie Claude Code na tym komputerze się nie uruchamia, jak po niedokończonej aktualizacji; ponowna instalacja Claude Code to naprawia.',
  "GitHub didn't let git in: a private repository needs your GitHub login once, which git ls-remote with the repository's address asks for in a terminal.":
    'GitHub nie wpuścił gita: prywatne repozytorium wymaga raz zalogowania do GitHuba, o które poprosi git ls-remote z adresem repozytorium w terminalu.',
  "Windows held the marketplace's folder for a moment, as an antivirus scanning it does; trying again in a while usually works.":
    'Windows na chwilę zablokował folder marketplace\'u, jak robi to skanujący go antywirus; ponowna próba za chwilę zwykle się udaje.',
  "GitHub couldn't be reached; try again once you're online.": 'Nie udało się połączyć z GitHubem; spróbuj ponownie, gdy będziesz online.',
  'It took too long and was stopped; try again in a while.': 'Trwało to zbyt długo i zostało przerwane; spróbuj ponownie za jakiś czas.',
  "PokéClaude Mod can't read this marketplace's newest version, as one pinned to a tag or a commit, or kept other than as a git clone or a folder, has it; /plugin, then Marketplaces, updates it from there.":
    "PokéClaude Mod nie odczyta najnowszej wersji z tego marketplace'u, bo ten jest przypięty do taga albo commita albo nie jest ani klonem gita, ani folderem; zaktualizujesz go przez /plugin, potem Marketplaces.",
  "git isn't on this computer, and the marketplace is a git clone only git can look in; installing git mends it, and /plugin, then Marketplaces, updates the mod meanwhile.":
    'Na tym komputerze nie ma gita, a marketplace jest klonem gita, do którego zajrzy tylko git; instalacja gita to naprawia, a do tego czasu mod zaktualizujesz przez /plugin, potem Marketplaces.',
  "git couldn't trust GitHub's certificate, as happens behind a company's proxy or an antivirus that checks web traffic; git needs that certificate added, as git config --global http.sslCAInfo with its file does.":
    'git nie zaufał certyfikatowi GitHuba, jak bywa za firmowym proxy albo antywirusem sprawdzającym ruch w sieci; trzeba dodać ten certyfikat do gita, np. przez git config --global http.sslCAInfo z jego plikiem.',
  'The marketplace asks for a command to be run to install this version, which Claude Code shows you first, in /plugin, then Marketplaces.':
    'Marketplace prosi o uruchomienie własnego polecenia, aby zainstalować tę wersję; Claude Code najpierw Ci je pokaże, w /plugin, potem Marketplaces.',
  "The marketplace's or the mod's name has a character cmd would take as a command of its own, so PokéClaude Mod doesn't run it; /plugin, then Marketplaces, updates it.":
    "Nazwa marketplace'u albo moda zawiera znak, który cmd wziąłby za osobne polecenie, więc PokéClaude Mod go nie uruchomi; zaktualizujesz go przez /plugin, potem Marketplaces.",
  "SSH doesn't know GitHub's host key yet, so git won't connect without asking; ssh -T git@github.com in a terminal asks once and remembers it.":
    'SSH nie zna jeszcze klucza hosta GitHuba, więc git nie połączy się bez pytania; ssh -T git@github.com w terminalu zapyta o niego raz i go zapamięta.',
  'Your organization installs PokéClaude Mod for you, and updates it.': 'Twoja organizacja instaluje Ci PokéClaude Mod i sama go aktualizuje.',
  'PokéClaude Mod is updating in another session already, and says so there once it is done.': 'PokéClaude Mod już się aktualizuje w innej sesji i powie tam, gdy skończy.',
  "The project folder this install of PokéClaude Mod is for, {folder}, isn't there any more, so Claude Code can't update the install there.":
    'Folder projektu, dla którego zainstalowano ten PokéClaude Mod, {folder}, już nie istnieje, więc Claude Code nie zaktualizuje tam tej instalacji.',
  'The last look for a new version failed.': 'Ostatnie sprawdzenie nowej wersji się nie udało.',
  'PokéClaude Mod is updating already, and says so once it is done.': 'PokéClaude Mod już się aktualizuje i powie, gdy skończy.',
  "Couldn't find PokéClaude Mod's version in the {marketplace} marketplace.": 'Nie udało się znaleźć wersji PokéClaude Mod w marketplace {marketplace}.',
  'Installing PokéClaude Mod {version}…': 'Instaluję PokéClaude Mod {version}…',
  'Claude Code kept PokéClaude Mod at version {version}: {why}': 'Claude Code zostawił PokéClaude Mod w wersji {version}: {why}',
  'it gave no reason': 'nie podał powodu',
  'Bugs are on. A failed command may call a wild Bug-type mon.': 'Bugi włączone. Nieudane polecenie może przywołać dzikiego mona typu robaczego.',
  'Bugs are off. A failed command calls no Bug.': 'Bugi wyłączone. Nieudane polecenie nie przywoła Buga.',
  "A button offers a stone's or a trade's evolution from Lv. 30, or 40 for a family's third form.":
    'Przycisk oferuje ewolucję kamieniem albo wymianą od Lv. 30, albo od 40 dla trzeciej formy rodziny.',
  "No button offers a stone's or a trade's evolution. The Bag still does.": 'Żaden przycisk nie oferuje ewolucji kamieniem ani wymianą. Nadal robi to Plecak.',
  "No button offers a stone's or a trade's evolution. /pokemon evolve and the Bag still do.": 'Żaden przycisk nie oferuje ewolucji kamieniem ani wymianą. Nadal robią to /pokemon evolve i Plecak.',
  '{name} waits for /pokemon evolve when it reaches its evolution level.': '{name} czeka na /pokemon evolve, gdy osiągnie poziom ewolucji.',
  '{name} evolves on its own once idle at its evolution level.': '{name} ewoluuje sam, gdy na poziomie ewolucji nic nie robi.',
  'The Pokédex tab shows the map of Kanto under its mons, Fast Travel with it.': 'Zakładka Pokédex pokazuje mapę Kanto pod monami, a z nią Szybką Podróż.',
  'The Pokédex tab has a Map button in place of the map, which opens it in a tab of its own, Fast Travel with it.':
    'Zakładka Pokédex ma zamiast mapy przycisk „🗺 Mapa i Szybka Podróż”, który otwiera mapę razem z Szybką Podróżą w osobnej zakładce.',
  'Wild mons never hit back in Cozy mode.': 'W trybie Cozy dzikie mony nigdy nie oddają ciosów.',
  'Wild mons fight back: their moves take HP, and a mon with none left faints.': 'Dzikie mony oddają ciosy: ich ruchy zabierają HP, a mon bez HP mdleje.',
  'Wild mons no longer fight back.': 'Dzikie mony już nie oddają ciosów.',
  'Auto garden is on: the garden plants its plots and picks the ripe berries for you.': 'Automatyczny ogród włączony: ogród sam sadzi i zbiera za Ciebie dojrzałe jagody.',
  'Auto garden is off: plant and pick in the Garden tab, or /pokemon garden.': 'Automatyczny ogród wyłączony: sadź i zbieraj w zakładce Ogród albo przez /pokemon garden.',
  'Auto catch is on: a worn out wild mon gets your ball thrown at it for you.': 'Automatyczne łapanie włączone: w osłabionego dzikiego mona Pokéball leci za Ciebie.',
  'Auto catch is off: throw a ball with Catch, or /pokemon catch.': 'Automatyczne łapanie wyłączone: rzuć Pokéball przyciskiem „Złap” albo przez /pokemon catch.',
  'Auto hatch is on: a ready Egg hatches by itself.': 'Automatyczne wykluwanie włączone: gotowe jajko wykluwa się samo.',
  'Auto hatch is off: press Hatch, or /pokemon hatch, once the Egg is ready.': 'Automatyczne wykluwanie wyłączone: naciśnij „🥚 Wykluj!” albo wpisz /pokemon hatch, gdy jajko będzie gotowe.',
  "Auto garden is off: plant and pick in the desktop app's Garden tab; /pokemon autogarden turns it back on.": 'Automatyczny ogród wyłączony: sadź i zbieraj w zakładce Ogród w aplikacji desktopowej; /pokemon autogarden włącza go z powrotem.',
  'Auto catch is off: /pokemon catch throws a ball.': 'Automatyczne łapanie wyłączone: /pokemon catch rzuca Pokéball.',
  'Auto hatch is off: /pokemon hatch hatches the Egg once it is ready.': 'Automatyczne wykluwanie wyłączone: /pokemon hatch wykluwa jajko, gdy jest gotowe.',
  'Auto open is off: /pokemon open opens a present.': 'Automatyczne otwieranie wyłączone: /pokemon open otwiera prezent.',
  'Auto open is on: a present opens as soon as it comes.': 'Automatyczne otwieranie włączone: prezent otwiera się, gdy tylko przyjdzie.',
  'Auto open is off: press Open, or /pokemon open.': 'Automatyczne otwieranie wyłączone: naciśnij „🎁 Otwórz!” albo wpisz /pokemon open.',
  "Auto feed is on: a hungry mon eats a berry by itself, up to half its food. The rest, and the garden's berries, are yours to give.":
    'Automatyczne karmienie włączone: głodny mon sam zjada jagodę, do połowy jedzenia. Resztę i jagody z ogrodu dajesz Ty.',
  "Auto feed is off: the berry button beside a hungry mon's food meter feeds it.": 'Automatyczne karmienie wyłączone: głodnego mona karmi przycisk z jagodą przy jego pasku jedzenia.',
  'Auto feed is off: /pokemon feed feeds it.': 'Automatyczne karmienie wyłączone: karmi go /pokemon feed.',
  'Auto pet is on: a lonely mon gets petted for you, up to half its happiness. The rest is yours to give.':
    'Automatyczne głaskanie włączone: samotny mon jest głaskany za Ciebie, do połowy radości. Resztę dajesz Ty.',
  "Auto pet is off: a click on a lonely mon, or the 💗 button beside its meter, pets it.": 'Automatyczne głaskanie wyłączone: samotnego mona pogłaszcze kliknięcie w niego albo przycisk 💗 przy jego pasku.',
  'Auto pet is off: /pokemon pet pets it.': 'Automatyczne głaskanie wyłączone: głaszcze go /pokemon pet.',
  'Auto feed is on: a hungry mon eats a berry by itself, up to a berry short of full. That last berry is yours to give.':
    'Automatyczne karmienie włączone: głodny mon sam zjada jagody, do jednej jagody przed pełnym. Tę ostatnią jagodę dajesz Ty.',
  'Auto pet is on: a lonely mon gets petted for you, up to a pet short of full. That last pet is yours to give.':
    'Automatyczne głaskanie włączone: samotny mon jest głaskany za Ciebie, do jednego pogłaskania przed pełnym. To ostatnie pogłaskanie dajesz Ty.',
  'In Trainer mode every feature opens with your Trainer level. /pokemon trainer shows which.': 'W trybie Trainer każda funkcja otwiera się wraz z poziomem trenera. /pokemon trainer pokazuje, co i kiedy.',
  'Pick on or off, like /pokemon showall on.': 'Wybierz on albo off, np. /pokemon showall on.',
  'Every feature is open, whatever your Trainer level.': 'Wszystko jest otwarte, niezależnie od poziomu trenera.',
  "Features open with your Trainer level again. Settings' Trainer section shows which.": 'Funkcje znów otwierają się wraz z poziomem trenera. Sekcja Trener w Ustawieniach pokazuje, co i kiedy.',
  'Features open with your Trainer level again. /pokemon trainer shows which.': 'Funkcje znów otwierają się wraz z poziomem trenera. /pokemon trainer pokazuje, co i kiedy.',
  "Quests are on. The Today strip's ▾ shows today's.": 'Zadania włączone. Dzisiejsze pokazuje ▾ na pasku Dziś.',
  "Quests are on. /pokemon quests shows today's.": 'Zadania włączone. /pokemon quests pokazuje dzisiejsze.',
  'Quests are off.': 'Zadania wyłączone.',
  'Quests are off. /pokemon quests on turns them back on.': 'Zadania wyłączone. /pokemon quests on włącza je z powrotem.',
  'Unknown option "{option}". /pokemon help lists the options to start with, /pokemon help all every one, and /pokemon list every mon.':
    'Nieznana opcja „{option}”. /pokemon help wypisuje opcje na początek, /pokemon help all wszystkie, a /pokemon list wszystkie mony.',
  ' /pokemon <mon> picks another, and /pokemon help lists the options.': ' /pokemon <mon> wybiera innego, a /pokemon help wypisuje opcje.',
  ', asleep': ', śpi',
  ', wandering': ', spaceruje',
  ', {wild} is here': ', jest tu {wild}',
  'food {food}%, happiness {happiness}%': 'jedzenie {food}%, radość {happiness}%',
  'needs off': 'potrzeby wył.',
  'Showing {variant} {shown}{mode} ({levels}). New here? /pokemon help lists what to start with.': 'Pokazuję {variant} {shown}{mode} ({levels}). Dopiero zaczynasz? /pokemon help podpowie, od czego zacząć.',
  'Now showing {variant} {name}.': 'Teraz pokazuję {variant} {name}.',
  " It's a guest until you catch one.": ' Jest gościem, dopóki go nie złapiesz.',
  "{name} is a guest, and a guest can't challenge a gym or the Indigo Plateau. Catch one of its kind first, or show a mon from your box.":
    '{name} jest gościem, a gość nie może wyzwać Sali ani Indigo Plateau. Najpierw złap mona tego gatunku albo wystaw mona z Twojego Boxa.',

  // Petting and feeding
  'smiles in its sleep': 'uśmiecha się przez sen',
  'leans into your hand': 'wtula się w Twoją dłoń',
  'does a little hop': 'robi mały podskok',
  'looks very pleased': 'wygląda na bardzo zadowolonego',
  '{name} is already as happy as can be.': '{name} jest już szczęśliwy, jak tylko się da.',
  'Not now, {wild} is right there!': 'Nie teraz, {wild} jest tuż obok!',
  'You toss {name} {aBerry} {emoji} from your garden': '{name} dostaje od Ciebie {berry} {emoji} z Twojego ogrodu',
  'You give {name} the Berry Juice {emoji} {shuckle} made': '{name} dostaje od Ciebie Berry Juice {emoji}, który robi {shuckle}',
  'You toss {name} {aBerry} {emoji}': '{name} dostaje od Ciebie {berry} {emoji}',
  '. {name} is already full, so it nibbles half and drops the rest to {buddies}.': '. {name} jest już najedzony, więc skubie połowę, a resztę zrzuca dla: {buddies}.',
  '. {name} is already full, so it just nibbles it.': '. {name} jest już najedzony, więc tylko ją skubie.',

  // Modes, difficulty, the Bicycle, toasts, language, focus
  'Trainer mode is on: you show only the mons in your box. /pokemon mode free lets you show any mon.':
    'Tryb Trainer włączony: pokazujesz tylko mony z Twojego Boxa. /pokemon mode free pozwala pokazać dowolnego mona.',
  'Free mode is on: you can show any mon, as a guest until you catch one. /pokemon showall on opens every feature at once, and /pokemon mode trainer shows only the mons in your box.':
    'Tryb Free włączony: możesz wystawić dowolnego mona, jako gościa, dopóki go nie złapiesz. /pokemon showall on otwiera od razu wszystkie funkcje, a /pokemon mode trainer pokazuje tylko mony z Twojego Boxa.',
  "Cozy mode is on: any mon, wild mons to catch that never hit back, no fainting, and no items, Eggs, presents, quests, gyms, garden, trades, routes, errands, story, research tasks, Journal, Professor Oak's Lab, or your room. /pokemon mode trainer brings them back as they were.":
    'Tryb Cozy włączony: dowolny mon, dzikie mony do złapania, które nigdy nie oddają ciosów, bez mdlenia i bez przedmiotów, jajek, prezentów, zadań, Sal, ogrodu, wymian, tras, zleceń, fabuły, zadań badawczych, Dziennika, Laboratorium Profesora Oaka i Twojego pokoju. /pokemon mode trainer przywraca je takie, jakie były.',
  'Trainer mode is on: you show only the mons in your box.': 'Tryb Trainer włączony: pokazujesz tylko mony z Twojego Boxa.',
  'Free mode is on: you can show any mon from the Pokédex, as a guest until you catch one. Features open with your Trainer level, or all at once with Open everything at once in Settings.':
    'Tryb Free włączony: możesz wystawić dowolnego mona z Pokédexu, jako gościa, dopóki go nie złapiesz. Funkcje otwierają się wraz z poziomem trenera albo wszystkie naraz przez „Otwórz wszystko od razu” w Ustawieniach.',
  'Free mode is on: you can show any mon, as a guest until you catch one, and fetch more with /pokemon new. Features open with your Trainer level, or all at once with /pokemon showall on.':
    'Tryb Free włączony: możesz wystawić dowolnego mona, jako gościa, dopóki go nie złapiesz, i pobrać kolejne przez /pokemon new. Funkcje otwierają się wraz z poziomem trenera albo wszystkie naraz przez /pokemon showall on.',
  "Cozy mode is on: any mon, wild mons to catch that never hit back, no fainting, and items, Eggs, presents, quests, gyms, the garden, trades, the routes, errands, the story, the research tasks, the Journal, Professor Oak's Lab, and your room set aside until another mode.":
    'Tryb Cozy włączony: dowolny mon, dzikie mony do złapania, które nigdy nie oddają ciosów, bez mdlenia, a przedmioty, jajka, prezenty, zadania, Sale, ogród, wymiany, trasy, zlecenia, fabuła, zadania badawcze, Dziennik, Laboratorium Profesora Oaka i Twój pokój czekają na inny tryb.',
  "Trade codes carry only the 151 kinds in their usual form, so {name} can't be traded.": 'Kody wymiany obejmują tylko 151 gatunków w zwykłej postaci, więc tej formy ({name}) nie da się wymienić.',
  'Pick trainer, free, or cozy, like /pokemon mode trainer.': 'Wybierz trainer, free albo cozy, np. /pokemon mode trainer.',
  'A gentle start. Wild mons hit softly and only now and then, HP comes back within half an hour, the Pokémon Center heals in a minute, and a mon left hungry and lonely faints after 3 hours.':
    'Łagodny start. Dzikie mony biją lekko i tylko od czasu do czasu, HP wraca w pół godziny, Centrum Pokémon leczy w minutę, a mon zostawiony głodny i samotny mdleje po 3 godzinach.',
  'The real challenge. Wild mons hit hard and often, harder still when they outlevel yours, HP takes 3 hours to come back, the Pokémon Center takes 10 minutes, and neglect makes a mon faint after 2 hours.':
    'Prawdziwe wyzwanie. Dzikie mony biją mocno i często, jeszcze mocniej, gdy mają wyższy poziom niż Twoje, HP wraca przez 3 godziny, Centrum Pokémon leczy przez 10 minut, a zaniedbany mon mdleje po 2 godzinach.',
  ' /pokemon difficulty pallet or indigo picks one.': ' /pokemon difficulty pallet albo indigo ją wybiera.',
  'Pick pallet or indigo, like /pokemon difficulty indigo.': 'Wybierz pallet albo indigo, np. /pokemon difficulty indigo.',
  '{name} it is. ': '{name}, niech będzie. ',
  'The Bicycle comes {when}.': 'Rower przyjdzie {when}.',
  'at a 15-day streak': 'przy serii 15 dni',
  'You ride the Bicycle: wild mons come every 15 to 30 minutes of work.': 'Jedziesz na rowerze: dzikie mony przychodzą co 15 do 30 minut pracy.',
  'The Bicycle is put away: wild mons come every 20 to 40 minutes of work.': 'Rower odstawiony: dzikie mony przychodzą co 20 do 40 minut pracy.',
  'Only the important toasts show now: a catch, a level, an evolution, a badge, the story. The journal keeps the rest.':
    'Teraz pokazują się tylko ważne powiadomienia: złapanie, poziom, ewolucja, odznaka, fabuła. Resztę zachowuje Dziennik.',
  'Every toast shows again.': 'Znów pokazują się wszystkie powiadomienia.',
  'The mod speaks {language}. /pokemon language en or pl changes it.': (v) => 'Język moda: ' + v.language.toLowerCase() + '. /pokemon language en albo pl go zmienia.',
  'Focus for {minutes} minutes, like /pokemon focus 60, or /pokemon focus off.': 'Skupienie na {minutes} minut, np. /pokemon focus 60, albo /pokemon focus off.',
  'Focus is off: wild mons come again, and the toasts as you set them.': 'Skupienie wyłączone: dzikie mony znów przychodzą, a powiadomienia wracają do Twoich ustawień.',
  '🎧 Focus for {minutes} minutes: no wild mons, and only the important toasts. Your mon still grows with your work.':
    '🎧 Skupienie na {minutes} minut: bez dzikich monów i tylko ważne powiadomienia. Twój mon nadal rośnie z Twoją pracą.',

  // Professor Oak's notes
  'Professor Oak has told you nothing yet. His news comes under the scene as you play.': 'Profesor Oak jeszcze nic Ci nie powiedział. Jego wieści pojawiają się pod sceną, gdy grasz.',
  "…and {n} older, in Professor Oak's Lab.": (v) => '…i ' + v.n + ' ' + plural(v.n, 'starsza', 'starsze', 'starszych') + ' w Laboratorium Profesora Oaka.',
  'Professor Oak has told you nothing yet. His news comes in a toast as you play, and waits here for you.':
    'Profesor Oak jeszcze nic Ci nie powiedział. Jego wieści przychodzą w powiadomieniach, gdy grasz, i czekają tu na Ciebie.',
  '…and {n} older.': (v) => '…i ' + v.n + ' ' + plural(v.n, 'starsza', 'starsze', 'starszych') + '.',
  // A terminal's words: map on|off, your name, your look, today, and What's new
  ' That is on the desktop; here /pokemon map lists the places and /pokemon travel flies to one.': ' To dotyczy desktopu; tutaj /pokemon map wypisuje miejsca, a /pokemon travel zabiera do jednego z nich.',
  'Your Trainer Card and your friend codes carry your name.': 'Twoje imię pojawi się na Karcie Trenera i w kodach znajomych.',
  'You are {name}. /pokemon name <name> changes it.': 'Nazywasz się {name}. /pokemon name <name> je zmieni.',
  'Give your name, like /pokemon name Ash, up to {most} characters.': 'Podaj swoje imię, np. /pokemon name Ash, do {most} znaków.',
  'Your trainer has a new look! /pokemon look roll rolls another.': 'Twój trener ma nowy wygląd! /pokemon look roll wylosuje kolejny.',
  'Your trainer has a new look, the same gender! The look before is kept as a preset, to wear again on the desktop. /pokemon look roll rolls another.':
    'Twój trener ma nowy wygląd tej samej płci! Poprzedni zostaje presetem, do założenia znów na desktopie. /pokemon look roll wylosuje kolejny.',
  'Your trainer has a new look, the same gender! The look before is one of your presets already. /pokemon look roll rolls another.':
    'Twój trener ma nowy wygląd tej samej płci! Poprzedni już jest jednym z Twoich presetów. /pokemon look roll wylosuje kolejny.',
  'Your trainer has a new look, the same gender! Your presets are full, so the look before is replaced. /pokemon look roll rolls another.':
    'Twój trener ma nowy wygląd tej samej płci! Presety są pełne, więc poprzedni wygląd został zastąpiony. /pokemon look roll wylosuje kolejny.',
  'Your trainer is made on the desktop, where /pokemon look picks each part. Here /pokemon look roll rolls a new look, the same gender, and /pokemon look boy or girl picks the gender.':
    'Trenera tworzysz na desktopie, gdzie /pokemon look pozwala wybrać każdą część. Tutaj /pokemon look roll losuje nowy wygląd tej samej płci, a /pokemon look boy albo girl wybiera płeć.',
  'Your trainer is a boy now.': 'Twój trener jest teraz chłopakiem.',
  'Your trainer is a girl now.': 'Twój trener jest teraz dziewczyną.',
  'Today:': 'Dziś:',
  'Nothing on today yet. Wild mons, errands, and quests come as you work.': 'Dziś jeszcze nic się nie dzieje. Dzikie mony, zlecenia i zadania przychodzą, gdy pracujesz.',
  'Nothing on today yet. Wild mons come as you work.': 'Dziś jeszcze nic się nie dzieje. Dzikie mony przychodzą, gdy pracujesz.',
  '/pokemon news all lists every update.': '/pokemon news all wypisuje wszystkie aktualizacje.',
  'PokéClaude Mod {version}: {first} /pokemon news for more.': 'PokéClaude Mod {version}: {first} Więcej: /pokemon news.',
  "PokéClaude Mod {version}: {first} What's new has more.": 'PokéClaude Mod {version}: {first} Więcej w zakładce Co nowego.',
  'Getting started, /pokemon <option>:': 'Na początek, /pokemon <opcja>:',
  '/pokemon help all lists every option.': '/pokemon help all wypisuje wszystkie opcje.',
  ' (desktop)': ' (desktop)',
  ' (set aside in Cozy mode)': ' (odłożone w trybie Cozy)',
  'Try {commands}.': 'Spróbuj: {commands}.',
  'Usage: /pokemon {usage}. {does}.': 'Użycie: /pokemon {usage}. {does}.',
  '{option} is {value} already.': 'Już ustawione: {option} {value}.',
  "Professor Oak's notes, newest first:": 'Notatki Profesora Oaka, od najnowszych:',
  '{slot} was written over since you listed it, and now holds {backup}. /pokemon restore {slot} confirm brings that one back.':
    '{slot} został nadpisany od czasu wypisania i teraz zawiera {backup}. /pokemon restore {slot} confirm przywraca właśnie ten backup.',
  // The Unown Report, /pokemon unown and /pokemon dex unown
  "{name} isn't in your Unown Report yet.":
    '{name}: tej litery nie ma jeszcze w Twoim Raporcie Unown.',
  'Your Unown shows the letter {letter} now.':
    'Twój Unown pokazuje teraz literę {letter}.',
  'Unown come as the letters A to Z, ! and ?: /pokemon unown <letter> shows one you caught.':
    'Unowny to litery od A do Z oraz ! i ?: /pokemon unown <litera> pokazuje jedną ze złapanych.',
  'Unown Report: {n} of {total} letters':
    'Raport Unown: {n} z {total} liter',
  'Your Unown shows {letter}. /pokemon unown <letter> shows another you caught.':
    'Twój Unown pokazuje {letter}. /pokemon unown <litera> pokazuje inną ze złapanych.',
  '{mon} panel awake: letters {from} to {to}':
    'Panel {mon} przebudzony: litery od {from} do {to}',
  'A small Pokémon under a dome-shaped shell, as if from ancient seas.':
    'Mały Pokémon pod kopulastą skorupą, jakby z pradawnych mórz.',
  'That dome... just like your Dome Fossil! The Cinnabar Lab could bring it back to life.':
    'Ta kopuła... zupełnie jak Twoja Skamieniałość Dome! Cinnabar Lab mogłoby ją ożywić.',
  'A great spiral shell with many tentacles, from the floor of an ancient sea.':
    'Wielka spiralna muszla z mnóstwem macek, z dna pradawnego morza.',
  'That spiral... just like your Helix Fossil! The Cinnabar Lab could bring it back to life, and in time it might grow into this one.':
    'Ta spirala... zupełnie jak Twoja Skamieniałość Helix! Cinnabar Lab mogłoby ją ożywić, a z czasem mogłaby wyrosnąć na tego tutaj.',
  'Your Omanyte has that spiral shell, only smaller. Raised well, it might grow into the one carved here.':
    'Twój Omanyte ma taką spiralną muszlę, tylko mniejszą. Dobrze wychowany może wyrosnąć na tego wyrytego tutaj.',
  'A winged hunter with sharp fangs, from the days when reptiles ruled the sky.':
    'Skrzydlaty łowca o ostrych kłach, z czasów, gdy po niebie latały gady.',
  'That amber... just like your Old Amber! The Cinnabar Lab could bring back what is inside.':
    'Ten bursztyn... zupełnie jak Twój Stary Bursztyn! Cinnabar Lab mogłoby ożywić to, co w nim jest.',
  'A great bird in rainbow colors. Not Articuno, Zapdos, or Moltres... A legend of Johto, maybe?':
    'Wielki ptak w barwach tęczy. To nie Articuno, Zapdos ani Moltres... Może jakaś legenda Johto?',
  "Why, it's the rainbow bird in your Pokédex: Ho-Oh!":
    'Przecież to ten tęczowy ptak z Twojego Pokédexu: Ho-Oh!',
  'Another ancient Pokémon, like your {mon}. Look for what is left of it.':
    'Kolejny pradawny Pokémon, tak jak Twój {mon}. Poszukaj tego, co po nim zostało.',
  "No riddle waits on Professor Elm's line now. He has a new one each week.":
    'Profesor Elm nie ma teraz dla Ciebie zagadki. Co tydzień przysyła nową.',
  'Right, {name}! An Unown heard you read it: a wild {unown} is on its way.':
    'Zgadza się, {name}! Unown usłyszał, jak to czytasz: dziki {unown} jest w drodze.',
  'Not quite. Tries left this week: {n}.':
    'Nie tym razem. Pozostałe próby w tym tygodniu: {n}.',
  'Not quite. It read {name}. {gate} Professor Elm will have another riddle then.':
    'Nie tym razem. Było tam napisane {name}. {gate} Wtedy Profesor Elm będzie miał nową zagadkę.',
  'A Pokémon of {region}, of the type {types}, with {n} letters.':
    'Pokémon z regionu {region}, typ {types}, liczba liter: {n}.',
  "Professor Elm's riddle:":
    'Zagadka Profesora Elma:',
  'Type /pokemon unown read <name>. Tries left this week: {n}.':
    'Wpisz /pokemon unown read <imię>. Pozostałe próby w tym tygodniu: {n}.',
  'Only static on the radio now.':
    'W radiu teraz tylko szum.',
  'The signal clears into a strange call: a wild {unown} is on its way.':
    'Sygnał przechodzi w dziwne wołanie: dziki {unown} jest w drodze.',
  'The signal clears into a strange call, and something glitters in it: a shiny wild {unown} is on its way.':
    'Sygnał przechodzi w dziwne wołanie, a coś w nim połyskuje: dziki shiny {unown} jest w drodze.',
  'The Ice Cream goes to your mon the next time you pet it: /pokemon pet.': 'Lód w wafelku czeka na następne głaskanie: /pokemon pet.',
  '{name} gets an Ice Cream 🍦 from the stand too!': '{name} dostaje też lód w wafelku 🍦 z lodziarni!',
  '🔒 The ice cream stand opens with the Ranch, at {goal} species caught: {n}/{goal} so far.': '🔒 Lodziarnia otworzy się razem z Ranczem, przy {goal} złapanych gatunkach: na razie {n}/{goal}.',
  'Kurt is making a {ball}; it is yours tomorrow.': 'Kurt robi {ball}; jutro będzie Twój.',
  'Kurt waits for an Apricorn to make his next ball of.': 'Kurt czeka na Apricorna, z którego zrobi następną piłkę.',
  'Kurt turns the GS Ball over and over: it has no seam he can open.': 'Kurt raz po raz obraca GS Ball w dłoniach: nie znajduje na nim szwu, który dałoby się otworzyć.',
  'Kurt hears something stir inside the GS Ball, like leaves in the wind.': 'Kurt słyszy, jak w piłce GS Ball coś szeleści niczym liście na wietrze.',
  'Kurt reads an old scroll about the shrine in Ilex Forest, the GS Ball on the anvil before him.': 'Kurt czyta stary zwój o kapliczce w Ilex Forest, a przed nim na kowadle leży GS Ball.',
  'Kurt is done with the GS Ball and means to call you about it.': 'Kurt skończył badać GS Ball i zamierza zadzwonić do Ciebie w tej sprawie.',
  'A Slowpoke from the well dozes in the doorway; Kurt steps over it with care.': 'Slowpoke ze studni drzemie w progu; Kurt ostrożnie nad nim przechodzi.',
  'The Slowpoke in the doorway yawns, and Kurt yawns with it.': 'Slowpoke w progu ziewa, a Kurt ziewa razem z nim.',
  'Kurt says Azalea Town is lively again now the Slowpoke are back, thanks to you.': 'Kurt mówi, że odkąd Slowpoke wróciły, Azalea Town znów tętni życiem – dzięki Tobie.',
  "The Slowpoke in the doorway hasn't moved all day. Kurt lets it be.": 'Slowpoke w progu nie ruszył się przez cały dzień. Kurt mu nie przeszkadza.',
  "Kurt says a Slowpoke's yawn brings rain to Azalea Town, so the town is glad of it.": 'Kurt mówi, że gdy Slowpoke ziewa, nad Azalea Town pada deszcz, więc miasto się z tego cieszy.',
  "Grandpa fell asleep again. I'll polish the balls before he wakes!": 'Dziadek znowu zasnął. Wypoleruję piłki, zanim się obudzi!',
  'Shh, he fell asleep waiting for Apricorns. I hope your mon finds some soon!': 'Ciii, zasnął, czekając na Apricorny. Oby Twój mon szybko jakieś znalazł!',
  'Grandpa says a ball polished with care shines brighter.': 'Dziadek mówi, że piłka polerowana z sercem błyszczy jaśniej.',
  "Grandpa hasn't looked up from that golden ball all day. I made him tea.": 'Dziadek od rana nie odrywa wzroku od tej złotej piłki. Zrobiłam mu herbatę.',
  "He says the GS Ball is older than the town. I don't think he slept.": 'Mówi, że GS Ball jest starszy niż całe miasto. Chyba w ogóle nie spał.',
  'His tea went cold again. That ball must be really special!': 'Herbata znowu mu wystygła. Ta piłka musi być naprawdę wyjątkowa!',
  "Grandpa's done with that golden ball! He wants to phone you.": 'Dziadek skończył z tą złotą piłką! Chce do Ciebie zadzwonić.',
  'Grandpa keeps asking how your {mon} likes its {ball}.': 'Dziadek ciągle pyta, czy Twój {mon} lubi swój {ball}.',
  'I polished a {ball} just like the one your {mon} lives in!': 'Wypolerowałam {ball}, taki sam jak ten, w którym mieszka Twój {mon}!',
  "{n} of your mons live in Grandpa's balls now. He's so proud!": (v) => 'W piłkach dziadka ' + plural(v.n, 'mieszka', 'mieszkają', 'mieszka') + ' już ' + v.n + ' ' + plural(v.n, 'Twój mon', 'Twoje mony', 'Twoich monów') + '. Dziadek jest taki dumny!',
  "Grandpa heard Professor Oak hung a rack for all seven of his balls. He hasn't stopped smiling!": 'Podobno Profesor Oak zawiesił półkę na wszystkie siedem piłek dziadka! Dziadek nie przestaje się uśmiechać.',
  'Next: a {ball}, from a {item}': 'Następny: {ball}, z owocu {item}',
  'the color you hold most': 'kolor, którego masz najwięcej',
  'Your mon picks Apricorns at the Johto places with a tree, once a day each.': 'Twój mon zrywa Apricorny w miejscach Johto, gdzie rośnie drzewo, w każdym raz dziennie.',
  'Kurt has made a {ball}; it is yours at your next turn.': 'Kurt zrobił już {ball}; dostaniesz go przy następnej turze.',
  'Kurt makes his balls in Azalea Town, in Johto: once you have been there, your mon picks Apricorns for him.': 'Kurt robi swoje piłki w Azalea Town, w Johto: gdy tam dotrzesz, Twój mon zacznie zrywać dla niego Apricorny.',
  'Pick a color, or a ball: {choices}, or auto.': 'Wybierz kolor albo piłkę: {choices}, albo auto.',
  'You have no {item} yet: Kurt picks the color himself till you do.': 'Nie masz jeszcze owocu {item}: do tego czasu Kurt sam wybiera kolor.',
  'for one more kind ahead not yet yours': 'dla jeszcze jednego gatunku na Twojej drodze, którego nie masz',
  'for {n} more kinds ahead not yet yours': 'dla jeszcze {n} gatunków na Twojej drodze, których nie masz',
}
