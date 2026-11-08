// A Polish count's word: one, a few (2–4, but not 12–14), or many. Apart from i18n.js, so the
// dictionaries that use it import nothing that imports them.
export function plural(n, one, few, many) {
  if (n === 1) return one
  const tens = n % 100
  return n % 10 >= 2 && n % 10 <= 4 && (tens < 12 || tens > 14) ? few : many
}
