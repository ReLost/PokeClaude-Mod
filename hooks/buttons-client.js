// The desktop's buttons, in a row that wraps when it runs out of room, for play/buttons.js:
// props.buttons is a list of Button props, each with its key. A press posts that key to the
// hooks module, which acts on it. A button with a tip shows it while the pointer is over the
// row, as a tooltip would: an arrow saying where it moves the mon. The tip follows the label,
// or with tipBelow shows under it, in a column as wide as the tip, so nothing beside it moves,
// or with tipBefore shows before it, so a button at the row's right end stays where it is.
// With props.hoverKey it posts { hover, over } as the pointer comes and goes, for the pane to
// show the tip somewhere the Client's region doesn't reach.
// With props.spread the buttons take even columns across the row, each centered in its own,
// so they line up under a grid of as many cells; with props.end, the lines a long row wraps
// into keep to the right. An entry with text and no key is words
// between the buttons, bold or dim as it says, so a row of both is one Client. One with a
// frame, a color, stands in a round frame of it.

export default function Buttons(props, surface) {
  const { Box, Button, Text } = surface.elements
  surface.onPointer((e) => {
    const over = e.type !== 'leave'
    if (over === (surface.state?.over ?? false)) return
    surface.setState({ over })
    if (props.hoverKey) surface.post({ hover: props.hoverKey, over })
  })
  const over = surface.state?.over ?? false
  const press = (key) => () => surface.post({ press: key })
  const buttons = props.buttons.map(({ key, tip, tipBelow, tipBefore, label, text, bold, frame, ...look }) => {
    if (text !== undefined) return Text({ bold, dimColor: look.dimColor, children: [text] })
    const shown = over && tip ? [Text({ dimColor: true, children: [tip] })] : []
    const button = Button({ key, label: shown.length > 0 && !tipBelow && !tipBefore ? label + ' ' + tip : label, ...look, onPress: press(key) })
    // A frame in its color sets it apart as a button where the desktop draws one as bare text
    if (frame) return Box({ borderStyle: 'round', borderColor: frame, paddingX: 1, children: [button] })
    if (tipBefore) return Box({ flexDirection: 'row', columnGap: 1, children: [...shown, button] })
    if (!tipBelow) return button
    return Box({ flexDirection: 'column', alignItems: 'center', width: tip.length + 2, children: [button, ...shown] })
  })
  if (props.spread) {
    const share = Math.floor(100 / buttons.length) + '%'
    return Box({ flexDirection: 'row', children: buttons.map((button) => Box({ width: share, justifyContent: 'center', children: [button] })) })
  }
  // A column between buttons, and no empty row between the rows a long one wraps into. Beside a
  // framed one the rest line up by their middles; elsewhere a tip shown under one moves none.
  const framed = props.buttons.some((b) => b.frame)
  return Box({ flexDirection: 'row', flexWrap: 'wrap', ...(framed ? { alignItems: 'center' } : {}), ...(props.end ? { justifyContent: 'flex-end' } : {}), columnGap: 1, rowGap: 0, children: buttons })
}
