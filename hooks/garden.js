// The berry garden: beds that grow a berry each with the work you do, a tool call that works
// watering every bed planted, and give a few berries once ripe. It begins with BEDS_START beds and
// grows a bed at a time as its berries are picked, up to BEDS_MOST. Kept in the store under
// GARDEN_PLOTS_KEY as { plots: [{ berry, water }], units }, berry a key of GARDEN_BERRIES or null
// for a bed empty, and units the waterings' measure, WATER_UNITS. A version before it grew beds kept
// its three under GARDEN_KEY with no units, its waterings a WATER_UNITSth of today's; read from
// there till the garden is first saved anew, they're taken that many times over, so each bed stays
// as far along, and a session of such a version still open writes there, never over today's.

import { BERRIES, BERRY_JUICE } from './art.js'
import { t } from './i18n.js'
import { GARDEN_KEY, GARDEN_PLOTS_KEY } from './storekeys.js'

// Each berry the garden grows: its bag item, the waterings it takes to ripen, how often auto
// seeding picks it, the berries a ripe plot of it gives, from the first to the second, the rarer
// more for their water, and its colors, as the fed berries' art has them. A busy day's thousand
// tool calls give some 11 berries from the whole garden, some 16 with its three helpers at work,
// a lighter day's a few, and fewer from a young garden.
export const WATER_UNITS = 4
const kind = (key) => BERRIES.find((b) => b.name === key + ' berry')
export const GARDEN_BERRIES = {
  oran: { item: 'Oran Berry', water: 400 * WATER_UNITS, weight: 35, harvest: [2, 3], ...kind('oran') },
  pecha: { item: 'Pecha Berry', water: 400 * WATER_UNITS, weight: 35, harvest: [2, 3], ...kind('pecha') },
  razz: { item: 'Razz Berry', water: 600 * WATER_UNITS, weight: 20, harvest: [5, 6], ...kind('razz') },
  sitrus: { item: 'Sitrus Berry', water: 1000 * WATER_UNITS, weight: 10, harvest: [9, 11], ...kind('sitrus') },
}
export const BERRY_ITEMS = Object.values(GARDEN_BERRIES).map((b) => b.item)
// The Berry Juice Shuckle makes from an Oran Berry once a day: the next feed takes it before any
// berry, worth three, and it gives back JUICE_HEAL HP; with the garden's berries, the items that
// go to a feed
export const JUICE_ITEM = 'Berry Juice'
export const JUICE_HEAL = 20
export const GARDEN_JUICE = { item: JUICE_ITEM, heal: JUICE_HEAL, ...BERRY_JUICE }
export const FEED_ITEMS = [...BERRY_ITEMS, JUICE_ITEM]
// Shuckle's juice, kept under BERRY_JUICE_KEY apart from the bag, which a version before it would
// drop the juice from, as { count, day, made }: the juice held, the day Shuckle last made one,
// and how many it made in all; each sound, none at first
const countOf = (n) => (Number.isInteger(n) && n > 0 ? n : 0)
export const juiceOf = (saved) => ({ count: countOf(saved?.count), day: typeof saved?.day === 'string' ? saved.day : null, made: countOf(saved?.made) })
// The bag as shown, with the juice held among its berries
export const withJuice = (bag, juice) => (juice.count > 0 ? { ...bag, [JUICE_ITEM]: juice.count } : bag)
// The beds: BEDS_START at first, a bed more once so many berries were picked, BEDS_MOST at the
// last
export const BEDS_START = 2
export const BED_AT = [20, 60, 120, 200]
export const BEDS_MOST = BEDS_START + BED_AT.length
export const bedsOf = (picked) => BEDS_START + BED_AT.filter((at) => picked >= at).length
// The berries picked before the next bed, or null with every bed there
export const toNextBed = (picked) => (bedsOf(picked) < BEDS_MOST ? BED_AT[bedsOf(picked) - BEDS_START] - picked : null)
// The berries picked a garden of so many beds has had, as one saved before they were counted
export const pickedFor = (beds) => (beds > BEDS_START ? BED_AT[Math.min(beds, BEDS_MOST) - BEDS_START - 1] : 0)
// The beds a garden as saved has: its plots, and a garden of a version before they grew, its three
// plots a full garden's half, MIGRATED_BEDS
export const MIGRATED_BEDS = 4
export function bedsSaved(saved) {
  const plots = Array.isArray(saved?.plots) ? saved.plots.length : 0
  return plots > 0 && saved.units == null ? Math.max(plots, MIGRATED_BEDS) : plots
}

