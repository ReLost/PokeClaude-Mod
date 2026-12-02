// The Lab's room as the tests draw it: at noon, with nothing in it but Oak at his desk, and as a
// change to that scene has it
import { labRoom, STATIONS } from '../hooks/lab-art.js'
import { labTrophies } from '../hooks/labwork.js'

export const NOTHING_GROWN = { aquarium: null, terrarium: null, telescope: false }
export const SCENE = {
  frame: 0,
  sky: 'day',
  rain: false,
  trophies: labTrophies({ gyms: {}, champion: false, dex: {}, researched: 0 }),
  growth: NOTHING_GROWN,
  board: [],
  shiny: [],
  oak: { npc: 'oak', x: STATIONS.desk[0], y: STATIONS.desk[1], walking: false, nap: false },
  visitor: null,
  incubator: null,
  specimen: null,
}
export const roomOf = (change: Record<string, unknown> = {}) => labRoom({ ...SCENE, ...change })
