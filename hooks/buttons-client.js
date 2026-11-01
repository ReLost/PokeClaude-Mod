// The desktop's buttons, in a row that wraps when it runs out of room, for play/buttons.js:
// props.buttons is a list of Button props, each with its key. A press posts that key to the
// hooks module, which acts on it. A button with a tip shows it while the pointer is over the
// row, as a tooltip would: an arrow saying where it moves the mon. The tip follows the label,
// or with tipBelow shows under it, in a column as wide as the tip, so nothing beside it moves.
// With props.spread the buttons take even columns across the row, each centered in its own,
// so they line up under a grid of as many cells. An entry with text and no key is words
// between the buttons, bold or dim as it says, so a row of both is one Client.

export default function Buttons(props, surface) {
  const { Box, Button, Text } = surface.elements
  surface.onPointer((e) => {
    const over = e.type !== 'leave'
    if (over !== (surface.state?.over ?? false)) surface.setState({ over })
  })
  const over = surface.state?.over ?? false
  const press = (key) => () => surface.post({ press: key })
  const buttons = props.buttons.map(({ key, tip, tipBelow, label, text, bold, ...look }) => {
    if (text !== undefined) return Text({ bold, dimColor: look.dimColor, children: [text] })
    if (!tipBelow) return Button({ key, label: over && tip ? label + ' ' + tip : label, ...look, onPress: press(key) })
    const below = over ? [Text({ dimColor: true, children: [tip] })] : []
    return Box({ flexDirection: 'column', alignItems: 'center', width: tip.length + 2, children: [Button({ key, label, ...look, onPress: press(key) }), ...below] })
  })
  if (props.spread) {
    const share = Math.floor(100 / buttons.length) + '%'
    return Box({ flexDirection: 'row', children: buttons.map((button) => Box({ width: share, justifyContent: 'center', children: [button] })) })
  }
  // A column between buttons, and no empty row between the rows a long one wraps into
  return Box({ flexDirection: 'row', flexWrap: 'wrap', columnGap: 1, rowGap: 0, children: buttons })
}
