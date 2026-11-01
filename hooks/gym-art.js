// The eight gym badges as pixel pictures, each in its own shape and colors, or as a grey
// silhouette for one not won yet

import { stamp } from './art.js'
import { stampsSvg } from './paint.js'

export const BADGE_SIZE = 9

// Rows of letters: o outline, L light, D dark, and the Rainbow Badge's bands R Y G B P
const OCTAGON = ['..ooooo..', '.oLLLLLo.', 'oLLLLLLDo', 'oLLLLLLDo', 'oLLLLLLDo', 'oLLLLLDDo', 'oLDDDDDDo', '.oDDDDDo.', '..ooooo..']
const DROP = ['....o....', '...oLo...', '..oLLLo..', '.oLLLLLo.', 'oLLLLLLDo', 'oLLLLLLDo', 'oLLLLLDDo', '.oDDDDDo.', '..ooooo..']
const STAR = ['....o....', '.o.oLo.o.', '..oLLLo..', '.oLLDLLo.', 'oLLDDDLLo', '.oLLDLLo.', '..oLLLo..', '.o.oLo.o.', '....o....']
const BANDS = ['....o....', '...oRo...', '..oRRRo..', '.oYYYYYo.', 'oGGGGGGGo', '.oBBBBBo.', '..oPPPo..', '...oPo...', '....o....']
const HEART = ['.........', '.oo...oo.', 'oLLo.oLLo', 'oLLLoLLLo', 'oLLLLLLDo', '.oLLLLDo.', '..oLLDo..', '...oDo...', '....o....']
const RINGS = ['.........', '.oo...oo.', 'oLLo.oLLo', 'oLDLoLDLo', 'oLDLoLDLo', 'oLLo.oLLo', '.oo...oo.', '.........', '.........']
const FLAME = ['....o....', '...oLo...', '..oLLo...', '..oLLLo..', '.oLLDLLo.', '.oLDDDLo.', 'oLLDDDLLo', '.oLLDLLo.', '..ooooo..']
const LEAF = ['....o....', '...oLo...', '..oLLLo..', '.oLLDLLo.', 'oLLDDDLLo', '.oLLDLLo.', '..oLLLo..', '...oLo...', '....o....']

const OUTLINE = 0x26262e
const BADGES = {
  brock: { rows: OCTAGON, colors: { L: 0xb4b4bc, D: 0x7a7a84 } },
  misty: { rows: DROP, colors: { L: 0x64b5f6, D: 0x1e88e5 } },
  surge: { rows: STAR, colors: { L: 0xffb74d, D: 0xef6c00 } },
  erika: { rows: BANDS, colors: { R: 0xe53935, Y: 0xfdd835, G: 0x43a047, B: 0x1e88e5, P: 0x8e24aa } },
  koga: { rows: HEART, colors: { L: 0xf48fb1, D: 0xd81b60 } },
  sabrina: { rows: RINGS, colors: { L: 0xffe082, D: 0xffb300 } },
  blaine: { rows: FLAME, colors: { L: 0xe53935, D: 0xfdd835 } },
  giovanni: { rows: LEAF, colors: { L: 0x81c784, D: 0x2e7d32 } },
}
const LOCKED = 0x6a6a74

// A gym's badge by its leader's key, in its colors, or grey while still to win; kept once made
const svgs = new Map()
export function badgeSvg(key, locked = false) {
  const id = key + ' ' + locked
  if (!svgs.has(id)) {
    const { rows, colors } = BADGES[key]
    const all = { o: OUTLINE, ...colors }
    const shown = locked ? Object.fromEntries(Object.keys(all).map((k) => [k, LOCKED])) : all
    svgs.set(id, stampsSvg([stamp(0, 0, rows, shown)], BADGE_SIZE, BADGE_SIZE))
  }
  return svgs.get(id)
}

