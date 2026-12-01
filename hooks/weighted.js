// One of a list's entries, [value, weight], picked by random() at odds as their weights
export function weightedPick(entries, random) {
  let left = random() * entries.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [value, weight] of entries) {
    left -= weight
    if (left < 0) return value
  }
  return entries.at(-1)[0]
}
