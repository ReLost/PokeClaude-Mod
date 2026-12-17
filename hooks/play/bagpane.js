// The Bag tab on the desktop: a tile for each item held, its picture, name, and count, under
// its kind, a choice of one along the top showing every kind or one, and the item clicked
// with what it does and a button for each mon in the box it works on now, which uses it as
// /pokemon use <item> <mon> would (see pressBag in play/buttons.js). Items not held have no
// tile, and kinds with none no filter.

import { boxOf } from '../card.js'
import { evolutionsOf, itemsFor } from '../evolutions.js'
import { hpOf, maxHpOf } from '../hp.js'
import { itemSize, itemSvg } from '../item-icons.js'
import { FEED_ITEMS } from '../garden.js'
import { ICE_CREAM_ITEM } from '../icework.js'
import { TM_ITEMS, tmTeaches } from '../gyms.js'
import { bagOf, EVOLUTION_ITEMS, ITEM_KINDS, ITEMS, itemKey, itemUse, POTIONS, REVIVES } from '../items.js'
import { MAX_LEVEL } from '../levels.js'
import { dexGrid } from '../pokedex.js'
import { knowsMove, nameOf, ownsKind } from '../records.js'
import { S } from '../state.js'
import { isFainted, isGone, isHealing } from '../status.js'
import { openTabFold } from './folds.js'
import { pictureGrid } from './panes.js'
import { rodNow, rodWords } from '../fishing.js'
import { keyItemsComing, keyItemsHeld } from '../keyitems.js'
import { errandLine, errandsToTell, isClaim, isPicking } from '../errands.js'
import { isHidden } from './errands.js'
import { takeButton } from './errandpane.js'
import { waitingWords } from '../egg.js'
import { errandsAhead, storyAhead } from '../ahead.js'
import { lootLines } from '../story.js'
import { roomUnderIntro } from './guide.js'
import { itemName, t } from '../i18n.js'
import { buttonsClient, FRAME_GREY, radioButtons } from '../clients.js'
import { kurtSection } from './apricorns.js'
import { APRICORN_ITEMS, KURT_BALL_NAMES, WORKSHOP_FOLD, workshopShown } from '../apricorns.js'

// A key item's picture in the Bag
const KEY_PX = 48
// The Bag's folds of the key items earned and of what's still ahead, in tabsFolded
const EARNED_FOLD = 'bag-earned'
const AHEAD_FOLD = 'bag-ahead'
// The screen pixels to an item picture's pixel in the grid, so each keeps its size beside the
// others, as in the games
const ITEM_PX = 2

// Whether item works on the mon named now, for the items used on a mon
function worksOn(item, name, level) {
  const record = S.stats[name]
  if (EVOLUTION_ITEMS.includes(item)) return !record.everstone && !isFainted(name) && !isHealing(name) && evolutionsOf(name).some((e) => itemsFor(e).includes(item) && !ownsKind(e.into))
  if (item === 'Rare Candy') return level < MAX_LEVEL
  if (POTIONS[item]) return !isFainted(name) && !isHealing(name) && hpOf(name) < maxHpOf(name)
  if (REVIVES[item]) return isFainted(name)
  if (item === 'Everstone') return Boolean(record.everstone) || evolutionsOf(name).length > 0
  if (TM_ITEMS.includes(item)) return !knowsMove(name, tmTeaches(item))
  return false
}

// The buttons that use an item: one for each mon in the box it works on, the mon on show
// first, then by level, or for an item that works on the mon on show alone, or plays, just one
function useButtons(item) {
  if (item === 'Poké Flute') return [{ key: 'bag-use-' + itemKey(item), label: t('Play it'), variant: 'primary' }]
  if (item === 'Lucky Egg' || item === 'Soothe Bell') return isGone(S.mon) ? [] : [{ key: 'bag-use-' + itemKey(item), label: t('Use on {mon}', { mon: nameOf(S.mon) }), variant: 'primary' }]
  const box = boxOf({ stats: S.stats })
  const ordered = [...box.filter((m) => m.name === S.mon), ...box.filter((m) => m.name !== S.mon)]
  return ordered
    .filter((m) => worksOn(item, m.name, m.level))
    .map((m) => ({
      key: 'bag-use-' + itemKey(item) + '-' + m.name,
      label: item === 'Everstone' && S.stats[m.name].everstone ? t('Take from {mon} Lv. {level}', { mon: nameOf(m.name), level: m.level }) : nameOf(m.name) + ' Lv. ' + m.level,
      plain: true,
    }))
}

// The item clicked: its name and count, what it does, and its buttons
function itemCard(elements, item, count) {
  const { Box, Text } = elements
  const buttons = useButtons(item)
  const use = FEED_ITEMS.includes(item) || item === ICE_CREAM_ITEM || APRICORN_ITEMS.includes(item) || KURT_BALL_NAMES.includes(item) ? []
    : buttons.length === 0
    ? [Text({ dimColor: true, children: [t('No mon in your box can use it now.')] })]
    : [...(buttons[0].plain ? [Text({ dimColor: true, children: [t('Use it on:')] })] : []), buttonsClient(elements, 'bag-use', buttons.map((b) => ({ ...b, frame: FRAME_GREY })))]
  return [Box({ flexDirection: 'column', children: [Text({ bold: true, children: [itemName(item) + ' ×' + count] }), Text({ children: [itemUse(item)] }), ...use] })]
}

// A kind as a key for its filter and its grid, like "keyitems"
const kindKey = (name) => name.toLowerCase().replace(/[^a-z]/g, '')

