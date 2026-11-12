// The Polish words of the replies of /pokemon's commands and the text views they print, as lang/pl.js joins them; see there for the form of an entry.

import { plural } from './plural.js'

// Counts with their word, as Polish takes them after "przez" and alone
const turnsFor = (n) => n + ' ' + plural(n, 'turę', 'tury', 'tur')
const monsCount = (n) => n + ' ' + plural(n, 'mon', 'mony', 'monów')
// records.js's RAN_AWAY_HELD, said in Polish
const RAN_AWAY = 'uciekł, a Twój Box trzyma jego miejsce, dopóki go nie złapiesz z powrotem albo nie wypuścisz'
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
  ' /pokemon release undo {mon} brings it back within a week.': ' /pokemon release undo {mon} przywróci go w ciągu tygodnia.',
  ' The bin keeps your further grown {name} from before, so this one is gone for good.': ' Kosz trzyma Twojego wcześniejszego, bardziej rozwiniętego {name}, więc ten odchodzi na zawsze.',
  'Not now, {name} is in the middle of a battle.': 'Nie teraz, {name} jest w środku walki.',
  '{n} day left': 'został {n} dzień',
  '{n} days left': (v) => plural(v.n, 'został', 'zostały', 'zostało') + ' ' + v.n + ' ' + plural(v.n, 'dzień', 'dni', 'dni'),
  'No mon released in the last {days} days waits to come back.': 'Żaden mon wypuszczony w ostatnich {days} dniach nie czeka na powrót.',
  'Released lately, /pokemon release undo <mon> brings one back: {list}.': 'Ostatnio wypuszczone, /pokemon release undo <mon> przywraca jednego: {list}.',
  'No {what} released in the last {days} days waits to come back.': 'Żaden {what} wypuszczony w ostatnich {days} dniach nie czeka na powrót.',
  'Finish what is going on first, then bring {name} back.': 'Najpierw dokończ to, co się dzieje, potem przywróć {name}.',
  'Your {mon} {held}.': 'Twój {mon} ' + RAN_AWAY + '.',
  'You have {name} already, and your box holds one of each kind. Release that one first, and the bin keeps the further grown of the two.':
    'Masz już {name}, a Twój Box trzyma po jednym z każdego gatunku. Najpierw wypuść tamtego, a kosz zachowa bardziej rozwiniętego z dwóch.',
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
  '🪪 Trainer Card, with its ribbons and long goals, 💌 Friends, and 🏟 Gyms, the gyms opening as your mons grow strong enough':
    '🪪 Karta Trenera ze wstęgami i długimi celami, 💌 Znajomi i 🏟 Sale, otwierane, gdy Twoje mony nabiorą sił',
  '🥚 Eggs, the first a gift': '🥚 Jajka, pierwsze w prezencie',
  '🎒 Bag: items from catches, Bugs, unlocks, and presents, and the stone Evolve button': '🎒 Plecak: przedmioty ze złapań, Bugów, odblokowań i prezentów oraz przycisk ewolucji kamieniem',
  '🎒 Bag: items from catches, Bugs, unlocks, and presents, and evolving with a stone by /pokemon evolve': '🎒 Plecak: przedmioty ze złapań, Bugów, odblokowań i prezentów oraz ewolucja kamieniem przez /pokemon evolve',
  '🌱 Garden': '🌱 Ogród',
  '📓 Journal': '📓 Dziennik',
  '🐾 Buddies': '🐾 Buddy',
  '📜 Daily quests': '📜 Dzienne zadania',
  '⚔️ Challenge: rematches with the leaders, the Battle Tower, and Nuzlocke, where a mon that faints is lost for good': '⚔️ Wyzwanie: rewanże z Liderami, Battle Tower i Nuzlocke – zemdlały mon przepada na dobre',

  // Items
  'Use what? /pokemon bag lists your items.': 'Użyć czego? /pokemon bag wypisuje Twoje przedmioty.',
  "Your garden's berries go to the next feed: /pokemon feed.": 'Jagody z ogrodu idą na następne karmienie: /pokemon feed.',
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
  'Under nuzlocke a fainted mon is gone for good. Nothing brings it back.': 'W Nuzlocke omdlały mon odchodzi na zawsze. Nic go nie przywróci.',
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
    '{name} nie może ewoluować w {into}: już takiego masz, a Twój Box trzyma po jednym z każdego gatunku. Najpierw wymień albo wypuść swojego.',
  "{name} holds an Everstone, so it won't evolve. /pokemon use everstone takes it back.": '{name} trzyma Everstone, więc nie ewoluuje. /pokemon use everstone go zabiera.',
  "{name} evolves into {into} at Lv. {need}. It's Lv. {level}.": '{name} ewoluuje w {into} na Lv. {need}. Teraz ma Lv. {level}.',
  "{name} becomes {into} only by {time}, and it's {now} now.": (v) =>
    v.name + ' staje się ' + v.into + ' tylko ' + (BY_TIME[v.time] ?? v.time) + ', a teraz jest ' + (NOW_TIME[v.now] ?? v.now) + '.',
  "{name} needs a friendship of {need} to evolve into {into}. It's {now}.": '{name} potrzebuje przyjaźni {need}, by ewoluować w {into}. Teraz ma {now}.',
  "Couldn't fetch {into}. Check the connection and try again.": 'Nie udało się pobrać {into}. Sprawdź połączenie i spróbuj ponownie.',
  '{name} needs {anItem} to evolve into {into}. Items turn up from catches, fixed Bugs, Eggs, and unlocks.':
    '{name} potrzebuje: {item}, by ewoluować w {into}. Przedmioty trafiają się przy złapaniach, naprawionych Bugach, w jajkach i odblokowaniach.',
  'The trade sets something off: {name} is evolving!': 'Wymiana coś uruchamia: {name} ewoluuje!',
  '{name} evolves without a {item}, as Cozy mode lets it.': '{name} ewoluuje bez {item}, bo tryb Cozy na to pozwala.',
  'You use a {item} on {name}.': 'Używasz {item} na {name}.',
  'You trade {name} to a friend, and they trade it right back.': 'Wymieniasz {name} ze znajomym, a on od razu oddaje go z powrotem.',
  '{name} looks at you, glowing with trust.': '{name} patrzy na Ciebie, promieniejąc zaufaniem.',
  'You let {name} evolve.': 'Pozwalasz, by {name} ewoluował.',

  // How a mon evolves, and how far it is
  ' by {time}': (v) => ' ' + (BY_TIME[v.time] ?? v.time),
  '{into} with a {item}': '{into} dzięki {item}',
  '{into} with high friendship': '{into} przy wysokiej przyjaźni',
  '{into} by trade': '{into} przez wymianę',
  '{into} at Lv. {level}': '{into} na Lv. {level}',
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
  ', no {item} needed in Cozy mode': ', w trybie Cozy bez {item}',
  ' with a {item}': ' dzięki {item}',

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
  'Settings, /pokemon <option> to change one:': 'Ustawienia, /pokemon <option> zmienia jedno:',

  // The Trainer Card and the favorite
  '{name} is your favorite.': '{name} to Twój ulubieniec.',
  'No favorite picked, so your Trainer Card shows your highest level mon.': 'Nie wybrano ulubieńca, więc Karta Trenera pokazuje Twojego mona o najwyższym poziomie.',
  ' /pokemon favorite <mon> picks one.': ' /pokemon favorite <mon> go wybiera.',
  '{name} is your favorite now. /pokemon card shows it on your Trainer Card.': '{name} to teraz Twój ulubieniec. /pokemon card pokaże go na Karcie Trenera.',
  'No home folder to save the Trainer Card in.': 'Brak folderu domowego na Kartę Trenera.',
  'Saved your simple Trainer Card to {path}. Ask Claude to publish it as an Artifact to share it.':
    "Zapisano Twoją prostą Kartę Trenera w {path}. Poproś Claude'a, by opublikował ją jako Artifact, żeby się nią podzielić.",
  'Saved your Trainer Card to {path}. Ask Claude to publish it as an Artifact to share it.':
    "Zapisano Twoją Kartę Trenera w {path}. Poproś Claude'a, by opublikował ją jako Artifact, żeby się nią podzielić.",
  '🖼 Saved your Trainer Card as a picture: {path}.': '🖼 Zapisano Twoją Kartę Trenera jako obrazek: {path}.',
  "Couldn't take a picture with a browser, so the card is saved as a page: {path}.": 'Nie udało się zrobić obrazka przeglądarką, więc karta jest zapisana jako strona: {path}.',
  'Pick a theme of {themes}, like /pokemon card theme blue.': 'Wybierz motyw: {themes}, np. /pokemon card theme blue.',
  'Your Trainer Card is framed in {color} now.': 'Twoja Karta Trenera ma teraz ramkę w kolorze: {color}.',
  "Couldn't open {dir}": 'Nie udało się otworzyć {dir}',
  'Opened your Trainer Card.': 'Otwarto Twoją Kartę Trenera.',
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
    'Masz już {mon}, a Twój Box trzyma po jednym z każdego gatunku. Najpierw wymień albo wypuść swojego.',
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
  " It's still fainted, so /pokemon revive takes it to a Pokémon Center.": ' Wciąż jest omdlały, więc /pokemon revive zabierze go do Centrum Pokémon.',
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
  'Bugs are on. A failed command may call a wild Bug-type mon.': 'Bugi włączone. Nieudane polecenie może przywołać dzikiego mona typu robaczego.',
  'Bugs are off. A failed command calls no Bug.': 'Bugi wyłączone. Nieudane polecenie nie przywoła Buga.',
  "A button offers a stone's or a trade's evolution from Lv. 30, or 40 for a family's third form.":
    'Przycisk oferuje ewolucję kamieniem albo wymianą od Lv. 30, albo od 40 dla trzeciej formy rodziny.',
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
  'Auto open is on: a present opens as soon as it comes.': 'Automatyczne otwieranie włączone: prezent otwiera się, gdy tylko przyjdzie.',
  'Auto open is off: press Open, or /pokemon open.': 'Automatyczne otwieranie wyłączone: naciśnij „🎁 Otwórz!” albo wpisz /pokemon open.',
  "Auto feed is on: a hungry mon eats a berry by itself, up to half its food. The rest, and the garden's berries, are yours to give.":
    'Automatyczne karmienie włączone: głodny mon sam zjada jagodę, do połowy jedzenia. Resztę i jagody z ogrodu dajesz Ty.',
  'Auto feed is off: /pokemon feed feeds it.': 'Automatyczne karmienie wyłączone: karmi go /pokemon feed.',
  'Auto pet is on: a lonely mon gets petted for you, up to half its happiness. The rest is yours to give.':
    'Automatyczne głaskanie włączone: samotny mon jest głaskany za Ciebie, do połowy radości. Resztę dajesz Ty.',
  'Auto pet is off: /pokemon pet pets it.': 'Automatyczne głaskanie wyłączone: głaszcze go /pokemon pet.',
  'Auto feed is on: a hungry mon eats a berry by itself, up to a berry short of full. That last berry is yours to give.':
    'Automatyczne karmienie włączone: głodny mon sam zjada jagody, do jednej jagody przed pełnym. Tę ostatnią jagodę dajesz Ty.',
  'Auto pet is on: a lonely mon gets petted for you, up to a pet short of full. That last pet is yours to give.':
    'Automatyczne głaskanie włączone: samotny mon jest głaskany za Ciebie, do jednego pogłaskania przed pełnym. To ostatnie pogłaskanie dajesz Ty.',
  'In Trainer mode every feature opens with your Trainer level. /pokemon trainer shows which.': 'W trybie Trainer każda funkcja otwiera się wraz z poziomem trenera. /pokemon trainer pokazuje, co i kiedy.',
  'Pick on or off, like /pokemon showall on.': 'Wybierz on albo off, np. /pokemon showall on.',
  'Every feature is open, whatever your Trainer level.': 'Wszystko jest otwarte, niezależnie od poziomu trenera.',
  'Features open with your Trainer level again. /pokemon trainer shows which.': 'Funkcje znów otwierają się wraz z poziomem trenera. /pokemon trainer pokazuje, co i kiedy.',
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
  'You toss {name} {aBerry} {emoji}': '{name} dostaje od Ciebie {berry} {emoji}',
  '. {name} is already full, so it nibbles half and drops the rest to {buddies}.': '. {name} jest już najedzony, więc skubie połowę, a resztę zrzuca dla: {buddies}.',
  '. {name} is already full, so it just nibbles it.': '. {name} jest już najedzony, więc tylko ją skubie.',

  // Modes, difficulty, the Bicycle, toasts, language, focus
  'Trainer mode is on: you show only the mons in your box. /pokemon mode free lets you show any mon.':
    'Tryb Trainer włączony: pokazujesz tylko mony z Twojego Boxa. /pokemon mode free pozwala pokazać dowolnego mona.',
  'Free mode is on: you can show any mon, as a guest until you catch one. /pokemon showall on opens every feature at once, and /pokemon mode trainer shows only the mons in your box.':
    'Tryb Free włączony: możesz wystawić dowolnego mona, jako gościa, dopóki go nie złapiesz. /pokemon showall on otwiera od razu wszystkie funkcje, a /pokemon mode trainer pokazuje tylko mony z Twojego Boxa.',
  'Cozy mode is on: any mon, wild mons to catch that never hit back, no fainting, and no items, Eggs, presents, quests, gyms, garden, trades, routes, errands, or story. /pokemon mode trainer brings them back as they were.':
    'Tryb Cozy włączony: dowolny mon, dzikie mony do złapania, które nigdy nie oddają ciosów, bez mdlenia i bez przedmiotów, jajek, prezentów, zadań, Sal, ogrodu, wymian, tras, zleceń i fabuły. /pokemon mode trainer przywraca je takie, jakie były.',
  'Trainer mode is on: you show only the mons in your box.': 'Tryb Trainer włączony: pokazujesz tylko mony z Twojego Boxa.',
  'Free mode is on: you can show any mon, as a guest until you catch one, and fetch more with /pokemon new. Features open with your Trainer level, or all at once with /pokemon showall on.':
    'Tryb Free włączony: możesz wystawić dowolnego mona, jako gościa, dopóki go nie złapiesz, i pobrać kolejne przez /pokemon new. Funkcje otwierają się wraz z poziomem trenera albo wszystkie naraz przez /pokemon showall on.',
  'Cozy mode is on: any mon, wild mons to catch that never hit back, no fainting, and items, Eggs, presents, quests, gyms, the garden, trades, the routes, errands, and the story set aside until another mode.':
    'Tryb Cozy włączony: dowolny mon, dzikie mony do złapania, które nigdy nie oddają ciosów, bez mdlenia, a przedmioty, jajka, prezenty, zadania, Sale, ogród, wymiany, trasy, zlecenia i fabuła czekają na inny tryb.',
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
  '…and {n} older, in the Journal under Oak.': (v) => '…i ' + v.n + ' ' + plural(v.n, 'starsza', 'starsze', 'starszych') + ' w Dzienniku, w filtrze Oak.',
  'Professor Oak has told you nothing yet. His news comes in a toast as you play, and waits here for you.':
    'Profesor Oak jeszcze nic Ci nie powiedział. Jego wieści przychodzą w powiadomieniach, gdy grasz, i czekają tu na Ciebie.',
  '…and {n} older.': (v) => '…i ' + v.n + ' ' + plural(v.n, 'starsza', 'starsze', 'starszych') + '.',
  // A terminal's words: map on|off, your name, your look, today, and What's new
  ' That is on the desktop; here /pokemon map lists the places and /pokemon travel flies to one.': ' To dotyczy desktopu; tutaj /pokemon map wypisuje miejsca, a /pokemon travel zabiera do jednego z nich.',
  'Nice to meet you, {name}! Your Trainer Card and your friend codes carry your name.': 'Miło Cię poznać, {name}! Twoje imię pojawi się na Karcie Trenera i w kodach znajomych.',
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
  '/pokemon news all lists every update.': '/pokemon news all wypisuje wszystkie aktualizacje.',
  'PokéClaude Mod {version}: {first} /pokemon news for more.': 'PokéClaude Mod {version}: {first} Więcej: /pokemon news.',
  'Getting started, /pokemon <option>:': 'Na początek, /pokemon <option>:',
  '/pokemon help all lists every option.': '/pokemon help all wypisuje wszystkie opcje.',
  ' (desktop)': ' (desktop)',
  ' (set aside in Cozy mode)': ' (odłożone w trybie Cozy)',
  'Try {commands}.': 'Spróbuj: {commands}.',
  "Professor Oak's notes, newest first:": 'Notatki Profesora Oaka, od najnowszych:',
  '{slot} was written over since you listed it, and now holds {backup}. /pokemon restore {slot} confirm brings that one back.':
    '{slot} został nadpisany od czasu wypisania i teraz zawiera {backup}. /pokemon restore {slot} confirm przywraca właśnie ten backup.',
}
