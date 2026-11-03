// The Box tab's field for a friend's trade code: Enter, or the Bring in button beside it, posts
// the code typed, for play/trading.js to bring the mon in, the button saying so in place of
// a word for Enter in the field. The field stands in a frame of props.frame's color, so it
// reads as a place to type, its placeholder short enough for the field the desktop draws. In
// a Client so the field keeps its text and focus while the pane draws again around it.
export default function TradeCode(props, surface) {
  const { Box, Button, Input, Text } = surface.elements
  const typed = surface.state?.typed ?? ''
  const bringIn = (value) => {
    if (value.trim() !== '') surface.post({ tradeCode: value })
  }
  return Box({
    flexDirection: 'row',
    gap: 1,
    alignItems: 'center',
    children: [
      Box({
        flexDirection: 'row',
        flexGrow: 1,
        minWidth: 0,
        borderStyle: 'round',
        borderColor: props.frame,
        paddingX: 1,
        children: [
          Text({ children: ['🔑 '] }),
          Box({ flexGrow: 1, minWidth: 0, children: [Input({ key: 'trade-code', placeholder: 'Paste a PKMN-… code', submitLabel: '', onInput: (value) => surface.setState({ typed: value }), onSubmit: bringIn })] }),
        ],
      }),
      Button({ key: 'trade-bring-in', label: '📥 Bring in', variant: 'primary', onPress: () => bringIn(typed) }),
    ],
  })
}
