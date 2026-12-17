// The desktop's buttons, in a row that wraps when it runs out of room, for clients.js and play/buttons.js:
// props.buttons is a list of Button props, each with its key. A press posts that key to the
// hooks module, which acts on it. A button with a tip shows it while the pointer is over the
// row, as a tooltip would: an arrow saying where it moves the mon. The tip follows the label,
// or with tipBelow shows under it, in a column as wide as the tip, so nothing beside it moves,
// or with tipBefore shows before it, so a button at the row's right end stays where it is.
// With props.hoverKey it posts { hover, over } as the pointer comes and goes, for the pane to
// show the tip somewhere the Client's region doesn't reach.
// With props.column they stand one over another instead of in a row, for the meters' buttons,
// which keep a row each beside their meter.
// With props.spread the buttons take even columns across the row, each centered in its own,
// so they line up under a grid of as many cells; with props.end, the lines a long row wraps
// into keep to the right. An entry with text and no key is words
// between the buttons, bold or dim as it says, so a row of both is one Client, and with a width
// it keeps that many cells whatever its words, so what follows never shifts as they change. One with a
// frame, a color, stands in a round frame of it. One with a short label shows that instead
// while the region is too narrow for every full label on one line. One with group is a few
// entries kept on one line together, as a name and its choices, the row wrapping only between
// groups. With props.cards each group stands in a round frame instead, its first entry over the
// rest, every frame as wide as the widest, so they line up in even columns as the row wraps, in
// the color a group's frame gives, grey without. A text entry may come in a color of its own.

// The cells a label takes, roughly: an emoji two, a variation selector none, the rest one
const cellsOf = (text) => [...text].reduce((n, ch) => n + (ch === '\uFE0F' ? 0 : ch.codePointAt(0) >= 0x1f000 ? 2 : 1), 0)
// The cells a row of buttons takes on one line: each label, its frame and padding or a
// native button's, and the column between two
const FRAMED_CELLS = 4
const BUTTON_CELLS = 2
// A card's frame and its padding, as cells, about what it holds
const CARD_CELLS = 4
// A label's leading emoji and the words after it, as a framed button with emojiOut has it stand
// before its frame: the desktop may draw an emoji a little wider than the cells it is counted
// as, which pushes the frame's right side out of sight, as on the Trainer Card's 🎨 button
const LEADING_EMOJI = /^(\p{Extended_Pictographic}\uFE0F?)\s+(.+)$/su
// A tipBelow button's column: as wide as its tip, or its label and a cell more, as the desktop
// draws an emoji a little wider than counted, whichever is wider, as cells.js's tipColumn has it
const tipColumn = (tip, label) => Math.max(cellsOf(tip), cellsOf(label) + 1) + 2
const rowCells = (entries) => {
  const buttons = entries.flatMap((b) => b.group ?? [b])
  return buttons.reduce((n, b) => n + Math.max(cellsOf(b.text ?? b.label), b.width ?? 0) + (b.text !== undefined || b.plain ? 0 : b.frame ? FRAMED_CELLS : BUTTON_CELLS), 0) + buttons.length - 1
}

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
  const roomy = surface.columns === 0 || rowCells(props.buttons) <= surface.columns
  const draw = ({ key, tip, tipBelow, tipBefore, label: full, short, text, bold, frame, emojiOut, width, group, ...look }) => {
    // Never split from its own, as the row breaks its lines between entries; one wider than the
    // whole row shrinks to it and wraps inside itself
    if (group) return Box({ flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, alignItems: 'center', columnGap: 1, rowGap: 0, children: group.map(draw) })
    if (text !== undefined) {
      const words = Text({ bold, dimColor: look.dimColor, ...(look.color ? { color: look.color } : {}), children: [text] })
      return width ? Box({ width, children: [words] }) : words
    }
    const label = short && !roomy ? short : full
    const shown = over && tip ? [Text({ dimColor: true, children: [tip] })] : []
    const said = shown.length > 0 && !tipBelow && !tipBefore ? label + ' ' + tip : label
    const button = Button({ key, label: said, ...look, onPress: press(key) })
    // A frame in its color sets it apart as a button where the desktop draws one as bare text,
    // its leading emoji before it with emojiOut
    if (frame) {
      const [, emoji, words] = (emojiOut && said.match(LEADING_EMOJI)) || []
      if (!emoji) return Box({ borderStyle: 'round', borderColor: frame, paddingX: 1, children: [button] })
      const framed = Box({ borderStyle: 'round', borderColor: frame, paddingX: 1, children: [Button({ key, label: words, ...look, onPress: press(key) })] })
      return Box({ flexDirection: 'row', alignItems: 'center', columnGap: 1, children: [Text({ children: [emoji] }), framed] })
    }
    if (tipBefore) return Box({ flexDirection: 'row', columnGap: 1, children: [...shown, button] })
    if (!tipBelow) return button
    return Box({ flexDirection: 'column', alignItems: 'center', width: tipColumn(tip, label), children: [button, ...shown] })
  }
  if (props.cards) {
    const inside = Math.max(...props.buttons.map(({ group }) => Math.max(rowCells(group.slice(0, 1)), rowCells(group.slice(1)))))
    const card = ({ group: [name, ...rest], frame = 'inactive' }) =>
      Box({ borderStyle: 'round', borderColor: frame, paddingX: 1, width: surface.columns ? Math.min(inside + CARD_CELLS, surface.columns) : inside + CARD_CELLS, flexDirection: 'column', children: [draw(name), Box({ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 1, children: rest.map(draw) })] })
    return Box({ flexDirection: 'row', flexWrap: 'wrap', columnGap: 1, rowGap: 0, children: props.buttons.map(card) })
  }
  const buttons = props.buttons.map(draw)
  if (props.column) return Box({ flexDirection: 'column', children: buttons })
  if (props.spread) {
    const share = Math.floor(100 / buttons.length) + '%'
    return Box({ flexDirection: 'row', children: buttons.map((button) => Box({ width: share, justifyContent: 'center', children: [button] })) })
  }
  // A column between buttons, and no empty row between the rows a long one wraps into. Beside a
  // framed one the rest line up by their middles; elsewhere a tip shown under one moves none.
  const framed = props.buttons.some((b) => b.frame)
  return Box({ flexDirection: 'row', flexWrap: 'wrap', ...(framed ? { alignItems: 'center' } : {}), ...(props.end ? { justifyContent: 'flex-end' } : {}), columnGap: 1, rowGap: 0, children: buttons })
}
