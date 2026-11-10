// The Polish words of the story: your rival Blue, Team Rocket, Jessie and James, Marowak's ghost, and the gym leaders', the Elite Four's, and the Champion's lines, as lang/pl.js joins them; see there for the form of an entry.

import { ofWhom, whom } from './cases.js'

// "you did" as Polish says it by who did it
const by = (boy, girl) => ({ boy, girl })

export const PL_STORY = {
  // Your rival Blue, at each stop
  "Hey! Heading for the Pokémon League? Forget it, I'm way ahead. Let's see what you've got!": 'Hej! Wybierasz się do Pokémon League? Daruj sobie, jestem daleko przed Tobą. Zobaczmy, co tam masz!',
  'What? Unbelievable! I picked the wrong Pokémon!': 'Co? Nie do wiary! Wybrałem nie tego Pokémona!',
  'Yeah! Am I great or what? Smell ya later!': 'Tak jest! Jestem wielki czy nie? Na razie, ślamazaro!',
  "Hey, slowpoke! Off to see Bill? Let's check out your Pokémon first!": 'Hej, ślamazaro! W drodze do Billa? Najpierw sprawdźmy Twoje Pokémony!',
  'Hey! Take it easy! You won already!': by('Hej! Spokojnie! Już wygrałeś!', 'Hej! Spokojnie! Już wygrałaś!'),
  "Heh! You're no match for my genius!": 'Heh! Nie dorastasz do pięt mojemu geniuszowi!',
  "Bonjour! You're on the S.S. Anne too? Let me see how your Pokémon are doing!": 'Bonjour! Ty też na S.S. Anne? Pokaż, jak się mają Twoje Pokémony!',
  "Humph! At least you're raising your Pokémon!": 'Hmpf! Przynajmniej trenujesz swoje Pokémony!',
  'Ha! Is that all? Smell ya later!': 'Ha! To wszystko? Na razie, ślamazaro!',
  "Hey! What brings you here? Your Pokémon don't look dead! I can at least make them faint!": 'Hej! Co Cię tu sprowadza? Twoje Pokémony nie wyglądają na martwe! Ale mogę chociaż sprawić, że zemdleją!',
  'What? You stinker! I took it easy on you, too!': 'Co? Ty wredoto! A ja jeszcze dawałem Ci fory!',
  "Your Pokémon aren't dead, but they look awful. Smell ya later!": 'Twoje Pokémony żyją, ale wyglądają okropnie. Na razie, ślamazaro!',
  "Team Rocket took over Silph Co. in Saffron? I'll take care of them, right after I take care of you!": 'Zespół R zajął Silph Co. w Saffron? Zajmę się nimi zaraz po tym, jak zajmę się Tobą!',
  'Arrgh! I lost again!?': 'Aaargh! Znowu przegrałem!?',
  "Hah! I'm way stronger. Smell ya later!": 'Hah! Jestem o niebo silniejszy. Na razie, ślamazaro!',
  'So you won all eight badges too. One last warm-up before the Pokémon League!': by(
    'Więc też zdobyłeś wszystkie osiem odznak. Ostatnia rozgrzewka przed Pokémon League!',
    'Więc też zdobyłaś wszystkie osiem odznak. Ostatnia rozgrzewka przed Pokémon League!',
  ),
  'What!? I was just careless... See you at the Plateau!': 'Co!? Po prostu się zagapiłem… Do zobaczenia na Plateau!',
  "That's what a real trainer looks like! See you at the Plateau!": 'Tak wygląda prawdziwy trener! Do zobaczenia na Plateau!',

  // Team Rocket's grunts and their boss
  'Urgh! Team Rocket will remember this!': 'Ugh! Zespół R Ci tego nie zapomni!',
  "Ha! Stay out of Team Rocket's business, kid!": 'Ha! Nie wtrącaj się w sprawy Zespołu R, dzieciaku!',
  "We're Team Rocket! The fossils in this cave will fetch a fortune. Out of our way!": 'Jesteśmy Zespołem R! Skamieniałości z tej jaskini są warte fortunę. Z drogi!',
  'A kid in the Game Corner? Nobody gets into the Rocket Hideout!': 'Dzieciak w Game Corner? Nikt nie wejdzie do Kryjówki Zespołu R!',
  'So! I must say, I am impressed you got here.': by('Proszę, proszę! Muszę przyznać, imponuje mi, że tu dotarłeś.', 'Proszę, proszę! Muszę przyznać, imponuje mi, że tu dotarłaś.'),
  'Blast it! I shall step aside for now. But Team Rocket is not finished.': 'Do licha! Tym razem ustąpię. Ale Zespół R jeszcze nie skończył.',
  'Such is the power of Team Rocket. Leave, child.': 'Oto potęga Zespołu R. Odejdź, dziecko.',
  "Mr. Fuji stays with us. Team Rocket doesn't take orders from kids!": 'Pan Fuji zostaje z nami. Zespół R nie słucha rozkazów dzieciaków!',
  'Silph Co. belongs to Team Rocket now. Scram!': 'Silph Co. należy teraz do Zespołu R. Spadaj!',
  'Ah, you again. Silph Co. and its Master Ball will be mine.': 'A, znowu Ty. Silph Co. i jego Master Ball będą moje.',
  'Arrgh!! I lost again!? ...Team Rocket is finished here. But I am not.': 'Aaargh!! Znowu przegrałem!? …Zespół R kończy tu swoje sprawy. Ale ja nie.',
  'You are no match for Team Rocket. Begone.': 'Nie masz szans z Zespołem R. Precz.',

  // Jessie and James, with Meowth
  'Hand over your Pokémon, twerp!': 'Oddawaj swoje Pokémony, smarkaczu!',
  // Their motto, a beat at a time
  'Prepare for trouble!': 'Te dwie niecnoty…',
  'And make it double!': '…to kłopoty!',
  'Bugs in your code and storms in the sky!': 'By uchronić świat od dewastacji!',
  "Team Rocket's the reason, don't ask us why!": 'By zjednoczyć wszystkie ludy naszej nacji!',
  'Your Pokémon look lonely, your Poké Balls look light!': 'By miłości i prawdzie nie przyznać racji!',
  "So hand them over, it's only right!": 'By gwiazd dosięgnąć, będziemy walczyć!',
  'Jessie!': 'Jessie!',
  'James!': 'James!',
  'Team Rocket, here to steal the show! Hand over your Pokémon, twerp!': 'Zespół R w kadrze ląduje z prędkością światła! Poddaj się teraz lub do walki stań!',
  "Meowth, that's right!": 'Miau, to fakt!',
  "Team Rocket's blasting off agaaain!": 'Zespół R znowu błysnął!',
  "We won? ...We actually won! Meowth, that's right!": 'Wygraliśmy? …Naprawdę wygraliśmy! Miau, to fakt!',

  // Marowak's ghost, and the story's rewards
  "The Silph Scope shows it: Cubone's mother, who can't rest. Wear it out, and it may find its rest.": 'Silph Scope pokazuje prawdę: to matka Cubone, która nie może zaznać spokoju. Osłab ją, a może wreszcie odpocznie.',
  "Marowak's ghost is at peace, and fades away.": 'Duch Marowaka zaznał spokoju i rozwiewa się w powietrzu.',
  'Marowak can rest now. Its little Cubone wants to go with you.': 'Marowak może teraz odpocząć. Jej mały Cubone chce iść z Tobą.',
  'You saved Silph Co.! Please, take this Lapras with our thanks.': by('Uratowałeś Silph Co.! Proszę, oto Lapras w podziękowaniu.', 'Uratowałaś Silph Co.! Proszę, oto Lapras w podziękowaniu.'),

  // The story's toasts and lines
  '{trainer}: “{words}”': '{trainer}: „{words}”',
  'You beat {trainer} again, but that was settled already, in another session.': (v) => 'Znów pokonujesz ' + whom(v.trainer) + ', ale to rozstrzygnęło się już w innej sesji.',
  'You beat {trainer}! “{words}”': (v) => 'Pokonujesz ' + whom(v.trainer) + '! „' + v.words + '”',
  ' More of {side} ahead.': (v) => ' Przed Tobą jeszcze ' + String(v.side).replace(/^Duch$/, 'duch') + '.',
  'from {trainer}': (v) => 'od ' + ofWhom(v.trainer),
  'back from Team Rocket': 'odebrany Zespołowi R',
  'Team Rocket stole your {item}! Beat them next time to get it back.': 'Zespół R ukradł Ci {item}! Pokonaj ich następnym razem, a odzyskasz swoją własność.',
  ' {side} will be back tomorrow.': ' {side} wróci jutro.',
  'Stolen by Team Rocket: {items}. Beat them to get it back.': 'Skradzione przez Zespół R: {items}. Pokonaj ich, żeby to odzyskać.',
  'Laid the ghost of {name} to rest at the {place}': 'Ukojono ducha {name} w {place}',

  // The gym leaders: beaten, winning, and to a challenger
  'Your Pokémon cracked my defense. The Boulder Badge is yours.': 'Twoje Pokémony skruszyły moją obronę. Odznaka Boulder jest Twoja.',
  'Rock-hard, just as I said. Train up and come back.': 'Twarde jak skała, tak jak mówiłem. Potrenuj i wróć.',
  'My rock-hard Pokémon take any hit you throw. Show me what you have!': 'Moje twarde jak skała Pokémony wytrzymają każdy cios. Pokaż, co potrafisz!',
  'You swept right past my Pokémon! The Cascade Badge is yours.': 'Twoje Pokémony przeszły przez moje jak fala! Odznaka Cascade jest Twoja.',
  'Washed out! Come back when you can swim.': 'Zmyte do czysta! Wróć, jak nauczysz się pływać.',
  'My water Pokémon will wash you right out of my gym!': 'Moje wodne Pokémony wypłuczą Cię z mojej Sali!',
  "Ha! You've got guts, kid. Take the Thunder Badge!": 'Ha! Masz odwagę, dzieciaku. Bierz odznakę Thunder!',
  'Shocked, huh? Charge up and try again, kid.': 'Kopnęło, co? Naładuj baterie i spróbuj jeszcze raz, dzieciaku.',
  'Electric Pokémon pulled me through the war, kid. Can yours stand the charge?': 'Elektryczne Pokémony przeprowadziły mnie przez wojnę, dzieciaku. Czy Twoje wytrzymają ten ładunek?',
  'How lovely a battle. The Rainbow Badge is yours.': 'Cóż za urocza walka. Odznaka Rainbow jest Twoja.',
  'My garden still blooms. Do come again.': 'Mój ogród wciąż kwitnie. Zapraszam ponownie.',
  'My grass Pokémon bloom in battle. Shall we begin?': 'Moje trawiaste Pokémony rozkwitają w walce. Zaczynamy?',
  'You saw through my poison. The Soul Badge is yours.': 'Moja trucizna Cię nie zwiodła. Odznaka Soul jest Twoja.',
  'The poison has done its work. Train harder.': 'Trucizna zrobiła swoje. Trenuj ciężej.',
  'Poison works slowly, but it always works. Face it, if you dare.': 'Trucizna działa powoli, ale zawsze skutecznie. Zmierz się z nią, jeśli się odważysz.',
  'This is not what I saw... Take the Marsh Badge.': 'Nie to widziałam w wizji… Weź odznakę Marsh.',
  'Just as I saw it. Return when you are stronger.': by('Dokładnie tak, jak to widziałam. Wróć, gdy będziesz silniejszy.', 'Dokładnie tak, jak to widziałam. Wróć, gdy będziesz silniejsza.'),
  'I saw you coming long ago. Your moves will not surprise me.': 'Przewidziałam Twoje przybycie dawno temu. Twoje ruchy mnie nie zaskoczą.',
  "Hah! My fire's burnt out! The Volcano Badge is yours.": 'Hah! Mój ogień wygasł! Odznaka Volcano jest Twoja.',
  'Hah! Too hot for you! Cool off and come back.': 'Hah! Za gorąco dla Ciebie! Ochłoń i wróć.',
  'Hah! My Pokémon burn hot. Let us see if yours can take the heat!': 'Hah! Moje Pokémony płoną żarem. Zobaczmy, czy Twoje zniosą ten upał!',
  'Hmph. You have earned it. The Earth Badge is yours.': by('Hmpf. Zasłużyłeś na nią. Odznaka Earth jest Twoja.', 'Hmpf. Zasłużyłaś na nią. Odznaka Earth jest Twoja.'),
  'That is real power. Come back when you have some.': 'Oto prawdziwa potęga. Wróć, gdy i Ty ją zdobędziesz.',
  'So you made it this far. Let me show you what real power is.': by('A więc dotarłeś aż tutaj. Pokażę Ci, czym jest prawdziwa potęga.', 'A więc dotarłaś aż tutaj. Pokażę Ci, czym jest prawdziwa potęga.'),

  // The Elite Four and the Champion
  'You froze me out. Go on, Bruno is waiting.': 'Tym razem to ja zamarzłam. Idź dalej, Bruno czeka.',
  'Frozen solid. The Plateau starts over for you.': 'Zamarznięte na kość. Plateau zaczyna się dla Ciebie od nowa.',
  'No one gets past my Ice Pokémon. Ready to freeze?': 'Nikt nie przejdzie przez moje lodowe Pokémony. Przygotuj się na mróz!',
  'My muscles gave out! Agatha is next.': 'Moje mięśnie wysiadły! Następna jest Agatha.',
  'Hoo hah! Train your body and come back.': 'Hu hah! Wytrenuj ciało i wróć.',
  'I trained with my Pokémon every day. Let us see whose strength is real!': 'Trenowałem z moimi Pokémonami każdego dnia. Zobaczmy, czyja siła jest prawdziwa!',
  'Oh my, you are good. Lance is waiting for you.': 'Ojej, ale z Ciebie talent. Lance na Ciebie czeka.',
  'Hee hee. Not today, child.': 'Hi hi. Nie dziś, dziecko.',
  "Pokémon are for fighting! I'll show you how a real trainer battles.": 'Pokémony są do walki! Pokażę Ci, jak walczy prawdziwy trener.',
  'My dragons fell... Go. The Champion waits.': 'Moje smoki padły… Idź. Mistrz czeka.',
  'Dragons are nearly beyond reach. So are you, today.': 'Smoki są niemal nieosiągalne. Dziś Ty też.',
  'Dragons are mythical Pokémon, hard to catch and raise. Can you stand against them?': 'Smoki to mityczne Pokémony, trudne do złapania i wychowania. Czy zdołasz im się oprzeć?',
  "What? I lost to you? ...Fine. You're the Champion now.": by('Co? Przegrałem z Tobą? …No dobra. Teraz Ty jesteś Mistrzem.', 'Co? Przegrałem z Tobą? …No dobra. Teraz Ty jesteś Mistrzynią.'),
  'Smell ya later! Come back when you can beat me.': 'Na razie, ślamazaro! Wróć, jak dasz radę mnie pokonać.',
  "I'm the most powerful trainer in the world! You beat the Elite Four? Big deal.": by(
    'Jestem najpotężniejszym trenerem na świecie! Pokonałeś Elitarną Czwórkę? Wielkie mi coś.',
    'Jestem najpotężniejszym trenerem na świecie! Pokonałaś Elitarną Czwórkę? Wielkie mi coś.',
  ),
}
