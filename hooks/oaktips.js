// Professor Oak's tip of the day in his Lab: one of OAK_TIPS, the same all day in every session,
// on what the mod does and on Pokémon themselves; a tip of a feature, opens naming it, only once
// that feature is open.

import { hashBy } from './periods.js'
import { t } from './i18n.js'

export const OAK_TIPS = [
  { text: 'A fed, happy mon earns more XP. Keep its meters up!' },
  { text: 'A ripe berry from your garden fills twice as much at a feed.', opens: 'garden' },
  { text: "Today's place has wild mons of its own, and they come more often there. /pokemon map shows them." },
  { text: 'Water types beat Fire, Rock, and Ground types. Grass types beat Water, Rock, and Ground ones.' },
  { text: 'Electric moves do nothing to Ground types. Save your thunder for a Water or Flying type!' },
  { text: "Ghost moves don't touch Normal types, and Normal moves don't touch Ghosts." },
  { text: 'An Everstone keeps a mon from evolving, for one you like just as it is.', opens: 'bag' },
  { text: 'Kadabra, Machoke, Graveler, and Haunter evolve by trade. A Link Cable does the same.', opens: 'bag' },
  { text: 'Eevee becomes Vaporeon, Jolteon, or Flareon with a Water, Thunder, or Fire Stone, and through friendship Espeon by day or Umbreon by night.', opens: 'bag' },
  { text: 'Friendship grows with every pet and feed, and some mons evolve by it.' },
  { text: 'A Lucky Egg brings more XP for a while, and a Soothe Bell more friendship.', opens: 'bag' },
  { text: 'A Rare Candy raises a mon a whole level at once.', opens: 'bag' },
  { text: 'With quests on, finishing all three of the day brings a Rare Candy and an item.', opens: 'quests' },
  { text: 'Focus keeps wild mons, Bugs, and Team Rocket away for a while: /pokemon focus 30.' },
  { text: 'A command that fails may call a wild Bug, and each one that works wears it down.' },
  { text: 'Rain comes after a run of errors, and now and then it brings Zapdos!' },
  { text: 'Under a full moon, Clefairy and Jigglypuff come out more often.' },
  { text: 'Once Fast Travel opens, you can fly once a day to any place you have worked at.' },
  { text: "/pokemon photo, or the 📷 button, takes a photo of the scene as it is." },
  { text: 'Your Trainer Card saves as a page of its own: /pokemon card.' },
  { text: 'Your save backs itself up as a session starts, and /pokemon backup does it any time.' },
  { text: "Call me with /pokemon call oak, or the 📞 button, whenever you like. Once every six hours, mind you!" },
  { text: 'Your mom loves hearing from you. A call now and then makes her day.' },
  { text: 'Each research task counts as it happens, and 15 points make a kind researched.' },
  { text: 'A gold ⭐ means every tier of a kind is done, and its shinies come more often.' },
  { text: 'Pikachu evolves with a Thunder Stone, though many trainers like it just as it is.', opens: 'bag' },
  { text: "Psychic types fear only Bug moves. Even Ghost moves can't touch them!" },
  { text: "Caves and water hold kinds you won't find in the grass." },
  { text: 'Some kinds never come wild: trades and Eggs bring them.' },
  { text: 'The rarest mons show themselves only at special places, or to a trainer who has faced Team Rocket and entered the Hall of Fame.' },
  { text: 'Fishing finds mons the grass never shows.' },
  { text: 'Magikarp looks weak, but patience turns it into a mighty Gyarados.' },
  { text: 'Grass beats Water, Water beats Fire, and Fire beats Grass. Remember your first choice!' },
  { text: 'A gym opens once a mon of yours is strong enough. Bring a type with the edge.' },
  { text: 'Buddies walk beside your mon, and you can pet and feed them by name.', opens: 'buddies' },
  { text: 'Ditto can turn into any mon it sees. A curious one, that Ditto!' },
  { text: 'A Snorlax asleep in your way wakes to a Poké Flute, or to /compact.', opens: 'bag' },
  { text: 'They say Gengar hides in your shadow on dark nights. Spooky!' },
  { text: 'Rest matters, for trainers too. Take a break now and then!' },
  { text: 'Your mon walks about the scene while Claude is idle. /pokemon wander turns it off or on.' },
]

const SEED = 17
// The day's tip, by its day key, like "2026-11-30": its place among all of them, or the first
// open one after it, so a level opening a feature mid-day leaves the day's tip as it was unless
// that tip was waiting for it
export function tipOfDay(day, isOpen = () => true) {
  const start = hashBy(day, SEED) % OAK_TIPS.length
  const tip = [...OAK_TIPS.slice(start), ...OAK_TIPS.slice(0, start)].find((tip) => !tip.opens || isOpen(tip.opens))
  return t(tip.text)
}
