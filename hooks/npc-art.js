// The people of the errands in pixels, drawn as the gym leaders are, 12 by 17: h hair, s
// skin, k eyes, belt, and shoes, m mouth, G glasses' rims and w their lenses, and each
// one's clothes in letters of their own

import { scale2x, stamp } from './art.js'
import { LEADER_INKS, LEADER_SIZE } from './gym-art.js'
import { stampsSvg } from './svg.js'

const LAB_COAT = ['..WWWBBWWW..', '.WWWWRRWWWW.', 'WWWWWRRWWWWW', 'sWWWWBBWWWWs', 'sWWWWWWWWWWs', '..CCCCCCCC..', '..CCC..CCC..', '..CC....CC..', '..CC....CC..', '..kk....kk..']
const GLASSES = { G: 0x2a2a2a, w: 0xd0e8f0 }

const NPCS = {
  // Grandparents' Day's couple: grandma with her white bun, glasses, and purple cardigan over a
  // long skirt; grandpa with grey sides, a moustache, and a brown vest
  grandma: {
    rows: [
      '....hhhh....', '...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..sGwssGws..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..PPPPPPPP..', '.PPPPPPPPPP.', 'PPPPPPPPPPPP', 'sPPPPPPPPPPs', 'sPPPPPPPPPPs', '..QQQQQQQQ..', '..QQQQQQQQ..', '..QQQQQQQQ..', '...kk..kk...',
    ],
    colors: { ...GLASSES, h: 0xdcdce4, s: 0xf0c8a0, P: 0x9a5aa8, Q: 0x5a4a6a },
  },
  grandpa: {
    rows: [
      '............', '...ssssss...', '..hssssssh..', '..skssssks..', '..ssssssss..', '...hhhhhh...', '....ssss....',
      '..VVVVVVVV..', '.VVVWWWWVVV.', 'VVVVWWWWVVVV', 'sVVVWWWWVVVs', 'sVVVVVVVVVVs', '..CCCCCCCC..', '..CCC..CCC..', '..CC....CC..', '..CC....CC..', '..kk....kk..',
    ],
    colors: { h: 0xc8c8c8, s: 0xe7b98e, V: 0x7a5a3a, W: 0xf0f0f0, C: 0x4a4a52 },
  },
  // Professor Oak: h hair, s skin, k eyes and shoes, m mouth, w lab coat, r shirt, b trousers
  oak: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..skssssks..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..wwwrrwww..', '.wwwwrrwwww.', 'wwwwwrrwwwww', 'swwwwrrwwwws', 'swwwwkkwwwws', '.wwwwbbwwww.', '.wwwbbbbwww.',
      '..wbb..bbw..', '...bb..bb...', '...kk..kk...',
    ],
    colors: { h: 0x9e8e7e, s: 0xf2c9a0, k: 0x2a2a2a, m: 0xb05040, w: 0xf0f0f0, r: 0xc0392b, b: 0x6d4c41 },
  },
  ace: {
    rows: [
      '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhssssssh..', '..skssssks..', '..ssssssss..', '...sssmss...', '....ssss....', '..AAAWWAAA..',
      '.AAAAWWAAAA.', 'AAAAAWWAAAAA', 'sAAAAAAAAAAs', 'sAAAAkkAAAAs', '..BBBBBBBB..', '..BBB..BBB..', '..BB....BB..', '..BB....BB..',
      '..kk....kk..',
    ],
    colors: { h: 0x2a2a6a, s: 0xe7b98e, A: 0x303038, W: 0xd03030, B: 0x5a5a68 },
  },
  // Bill: brown hair, a blue shirt over a white one, khaki trousers
  bill: { rowsOf: 'ace', colors: { h: 0x7a4a2a, s: 0xf0c8a0, A: 0x3a68c0, W: 0xf0f0f0, B: 0xa08a5a } },
  // Tracey Sketchit, from 1.5.3: dark hair, an orange shirt over a cream one, green shorts
  tracey: { rowsOf: 'ace', colors: { h: 0x2c2c34, s: 0xe9bb90, A: 0xe89a58, W: 0xf4e6c8, B: 0x4a7a46 } },
  // Mr. Psychic: black hair, a purple robe over a pale lilac one, dark purple trousers
  psychic: { rowsOf: 'ace', colors: { h: 0x1a1a24, s: 0xe7b98e, A: 0x6a3aa0, W: 0xd8c0f0, B: 0x3a2a5a } },
  officer: {
    rows: [
      '..CCCCCCCC..', '.CCCCYYCCCC.', 'CCCCCCCCCCCC', '.hhssssssh..', 'hhskssssksh.', 'hhssssssssh.', 'hh.sssmss.h.', '....ssss....',
      '..AAAYYAAA..', '.AAAAAAAAAA.', 'AAAAAAAAAAAA', 'sAAAAAAAAAAs', '..AAAkkAAA..', '..AAA..AAA..', '..AA....AA..', '..AA....AA..',
      '..kk....kk..',
    ],
    colors: { C: 0x2a4a9a, Y: 0xf0c830, h: 0x3aa890, s: 0xf2c9a0, A: 0x3a5ab0 },
  },
  trader: {
    rows: [
      '...CCCCCC...', '..CCCCCCCC..', '..CCCCCCCCCC', '..hssssssh..', '..skssssks..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..AAAAAAAA..', '.AAAAAAAAAA.', 'AAAAAAAAAAAA', 'sAAAAAAAAAAs', '..BBBBBBBB..', '..BBB..BBB..', '..BB....BB..', '..ss....ss..',
      '..kk....kk..',
    ],
    colors: { C: 0xd04040, h: 0x5a3a1a, s: 0xf2c9a0, A: 0x4caf50, B: 0x3a4a8a },
  },
  nerd: {
    rows: [
      '..hhhhhhhh..', '.hhhhhhhhhh.', '..hssssssh..', '..GwGssGwG..', '..ssssssss..', '...sssmss...', '....ssss....',
      '..AAAAAAAA..', '.AAAAAAAAAA.', 'AAAAAAAAAAAA', 'sAAAAAAAAAAs', 'sAAAAkkAAAAs', '..CCCCCCCC..', '..CCC..CCC..',
      '..CC....CC..', '..CC....CC..', '..kk....kk..',
    ],
    colors: { ...GLASSES, h: 0x3a2a1a, s: 0xe7b98e, A: 0x5a8ac0, C: 0x8a7a50 },
  },
  museum: {
    rows: ['............', '...ssssss...', '..hssssssh..', '..sGwssGws..', '..ssssssss..', '...sssmss...', '....ssss....', ...LAB_COAT],
    colors: { ...GLASSES, h: 0xb0b0b0, s: 0xe7b98e, W: 0xf4f4f4, B: 0x5a8ac0, R: 0xc03030, C: 0x4a4a52 },
  },
  lab: {
    rows: ['...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..sGwssGws..', '..ssssssss..', '...sssmss...', '....ssss....', ...LAB_COAT],
    colors: { ...GLASSES, h: 0x6a4a2a, s: 0xf2c9a0, W: 0xf4f4f4, B: 0x4caf50, R: 0x2a5a2a, C: 0x3a3a48 },
  },
  // Professor Elm of New Bark Town: brown hair standing up untidy, round glasses, and his lab coat
  // over a teal shirt
  elm: {
    rows: ['..h.hh.h....', '..hhhhhhhh..', '.hhssssssh..', '..sGwssGws..', '..ssssssss..', '...sssmss...', '....ssss....', ...LAB_COAT],
    colors: { ...GLASSES, h: 0x7a4e2a, s: 0xf2c9a0, W: 0xf4f4f4, B: 0x3a9a8a, R: 0x2a6a60, C: 0x6a6450 },
  },
  girl: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '.hhsssssshh.', '.hskssssksh.', '.hssssssssh.', '.hhsssmsshh.', '.hh.ssss.hh.',
      '..AAABBAAA..', '.sAAAAAAAAs.', '.s.AAAAAA.s.', '...AAAAAA...', '..AAAAAAAA..', '.AAAAAAAAAA.', '.AAAAAAAAAA.',
      '...ss..ss...', '...ss..ss...', '...kk..kk...',
    ],
    colors: { h: 0xc8783a, s: 0xf2c9a0, A: 0xe880a8, B: 0xffffff },
  },
  // Mom: h brown hair, P her pink blouse, W her apron, Q her lavender skirt
  mom: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '.hhsssssshh.', '.hskssssksh.', '.hssssssssh.', '.hhsssmsshh.', '.hh.ssss.hh.',
      '..PPPWWPPP..', '.sPPPWWPPPs.', '.sPPWWWWPPs.', '.s.PWWWWP.s.', '...PWWWWP...', '..QQWWWWQQ..', '.QQQWWWWQQQ.', '.QQQQQQQQQQ.',
      '...ss..ss...', '...kk..kk...',
    ],
    colors: { h: 0x7a4a2a, s: 0xf2c9a0, P: 0xe890b0, W: 0xf8f8f0, Q: 0x9a7ac8 },
  },
  // Daisy, Blue's sister: long auburn hair down her back, a light blue dress with a white collar
  daisy: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhsksskshh.', '.hssssssssh.', '.hhsssmsshh.', '.hhhsssshhh.',
      '.hhWAAAAWhh.', '.hAAAAAAAAh.', '.shAAAAAAhs.', '.s.AAAAAA.s.', '...AAAAAA...', '..AAAAAAAA..', '.AAAAAAAAAA.',
      '...ss..ss...', '...ss..ss...', '...kk..kk...',
    ],
    colors: { h: 0x9a5a30, s: 0xf2c9a0, A: 0x7ab8d8, W: 0xffffff },
  },
  // Nurse Joy: her white cap with its red cross, pink hair in its loops, a pink dress, a white apron
  joy: {
    rows: [
      '...WWWWWW...', '...WWRRWW...', '..PPPPPPPP..', '.PPskssksPP.', '.PssssssssP.', '.PPsssmssPP.', 'PPP.ssss.PPP',
      'PP.AAWWAA.PP', 'P.sAAWWAAs.P', '..sAWWWWAs..', '...AWWWWA...', '..AAWWWWAA..', '.AAAWWWWAAA.', '.AAAAAAAAAA.',
      '...ss..ss...', '...ss..ss...', '...kk..kk...',
    ],
    colors: { W: 0xffffff, R: 0xd03030, P: 0xf08ab0, s: 0xf2c9a0, A: 0xf4b8c8 },
  },
  karate: {
    rows: [
      '...hhhhhh...', '..RRRRRRRR..', '..hssssssh..', '..skksskks..', '..ssssssss..', '...ssmmss...', '....ssss....',
      '..WWWssWWW..', '.WWWWssWWWW.', 'WWWWWssWWWWW', 'sWWWWWWWWWWs', 'skkkkkkkkkks', '..WWWWWWWW..', '..WWW..WWW..',
      '..WW....WW..', '..WW....WW..', '..ss....ss..',
    ],
    colors: { h: 0x1a1a1a, R: 0xd03030, s: 0xd8a070, W: 0xf4f4f4 },
  },
  salesman: {
    rows: [
      '..HHHHHHHH..', '.HHHHHHHHHH.', '..hssssssh..', '..skssssks..', '..ssssssss..', '..sMMMMMMs..', '....ssss....',
      '..AAAWWAAA..', '.AAAAWRAAAA.', 'AAAAAWRAAAAA', 'sAAAAWWAAAAs', 'sAAAAAAAAAAs', '..AAAAAAAA..', '..AAA..AAA..',
      '..AA....AA..', '..AA....AA..', '..kk....kk..',
    ],
    colors: { H: 0x6a3a2a, h: 0x3a2a1a, s: 0xe7b98e, M: 0x3a2a1a, A: 0x7a4a9a, W: 0xf4f4f4, R: 0xd03030 },
  },
}

