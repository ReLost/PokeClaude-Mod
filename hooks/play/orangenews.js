// Professor Oak's news of the Orange Islands, as his queue keeps it: Professor Ivy's call once you
// are Kanto's Champion, the journey sailing for her lab with the next day of work, and his word
// once the Orange League is won, the journey coming home.

import { t } from '../i18n.js'

export const ORANGE_NEWS = 'orange:sail'
export const ORANGE_HOME_NEWS = 'orange:home'

// Oak's word of Ivy's call, told as you set sail
export function orangeNewsOf(news) {
  if (news !== ORANGE_NEWS) return null
  const says = "Champion, Professor Ivy called from her lab on Valencia Island, south of Kanto in the Orange Islands: she has something she wants you to see. The islands' Orange Crew hold four trials and a League of their own. Your journey sails there with the next day of work!"
  return { cozy: false, show: null, says: t(says), story: true }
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
