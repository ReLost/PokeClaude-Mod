import { S } from '../state.js'
import { buttonsClient, FRAME_GREY } from '../clients.js'

// A section under a title that folds it away, a ▸ or ▾ before the title saying which; what
// can't wait, as a button to press today, stands under the title folded or not; framed, the
// section stands in a frame of its own, its title and all, so it reads apart from the next
export function foldSection(elements, { key, title, open, always = [], gap = 0, framed = false }, children) {
  const { Box } = elements
  const fold = buttonsClient(elements, key, [{ key, label: (open ? '▾ ' : '▸ ') + title, plain: true, bold: true }])
  const inner = open ? [Box({ flexDirection: 'column', gap, ...(framed ? {} : { paddingLeft: 2 }), children })] : []
  return Box({ flexDirection: 'column', gap, ...(framed ? { borderStyle: 'round', borderColor: FRAME_GREY, paddingX: 1 } : {}), children: [fold, ...always, ...inner] })
}

// A long tab's section, folded till its title is pressed, as tabsOpen keeps it
export const tabFold = (elements, { name, title, always, framed }, children) => foldSection(elements, { key: 'tab-fold-' + name, title, open: S.tabsOpen.includes(name), always, gap: 1, framed }, children)

// The sections unfolded as saved under key, cardOpen or tabsOpen, kept in S under the same
// name, as the sync and a press read them; whether they changed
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

// A section unfolded for a button that leads to it, as 📜 Notes does the Lab's notes
export async function unfold($, key, name) {
  await readOpen($, key)
  if (!S[key].includes(name)) await toggleOpen($, key, name)
}