// The leaders in pixels, as Professor Oak is drawn in the welcome, 12 by 17: h hair, s skin, k
// eyes, belt, and shoes, m mouth, and each leader's clothes in letters of their own
const LEADER_WIDTH = 12
const LEADER_HEIGHT = 17
const LEADERS = {
  brock: {
    rows: [
      '.h..h..h..h.', '.hhhhhhhhhh.', '..hssssssh..', '..skksskks..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..AAABBAAA..', '.AAAABBAAAA.', 'AAAAABBAAAAA', 'sAAAABBAAAAs', 'sBBBBkkBBBBs', '..CCCCCCCC..', '..CCC..CCC..',
      '..CC....CC..', '..CC....CC..', '..kk....kk..',
    ],
    colors: { h: 0x5a3a22, s: 0xc8905a, m: 0x8a4030, A: 0x4c8a3c, B: 0xe8823a, C: 0x6d4c41 },
  },
  misty: {
    rows: [
      '...hhhhh....', '..hhhhhhh.h.', '..hssssshhh.', '..skssssks..', '..ssssssss..', '...ssmsss...', '....ssss....',
      '...ARAARA...', '..sARAARAs..', '.ss.AAAA.ss.', '.s..AAAA..s.', '....CCCC....', '...CCCCCC...', '...ss..ss...',
      '...ss..ss...', '...ss..ss...', '...kk..kk...',
    ],
    colors: { h: 0xf08030, s: 0xf2c9a0, m: 0xb05040, A: 0xf5d742, R: 0xd03030, C: 0x3a6ed8 },
  },
  surge: {
    rows: [
      '..hhhhhhhh..', '..hhhhhhhh..', '..hssssssh..', '..skssssks..', '..ssssssss..', '..sssmmsss..', '...ssssss...',
      '.AAAAAAAAAA.', 'AAADAAAADAAA', 'AAAAAADAAAAA', 'sAADAAAAADAs', 'sAAAAkkAAAAs', '.CCCCCCCCCC.', '.CCCC..CCCC.',
      '.CCC....CCC.', '.CCC....CCC.', '.kkk....kkk.',
    ],
    colors: { h: 0xf2d24a, s: 0xe7b98e, m: 0x9a5040, A: 0x5f7a3a, D: 0x3f5226, C: 0xb59a6a },
  },
  erika: {
    rows: [
      '...hhhhhh...', '..RRRRRRRR..', '..hssssssh..', '.hskssssksh.', '.hssssssssh.', '.hhsssmsshh.', '....ssss....',
      '..AAABBAAA..', '.AAAABBAAAA.', 'AAAAABBAAAAA', 'sAAAAAAAAAAs', 'sYYYYYYYYYYs', '.AAAAAAAAAA.', '.AAAAAAAAAA.',
      '..AAAAAAAA..', '...AAAAAA...', '...kk..kk...',
    ],
    colors: { h: 0x1f1f2a, s: 0xf2c9a0, m: 0xc05060, R: 0xd03030, A: 0x4caf50, B: 0xe8f5e9, Y: 0xf2c94c },
  },
  koga: {
    rows: [
      '...hhhhhh...', '..GGGGGGGG..', '..hssssssh..', '..skssssks..', '..AAAAAAAA..', '...AAAAAA...', '....AAAA....',
      '..AAAAAAAA..', '.AAAAAAAAAA.', 'AAAAAAAAAAAA', 'sAAAAAAAAAAs', 'sAAAAkkAAAAs', '..AAAAAAAA..', '..AAA..AAA..',
      '..AA....AA..', '..GG....GG..', '..kk....kk..',
    ],
    colors: { h: 0x1a1a1a, s: 0xe0b48a, G: 0x9a9aa8, A: 0x6a3d8f },
  },
  sabrina: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '.hhsssssshh.', '.hskssssksh.', '.hssssssssh.', '.hhsssmsshh.', '.hh.ssss.hh.',
      '.hhAAAAAAhh.', '.hAAAAAAAAh.', '.hAAAAAAAAh.', 'sAAAAAAAAAAs', 'sAAAAkkAAAAs', '..CCCCCCCC..', '..CCC..CCC..',
      '..CC....CC..', '..CC....CC..', '..kk....kk..',
    ],
    colors: { h: 0x1c1c2e, s: 0xf2d0b0, m: 0xb04050, A: 0xc0392b, C: 0x2c2c3a },
  },
  blaine: {
    rows: [
      '............', '...ssssss...', '..ssssssss..', '..kkksskkk..', '..ssssssss..', '..sWWWWWWs..', '....ssss....',
      '..WWWRRWWW..', '.WWWWRRWWWW.', 'WWWWWRRWWWWW', 'sWWWWRRWWWWs', 'sWWWWkkWWWWs', '.WWWWBBWWWW.', '.WWWBBBBWWW.',
      '..WBB..BBW..', '...BB..BB...', '...kk..kk...',
    ],
    colors: { s: 0xe0b48a, W: 0xf4f4f4, R: 0x2a2a2a, B: 0x8a2a1a },
  },
  giovanni: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '..hhsssssh..', '..skssssks..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..AAAkkAAA..', '.AAAAkRAAAA.', 'AAAAAkRAAAAA', 'sAAAAkRAAAAs', 'sAAAAkkAAAAs', '.AAAAAAAAAA.', '.AAAA..AAAA.',
      '..AA....AA..', '..AA....AA..', '..kk....kk..',
    ],
    colors: { h: 0x1a1a1a, s: 0xe7b98e, m: 0x8a4030, A: 0xb8682a, R: 0xc0392b },
  },
  // The Elite Four and the Champion
  lorelei: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '.hhsssssshh.', '.hsggssggsh.', '.hssssssssh.', '.hhsssmsshh.', '.hh.ssss.hh.',
      '.hhAAAAAAhh.', '.hAAAAAAAAh.', '.sAAAAAAAAs.', '.sAAAAAAAAs.', '..AAAAAAAA..', '..BBBBBBBB..', '..BBBBBBBB..',
      '...ss..ss...', '...ss..ss...', '...kk..kk...',
    ],
    colors: { h: 0xa83a3a, s: 0xf2c9a0, g: 0x9ad0f0, A: 0x4a3a6a, B: 0x2a2a4a },
  },
  bruno: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..skksskks..', '..ssssssss..', '...ssmmss...', '....ssss....',
      '.ssssssssss.', 'ssssssssssss', 'ssssksskssss', 'kksssssssskk', '..YYYYYYYY..', '..CCCCCCCC..', '..CCC..CCC..',
      '..CC....CC..', '..CC....CC..', '..kk....kk..',
    ],
    colors: { h: 0x2a2a2a, s: 0xb87850, Y: 0xd8b040, C: 0x3a3a3a },
  },
  agatha: {
    rows: [
      '....hhhh....', '...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..skksskks..', '..ssssssss..', '...smmmms...',
      '..AAAAAAAA..', '.AAAAAAAAAA.', '.AAAAAAAAAsc', '.AAAAAAAAA.c', '.AAAAAAAAA.c', '.AAAAAAAAA.c', '..AAAAAAA..c',
      '...ss..ss..c', '...ss..ss..c', '...kk..kk..c',
    ],
    colors: { h: 0xc8c8d0, s: 0xe8c0a0, A: 0x6a3a8a, c: 0x7a5a3a },
  },
  lance: {
    rows: [
      '.h.hh.hh.h..', '.hhhhhhhhhh.', '..hssssssh..', '..skksskks..', '..ssssssss..', '...sssmss...', '....ssss....',
      'KKAAAAAAAAKK', 'KKAAAAAAAAKK', 'KRAAAAAAAARK', 'KRsAAAAAAsRK', 'KR.CCCCCC.RK', 'KR.CCCCCC.RK', 'KK.CC..CC.KK',
      'K..CC..CC..K', '...CC..CC...', '...kk..kk...',
    ],
    colors: { h: 0xd83a2a, s: 0xe7b98e, A: 0x3a4a8a, K: 0x1a1a24, R: 0xc02a2a, C: 0x2a3a6a },
  },
  blue: {
    rows: [
      '..h.hhhh.h..', '.hhhhhhhhhh.', '..hssssssh..', '..skksskks..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..AAAAAAAA..', '.AAAAYAAAAA.', 'sAAAAAAAAAAs', 'sAAAAAAAAAAs', '..CCCCCCCC..', '..CCCCCCCC..', '..CCC..CCC..',
      '..CC....CC..', '..CC....CC..', '..kk....kk..',
    ],
    colors: { h: 0x8a5a32, s: 0xe7b98e, A: 0x5a3a8a, Y: 0xd8d8e0, C: 0x3a3a48 },
  },
  // Team Rocket: a grunt in black with the red R, and Jessie and James
  grunt: {
    rows: [
      '...KKKKKK...', '..KKKKKKKK..', '..KssssssK..', '..skssssks..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..KKKKKKKK..', '.KKKRRRKKKK.', 'KKKKRKRKKKKK', 'sKKKRRKKKKKs', 'sKKKRKRKKKKs', '..WWWWWWWW..', '..KKK..KKK..',
      '..KK....KK..', '..KK....KK..', '..WW....WW..',
    ],
    colors: { K: 0x26262e, s: 0xe7b98e, R: 0xd03030, W: 0xe8e8ee },
  },
  jessie: {
    rows: [
      '.hhhhhhhh...', 'hhhhhhhhhh..', 'hhhssssshhh.', 'hhskssksshhh', '.hssssssshhh', '.hhsssmsshhh', '..h.ssss.hhh',
      '..WWRRRWW.hh', '.WWWRWRWWW.h', 'sWWWRRWWWWs.', 'sWWWRWRWWWs.', '..KKKKKKKK..', '..WWWWWWWW..', '...WW..WW...',
      '...KK..KK...', '...KK..KK...', '...kk..kk...',
    ],
    colors: { h: 0xc0306a, s: 0xf2c9a0, W: 0xf4f4f4, R: 0xd03030, K: 0x26262e },
  },
  james: {
    rows: [
      '..hhhhhhhh..', '.hhhhhhhhhh.', '..hssssssh..', '..skssssks..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..WWRRRWWW..', '.WWWRWRWWWW.', 'WWWWRRWWWWWW', 'sWWWRWRWWWWs', 'sWWWWKKWWWWs', '..WWWWWWWW..', '..WWW..WWW..',
      '..KK....KK..', '..KK....KK..', '..kk....kk..',
    ],
    colors: { h: 0x5a6ad0, s: 0xf2c9a0, W: 0xf4f4f4, R: 0xd03030, K: 0x26262e },
  },
}
export const LEADER_INKS = { k: 0x2a2a2a, m: 0xb05040 }

