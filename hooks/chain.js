// A shiny chain, as Let's Go's catch combo has it: wild mons of one species caught one after
// another, saved as { key, n }, the species' dex key and how many. Catching another species
// starts a new chain of one; one of the chain's own getting away ends it. From CHAIN_HOLD in a
// row its species comes more often where it lives, CHAIN_SHARE of the encounters, half from
// CHAIN_RICH on, and from
// CHAIN_STEPS' counts its shinies come two, three, then four times as often. From CHAIN_HOLD on,
// auto catch leaves the other species be, so a chain grows by itself.

export const CHAIN_HOLD = 2
// The extra shiny rolls from each count on, the most first
const CHAIN_STEPS = [
  [20, 3],
  [10, 2],
  [5, 1],
]
export const CHAIN_TOLD = CHAIN_STEPS.map(([from]) => from)
// The count from which a chain gives something, and so is shown on the Today strip
export const CHAIN_SHOWN = Math.min(...CHAIN_TOLD)
const CHAIN_SHARE = 1 / 4
const CHAIN_RICH = 5
const CHAIN_RICH_SHARE = 1 / 2

export const chainOf = (saved) => (typeof saved?.key === 'string' && Number.isInteger(saved.n) && saved.n > 0 ? { key: saved.key, n: saved.n } : null)
// A catch of the chain's own counts step, two with the research's perk for it
export const chainAfterCatch = (chain, key, step = 1) => (chain?.key === key ? { key, n: chain.n + step } : { key, n: 1 })
// The extra shiny rolls a wild mon of key gets from the chain
export const chainRolls = (chain, key) => (chain?.key === key ? (CHAIN_STEPS.find(([from]) => chain.n >= from)?.[1] ?? 0) : 0)
// The share of encounters the chain's species takes
export const chainShare = (chain) => (!chain || chain.n < CHAIN_HOLD ? 0 : chain.n >= CHAIN_RICH ? CHAIN_RICH_SHARE : CHAIN_SHARE)
// Whether auto catch leaves a wild mon of key be, to keep the chain going
export const chainHolds = (chain, key) => Boolean(chain) && chain.n >= CHAIN_HOLD && chain.key !== key
