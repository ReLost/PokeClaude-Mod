// The words of the mon's diary, from 1.6.0: six voices, each with its lines by topic, the voice a
// mon has by its kind or its type, the lines some kinds have of their own, and the games they play.
// A mon writes in the present: Polish verbs in the past tell a he from a she, and a mon doesn't say.
// Each text has its Polish in lang/pl-diary.js.

import { MON_TYPES } from './types.js'

// The lines of each voice by topic. {place}, {caught} as "65 caught", {levels} as "14 levels",
// {turns} as "120 turns", {mon} another mon, {into} what the writer became, {leader} a trainer. From
// 1.6.1 what it remembers of earlier pages, again, ago, back, and streak, with {ago} as "a week ago", {what}
// one of WHAT, and {pages} as "3 pages"; and a buddy's note in the margin, note and those like noteWin, {mon}
// the writer it is about.
export const VOICES = {
  merry: {
    open: ['What a day!', "I'm up before you today. All right, almost.", 'Today smells like an adventure.'],
    place: ["Today's address: {place}. I have to look into every corner.", '{place}! So much to see, so little time.'],
    caught: ['{caught} in one day. I say hi to every one of them.', '{caught}! We need a bigger Box.'],
    new: ['{mon} joins the Box. Hi, {mon}!', "A new face in the Box: {mon}. I'm already showing the best spots."],
    kin: ["{mon} moves into the Box. But that's family!"],
    grew: ['I grow {levels}! Can you see it? Look closer.', "{levels} up. I check in every puddle: yes, that's me."],
    evolve: ["I evolve! {into}, that's me now. I still like the same snacks."],
    evolved: ['An evolution in the team: {mon}! We all jump for joy at once.'],
    badge: ["We beat {leader}! I can't sit still.", '{leader} gives us a badge. I get to guard it for a moment.'],
    lost: ["We lose to {leader}. Then you pet me, and it's all right again.", "Today {leader} wins. Tomorrow it's our turn."],
    champion: ["We're Champions! I do three laps around your desk."],
    hatch: ['An Egg cracks, and inside: {mon}! So small, and so loud.'],
    shiny: ["{mon} sparkles! A real shiny. I can't stop looking."],
    play: ['The best part of the day.', 'Again, again!'],
    faint: ['I run out of strength, but you let me rest. Thank you.'],
    night: ["It's past midnight, and we're still up. Like at a sleepover!", 'You yawn, I yawn. Nobody wants to go to bed first.'],
    bugs: ['We fix a Bug in your work. I help by cheering.', 'One Bug less! I count it as our win.'],
    close: ['The same tomorrow, please.', "{turns} together, and I'd go for one more.", 'I fall asleep with a smile.', 'I like it here. Just so you know.'],
    again: ["{leader} laughed {ago}. Now we're the ones laughing!"],
    ago: ['Guess what happened exactly {ago}: {what}!'],
    back: ['I last wrote here {ago}. It still smells of crayons!'],
    streak: ["{pages} in a row I'm the one writing. I think you like me!"],
    note: ["I'm here too! Hi!", 'Everything {mon} says is true. Mostly.', "There was going to be a star here. It didn't fit."],
    noteWin: ["A pity you can't hear me cheer!"],
    noteLost: ['Next time I cheer twice as loud!'],
    notePlay: ['That game is mine! All right, a draw.'],
    noteKin: ["We're family! It shows, doesn't it?"],
    noteRival: ["I'd win against {mon}! We can check!"],
    noteNight: ['Why is nobody asleep? Great!'],
  },
  sleepy: {
    open: ['I wake up. Then I think about it for a while.', 'Morning comes too early again.', 'First breakfast, then the rest of the world.'],
    place: ["{place}. I find a soft spot and check if it's really soft. It is.", 'Today: {place}. Comfortable ground. I recommend it.'],
    caught: ['{caught} today. I count them and fall asleep halfway.', '{caught}. And where do they all sleep?'],
    new: ["{mon} moves into the Box. I hope there's no snoring.", '{mon} is here from today on. I say hi. Once is enough.'],
    kin: ['{mon} joins the Box. We yawn the same way, it runs in the family.'],
    grew: ['I grow {levels}. In my sleep, I think.', '{levels} up. My bed gets tighter.'],
    evolve: ['I evolve. {into} now. I have to sleep on it.'],
    evolved: ["A bright light wakes me up. It's {mon}, fresh from evolving."],
    badge: ['We beat {leader}. Can I lie down now?', '{leader} gives us a badge. Cool, and nice under the cheek.'],
    lost: ["We lose to {leader}. Never mind, it's quite nice to lie here.", '{leader} wins. I sleep on it, and we try again.'],
    champion: ["Champions. It's quiet in the Hall of Fame, just right for a nap."],
    hatch: ["{mon} comes out of an Egg and doesn't know yet how good sleep is."],
    shiny: ['{mon} shines so much that I have to close my eyes. Gladly.'],
    play: ['Then a long rest.', "That's enough sport for this week."],
    faint: ["I lie down and can't get up. This time not by choice."],
    night: ["It's past midnight, and you work. I sleep for you and for me.", "The clock says it's night. I keep telling you the same."],
    bugs: ['Someone chases a Bug in the code. I root for the pillow.', 'A Bug is gone from the code. I sleep more soundly at once.'],
    close: [
      '{turns} together. Most of it with my eyes closed, but together.',
      'Good night. Or good afternoon. Sleep well, in any case.',
      "There's more to write, but the pillow is calling.",
      'I yawn. You yawn too now, I can see it.',
    ],
    again: ['The nap {leader} cost me {ago}? Today I take it back.'],
    ago: ['I dream of the old days: exactly {ago} {what}. A good dream.'],
    back: ["I last wrote here {ago}. I've been resting up for it."],
    streak: ["{pages} in a row it's me writing. When is my day off?"],
    note: ["I agree. I'm asleep, but I agree.", "Too many letters. I'll read the rest tomorrow.", '{mon} writes. I guard the pillow.'],
    noteWin: ["I see nothing. I'm asleep. But well done."],
    noteLost: ["After a loss it's best to lie down. After a win too."],
    notePlay: ["I let {mon} win. It's less work."],
    noteKin: ['Family. We even snore alike.'],
    noteRival: ['{mon} wants a rematch. I want a blanket.'],
    noteNight: ["It's night. Some of us know what that's for."],
  },
  proud: {
    open: ['The day begins, as always, with me.', 'I look magnificent today. Someone has to write it down.', 'I stand guard over your work. Nothing slips past me.'],
    place: ['{place}. From today on they know me here too.', 'Today we conquer {place}. In style.'],
    caught: ['{caught} today. They can all see who leads this team.', '{caught}. One look from me is enough.'],
    new: ['{mon} joins the Box. I show how to stand tall.', 'Welcome, {mon}. You may watch me train.'],
    kin: ['{mon} joins the Box. Good blood, one can tell at once.'],
    grew: ['I grow {levels}. The world gets a little smaller.', '{levels} up, as planned.'],
    evolve: ['I evolve. {into} from now on. Please step back a little.'],
    evolved: ['An evolution in the team: {mon}. A good teacher shows.'],
    badge: ['{leader} loses. The badge is yours, the glory we share.', 'We beat {leader}. I allow myself a longer cheer.'],
    lost: ['{leader} wins. I remember every move. Every single one.', 'We lose to {leader}. You sit down beside me and say nothing. That helps.'],
    champion: ["Champions. I always say so, now it's official."],
    hatch: ['{mon} hatches and sees me first. A good start in life.'],
    shiny: ['{mon} shines in other colors. Pretty. I shine without that.'],
    play: ['I win, of course. More or less.', 'Nobody needs to know how much I laugh.'],
    faint: ["I fall. I get up. There's nothing to talk about."],
    night: ['Past midnight. Others sleep, I stay with you.', 'The night is ours. Nobody else has the nerve for these hours.'],
    bugs: ['A Bug walks into your work, and straight into me.', 'We send another Bug packing. They never learn.'],
    close: [
      '{turns} side by side. I choose my company well.',
      "Tomorrow will be even better. It's a habit of mine.",
      'End of report. Applause is welcome.',
      'You did well today too. I notice such things.',
    ],
    again: ["The matter with {leader} from {ago} is settled. I don't forget such things."],
    ago: ['A date to remember: exactly {ago} {what}. It should be carved in stone.'],
    back: ['I last wrote here {ago}. The diary had to manage without style.'],
    streak: ['{pages} in a row, all mine. A wise choice.'],
    note: ["I'd have put it better. But nicely done, {mon}.", 'One thing is missing here: me.', 'I approve this page.'],
    noteWin: ['Not bad, {mon}. I need half the time.'],
    noteLost: ["Next time it's my turn."],
    notePlay: ['For the record: I win.'],
    noteKin: ['It runs in the family. The better half of it is me.'],
    noteRival: ["Don't believe everything {mon} writes. I'm the stronger one."],
    noteNight: ['At night I keep watch. You may go on writing.'],
  },
  sly: {
    open: [
      "Hehe. You don't know that I read over your shoulder.",
      "It's not me. Whatever you find, it's not me.",
      'I start the day in hiding. The giggling gives me away.',
    ],
    place: ['{place}. Plenty of good spots to jump out from.', "Today: {place}. I swap two signposts. We'll see who notices."],
    caught: ['{caught} today. I teach them all my best prank.', '{caught}. My audience is growing.'],
    new: ["{mon} joins the Box and doesn't know yet where not to sit.", '{mon} is new here. I say boo! We like each other already.'],
    kin: ['{mon} joins the Box. The family is gathering. Watch your spoons.'],
    grew: ['I grow {levels}. My shadow grows even more.', "{levels} up. I reach the top shelf now. You'll find out."],
    evolve: ['I evolve. {into}: a new face, the same old ideas.'],
    evolved: ['A flash of light, and {mon} is all evolved. I use the moment to pinch a snack.'],
    badge: ['We beat {leader}. I cheat only a little. With my smile.', "{leader} gives us a badge. I check if it's made of chocolate. It's not."],
    lost: ['We lose to {leader}. Good. Now nobody expects us.', '{leader} wins. On our way out, one shoe goes missing.'],
    champion: ['Champions! They take our picture, and I pull a face.'],
    hatch: ['{mon} hatches. At last, someone who falls for everything.'],
    shiny: ['{mon} is a shiny. No chance at hide-and-seek.'],
    play: ['Guess who cheats.', "I win. Don't ask how."],
    faint: ['I pretend to faint. Very convincingly. For quite a while.'],
    night: ["It's past midnight, and you're still typing. I like nights like this.", "It's past midnight. You hear that creak? That's me. Probably."],
    bugs: ["There's a Bug in the code. This one isn't mine, for once.", 'You catch a Bug red-handed. I admire how well it was hiding.'],
    close: [
      "I won't admit to the rest.",
      'If something goes missing tomorrow, look under the keyboard.',
      "{turns} together, and you still don't look behind you.",
      'This page tells the truth. Almost all of it.',
    ],
    again: ['{leader} had a good laugh {ago}. Funny how quiet it is now.'],
    ago: ["I'm reading the old pages. Exactly {ago} {what}. I know everything."],
    back: ['I last wrote here {ago}. I read all the rest, just so you know.'],
    streak: ['{pages} in a row, all by me. Nobody knows where I hide the pen.'],
    note: ["{mon} leaves out the best part. I won't tell either.", "Don't mind me. I'm only reading.", "I've changed one word here. Guess which."],
    noteWin: ["I know the trick behind it. I'm not writing it down."],
    noteLost: ['{mon} calls it a loss. I call it a ruse.'],
    notePlay: ["{mon} still doesn't know I cheat."],
    noteKin: ['I know old stories about {mon}. Just ask.'],
    noteRival: ["{mon} again? I'm keeping an eye on this."],
    noteNight: ["At night the pages rustle. It isn't the wind."],
  },
  gentle: {
    open: ["You're here, so it's a good day.", "It's quiet at first. I listen to you type.", 'I wait for you by the screen. You come. You always do.'],
    place: ["{place}. It's calm here today. I want to remember it like this.", 'Today: {place}. I pick out a pebble for you.'],
    caught: ['{caught} today. I hope nobody feels lonely among them.', '{caught}. I learn their names, one after another.'],
    new: ['{mon} is in the Box from today on. We share a berry.', '{mon} joins us, a little shyly. I stay close by.'],
    kin: ['{mon} comes to the Box. Someone from home.'],
    grew: ['I grow {levels}. I tell you first.', '{levels} up. I check if I still fit beside you. I do.'],
    evolve: ['I evolve. {into} now, and you look at me just the same.'],
    evolved: ['An evolution in the team: {mon}. I check at once: the same heart.'],
    badge: ["We beat {leader}. You smile, and that's my prize.", '{leader} gives us a badge. You show it to me up close.'],
    lost: ['We lose to {leader}. You sit with me until I can smile again.', "{leader} wins. We'll try again tomorrow. And the day after, if need be."],
    champion: ['Champions. Everyone cheers, and my eyes look for you.'],
    hatch: ['{mon} hatches. I keep it warm until the shivering stops.'],
    shiny: ['{mon} glitters like the sea at noon. I look on quietly, so as not to startle anyone.'],
    play: ['I laugh until I get the hiccups.', "I'd gladly do it again tomorrow."],
    faint: ['I grow weak, and everything goes quiet. Then I hear your voice.'],
    night: ["It's past midnight. I keep you company, so the night is smaller.", "Everyone's asleep, only your screen is on. I stay in its light."],
    bugs: ['You fix a Bug and sigh with relief. So do I.', "A Bug gives you no peace, then suddenly it's gone. I like that moment."],
    close: ['Thank you for today.', '{turns} together. I remember each of them a little.', "Sleep well. I'm right here.", 'I hold on to this day a little longer.'],
    again: ['We lost to {leader} {ago}, and look at us today. I believe in us.'],
    ago: ['I turn back the pages: exactly {ago} {what}. It still warms me.'],
    back: ["I last wrote here {ago}. It's good to have a page again."],
    streak: ['{pages} in a row by your side. I count every one.'],
    note: [
      '{mon} does all this and still finds time to write. I admire that.',
      'A nice page. I leave a little warmth on it.',
      'All day close to you both. A good place to be.',
    ],
    noteWin: ['My heart is dancing, {mon}. Well done.'],
    noteLost: ['Head up, {mon}. Tomorrow is a new day.'],
    notePlay: ['Playing with {mon} is the best part of my day.'],
    noteKin: ["It's good to have family near, {mon}."],
    noteRival: ["{mon} and I don't agree on everything. But the page is nice."],
    noteNight: ['Go to bed soon, all right?'],
  },
  wise: {
    open: ['I observe the day from its beginning. It looks promising.', "Every day is a question. Today's is an easy one.", "I know how this day ends. I won't tell."],
    place: ['{place}. I note down the wind, the light, and when you smile.', 'The place for today: {place}. Worth a longer look.'],
    caught: ['{caught} today. Solid material for my notes.', '{caught}. Each one feels like an exception. Each one is right.'],
    new: ["{mon} joins the Box. That doesn't surprise me.", 'A new mind in the Box: {mon}. We share a long silence.'],
    kin: ["{mon} joins the Box. We don't have to introduce ourselves."],
    grew: ['I grow {levels}. One grows, I see, between one thought and the next.', '{levels} up. Numbers change, berries taste the same.'],
    evolve: ['I evolve. {into} is only the next chapter of the same book.'],
    evolved: ['An evolution in the team: {mon}. Change likes company.'],
    badge: ['We beat {leader}. Patience wins, strength only helps.', '{leader} gives us a badge. A small thing, and so many days in it.'],
    lost: ['We lose to {leader}. I learn more today than in a week of winning.', '{leader} wins. A mistake is a map too.'],
    champion: ['Champions. The road is worth more than the title. The title is nice too.'],
    hatch: ['{mon} hatches and wants to know everything. I answer what I can.'],
    shiny: ['{mon} is a shiny. Rare things come when nobody is counting.'],
    play: ['Research confirms it: this is fun.', "Even I don't foresee how it ends."],
    faint: ['I find out where my strength ends. Further than yesterday.'],
    night: ['After midnight thoughts are louder. Yours too.', 'The night asks nothing and hurries no one. We work well in it.'],
    bugs: ['A Bug is only a question badly put. We answer it.', 'One Bug fewer. The world gets a little more orderly.'],
    close: [
      '{turns} together. A good number.',
      'Conclusion: worth repeating.',
      'Some things I leave between the lines.',
      'I close the notebook. The day stays open a little longer.',
    ],
    again: ["{leader} again, as {ago}, only the ending is different. That's what practice is for."],
    ago: ['The diary is never wrong: exactly {ago} {what}. Time is an odd thing.'],
    back: ['My last entry: {ago}. A lot of notes to catch up on.'],
    streak: ['{pages} in a row in my handwriting. Worth noting down.'],
    note: ['Read and confirmed.', '{mon} has the facts right. The handwriting, less so.', 'A footnote: I see it the same way.'],
    noteWin: ['The plan was good. So was the luck.'],
    noteLost: ['A loss is a lesson too, only with a lower grade.'],
    notePlay: ['The rules of that game are still under discussion.'],
    noteKin: ['We share ancestors, not handwriting.'],
    noteRival: ['{mon} and I have argued for ages. Today, a truce.'],
    noteNight: ["The clock says it's late. The clock is right."],
  },
}