// The season and the weather on the garden, as { season, beds, rain, hot }: spring grows it a
// little faster and winter slower, but in the greenhouse, which works once the garden is grown in
// full; rain grows it faster still, and in a heat wave the soil dries, the waterer's help counting
// twice; with more(berry) the times the waterer's work has a plot take, the times it takes now.
// Autumn's ripe plots give a berry more.
export const SEASON_PACE = { spring: 1.1, summer: 1, autumn: 1, winter: 0.75 }
export const RAIN_PACE = 1.5
export const greenhouseOn = (beds) => beds >= BEDS_MOST
export const weatherMore = ({ season, beds, rain, hot }, more = () => 1) => (berry) =>
  (hot ? 2 * more(berry) - 1 : more(berry)) * (season === 'winter' && greenhouseOn(beds) ? 1 : SEASON_PACE[season]) * (rain ? RAIN_PACE : 1)
export const harvestMore = (season) => (season === 'autumn' ? 1 : 0)
// The scarecrow Mom sends once the garden has so many beds
export const SCARECROW_BEDS = 4

// The garden as saved, today's or, with none, the one a version before kept
export async function savedGarden($) {
  const plots = await $.store.get(GARDEN_PLOTS_KEY)
  return plots == null ? $.store.get(GARDEN_KEY) : plots
}

// The garden as saved, as many beds as its berries picked have grown and never fewer than it has,
// each one sound, its waterings in today's measure
export function gardenOf(saved, picked = 0) {
  const plots = Array.isArray(saved?.plots) ? saved.plots : []
  const beds = Math.max(BEDS_START, Math.min(BEDS_MOST, Math.max(bedsOf(picked), plots.length)))
  const units = Number.isInteger(saved?.units) && saved.units >= 1 && saved.units <= WATER_UNITS ? saved.units : 1
  return {
    plots: Array.from({ length: beds }, (_, i) => {
      const plot = plots[i]
      return GARDEN_BERRIES[plot?.berry] ? { berry: plot.berry, water: Math.max(0, Math.min(GARDEN_BERRIES[plot.berry].water, ((Number(plot.water) || 0) * WATER_UNITS) / units)) } : { berry: null, water: 0 }
    }),
    units: WATER_UNITS,
  }
}
export const isRipe = (plot) => plot.berry !== null && plot.water >= GARDEN_BERRIES[plot.berry].water

// Each plot planted and not ripe yet takes drops more water, or as many times more as more(berry)
// has its berry's take
export const withWater = (garden, drops, more = () => 1) => ({
  ...garden,
  plots: garden.plots.map((p) => (p.berry === null || isRipe(p) ? p : { ...p, water: Math.min(GARDEN_BERRIES[p.berry].water, p.water + drops * more(p.berry)) })),
})

// A berry to plant, by each one's weight, as many times more as more(berry) has it, random a
// number from 0 to 1
export function pickSeed(random, more = () => 1) {
  const keys = Object.keys(GARDEN_BERRIES)
  const weightOf = (key) => GARDEN_BERRIES[key].weight * more(key)
  let left = random * keys.reduce((sum, key) => sum + weightOf(key), 0)
  return keys.find((key) => (left -= weightOf(key)) < 0) ?? keys[0]
}

// How far a plant not ripe yet has grown by the share of its water it has had: 1 a sprout, 2 a
// bush, 3 in flower, as the garden's Apricorn trees grow too
export const growthStage = (share) => (share < 0.3 ? 1 : share < 0.7 ? 2 : 3)
// How far a plot has grown: 0 bare soil, 1 a sprout, 2 a bush, 3 in flower, 4 ripe
export function stageOf(plot) {
  if (plot.berry === null) return 0
  if (isRipe(plot)) return 4
  return growthStage(plot.water / GARDEN_BERRIES[plot.berry].water)
}

// The water a plant has had of what it takes, like "12/40 💧"
export const waterText = (water, takes) => Math.floor(water) + '/' + takes + ' 💧'
// A plot in words, like "Oran Berry, 12/40 💧", "Sitrus Berry, ripe", or "Empty"
export const plotText = (plot) => (plot.berry === null ? t('Empty') : GARDEN_BERRIES[plot.berry].item + (isRipe(plot) ? t(', ripe') : ', ' + waterText(plot.water, GARDEN_BERRIES[plot.berry].water)))
