// Professor Oak's news of the Orange Islands, as his queue keeps it: Professor Ivy's call once you
// are Kanto's Champion, the journey sailing for her lab with the next day of work, and his word
// once the Orange League is won, the journey coming home. From 1.6.3 also what is particular to an
// island, told as you reach it, and the shells your mon finds.

import { bySurface } from '../surface.js'
import { t } from '../i18n.js'

export const ORANGE_NEWS = 'orange:sail'
export const ORANGE_HOME_NEWS = 'orange:home'

// Oak's word of Ivy's call, told as you set sail
export function orangeNewsOf(news) {
  if (news !== ORANGE_NEWS) return null
  const says = "Champion, Professor Ivy called from her lab on Valencia Island, south of Kanto in the Orange Islands: she has something she wants you to see. The islands' Orange Crew hold four trials and a League of their own. Your journey sails there with the next day of work!"
  return { cozy: false, show: null, says: t(says), story: true }
}

// What is particular to an island and what to do about it, told as you reach it, so nothing there is
// left to guess; the others' own word tells all there is
const ISLAND_NEWS = 'orange:island:'
const ISLAND_WORDS = {
  'Tangelo Island': 'Team Rocket is after a young Lapras off Tangelo Island. They step out in place of a wild Pokémon: beat them, and Lapras is safe.',
  'Mikan Island': "Mikan Island tests your aim before your strength: with each answer your best Water mon shoots at one of Cissy's five targets, and every hit wears her mons down before the battle.",
  'Mandarin Island North': "Someone has put the Pokémon of Mandarin Island North under a spell, and I'd wager it's Team Rocket. They step out in place of a wild Pokémon, so keep a strong mon on show, and beat them to break the spell.",
  'Sunburst Island': "The glassblowers of Sunburst Island tell of an Onix made of crystal. If something glitters among the rocks, battle it till it's worn out: a ball only bounces off its body.",
  'Pinkan Island': "The berries of Pinkan Island turn all who eat them pink, your Pokémon too, just for the day! Officer Jenny guards the island: battle its pink Pokémon all you like, but any ball you throw comes flying back. One worn out counts for the day's quests as a catch would. One in its own colors only strayed here, and that one you may catch.",
  'Grapefruit Islands': "A Snorlax is eating the Grapefruit Islands bare in its sleep, a fruit with each of your answers, six in all. Once the last one is gone it gets up, and then you can battle it and catch it. Should it get away, the islanders won't let you leave empty-handed. If the day is too short, a trip back finds everything as you left it.",
  'Navel Island': "Danny's trial on Navel Island starts on foot: each answer is a step up the peak, ten in all. At the top your best Ice mon (or Lapras, if you have none) freezes the geyser, its ice makes two sleds, and you race Danny down. Each stretch won wears his team down before the battle, and a happy mon sleds faster!",
  'Trovita Island': "Rudy battles out at sea, your mon on Lapras's back. Electric and Grass mons wear his team down faster there, Fire ones slower, so think about who you send out.",
  'Kumquat Island': 'Luana battles two against two, so pick a buddy before you take her on. The stronger the bond between your mon and that buddy, the sooner her mons fall.',
  'Shamouti Island': 'Three spheres are hidden on Shamouti Island: fire, ice, and lightning. Your mon finds one with each answer. Once all three are found, work a while after 18:00, when the islanders play their old song, and keep an eye on the sea. If the day is too short, a trip back finds everything as you left it.',
  'Pummelo Island': "Drake's Orange League on Pummelo Island is a long battle: the mon on show and your Party after it, six at most. When one can't go on, the next steps in, so fill your Party before you face him. Buddies only cheer, so put them back first.",
}
export const islandNews = (name) => (Object.hasOwn(ISLAND_WORDS, name) ? ISLAND_NEWS + name : null)
// Whether news is an island's word
export const isIslandNews = (news) => news.startsWith(ISLAND_NEWS)
export const SHELL_NEWS = 'orange:shells'
const shellWords = () =>
  bySurface(
    'Your mon picks up a shell on every island you reach! They hang on a necklace on the door in your room: twelve islands, twelve shells. A click on it tells where each one is from.',
    'Your mon picks up a shell on every island you reach! They hang on a necklace on the door in your room: twelve islands, twelve shells. /pokemon room tells where each one is from.',
  )
export function islandNewsOf(news) {
  const says = news === SHELL_NEWS ? shellWords() : news === islandNews(news.slice(ISLAND_NEWS.length)) ? ISLAND_WORDS[news.slice(ISLAND_NEWS.length)] : null
  return says ? { cozy: false, show: null, says: t(says) } : null
}

// Oak's word once the Orange League is won. The S.S. Aqua Ticket that comes with it is told as a key
// item and Johto by his own word of it, so only a Champion who held the ticket from before the
// islands, under ORANGE_HOME_NEWS and :kept, hears here that Johto waits.
export function orangeHomeNewsOf(news) {
  if (!news.startsWith(ORANGE_HOME_NEWS)) return null
  const says = news.endsWith(':kept')
    ? 'Orange League Champion! Tracey stays on at my lab as my assistant, sketching every Pokémon you bring. Your journey comes home to Pallet Town with the next day of work, and Johto waits, whenever you are ready: your S.S. Aqua Ticket takes you.'
    : 'Orange League Champion! Tracey stays on at my lab as my assistant, sketching every Pokémon you bring. Your journey comes home to Pallet Town with the next day of work.'
  return { cozy: false, show: null, says: t(says), story: true }
}
