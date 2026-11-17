// The names the welcome knows, case and spaces round them aside: an Ash oversleeps the three
// starters and starts in Ash's look, a Misty or a Brock in their gym leader's, and Professor Oak
// greets a Red, as quiet as ever, and a Blue or a Gary, his grandson's name, his own way.

export const nameKey = (name) => String(name ?? '').trim().toLowerCase()

const ASH_NAMES = ['ash', 'ash ketchum']
export const overslept = (name) => ASH_NAMES.includes(nameKey(name))

// The built-in look (play/outfits.js) each name dresses you in
const DRESSED_BY_NAME = new Map([...ASH_NAMES.map((name) => [name, 'ash']), ['misty', 'misty'], ['brock', 'brock']])
export const DRESSED_IDS = [...new Set(DRESSED_BY_NAME.values())]
export const dressedAs = (name) => DRESSED_BY_NAME.get(nameKey(name)) ?? null

const RIVAL_NAMES = ['blue', 'gary', 'gary oak']
export const isRed = (name) => nameKey(name) === 'red'
export const isRival = (name) => RIVAL_NAMES.includes(nameKey(name))
