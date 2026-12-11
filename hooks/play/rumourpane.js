// Lenny's notebook of rumours, a tab of its own opened from the Journal: each rumour he brought,
// newest first, in a frame with its mon's picture, in shade while it waits, as rumoursText says it

import { FRAME_GREY } from '../clients.js'
import { t } from '../i18n.js'
import { cozyAside } from '../modes.js'
import { bigNpcSvg, NPC_SIZE } from '../npc-art.js'
import { stillSvg } from '../paint.js'
import { SEEN_SHADE } from '../pokedex.js'
import { countLine, givenRumours, headLine, isSettled, lookLine, RUMOURS_TITLE, rumoursOf, rumoursText, saidLine } from '../rumours.js'
import { S } from '../state.js'
import { RUMOURS_KEY } from '../storekeys.js'
import { holdTab } from './guide.js'
import { RUMOURS_PANE_ID } from './paneids.js'
import { heldPane, readTab } from './panes.js'

const ABOUT = 'Lenny the legend fan collects rumours about Pokémon. Look into each one: he stamps it, and Professor Oak notes what really happened.'
const MON_PX = 36
const NPC_PX = 2

function rumourCard({ Box, Svg, Text }, rumours, rumour) {
  const checked = isSettled(rumours, rumour)
  const picture = stillSvg(rumour.mon, rumour.shiny ? 'shiny' : 'default', checked ? null : SEEN_SHADE)
  return Box({
    key: 'rumour-' + rumour.key,
    flexDirection: 'row',
    gap: 1,
    alignItems: 'center',
    borderStyle: 'round',
    borderColor: FRAME_GREY,
    paddingX: 1,
    children: [
      Box({ width: 5, justifyContent: 'center', children: [Svg({ source: picture, alt: t(rumour.title), width: MON_PX, height: MON_PX })] }),
      Box({ flexDirection: 'column', flexShrink: 1, children: [
        Text({ bold: true, children: [headLine(rumours, rumour)] }),
        Text({ children: [saidLine(rumour)] }),
        Text({ dimColor: !checked, children: [lookLine(rumours, rumour)] }),
      ] }),
    ],
  })
}

export function registerRumours(on) {
  on('ui.render', { component: 'Pane', requestId: RUMOURS_PANE_ID }, async ($, e) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Box, Svg, Text } = elements
    if (S.cozy) return Text({ children: [cozyAside("Lenny's rumours").text] })
    // A desktop tab drawn already is drawn again as it was, the notebook not read for it
    const desktop = e.surface === 'desktop'
    const held = desktop ? heldPane(e) : null
    if (held) return held
    const rumours = rumoursOf(await $.store.get(RUMOURS_KEY))
    const given = givenRumours(rumours)
    if (!desktop) return Text({ children: [rumoursText(rumours)] })
    if (given.length === 0) return holdTab(elements, e, Text({ children: [rumoursText(rumours)] }))
    const [width, height] = NPC_SIZE
    const head = Box({
      flexDirection: 'row',
      gap: 1,
      alignItems: 'center',
      children: [
        Svg({ source: bigNpcSvg('nerd'), alt: t('Lenny'), width: width * NPC_PX, height: height * NPC_PX }),
        Box({ flexDirection: 'column', flexShrink: 1, children: [Text({ bold: true, children: [t(RUMOURS_TITLE)] }), Text({ children: [t(ABOUT)] }), Text({ dimColor: true, children: [countLine(rumours)] })] }),
      ],
    })
    return holdTab(elements, e, Box({ flexDirection: 'column', gap: 1, children: [head, ...given.map((r) => rumourCard(elements, rumours, r))] }))
  })
}
