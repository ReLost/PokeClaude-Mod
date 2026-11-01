// The people of the errands in pixels, drawn as the gym leaders are, 12 by 17: h hair, s
// skin, k eyes, belt, and shoes, m mouth, G glasses' rims and w their lenses, and each
// one's clothes in letters of their own

import { stamp } from './art.js'
import { LEADER_INKS, LEADER_SIZE } from './gym-art.js'
import { stampsSvg } from './paint.js'

const LAB_COAT = ['..WWWBBWWW..', '.WWWWRRWWWW.', 'WWWWWRRWWWWW', 'sWWWWBBWWWWs', 'sWWWWWWWWWWs', '..CCCCCCCC..', '..CCC..CCC..', '..CC....CC..', '..CC....CC..', '..kk....kk..']
const GLASSES = { G: 0x2a2a2a, w: 0xd0e8f0 }

const NPCS = {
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
  girl: {
    rows: [
      '...hhhhhh...', '..hhhhhhhh..', '.hhsssssshh.', '.hskssssksh.', '.hssssssssh.', '.hhsssmsshh.', '.hh.ssss.hh.',
      '..AAABBAAA..', '.sAAAAAAAAs.', '.s.AAAAAA.s.', '...AAAAAA...', '..AAAAAAAA..', '.AAAAAAAAAA.', '.AAAAAAAAAA.',
      '...ss..ss...', '...ss..ss...', '...kk..kk...',
    ],
    colors: { h: 0xc8783a, s: 0xf2c9a0, A: 0xe880a8, B: 0xffffff },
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

export const NPC_SIZE = LEADER_SIZE

// One of the errands' people, by key, as SVG, kept once made
const svgs = new Map()
export function npcSvg(key) {
  if (!svgs.has(key)) svgs.set(key, stampsSvg([stamp(0, 0, NPCS[key].rows, { ...LEADER_INKS, ...NPCS[key].colors })], ...LEADER_SIZE))
  return svgs.get(key)
}