// Kinds and lines of evolution with lines of their own, joined to their voice's, and some with a
// way of their own to sign
const OWN = [
  [['doduo'], {
    open: [
      "The left head says it's the best day ever. The right one says it said so first.",
      "One head sleeps, the other keeps watch. Each says it's the other one's turn.",
    ],
    place: ["{place}. It's good for running, only each head wants to go a different way."],
    caught: ['{caught}! The left head counts. The right one counts too. They get two different numbers.'],
    grew: ['I grow {levels}. Both heads are proud, each of itself.'],
    play: ['Two heads keep watch, and it still ends in a surprise.'],
    sign: ['{name} and {name}'],
    note: ['The left head likes it. The right one is still reading.'],
  }],
  [['dodrio'], {
    open: ['Three heads vote on the plan for the day. Two against one, as always.'],
    sign: ['{name}, by a majority of votes'],
  }],
  [['gastly', 'haunter', 'gengar'], {
    open: ["A chill on your neck? That's me saying good morning."],
    grew: ['I grow {levels}. From today on I scare with a diploma.'],
    sign: ['Guess who'],
    note: ["I'm right behind {mon}. All day."],
  }],
  [['snorlax'], {
    open: ['Breakfast. Good.'],
    place: ["{place}. I can't see much of it from behind my belly."],
    play: ['Then a second breakfast.'],
    lost: ['We lose to {leader}. We eat dinner anyway.'],
    close: ['Dinner. Also good. A successful day.'],
    sign: ['{name}, before a nap'],
    note: ["I'm sitting on this page. Sorry."],
  }],
  [['magikarp'], {
    open: ['I splash.'],
    place: ['{place}. I splash here too.'],
    grew: ['I grow {levels}. I splash higher.'],
    badge: ['We beat {leader}. I splash for joy!'],
    lost: ['We lose to {leader}. I splash, but sadly.'],
    close: ['You type, I splash. We make a good team.'],
    note: ['Splish!'],
  }],
  [['pikachu', 'raichu', 'pichu'], {
    open: ['A crackle and a spark. That means good morning.'],
    grew: ['I grow {levels}. My cheeks tingle with pride.'],
    night: ["It's past midnight. My cheeks light up the keyboard for you."],
    note: ["This corner is a little singed. That's me."],
  }],
  [['charmander', 'charmeleon', 'charizard'], {
    lost: ['We lose to {leader}. You sit with me until my tail burns bright again.'],
    night: ["It's past midnight. My tail is your night light."],
  }],
  [['squirtle', 'wartortle', 'blastoise'], {
    open: ["I peek out of my shell. You're there, so I come out."],
    faint: ["I hide in my shell for a while. It's always evening in there."],
  }],
  [['bulbasaur', 'ivysaur', 'venusaur'], {
    open: ["I warm the plant on my back in the sun. Then by your screen, it's warm too."],
  }],
  [['meowth', 'persian'], {
    open: ['I count the coins. None missing. I can afford to be nice today.'],
    badge: ['{leader} gives us a badge. It shines. Can I keep it overnight?'],
    note: ["A note costs one coin. I'm waiting."],
  }],
  [['psyduck'], {
    open: ['My head hurts. Or is that a thought?'],
    place: ["{place}? Strange. I could swear it's somewhere else."],
    close: ['There was one more thing to write. Which one?'],
    note: ['I have something to add. My head hurts, I forget what.'],
  }],
  [['slowpoke', 'slowbro', 'slowking'], {
    open: ["Yesterday is lovely. Wait, that's today."],
    grew: ["I grow {levels}. I'll notice tomorrow."],
    close: ["Oh. It's evening already."],
    note: ["I agree with yesterday's page."],
  }],
  [['cubone', 'marowak'], {
    open: ["I polish my bone. It's ready, so I am too."],
    night: ['The moon is up. I look at it for a while, and you let me.'],
  }],
  [['gyarados'], {
    open: ["I'm in a good mood today. Nobody believes me."],
  }],
  [['eevee'], {
    open: ['I can become anyone. Today I stay with you.'],
    evolved: ["{mon} evolves today. I'm still thinking mine over."],
  }],
  [['ditto'], {
    open: ["Today I'm a cup. You almost take a sip."],
    sign: ['{name}, probably'],
    note: ["I'm {mon} too. Look closer."],
  }],
  [['lapras'], {
    open: ['I hum a song. After a while you hum it too.'],
  }],
  [['jigglypuff', 'wigglytuff', 'igglybuff'], {
    open: ["I sing for you. You don't fall asleep this time!"],
    night: ["It's past midnight. One song from me, and you'd be asleep. Just say so."],
  }],
  [['mewtwo'], {
    open: ['I observe you. Not out of liking. Purely for research.'],
    close: ['This is not a diary. These are notes.'],
    sign: ['{name}. Do not read.'],
  }],
  [['mew'], {
    open: ['I fly behind you all morning, invisible. You look nice when you think.'],
    note: ["I'm in the drawing too. You just can't see me."],
  }],
  [['chansey', 'blissey'], {
    open: ['I count the Egg, the bandages, and you. All present.'],
  }],
  [['porygon', 'porygon2', 'porygonz'], {
    open: ['Start of day. All systems cheerful.'],
    bugs: ['Bug found. Not in me. Relief: 100%.'],
    close: ['End of file.'],
    sign: ['{name}.txt'],
    note: ['Page saved. No errors found.'],
  }],
  [['onix', 'steelix'], {
    open: ["The ground shakes a little. Sorry, I'm only stretching."],
  }],
  [['geodude', 'graveler', 'golem'], {
    place: ['{place}. They have good stones here. I say hello to a few.'],
  }],
  [['machop', 'machoke', 'machamp'], {
    open: ["A hundred squats before breakfast. You do none. I don't comment."],
  }],
  [['abra'], {
    open: ['I sleep eighteen hours a day. This is written in the other six.'],
  }],
  [['kadabra', 'alakazam'], {
    open: ['I stir your tea by thought. The spoon is busy.'],
    note: ["I know what {mon} will write before it's written."],
  }],
  [['farfetchd'], {
    open: ['My leek is with me. The day can begin.'],
  }],
  [['voltorb', 'electrode'], {
    close: ["I don't explode today. Please note that."],
  }],
  [['koffing', 'weezing'], {
    open: ['I take a deep breath. The others take a step back.'],
  }],
  [['kangaskhan'], {
    open: ["The little one wakes up first, so we're all awake."],
  }],
  [['dratini', 'dragonair', 'dragonite'], {
    open: ["I bring good news. Today it's only this: good morning."],
  }],
  [['clefairy', 'clefable', 'cleffa'], {
    night: ["It's past midnight. If the moon is full, don't wait up for me."],
  }],
  [['togepi', 'togetic'], {
    open: ['I give you a little luck for the day. Spend it wisely.'],
    note: ['Toge! That means: I like it.'],
  }],
  [['sudowoodo'], {
    open: ["I pretend to be a tree. You water me. I don't give myself away."],
  }],
  [['wobbuffet'], {
    play: ['Whatever {mon} does to me, I give back twice.'],
  }],
  [['hoothoot', 'noctowl'], {
    night: ["It's past midnight. My time of day. You look new here."],
  }],
  [['omanyte', 'omastar', 'kabuto', 'kabutops', 'aerodactyl'], {
    note: ['In my day we wrote on stone.'],
  }],
]
export const OWN_WORDS = Object.fromEntries(OWN.flatMap(([mons, words]) => mons.map((mon) => [mon, words])))

