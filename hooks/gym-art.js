// The eight gym badges as pixel pictures, each in its own shape and colors, or as a grey
// silhouette for one not won yet

import { scale2x, stamp } from './art.js'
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
  // The Battle Tower's own trainers, as challenges.js names them: a camper with her pack, a
  // scientist in his coat, a black belt, a sailor, a witch in her hat, and a bearded veteran
  camper: {
    rows: [
      '...CCCCC....', '..CCCCCCCCC.', '..hssssssh..', '..skksskks..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..AAAAAAAA..', '.ABAAAAAABA.', '.ABAAAAAABA.', 'sABAAAAAABAs', 's.AAAAAAAA.s', '..DDDDDDDD..', '..DDD..DDD..',
      '..ss....ss..', '..ss....ss..', '..kk....kk..',
    ],
    colors: { h: 0x8a5a30, s: 0xf2c9a0, C: 0x3f8f3f, A: 0xf0e0b0, B: 0x8a5a30, D: 0x6a7a3a },
  },
  scientist: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..sGkGGkGs..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..WWWBBWWW..', '.WWWWBBWWWW.', 'WWWWWBBWWWWW', 'sWWWWBBWWWWs', 'sWWWWWWWWWWs', '..WWWWWWWW..', '..PPP..PPP..',
      '..PP....PP..', '..PP....PP..', '..kk....kk..',
    ],
    colors: { h: 0xa8a8b0, s: 0xe7b98e, G: 0x404048, W: 0xf0f0f4, B: 0x3a6ed8, P: 0x50505a },
  },
  blackbelt: {
    rows: [
      '..hhhhhhhh..', '.RRRRRRRRRRR', '..hssssssh..', '..skksskks..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..WWWssWWW..', '.WWWWssWWWW.', 'WWWWWWWWWWWW', 'sWWWWWWWWWWs', 'skkkkkkkkkks', '..WWWWWWWW..', '..WWW..WWW..',
      '..WW....WW..', '..ss....ss..', '..ss....ss..',
    ],
    colors: { h: 0x2a2a2a, s: 0xd09a68, R: 0xd03030, W: 0xf4f4f0 },
  },
  sailor: {
    rows: [
      '...WWWWWW...', '..WWWWWWWW..', '..hssssssh..', '..skksskks..', '..ssssssss..', '...sssmss...', '...NNNNNN...',
      '..BBBBBBBB..', '.WWWWWWWWWW.', 'BBBBBBBBBBBB', 'sWWWWWWWWWWs', 'sBBBBkkBBBBs', '..NNNNNNNN..', '..NNN..NNN..',
      '..NN....NN..', '..NN....NN..', '..kk....kk..',
    ],
    colors: { h: 0x5a3a22, s: 0xc8905a, W: 0xf4f4f8, B: 0x3a6ed8, N: 0x24305a },
  },
  witch: {
    rows: [
      '.....PP.....', '....PPPP....', '.PPPPPPPPPP.', '..hssssssh..', '..hskssksh..', '..hsssmssh..', '..hhsssshh..',
      '..PPPPPPPP..', '.PPPPPPPPPP.', 'PPPPPPPPPPPP', 'sPPPPPPPPPPs', 'sPPPPGGPPPPs', '..PPPPPPPP..', '..PPPPPPPP..',
      '...PPPPPP...', '...PPPPPP...', '...kk..kk...',
    ],
    colors: { h: 0x2a1a3a, s: 0xf2d6c0, P: 0x6a3a9a, G: 0xe0b040 },
  },
  veteran: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..skksskks..', '..ssssssss..', '..hhhmmhhh..', '...hhhhhh...',
      '..CCCCCCCC..', '.CCCWWWWCCC.', 'CCCCWWWWCCCC', 'sCCCWWWWCCCs', 'sCCCCkkCCCCs', '..CCCCCCCC..', '..DDD..DDD..',
      '..DD....DD..', '..DD....DD..', '..kk....kk..',
    ],
    colors: { h: 0xb8b8c0, s: 0xd8a878, C: 0x7a5a3a, W: 0xe8e0d0, D: 0x3a3a44 },
  },
}
// The big row's pictures at twice the size: eyes ahead with a glint, brows or lashes, the
// mouth centered, the jaw in shadow, light in the hair, and the clothes shaded, none of which
// the small ones have room for. The first six are drawn wholly by hand. Their colors beside
// the small picture's: S skin in shadow, e an eye's white, H the hair's light, and the rest,
// the digits among them, the clothes' shades.
const BIG_SKIN = { S: 0xc99a70, e: 0xffffff }
const BIG_LEADERS = {
  brock: {
    rows: [
      '..hh....hh....hh....hh..', '..hhh..hHHh..hHHh..hhh..', '..hhHhhhhhhhhhhhhhhHhh..',
      '...hhhhhhhHHhhhhhhhhh...', '...hhhhsssssssssshhhh...', '....hssssssssssssssh....',
      '....sshhhhsssshhhhss....', '....sskkkksssskkkkss....', '....ssssssssssssssss....',
      '.....sssssssSssssss.....', '.....sssssmssssmsss.....', '.......ssssmmmmss.......',
      '.......SssssssssS.......', '........SssssssS........', '.....AAAAABBBBAAAAA.....',
      '...AAAAAAaBBBBaAAAAAA...', '...AAAAAAaBBBBaAAAAAA...', '.aAAAAAAAaBBBBaAAAAAAAa.',
      '.aAAAAAAAaBBBBaAAAAAAAa.', 'aAAAAAAAAaBBBBaAAAAAAAAa', 'sAAAAAAAAABBBBAAAAAAAAAs',
      'ssAAAAAAABBBBBBAAAAAAAss', 'ssBBBBBBBBBkkBBBBBBBBBss', '.sBBBBBBBBkkkkBBBBBBBBs.',
      '....CCCCCCCCCCCCCCCC....', '....CCCCCCCCCCCCCCCC....', '....CCCCCCC..CCCCCCC....',
      '....CCCCc......cCCCC....', '....CCCCc......cCCCC....', '....CCCc........cCCC....',
      '....CCCc........cCCC....', '....CCCc........cCCC....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { ...BIG_SKIN, S: 0xa87448, H: 0x7a5432, a: 0x356a2a, c: 0x553a32 },
  },
  misty: {
    rows: [
      '.......hhhhhhhh.........', '.....hhHHHhhhhhhh.......', '.....hHHhhhhhhhhh...Hh..',
      '....hHhhhhhhhhhhhh..hh..', '....hhhsssssssshhhHhhh..', '....hssssssssssshhhhh...',
      '....ssskksssssskksss....', '....ssseksssssseksss....', '....ssskksssssskksss....',
      '.....spsssssSssssps.....', '.....ssssssssssssss.....', '.......ssssmmssss.......',
      '.......SssssssssS.......', '........ssssssss........', '.......ARRAAAARRA.......',
      '......AARRAAAARRAA......', '.....sAARRAAAARRAAs.....', '...sssAARRAAAARRAAsss...',
      '...sss.AyAAAAAAAy.sss...', '..sss...yAAAAAAy...sss..', '..sss...yAAAAAAy...sss..',
      '..ss....yAAAAAAy....ss..', '........CCCCCCCC........', '.......CCCCCCCCCC.......',
      '.......cCCCCCCCCc.......', '......cCCCCCCCCCCc......', '......ssss....ssss......',
      '......sssS....Ssss......', '......sssS....Ssss......', '......sssS....Ssss......',
      '......ssss....ssss......', '......ssss....ssss......', '......kkkk....kkkk......',
      '.......kk......kk.......',
    ],
    colors: { ...BIG_SKIN, H: 0xffa860, p: 0xf0a0a0, y: 0xd8b830, c: 0x2a54b0 },
  },
  blue: {
    rows: [
      '....hh...hhhhhh...hh....', '...hhh..hHHhhhhh..hhh...', '..hhhhHHhhhhhhHHhhhhhh..',
      '..hhhHhhhhhhhhhhhHhhhh..', '...hhhhsssssssssshhhh...', '....hssshsssssshsssh....',
      '....sshhhsssssshhhss....', '....ssseksssssseksss....', '....ssskksssssskksss....',
      '.....sssssssSssssss.....', '.....sssssssssmssss.....', '.......ssssmmmsss.......',
      '.......SssssssssS.......', '........SssssssS........', '.....AAAYAAAAYAAAAA.....',
      '...AAAAAAYAAYAAAAAAAA...', '...AAAAAAAYYAAAAAAAAA...', '..aAAAAAAAYYAAAAAAAAAa..',
      '.saAAAAAAAAAAAAAAAAAAas.', 'ssaAAAAAAAAAAAAAAAAAAass', 'ssaAAAAAAAAAAAAAAAAAAass',
      '.saAAAAAAAAAAAAAAAAAAas.', '....kkkkkkkYYkkkkkkk....', '....CCCCCCCCCCCCCCCC....',
      '....CCCCCCCCCCCCCCCC....', '....CCCCCCCCCCCCCCCC....', '....CCCCCCC..CCCCCCC....',
      '....CCCCc......cCCCC....', '....CCCCc......cCCCC....', '....CCCc........cCCC....',
      '....CCCc........cCCC....', '....CCCc........cCCC....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { ...BIG_SKIN, H: 0xb07a48, a: 0x43296a, c: 0x2a2a36 },
  },
  jessie: {
    rows: [
      '...hhhhhhhhhhhhhh.......', '.hhhHHHhhhhhhhhhhhh.....', '.hhHHhhhhhhhhhhhhhh.....',
      'hhHhhhhhhhhhhhhhhhhhh...', 'hhhhhhhsssssssshhhhhH...', 'hhhhhsssssssssssshhhhhh.',
      'hhhhhsssssssssssshhhhHh.', '.hhhsssekssssekssshhhhhh', '.hhhssskksssskkssshhHHhh',
      '..hhhsssssSssssssshhhhhh', '..hhhssssssssssssshhhHhh', '...hhhssssRRsssssshhhhhh',
      '...hhhSssssssssSs.hHhhhh', '....hh..ssssssss...hhhhh', '....WWWWRRRRRRWWW..hHhhh',
      '...WWWWWRRRRRRWWWWW..hhh', '...WWWWWRRWWRRWWWWW..hhh', '..WWWWWWRRWWRRWWWWWW..hh',
      '.swWWWWWRRRRWWWWWWWws...', 'sswWWWWWRRRRWWWWWWWwss..', 'sswWWWWWRRWWRRWWWWWwss..',
      '.swWWWWWRRWWRRWWWWWws...', '....KKKKKKKKKKKKKKKK....', '....KKKKKKKKKKKKKKKK....',
      '....WWWWWWWWWWWWWWWW....', '.....WWWWWWWWWWWWWW.....', '.....WwWWWW..WWWWwW.....',
      '......WwWW....WWwW......', '......KwKK....KKwK......', '......KKKK....KKKK......',
      '......KKKK....KKKK......', '......KKKK....KKKK......', '......kkkk....kkkk......',
      '.......kk......kk.......',
    ],
    colors: { ...BIG_SKIN, H: 0xe0609a, w: 0xc8c8d4 },
  },
  james: {
    rows: [
      '.....hhhhhhhhhhhhhh.....', '...hhhHHHhhhhhhhhhhhh...', '..hhHHhhhhhhhhhHHhhhhh..',
      '..hhhhhhhhHHHhhhhhhhhh..', '...hhhhsssssssssshhhh...', '....hsssshhhsssssssh....',
      '....ssshhsssssshhsss....', '....ssseksssssseksss....', '....ssskksssssskksss....',
      '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmssss.......',
      '.......SssssssssS.......', '........ssssssss........', '.....WWWRRRRRRWWWWW.....',
      '...WWWWWRRRRRRWWWWWWW...', '...WWWWWRRWWRRWWWWWWW...', '.WWWWWWWRRWWRRWWWWWWWWW.',
      '.WWWWWWWRRRRWWWWWWWWWWW.', 'WwWWWWWWRRRRWWWWWWWWWWwW', 'sWwWWWWWRRWWRRWWWWWWWwWs',
      'sswWWWWWRRWWRRWWWWWWWwss', 'ssWWWWWWWWKKKKWWWWWWWWss', '.sWWWWWWWWKKKWWWWWWWWWs.',
      '...WwWWWWWWWWWWWWWWwW...', '....WWWWWWWWWWWWWWWW....', '....WWWWWWW..WWWWWWW....',
      '....WWWWW......WWWWW....', '....KKKK........KKKK....', '....KKKK........KKKK....',
      '....KKKK........KKKK....', '....KKKK........KKKK....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { ...BIG_SKIN, H: 0x8a9af0, w: 0xc8c8d4 },
  },
  giovanni: {
    rows: [
      '.......hhhhhhhhhh.......', '.....hhhHHhhhhhhhhh.....', '.....hhhhhhhhHHhhhh.....',
      '....hhhhhhhhhhhhhhhh....', '....hhhhhsssssssshhh....', '....hhhhsssssssssssh....',
      '....sskkksssssskkkss....', '....ssskksssssskksss....', '....ssssssssssssssss....',
      '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmmsss.......',
      '.......SssssssssS.......', '........SssssssS........', '.....AAAAAkkkkAAAAA.....',
      '...AAAAAAAkkkkAAAAAAA...', '...AAAAAAAkkkRAAAAAAA...', '.AAAAAAAAAkkRRAAAAAAAAA.',
      '.AaAAAAAAAkkRRAAAAAAAaA.', 'AAaAAAAAAAkkRRAAAAAAAaAA', 'sAaAAAAAAAkkRRAAAAAAAaAs',
      'ssaAAAAAAAkkkRAAAAAAAass', 'ssAAAAAAAAkkkkAAAAAAAAss', '.sAAAAAAAAAkkAAAAAAAAAs.',
      '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAA..AAAAAAAAA..',
      '...AAAAAa......aAAAAA...', '...AAAAAa......aAAAAA...', '....AAAA........AAAA....',
      '....AAAA........AAAA....', '....AAAA........AAAA....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { ...BIG_SKIN, H: 0x3a3a3a, a: 0x8a4a1a },
  },
  surge: {
    rows: [
      '.....hhhhhhhhhhhhhh.....', '....hhHHHhhhhhhhhhhh....', '....hhHhhhhhhhhhhhhh....',
      '....hhhhhhhhhhhhhhhh....', '....hhhsssssssssshhh....', '....hssssssssssssssh....',
      '....sshhhsssssshhhss....', '....ssseksssssseksss....', '....ssskksssssskksss....',
      '....ssssssssSsssssss....', '....ssssssssssssssss....', '.....ssssssmmmsssss.....',
      '.....SssssssssssssS.....', '......SssssssssssS......', '...0AAAAAAAAAAAAAAAA0...',
      '.0AAAAAAAAAAAAAAAAAAAA0.', '.0AAAADDAAAAAAAADDAAAA0.', '0AAAAADDAAAAAAAADDAAAAA0',
      '0AAAAAAAAAAADDAAAAAAAAA0', '0AAAAAAAAAAADDAAAAAAAAA0', 's0AAAADDAAAAAAAAAADDAA0s',
      'ss0AAADDAAAAAAAAAADDA0ss', 'ss0AAAAAAAAkkAAAAAAAA0ss', '.s0AAAAAAAkkkkAAAAAAA0s.',
      '..1CCCCCCCCCCCCCCCCCC1..', '..1CCCCCCCCCCCCCCCCCC1..', '..1CCCCCCC1..1CCCCCCC1..',
      '..1CCCCC1......1CCCCC1..', '..1CCCCC1......1CCCCC1..', '..1CCCC1........1CCCC1..',
      '..1CCCC1........1CCCC1..', '..1CCCC1........1CCCC1..', '..kkkkkk........kkkkkk..',
      '...kkkk..........kkkk...',
    ],
    colors: { 0: 0x4a5f2d, 1: 0x8d7853, S: 0xc29b77, e: 0xffffff, H: 0xf6e084 },
  },
  erika: {
    rows: [
      '.......hhhhhhhhhh.......', '......hhHHHhhhhhhh......', '.....RRRRRRRRRRRRRR.....',
      '....RRRRRRRRRRRRRRRR....', '....hhsssssssssssshh....', '...hhsssssssssssssshh...',
      '...hhsskksssssskksshh...', '..hhsssekssssssekssshh..', '..hhssskksssssskkssshh..',
      '..hhhsssssssSsssssshhh..', '..hhhsssssssssssssshhh..', '...hhhsssssmmssssshhh...',
      '.......SssssssssS.......', '........SssssssS........', '.....0AAAABBBBAAAA0.....',
      '...0AAAAAABBBBAAAAAA0...', '...0AAAAAABBBBAAAAAA0...', '.0AAAAAAAABBBBAAAAAAAA0.',
      '.0AAAAAAAABBBBAAAAAAAA0.', '0AAAAAAAAAABBAAAAAAAAAA0', 's0AAAAAAAAAAAAAAAAAAAA0s',
      'ss0AAAAAAAAAAAAAAAAAA0ss', 'ss1YYYYYYYYYYYYYYYYYY1ss', '.s1YYYYYYYYYYYYYYYYYY1s.',
      '..0AAAAAAAAAAAAAAAAAA0..', '..0AAAAAAAAAAAAAAAAAA0..', '..0AAAAAAAAAAAAAAAAAA0..',
      '...0AAAAAAAAAAAAAAAA0...', '...0AAAAAAAAAAAAAAAA0...', '.....0AAAAAAAAAAAA0.....',
      '.....0AAAAAAAAAAAA0.....', '......0AAAAAAAAAA0......', '......kkkk....kkkk......',
      '.......kk......kk.......',
    ],
    colors: { 0: 0x3b893e, 1: 0xbd9d3b, S: 0xcba986, e: 0xffffff, H: 0x505059 },
  },
  koga: {
    rows: [
      '.......hhhhhhhhhh.......', '......hhHHHhhhhhhh......', '.....GGGGGGGGGGGGGG.....',
      '....GGGGGGGGGGGGGGGG....', '....hhsssssssssssshh....', '....hssssssssssssssh....',
      '....sshhhsssssshhhss....', '....ssseksssssseksss....', '....AAAkkAAAAAAkkAAA....',
      '.....AAAAAAAAAAAAAA.....', '.....AAAAAAAAAAAAAA.....', '.......AAAAAAAAAA.......',
      '........AAAAAAAA........', '........AAAAAAAA........', '.....0AAAAAAAAAAAA0.....',
      '...0AAAAAAAAAAAAAAAA0...', '...0AAAAAAAAAAAAAAAA0...', '.0AAAAAAAAAAAAAAAAAAAA0.',
      '.0AAAAAAAAAAAAAAAAAAAA0.', '0AAAAAAAAAAAAAAAAAAAAAA0', 's0AAAAAAAAAAAAAAAAAAAA0s',
      'ss0AAAAAAAAAAAAAAAAAA0ss', 'ss0AAAAAAAkkkkAAAAAAA0ss', '.s0AAAAAAAkkkkAAAAAAA0s.',
      '...0AAAAAAAAAAAAAAAA0...', '....0AAAAAAAAAAAAAA0....', '....0AAAAA0..0AAAAA0....',
      '....0AAA0......0AAA0....', '....0AAA0......0AAA0....', '....0AA0........0AA0....',
      '....1GG1........1GG1....', '....1GG1........1GG1....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { 0: 0x533070, 1: 0x787883, S: 0xbc9774, e: 0xffffff, H: 0x4c4c4c },
  },
  sabrina: {
    rows: [
      '.......hhhhhhhhhh.......', '.....hhHHHhhhhhhhhh.....', '.....hhHhhhhhhhhhhh.....',
      '...hhhhhhhhhhhhhhhhhh...', '...hhhhsssssssssshhhh...', '..hhhsssssssssssssshhh..',
      '..hhhsskksssssskksshhh..', '..hhsssekssssssekssshh..', '..hhssskksssssskkssshh..',
      '..hhhsssssssSsssssshhh..', '..hhhsssssssssssssshhh..', '..hhhhsssssmmssssshhhh..',
      '..hhhh.SssssssssS.hhhh..', '..hhhh..SssssssS..hhhh..', '..hhhhAAAAAAAAAAAAhhhh..',
      '..hhhAAAAAAAAAAAAAAhhh..', '..hhhAAAAAAAAAAAAAAhhh..', '..hhAAAAAAAAAAAAAAAAhh..',
      '..hhAAAAAAAAAAAAAAAAhh..', '..hAAAAAAAAAAAAAAAAAAh..', '.s0AAAAAAAAAAAAAAAAAA0s.',
      'ss0AAAAAAAAAAAAAAAAAA0ss', 'ss0AAAAAAAAkkAAAAAAAA0ss', '.s0AAAAAAAkkkkAAAAAAA0s.',
      '....1CCCCCCCCCCCCCC1....', '....1CCCCCCCCCCCCCC1....', '....1CCCCC1..1CCCCC1....',
      '....1CCC1......1CCC1....', '....1CCC1......1CCC1....', '....1CC1........1CC1....',
      '....1CC1........1CC1....', '....1CC1........1CC1....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { 0: 0x962c22, 1: 0x22222d, S: 0xcbaf94, e: 0xffffff, H: 0x4e4e5c },
  },
  blaine: {
    rows: [
      '........................', '........................', '.......ssssssssss.......',
      '.....ssssssssssssss.....', '.....ssssssssssssss.....', '....ssssssssssssssss....',
      '....kkWkkksssskkWkkk....', '....kkkkkksssskkkkkk....', '....ssssssssssssssss....',
      '....ssssssssSsssssss....', '....sssWWWWWWWWWWsss....', '.....sWWWWWWWWWWWWs.....',
      '........SssssssS........', '........SssssssS........', '.....0WWWWRRRRWWWW0.....',
      '...0WWWWWWRRRRWWWWWW0...', '...0WWWWWWRRRRWWWWWW0...', '.0WWWWWWWWRRRRWWWWWWWW0.',
      '.0WWWWWWWWRRRRWWWWWWWW0.', '0WWWWWWWWWRRRRWWWWWWWWW0', 's0WWWWWWWWRRRRWWWWWWWW0s',
      'ss0WWWWWWWRRRRWWWWWWW0ss', 'ss0WWWWWWWkkkkWWWWWWW0ss', '.s0WWWWWWWkkkkWWWWWWW0s.',
      '..0WWWWWWWBBBBWWWWWWW0..', '..0WWWWWWBBBBBBWWWWWW0..', '..0WWWWWWBBBBBBWWWWWW0..',
      '...0WWWBBBBBBBBBBWWW0...', '...0WWWBBB1..1BBBWWW0...', '.....0BBB1....1BBB0.....',
      '......1BB1....1BB1......', '......1BB1....1BB1......', '......kkkk....kkkk......',
      '.......kk......kk.......',
    ],
    colors: { 0: 0xbebebe, 1: 0x6c2114, S: 0xbc9774, e: 0xffffff },
  },
  lorelei: {
    rows: [
      '.......hhhhhhhhhh.......', '.....hhHHHhhhhhhhhh.....', '.....hhHhhhhhhhhhhh.....',
      '...hhhhhhhhhhhhhhhhhh...', '...hhhhsssssssssshhhh...', '..hhhsssssssssssssshhh..',
      '..hhhsggggssssggggshhh..', '..hhssgkkgssssgkkgsshh..', '..hhsssssssssssssssshh..',
      '..hhhsssssssSsssssshhh..', '..hhhsssssssssssssshhh..', '..hhhhsssssmmssssshhhh..',
      '..hhhh.SssssssssS.hhhh..', '..hhhh..SssssssS..hhhh..', '..hhhhAAAAAAAAAAAAhhhh..',
      '..hhhAAAAAAAAAAAAAAhhh..', '..hhhAAAAAAAAAAAAAAhhh..', '..hhAAAAAAAAAAAAAAAAhh..',
      '..ss0AAAAAAAAAAAAAA0ss..', '..ss0AAAAAAAAAAAAAA0ss..', '..ss0AAAAAAAAAAAAAA0ss..',
      '...s0AAAAAAAAAAAAAA0s...', '....0AAAAAAAAAAAAAA0....', '....0AAAAAAAAAAAAAA0....',
      '....1BBBBBBBBBBBBBB1....', '....1BBBBBBBBBBBBBB1....', '....1BBBBBBBBBBBBBB1....',
      '.....1BBBBBBBBBBBB1.....', '......ssss....ssss......', '......ssss....ssss......',
      '......ssss....ssss......', '......ssss....ssss......', '......kkkk....kkkk......',
      '.......kk......kk.......',
    ],
    colors: { 0: 0x3a2d53, 1: 0x21213a, S: 0xcba986, e: 0xffffff, H: 0xc47979 },
  },
  bruno: {
    rows: [
      '.......hhhhhhhhhh.......', '.....hhHHHhhhhhhhhh.....', '.....hhHhhhhhhhhhhh.....',
      '....hhhhhhhhhhhhhhhh....', '....hhhsssssssssshhh....', '....hssssssssssssssh....',
      '....sshhhsssssshhhss....', '....ssseksssssseksss....', '....ssskksssssskksss....',
      '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmmsss.......',
      '........SssssssS........', '........SssssssS........', '...ssssssssssssssssss...',
      '.ssssssssssssssssssssss.', '.ssssssssssssssssssssss.', 'ssssssssssssssssssssssss',
      'sssssssskksssskkssssssss', 'sssssssskksssskkssssssss', 'kkksssssssssssssssssskkk',
      '.kkksssssssssssssssskkk.', '....0YYYYYYYYYYYYYY0....', '....0YYYYYYYYYYYYYY0....',
      '....1CCCCCCCCCCCCCC1....', '....1CCCCCCCCCCCCCC1....', '....1CCCCC1..1CCCCC1....',
      '....1CCC1......1CCC1....', '....1CCC1......1CCC1....', '....1CC1........1CC1....',
      '....1CC1........1CC1....', '....1CC1........1CC1....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { 0: 0xa88932, 1: 0x2d2d2d, S: 0x9b6543, e: 0xffffff, H: 0x595959 },
  },
  agatha: {
    rows: [
      '.........hhhhhh.........', '.......hhHHHhhhhh.......', '.......hhHhhhhhhh.......',
      '.....hhhhhhhhhhhhhh.....', '.....hhhhhhhhhhhhhh.....', '....hhhhhhhhhhhhhhhh....',
      '....hhhsssssssssshhh....', '....hssssssssssssssh....', '....ssshhsssssshhsss....',
      '....ssseksssssseksss....', '....ssskksssssskksss....', '.....sssssssSssssss.....',
      '.....ssssssssssssss.....', '......sssssmmmssss......', '.....0AAAAAAAAAAAA0.....',
      '...0AAAAAAAAAAAAAAAA0...', '...0AAAAAAAAAAAAAAAA0...', '..0AAAAAAAAAAAAAAAAAA0..',
      '..0AAAAAAAAAAAAAAAAA0sc.', '..0AAAAAAAAAAAAAAAA0sscc', '..0AAAAAAAAAAAAAAAA0..cc',
      '..0AAAAAAAAAAAAAAAA0..cc', '..0AAAAAAAAAAAAAAAA0..cc', '..0AAAAAAAAAAAAAAAA0..cc',
      '..0AAAAAAAAAAAAAAAA0..cc', '...0AAAAAAAAAAAAAA0...cc', '...0AAAAAAAAAAAAAA0...cc',
      '.....0AAAAAAAAAAA0....cc', '......ssss....ssss....cc', '......ssss....ssss....cc',
      '......ssss....ssss....cc', '......ssss....ssss....cc', '......kkkk....kkkk....cc',
      '.......kk......kk.....cc',
    ],
    colors: { 0: 0x532d6c, S: 0xc3a186, e: 0xffffff, H: 0xdadadf },
  },
  lance: {
    rows: [
      '..hh...hh....hh...hh....', '..hh..Hhhh..hhhh..hhh...', '..hhHhhhhhhhhhhhhhhhhh..',
      '...hhhhhhhhhhhhhhhhhhh..', '...hhhhsssssssssshhhh...', '....hssssssssssssssh....',
      '....sshhhsssssshhhss....', '....ssseksssssseksss....', '....ssskksssssskksss....',
      '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmssss.......',
      '.......SssssssssS.......', '........SssssssS........', '.KKKAAAAAAAAAAAAAAAAKKK.',
      'KKKKAAAAAAAAAAAAAAAAKKKK', 'KKKKAAAAAAAAAAAAAAAAKKKK', 'KKKKAAAAAAAAAAAAAAAAKKKK',
      'KKKRAAAAAAAAAAAAAAAARKKK', 'KKRRAAAAAAAAAAAAAAAARRKK', 'KKR0s1AAAAAAAAAAAA1s0RKK',
      'KKR0ss1AAAAAAAAAA1ss0RKK', 'KKR0..2CCCCCCCCCC2..0RKK', 'KKR0..2CCCCCCCCCC2..0RKK',
      'KKR0..2CCCCCCCCCC2..0RKK', 'KKK0..2CCCCCCCCCC2..0KKK', 'KKKK..2CCC2..2CCC2..KKKK',
      'KKK...2CC2....2CC2...KKK', 'KKK...2CC2....2CC2...KKK', 'KK....2CC2....2CC2....KK',
      '......2CC2....2CC2......', '......2CC2....2CC2......', '......kkkk....kkkk......',
      '.......kk......kk.......',
    ],
    colors: { 0: 0x962121, 1: 0x2d3a6c, 2: 0x212d53, S: 0xc29b77, e: 0xffffff, H: 0xe4796e },
  },
  grunt: {
    rows: [
      '.......KKKKKKKKKK.......', '.....KKHHHKKKKKKKKK.....', '.....KKHKKKKKKKKKKK.....',
      '....KKKKKKKKKKKKKKKK....', '....KKKssssssssssKKK....', '....KssssssssssssssK....',
      '....sssKKssssssKKsss....', '....ssseksssssseksss....', '....ssskksssssskksss....',
      '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmssss.......',
      '.......SssssssssS.......', '........SssssssS........', '.....0KKKKKKKKKKKK0.....',
      '...0KKKKKKKKKKKKKKKK0...', '...0KKKKKRRRRKKKKKKK0...', '.0KKKKKKRRRRRRKKKKKKKK0.',
      '.0KKKKKKRRKKRRKKKKKKKK0.', '0KKKKKKKRRKKRRKKKKKKKKK0', 's0KKKKKKRRRRKKKKKKKKKK0s',
      'ss0KKKKKRRRRKKKKKKKKK0ss', 'ss0KKKKKRRKKRRKKKKKKK0ss', '.s0KKKKKRRKKRRKKKKKKK0s.',
      '....1WWWWWWWWWWWWWW1....', '....1WWWWWWWWWWWWWW1....', '....0KKKK0....0KKKK0....',
      '....0KKK0......0KKK0....', '....0KKK0......0KKK0....', '....0KK0........0KK0....',
      '....0KK0........0KK0....', '....0KK0........0KK0....', '....1WW1........1WW1....',
      '.....11..........11.....',
    ],
    colors: { 0: 0x1e1e24, 1: 0xb5b5ba, S: 0xc29b77, e: 0xffffff, H: 0x56565c },
  },
}
export const LEADER_INKS = { k: 0x2a2a2a, m: 0xb05040 }

// Jessie and James's poses for their motto, as story.js's JJ_MOTTO names them: each their plain
// portrait until a pose of its own is drawn, under the same key in LEADERS (12 by 17) and, for
// the big row, BIG_LEADERS (24 by 34, else the small one scaled up)
const POSES = { 'jessie-up': 'jessie', 'james-rose': 'james', 'jessie-intro': 'jessie', 'james-intro': 'james' }
for (const [pose, who] of Object.entries(POSES)) {
  LEADERS[pose] ??= LEADERS[who]
  BIG_LEADERS[pose] ??= BIG_LEADERS[who]
}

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

// A trainer at twice the size, for their big row: drawn by hand for the ones met most, and
// the small picture by Scale2x for the rest
export function bigLeaderSvg(key) {
  const id = 'big ' + key
  if (!svgs.has(id)) {
    const rows = BIG_LEADERS[key]?.rows ?? scale2x(LEADERS[key].rows)
    const colors = { ...LEADER_INKS, ...LEADERS[key].colors, ...BIG_LEADERS[key]?.colors }
    svgs.set(id, stampsSvg([stamp(0, 0, rows, colors)], LEADER_WIDTH * 2, LEADER_HEIGHT * 2))
  }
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