// The people drawn in another's shape, in their own colors
for (const npc of Object.values(NPCS)) if (npc.rowsOf) npc.rows = NPCS[npc.rowsOf].rows

export const NPC_SIZE = LEADER_SIZE

// One of the errands' people, by key, as SVG, kept once made
const svgs = new Map()
// The people at twice the size for their row under the scene, each drawn as the trainers'
// big pictures are: eyes ahead with a glint, a nose, the mouth centered, the jaw in shadow,
// a streak of light in the hair, and the clothes shaded at their edges. Their colors beside
// the small picture's: S skin in shadow, e an eye's white, H or J the hair's light, and the
// digits the clothes' shades.
const BIG_NPCS = {
  // Professor Oak: his grey hair swept back and full at the sides, its brows, his lab coat open
  // on a red shirt, its lapels in the coat's shade, and brown trousers
  oak: {
    rows: [
      '.......hhhhhhhhhh.......', '.....hhHHHhhhhhhhhh.....', '....hhhHhhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhhhhhh...', '...hhhhsssssssssshhhh...', '...hhsssssssssssssshh...',
      '...hsshhhsssssshhhssh...', '....ssseksssssseksss....', '....ssskksssssskksss....',
      '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmssss.......',
      '.......SssssssssS.......', '........SssssssS........', '.....0wwwwrrrrwwww0.....',
      '...0wwwwwwrrrrwwwwww0...', '...0wwwww0rrrr0wwwww0...', '.0wwwwwww0rrrr0wwwwwww0.',
      '.0wwwwwwww0rr0wwwwwwww0.', '0wwwwwwwwww00wwwwwwwwww0', 's0wwwwwwwwwwwwwwwwwwww0s',
      'ss0wwwwwwwwwwwwwwwwww0ss', 'ss0wwwwwwwwwwwwwwwwww0ss', '.s0wwwwwwwwwwwwwwwwww0s.',
      '....1bbbbbbbbbbbbbb1....', '....1bbbbbbbbbbbbbb1....', '....1bbbbb1..1bbbbb1....',
      '....1bbb1......1bbb1....', '....1bbb1......1bbb1....', '....1bb1........1bb1....',
      '....1bb1........1bb1....', '....1bb1........1bb1....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { h: 0xb0aca4, H: 0xdedad2, 0: 0xbebebe, 1: 0x4e342e, S: 0xc29b77, e: 0xffffff },
  },
  nerd: {
    rows: [
      '.....hhhhhhhhhhhhhh.....', '...hhHHHhhhhhhhhhhhhh...', '..hhhHhhhhhhhhhhhhhhhh..',
      '..hhhhhhhhhhhhhhhhhhhh..', '...hhhhsssssssssshhhh...', '....hhsssssssssssshh....',
      '....GGwwGGssssGGwwGG....', '....GGkkGGssssGGkkGG....', '....ssssssssssssssss....',
      '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmssss.......',
      '.......SssssssssS.......', '........SssssssS........', '.....0AAAAAAAAAAAA0.....',
      '...0AAAAAAAAAAAAAAAA0...', '...0AAAAAAAAAAAAAAAA0...', '.0AAAAAAAAAAAAAAAAAAAA0.',
      '.0AAAAAAAAAAAAAAAAAAAA0.', '0AAAAAAAAAAAAAAAAAAAAAA0', 's0AAAAAAAAAAAAAAAAAAAA0s',
      'ss0AAAAAAAAAAAAAAAAAA0ss', 'ss0AAAAAAAAkkAAAAAAAA0ss', '.s0AAAAAAAkkkkAAAAAAA0s.',
      '....1CCCCCCCCCCCCCC1....', '....1CCCCCCCCCCCCCC1....', '....1CCCCC1..1CCCCC1....',
      '....1CCC1......1CCC1....', '....1CCC1......1CCC1....', '....1CC1........1CC1....',
      '....1CC1........1CC1....', '....1CC1........1CC1....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { 0: 0x466c96, 1: 0x6c5f3e, S: 0xc29b77, e: 0xffffff, H: 0x65594c },
  },
  museum: {
    rows: [
      '........................', '........................', '.......ssssssssss.......',
      '......ssssssssssss......', '.....hssssssssssssh.....', '....hssssssssssssssh....',
      '....ssGGwwssssGGwwss....', '....ssGGkkssssGGkkss....', '....ssssssssssssssss....',
      '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmssss.......',
      '.......SssssssssS.......', '........SssssssS........', '.....0WWWWBBBBWWWW0.....',
      '...0WWWWWWBBBBWWWWWW0...', '...0WWWWWWRRRRWWWWWW0...', '.0WWWWWWWWRRRRWWWWWWWW0.',
      '.0WWWWWWWWRRRRWWWWWWWW0.', '0WWWWWWWWWRRRRWWWWWWWWW0', 's0WWWWWWWWBBBBWWWWWWWW0s',
      'ss0WWWWWWWWBBWWWWWWWW0ss', 'ss0WWWWWWWWWWWWWWWWWW0ss', '.s0WWWWWWWWWWWWWWWWWW0s.',
      '....1CCCCCCCCCCCCCC1....', '....1CCCCCCCCCCCCCC1....', '....1CCCCC1..1CCCCC1....',
      '....1CCC1......1CCC1....', '....1CCC1......1CCC1....', '....1CC1........1CC1....',
      '....1CC1........1CC1....', '....1CC1........1CC1....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { 0: 0xbebebe, 1: 0x3a3a40, S: 0xc29b77, e: 0xffffff, H: 0xc9c9c9 },
  },
  lab: {
    rows: [
      '.......hhhhhhhhhh.......', '.....hhHHHhhhhhhhhh.....', '.....hhHhhhhhhhhhhh.....',
      '....hhhhhhhhhhhhhhhh....', '....hhhsssssssssshhh....', '....hssssssssssssssh....',
      '....ssGGwwssssGGwwss....', '....ssGGkkssssGGkkss....', '....ssssssssssssssss....',
      '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmssss.......',
      '.......SssssssssS.......', '........SssssssS........', '.....0WWWWBBBBWWWW0.....',
      '...0WWWWWWBBBBWWWWWW0...', '...0WWWWWWRRRRWWWWWW0...', '.0WWWWWWWWRRRRWWWWWWWW0.',
      '.0WWWWWWWWRRRRWWWWWWWW0.', '0WWWWWWWWWRRRRWWWWWWWWW0', 's0WWWWWWWWBBBBWWWWWWWW0s',
      'ss0WWWWWWWWBBWWWWWWWW0ss', 'ss0WWWWWWWWWWWWWWWWWW0ss', '.s0WWWWWWWWWWWWWWWWWW0s.',
      '....1CCCCCCCCCCCCCC1....', '....1CCCCCCCCCCCCCC1....', '....1CCCCC1..1CCCCC1....',
      '....1CCC1......1CCC1....', '....1CCC1......1CCC1....', '....1CC1........1CC1....',
      '....1CC1........1CC1....', '....1CC1........1CC1....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { 0: 0xbebebe, 1: 0x2d2d38, S: 0xcba986, e: 0xffffff, H: 0x9a846e },
  },
  girl: {
    rows: [
      '.......hhhhhhhhhh.......', '.....hhHHHhhhhhhhhh.....', '.....hhHhhhhhhhhhhh.....',
      '...hhhhhhhhhhhhhhhhhh...', '...hhhhsssssssssshhhh...', '..hhhsssssssssssssshhh..',
      '..hhhsskksssssskksshhh..', '..hhsssekssssssekssshh..', '..hhssskksssssskkssshh..',
      '..hhhsssssssSsssssshhh..', '..hhhsssssssssssssshhh..', '..hhhhsssssmmssssshhhh..',
      '..hhhh.SssssssssS.hhhh..', '...hhh..SssssssS..hhh...', '....0AAAAABBBBAAAAA0....',
      '....0AAAAAABBAAAAAA0....', '...s0AAAAAAAAAAAAAA0s...', '..ss0AAAAAAAAAAAAAA0ss..',
      '..ss.0AAAAAAAAAAAA0.ss..', '..ss..0AAAAAAAAAA0..ss..', '......0AAAAAAAAAA0......',
      '.....0AAAAAAAAAAAA0.....', '.....0AAAAAAAAAAAA0.....', '...0AAAAAAAAAAAAAAAA0...',
      '...0AAAAAAAAAAAAAAAA0...', '..0AAAAAAAAAAAAAAAAAA0..', '..0AAAAAAAAAAAAAAAAAA0..',
      '...0AAAAAAAAAAAAAAAA0...', '......ssss....ssss......', '......ssss....ssss......',
      '......ssss....ssss......', '......ssss....ssss......', '......kkkk....kkkk......',
      '.......kk......kk.......',
    ],
    colors: { 0: 0xb56483, S: 0xcba986, e: 0xffffff, H: 0xdaa379 },
  },
  // Mom: brown hair to her shoulders, a pink blouse, a white apron, and a lavender skirt
  mom: {
    rows: [
      '.......hhhhhhhhhh.......', '.....hhHHHhhhhhhhhh.....', '.....hhHhhhhhhhhhhh.....',
      '...hhhhhhhhhhhhhhhhhh...', '...hhhhsssssssssshhhh...', '..hhhsssssssssssssshhh..',
      '..hhhsskksssssskksshhh..', '..hhsssekssssssekssshh..', '..hhssskksssssskkssshh..',
      '..hhhsssssssSsssssshhh..', '..hhhsssssssssssssshhh..', '..hhhhsssssmmssssshhhh..',
      '..hhhh.SssssssssS.hhhh..', '...hhh..SssssssS..hhh...', '....0PPPPPWWWWPPPPP0....',
      '....0PPPPPWWWWPPPPP0....', '...s0PPPPPWWWWPPPPP0s...', '..ss0PPPPPWWWWPPPPP0ss..',
      '..ss.0PPPWWWWWWPPP0.ss..', '..ss..0PPWWWWWWPP0..ss..', '......0PPWWWWWWPP0......',
      '.....0QQQWWWWWWQQQ0.....', '.....0QQQWWWWWWQQQ0.....', '...0QQQQQWWWWWWQQQQQ0...',
      '...0QQQQQWWWWWWQQQQQ0...', '..0QQQQQQWWWWWWQQQQQQ0..', '..0QQQQQQWWWWWWQQQQQQ0..',
      '...0QQQQQWWWWWWQQQQQ0...', '......ssss....ssss......', '......ssss....ssss......',
      '......ssss....ssss......', '......ssss....ssss......', '......kkkk....kkkk......',
      '.......kk......kk.......',
    ],
    colors: { 0: 0x9a5a7a, S: 0xcba986, e: 0xffffff, H: 0xa06a40 },
  },
  // Daisy: her long hair falling past her shoulders, a light blue dress, its white collar
  daisy: {
    rows: [
      '.......hhhhhhhhhh.......', '.....hhHHHhhhhhhhhh.....', '.....hhHhhhhhhhhhhh.....',
      '...hhhhhhhhhhhhhhhhhh...', '...hhhhhhhhhhhhhhhhhh...', '..hhhhsssssssssssshhhh..',
      '..hhhsskksssssskksshhh..', '..hhsssekssssssekssshh..', '..hhssskksssssskkssshh..',
      '..hhhsssssssSsssssshhh..', '..hhhsssssssssssssshhh..', '..hhhhsssssmmssssshhhh..',
      '..hhhh.SssssssssS.hhhh..', '..hhhh..SssssssS..hhhh..', '..hhh0AAAWWWWWWAAA0hhh..',
      '..hhh0AAAAWWWWAAAA0hhh..', '..hhs0AAAAAAAAAAAA0shh..', '..hss0AAAAAAAAAAAA0ssh..',
      '..ss.0AAAAAAAAAAAA0.ss..', '..ss..0AAAAAAAAAA0..ss..', '......0AAAAAAAAAA0......',
      '.....0AAAAAAAAAAAA0.....', '.....0AAAAAAAAAAAA0.....', '...0AAAAAAAAAAAAAAAA0...',
      '...0AAAAAAAAAAAAAAAA0...', '..0AAAAAAAAAAAAAAAAAA0..', '..0AAAAAAAAAAAAAAAAAA0..',
      '...0AAAAAAAAAAAAAAAA0...', '......ssss....ssss......', '......ssss....ssss......',
      '......ssss....ssss......', '......ssss....ssss......', '......kkkk....kkkk......',
      '.......kk......kk.......',
    ],
    colors: { 0: 0x4a88a8, S: 0xcba986, e: 0xffffff, H: 0xb87a48 },
  },
  karate: {
    rows: [
      '.......hhhhhhhhhh.......', '......hhHHHhhhhhhh......', '.....RRRRRRRRRRRRRR.....',
      '....RRRRRRRRRRRRRRRR....', '....hhsssssssssssshh....', '....hssssssssssssssh....',
      '....sshhhsssssshhhss....', '....ssseksssssseksss....', '....ssskksssssskksss....',
      '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmssss.......',
      '.......SssssssssS.......', '........SssssssS........', '.....0WW0ssssss0WW0.....',
      '...0WWWWW0ssss0WWWWW0...', '...0WWWWW0ssss0WWWWW0...', '.0WWWWWWW0ssss0WWWWWWW0.',
      '.0WWWWWWW0ssss0WWWWWWW0.', '0WWWWWWWWW0ss0WWWWWWWWW0', 's0WWWWWWWWWWWWWWWWWWWW0s',
      'ss0WWWWWWWWWWWWWWWWWW0ss', 'sskkkkkkkkkkkkkkkkkkkkss', '.skkkkkkkkkkkkkkkkkkkks.',
      '....0WWWWWWWWWWWWWW0....', '....0WWWWWWWWWWWWWW0....', '....0WWWWW0..0WWWWW0....',
      '....0WWW0......0WWW0....', '....0WWW0......0WWW0....', '....0WW0........0WW0....',
      '....0WW0........0WW0....', '....0WW0........0WW0....', '....ssss........ssss....',
      '.....ss..........ss.....',
    ],
    colors: { 0: 0xbebebe, S: 0xb5865e, e: 0xffffff, H: 0x4c4c4c },
  },
  salesman: {
    rows: [
      '.....HHHHHHHHHHHHHH.....', '...HHHHHHHHHHHHHHHHHH...', '..HHHHHHHHHHHHHHHHHHHH..',
      '..HHHHHHHHHHHHHHHHHHHH..', '....hhsssssssssssshh....', '....hssssssssssssssh....',
      '....ssshhsssssshhsss....', '....ssseksssssseksss....', '....ssskksssssskksss....',
      '....ssssssssSsssssss....', '....sssMMMMMMMMMMsss....', '.....sMMMMMMMMMMMMs.....',
      '........SssssssS........', '........SssssssS........', '.....0AAAAWWWWAAAA0.....',
      '...0AAAAAAWWWWAAAAAA0...', '...0AAAAAAWWWRAAAAAA0...', '.0AAAAAAAAWWRRAAAAAAAA0.',
      '.0AAAAAAAAWWRRAAAAAAAA0.', '0AAAAAAAAAWWWRAAAAAAAAA0', 's0AAAAAAAAWWWWAAAAAAAA0s',
      'ss0AAAAAAAAWWAAAAAAAA0ss', 'ss0AAAAAAAAAAAAAAAAAA0ss', '.s0AAAAAAAAAAAAAAAAAA0s.',
      '...0AAAAAAAAAAAAAAAA0...', '....0AAAAAAAAAAAAAA0....', '....0AAAAA0..0AAAAA0....',
      '....0AAA0......0AAA0....', '....0AAA0......0AAA0....', '....0AA0........0AA0....',
      '....0AA0........0AA0....', '....0AA0........0AA0....', '....kkkk........kkkk....',
      '.....kk..........kk.....',
    ],
    colors: { 0: 0x5f3a78, S: 0xc29b77, e: 0xffffff, J: 0x65594c },
  },
}

// A person at twice the size, for their row under the scene: drawn as above, or the small
// picture by Scale2x for one not drawn yet, its rows and colors, as the Lab's picture draws Oak
// Professor Elm at twice the size, in the lab aide's coat with a head of his own
BIG_NPCS.elm = {
  rows: [
    '......h..hh..h.hh.......', '.....hhhhHhhhhHhhhh.....', '....hhhHHhhhhhhhhhhh....',
    '...hhhhhhhhhhhhhhhhhh...', '...hhhhsssssssssshhhh...', '....hssssssssssssssh....',
    '....ssGGwwssssGGwwss....', '....ssGGkkssssGGkkss....', '....ssssssssssssssss....',
    '.....sssssssSssssss.....', '.....ssssssssssssss.....', '.......ssssmmssss.......',
    '.......SssssssssS.......', '........SssssssS........', ...BIG_NPCS.lab.rows.slice(14),
  ],
  colors: { 0: 0xbebebe, 1: 0x4a4636, S: 0xcba986, e: 0xffffff, H: 0xa8784a },
}
export const bigNpcArt = (key) => ({ rows: BIG_NPCS[key]?.rows ?? scale2x(NPCS[key].rows), colors: { ...LEADER_INKS, ...NPCS[key].colors, ...BIG_NPCS[key]?.colors } })
export function bigNpcSvg(key) {
  const id = 'big ' + key
  if (!svgs.has(id)) {
    const { rows, colors } = bigNpcArt(key)
    svgs.set(id, stampsSvg([stamp(0, 0, rows, colors)], LEADER_SIZE[0] * 2, LEADER_SIZE[1] * 2))
  }
  return svgs.get(id)
}

// A person's small picture as a stamp at x, y, as the Ranch draws Professor Oak
export const npcStamp = (key, x, y) => stamp(x, y, NPCS[key].rows, { ...LEADER_INKS, ...NPCS[key].colors })

export function npcSvg(key) {
  if (!svgs.has(key)) svgs.set(key, stampsSvg([npcStamp(key, 0, 0)], ...LEADER_SIZE))
  return svgs.get(key)
}
