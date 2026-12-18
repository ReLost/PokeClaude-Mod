import { S } from '../state.js'
import { buttonsClient, FRAME_GREY } from '../clients.js'
import { TABS_OPEN_KEY } from '../storekeys.js'

// A section under a title that folds it away, a ▸ or ▾ before the title saying which; what
// can't wait, as a button to press today, stands under the title folded or not; framed, the
// section stands in a frame of its own, its title and all, so it reads apart from the next, grey or
// in the frame color given
export function foldSection(elements, { key, title, open, always = [], gap = 0, framed = false, frame = FRAME_GREY }, children) {
  const { Box } = elements
  const fold = buttonsClient(elements, key, [{ key, label: (open ? '▾ ' : '▸ ') + title, plain: true, bold: true }])
  const inner = open ? [Box({ flexDirection: 'column', gap, ...(framed ? {} : { paddingLeft: 2 }), children })] : []
  return Box({ flexDirection: 'column', gap, ...(framed ? { borderStyle: 'round', borderColor: frame, paddingX: 1 } : {}), children: [fold, ...always, ...inner] })
}

// A long tab's section, folded till its title is pressed, as tabsOpen keeps it
export const tabFold = (elements, { name, title, always, framed, frame }, children) => foldSection(elements, { key: 'tab-fold-' + name, title, open: S.tabsOpen.includes(name), always, gap: 1, framed, frame }, children)
// A long tab's section open till its title is pressed, as tabsFolded keeps it
export const openTabFold = (elements, { name, title, always, framed }, children) => foldSection(elements, { key: 'tab-shut-' + name, title, open: !S.tabsFolded.includes(name), always, gap: 1, framed }, children)

// The sections as saved under key, unfolded under cardOpen or tabsOpen, folded under tabsFolded,
// kept in S under the same name, as the sync and a press read them; whether they changed
export async function readOpen($, key) {
  const saved = await $.store.get(key)
  const open = Array.isArray(saved) ? saved.filter((name) => typeof name === 'string') : []
  const changed = open.join() !== S[key].join()
  S[key] = open
  return changed
}

// A section's title pressed: read again first, as another session may have folded another
export async function toggleOpen($, key, name) {
  await readOpen($, key)
  S[key] = S[key].includes(name) ? S[key].filter((open) => open !== name) : [...S[key], name]
  await $.store.set(key, S[key])
}

// A section folded up, as read again first, so a press shuts one another session shut already
// rather than opening it
export async function foldUp($, key, name) {
  await readOpen($, key)
  if (S[key].includes(name)) await toggleOpen($, key, name)
}

// A section unfolded for a button that leads to it, as 📜 Notes does the Lab's notes
export async function unfold($, key, name) {
  await readOpen($, key)
  if (!S[key].includes(name)) await toggleOpen($, key, name)
}

// One fold open at a time in each tab: one opened shuts the others of its tab, as a tab with all
// of them open could draw past what a drawing may hold. A tab's folds are kept by the module that
// draws it, by name, each whether it's open, how it's shut, and, kept for every session, where it's
// saved, read again first as another session may have changed it, and written once if a fold of it
// shut; folds opened before this rule stay so till one of their tab opens. A fold not among them,
// as one within another's section, shuts none.
export async function openOnly($, folds, name) {
  if (!Object.hasOwn(folds, name)) return
  const others = Object.entries(folds).flatMap(([other, fold]) => (other === name ? [] : [fold]))
  const places = new Map(others.flatMap((fold) => (fold.saved ? [[fold.saved.storeKey, fold.saved]] : [])))
  for (const [storeKey, { key, of }] of places) S[key] = of(await $.store.get(storeKey))
  const shut = others.filter((fold) => fold.open())
  for (const fold of shut) fold.shut()
  for (const [storeKey, { key }] of places) if (shut.some((fold) => fold.saved?.storeKey === storeKey)) await $.store.set(storeKey, S[key])
}
// A fold of this session's opened, the others of its tab shut, or shut
export async function flipFold($, folds, name) {
  // A press of no fold that unfolds so, as a key no tab draws, changes nothing
  if (!folds[name]?.unfold) return
  if (folds[name].open()) return folds[name].shut()
  await openOnly($, folds, name)
  folds[name].unfold()
}
// A fold kept in S under key, for this session
export function flagFold(key) {
  return { open: () => Boolean(S[key]), shut: () => { S[key] = false }, unfold: () => { S[key] = true } }
}
// A fold kept in S under key, saved for every session under storeKey
export function savedFold(key, storeKey) {
  return { open: () => Boolean(S[key]), shut: () => { S[key] = false }, saved: { key, storeKey, of: (value) => value === true } }
}
// A list of names as saved, or the one in S under key as none is
const savedList = (key, value) => (Array.isArray(value) ? value.filter((name) => typeof name === 'string') : S[key])
// A fold of this session's, as S keeps a tab's under key, by name, as a register's is by its role
export function roleFold(key, role) {
  return { open: () => Boolean(S[key][role]), shut: () => { S[key] = { ...S[key], [role]: false } }, unfold: () => { S[key] = { ...S[key], [role]: true } } }
}
// A section open while listed in S and the store under key, as cardOpen and tabsOpen keep them
export function listedFold(key, name) {
  return { open: () => S[key].includes(name), shut: () => { S[key] = S[key].filter((open) => open !== name) }, saved: { key, storeKey: key, of: (value) => savedList(key, value) } }
}
// A section open till listed folded in S under key and the store under storeKey, as Settings'
// and the Ranch's are
export function unlistedFold(key, storeKey, name) {
  return { open: () => !S[key].includes(name), shut: () => { S[key] = [...S[key], name] }, saved: { key, storeKey, of: (value) => savedList(key, value) } }
}
// Sections of tabsOpen, by name
export function tabFolds(names) {
  return Object.fromEntries(names.map((name) => [name, listedFold(TABS_OPEN_KEY, name)]))
}
