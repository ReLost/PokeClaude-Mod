// The Box tab's field for a friend's trade code: Enter posts the code typed, for
// play/trading.js to bring the mon in. In a Client so the field keeps its text and focus while
// the pane draws again around it.
export default function TradeCode(props, surface) {
  const { Box, Input } = surface.elements
  return Box({
    flexDirection: 'row',
    children: [Box({ flexGrow: 1, minWidth: 0, children: [Input({ key: 'trade-code', placeholder: 'PKMN-… code from a friend', submitLabel: 'bring in', onSubmit: (value) => surface.post({ tradeCode: value }) })] })],
  })
}
