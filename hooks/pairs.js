// Two mons as a pair, whichever comes first: the key a lead and its buddy's bond, and two Ranch
// friends', are kept under. A file of its own, so any module may read a pair's without the buddies'.
export const pairKey = (a, b) => [a, b].sort().join('+')