// Whether an errand has something waiting for you to take or call back
const errandWaits = (key) => isPicking(key, S.errands[key]) && isHidden(key)
// An errand's line, and for a person sent off today with something waiting for you, the button
// that brings it here: their Take, or calling them back under the scene for a pick or a trade
function errandRow(elements, key) {
  const { Box, Text } = elements
  const line = Text({ children: [errandLine(key)] })
  if (!errandWaits(key)) return line
  const button = isClaim(key) ? { ...takeButton(key), frame: FRAME_GREY } : { key: 'errand-back-' + key, label: t('↩ Call them back'), frame: FRAME_GREY }
  return Box({ flexDirection: 'column', children: [line, buttonsClient(elements, 'bag-errand-' + key, [button])] })
}

// The tab, from the bag as saved: the filters, then each kind shown, its name over its tiles
export function bagScreen(elements, e, saved) {
  const { Box, Text } = elements
  const bag = bagOf(saved)
  const held = ITEMS.filter((item) => bag[item])
  // The key items held, the rod first, as progress gives them, never used up, each its picture
  // by what it does, and the ones still to come
  const { Svg } = elements
  const keyRow = ({ name, label = itemName(name), does }) =>
    Box({
      flexDirection: 'row',
      gap: 1,
      alignItems: 'center',
      children: [Svg({ source: itemSvg(name), alt: itemName(name), width: KEY_PX, height: KEY_PX }), Box({ flexDirection: 'column', flexShrink: 1, children: [Text({ bold: true, children: [label] }), Text({ dimColor: true, children: [does] })] })],
    })
  // Kurt's workshop, once his box is yours
  const kurt = workshopShown() || S.kurtPreview ? [kurtSection(elements, e.props.bodyColumns)] : []
  const coming = keyItemsComing()
  // Two sections, each in a frame of its own, open till its title is pressed folds it for every
  // session: the key items earned, then what's still ahead
  const earned = openTabFold(elements, { name: EARNED_FOLD, title: t('🗝 EARNED AS YOU GO'), framed: true }, [
    ...[{ name: rodNow().name, label: '🎣 ' + itemName(rodNow().name), does: rodWords() }, ...keyItemsHeld()].map(keyRow),
  ])
  // An errand with something waiting stands under the title folded or not, as a button to press
  const errands = S.cozy ? [] : errandsToTell(S.errands)
  const waiting = errands.filter(errandWaits).map((key) => errandRow(elements, key))
  const ahead = [
    ...(coming.length > 0 ? [Text({ dimColor: true, children: [t('Still to come: {items}', { items: coming.join(' · ') })] })] : []),
    // The Eggs waiting in line, each starting as the one carried hatches
    ...(S.eggsWaiting > 0 ? [Text({ children: ['🥚 ' + waitingWords(S.eggsWaiting)] })] : []),
    // The errands running, how far along each is
    ...errands.filter((key) => !errandWaits(key)).map((key) => errandRow(elements, key)),
    // And the ones still to meet, where and when
    ...errandsAhead(bag).map((line) => Text({ dimColor: true, children: [line] })),
    // Your rival's and Team Rocket's next stops, and what Team Rocket stole
    ...storyAhead().map((line) => Text({ dimColor: true, children: [line] })),
    ...lootLines().map((line) => Text({ children: [line] })),
  ]
  const rod = Box({
    flexDirection: 'column',
    gap: 1,
    children: [earned, ...(ahead.length + waiting.length > 0 ? [openTabFold(elements, { name: AHEAD_FOLD, title: t('🧭 STILL AHEAD'), always: waiting, framed: true }, ahead)] : [])],
  })
  if (held.length === 0) return Box({ flexDirection: 'column', gap: 1, children: [Text({ children: [t('Your bag is empty. Items turn up from catches, fixed Bugs, hatched Eggs, quests, presents, and Mystery boxes.')] }), ...kurt, rod] })
  const kinds = ITEM_KINDS.map((kind) => ({ ...kind, items: kind.items.filter((item) => bag[item]) })).filter((kind) => kind.items.length > 0)
  // A kind filtered to whose last item was used up shows them all again
  const filter = kinds.some((kind) => kindKey(kind.name) === S.bagFilter) ? S.bagFilter : 'all'
  const choices = [{ key: 'bag-filter-all', label: t('All') }, ...kinds.map((kind) => ({ key: 'bag-filter-' + kindKey(kind.name), label: t(kind.name) }))]
  const grid = dexGrid(e.props.bodyColumns, roomUnderIntro(e))
  const tile = (item) => ({ key: itemKey(item), alt: itemName(item), svg: itemSvg(item), size: itemSize(item).map((n) => n * ITEM_PX), lines: [itemName(item), '×' + bag[item]] })
  const shown = kinds.filter((kind) => filter === 'all' || kindKey(kind.name) === filter)
  // The item picked says what it does right under its own kind's grid, where the click was; one
  // the filter hides is as none picked, and so is one while Kurt's workshop is open, as another
  // session may have opened it
  const picked = shown.some((kind) => kind.items.includes(S.bagPicked)) && !S.tabsOpen.includes(WORKSHOP_FOLD) ? S.bagPicked : null
  const sections = shown
    .map((kind) =>
      Box({
        flexDirection: 'column',
        children: [
          Text({ bold: true, children: [t(kind.name)] }),
          pictureGrid(elements, kind.items.map(tile), grid.across, 'bag-' + kindKey(kind.name)),
          ...(kind.items.includes(picked) ? [Box({ flexDirection: 'column', marginTop: 1, children: itemCard(elements, picked, bag[picked]) })] : []),
        ],
      }),
    )
  return Box({
    flexDirection: 'column',
    gap: 1,
    children: [
      buttonsClient(elements, 'bag-filter', radioButtons(choices, 'bag-filter-' + filter)),
      ...(picked ? [] : [Text({ dimColor: true, children: [t('Click an item to see what it does and use it.')] })]),
      ...sections,
      ...kurt,
      rod,
    ],
  })
}