// The game the writer played with a buddy, by its key in play/buddyvisits.js, its voice's play line
// said after it
export const GAMES = {
  tag: 'I play tag with {mon}.',
  circle: 'I dance in a ring with {mon}.',
  triangle: 'I pass a ball around with {mon}.',
  ball: 'I kick a ball around with {mon}.',
  float: 'I play catch with {mon}, and the ball floats.',
  hide: 'I play hide-and-seek with {mon}.',
  splash: 'I splash about with {mon}.',
  spark: 'I high-five {mon}, and sparks fly.',
  steam: '{mon} and I make clouds of steam.',
  storm: '{mon} and I make a little storm.',
  bloom: '{mon} and I grow a flower.',
  smoke: '{mon} and I light a campfire.',
  mind: '{mon} and I move things with our minds.',
  kite: 'I fly a kite with {mon}.',
  slide: 'I slide along the ice with {mon}.',
  tower: 'I stack a tower of stones with {mon}.',
  flutter: '{mon} and I grow a flower, and a butterfly lands on it.',
  wrestle: 'I wrestle with {mon} in a cloud of dust.',
  race: 'I race {mon}.',
  dance: 'I dance with {mon}.',
  ride: 'I give {mon} a piggyback ride.',
  spar: 'I have a friendly spar with {mon}.',
}