const greyed = (colors) => Object.fromEntries(Object.keys(colors).map((k) => [k, LOCKED]))
const leaderStamp = (key, locked, x = 0, y = 0) => {
  const colors = { ...LEADER_INKS, ...LEADERS[key].colors }
  return stamp(x, y, LEADERS[key].rows, locked ? greyed(colors) : colors)
}

export const LEADER_SIZE = [LEADER_WIDTH, LEADER_HEIGHT]

// A gym's leader, or one of the Elite Four or the Champion, by key, in colors, or grey while
// still a secret
export function leaderSvg(key, locked = false) {
  const id = 'leader ' + key + ' ' + locked
  if (!svgs.has(id)) svgs.set(id, stampsSvg([leaderStamp(key, locked)], LEADER_WIDTH, LEADER_HEIGHT))
  return svgs.get(id)
}

// A gym's leader with its badge at their feet, as the Gyms tab shows a gym: in colors once
// won, both grey till then
export const TILE_WIDTH = LEADER_WIDTH + 1 + BADGE_SIZE
export function gymTileSvg(key, won) {
  const id = 'tile ' + key + ' ' + won
  if (!svgs.has(id)) {
    const badge = BADGES[key]
    const inks = { o: OUTLINE, ...badge.colors }
    svgs.set(id, stampsSvg([leaderStamp(key, !won), stamp(LEADER_WIDTH + 1, LEADER_HEIGHT - BADGE_SIZE, badge.rows, won ? inks : greyed(inks))], TILE_WIDTH, LEADER_HEIGHT))
  }
  return svgs.get(id)
}