// What an earlier page tells of, by its mark, as a line on it says it
export const WHAT = {
  champion: 'we became Champions',
  badge: '{leader} gave us a badge',
  shiny: '{mon} sparkled before us, a shiny',
  hatch: '{mon} came out of an Egg',
}

// A voice by the mon's first type, and the kinds whose way is another
const TYPE_VOICES = {
  Normal: 'merry', Fire: 'proud', Water: 'gentle', Grass: 'gentle', Electric: 'merry', Ice: 'wise', Fighting: 'proud', Poison: 'sly', Ground: 'sleepy',
  Flying: 'merry', Psychic: 'wise', Bug: 'merry', Rock: 'sleepy', Ghost: 'sly', Dragon: 'proud', Dark: 'sly', Steel: 'wise',
}
const KIND_VOICES = {
  merry: ['mew', 'celebi', 'marill', 'azumarill', 'totodile', 'hoppip', 'skiploom', 'jumpluff', 'dragonite', 'magby', 'smoochum', 'mantine'],
  sleepy: ['snorlax', 'slowpoke', 'slowbro', 'slowking', 'psyduck', 'abra', 'drowzee', 'hypno', 'lickitung', 'teddiursa', 'quagsire', 'wooper', 'slugma'],
  proud: ['gyarados', 'mewtwo', 'tauros', 'pidgeot', 'fearow', 'scyther', 'scizor', 'pinsir', 'heracross', 'nidoking', 'nidoqueen', 'articuno', 'zapdos', 'raikou', 'suicune', 'hooh', 'feraligatr', 'blastoise', 'aerodactyl', 'tyranitar', 'steelix', 'skarmory', 'ursaring'],
  sly: ['meowth', 'persian', 'ditto', 'mrmime', 'aipom', 'croconaw', 'raticate', 'sneasel', 'natu'],
  gentle: ['charmander', 'cyndaquil', 'cubone', 'marowak', 'chansey', 'blissey', 'dratini', 'dragonair', 'ninetales', 'mareep', 'flaaffy', 'ampharos', 'kangaskhan', 'miltank', 'stantler', 'togetic', 'butterfree', 'larvitar', 'phanpy', 'swinub'],
  wise: ['porygon', 'porygon2', 'porygonz', 'hoothoot', 'noctowl', 'lugia', 'omanyte', 'omastar', 'kabuto', 'kabutops', 'magneton', 'shuckle', 'smeargle'],
}
const VOICE_BY_KIND = Object.fromEntries(Object.entries(KIND_VOICES).flatMap(([voice, mons]) => mons.map((mon) => [mon, voice])))
export const voiceOf = (kind) => VOICE_BY_KIND[kind] ?? TYPE_VOICES[MON_TYPES[kind]?.[0]] ?? 'merry'

// The line a kind writes on a topic the nth time, the lines taking turns: its own and its voice's
// by turns where it has both. Null with none.
const inTurn = (lines, n) => (lines.length > 0 ? lines[n % lines.length] : null)
export function lineFor(kind, topic, n) {
  const own = OWN_WORDS[kind]?.[topic] ?? []
  const voice = VOICES[voiceOf(kind)][topic] ?? []
  if (own.length === 0 || voice.length === 0) return inTurn([...own, ...voice], n)
  return inTurn(n % 2 === 0 ? own : voice, Math.floor(n / 2))
}
