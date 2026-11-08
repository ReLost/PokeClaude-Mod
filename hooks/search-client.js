// The Settings tab's search field, for play/settings.js: each change of the text posts it, so
// the settings filter as you type. It stands in a frame of props.frame's color, so it reads as
// a place to type. In a Client so the field keeps its text and focus while the tab draws again
// around it.
export default function SettingsSearch(props, surface) {
  const { Box, Input, Text } = surface.elements
  // Kept here as typed, so a redraw of the tab, lagging behind or lower case, never rewrites it
  const typed = surface.state?.typed ?? props.value
  const post = (value) => {
    surface.setState({ typed: value })
    surface.post({ settingsFilter: value })
  }
  return Box({
    flexDirection: 'row',
    borderStyle: 'round',
    borderColor: props.frame,
    paddingX: 1,
    children: [
      Text({ children: ['🔍 '] }),
      Box({ flexGrow: 1, minWidth: 0, children: [Input({ key: 'settings-search', placeholder: props.placeholder ?? 'Search settings', value: typed, submitLabel: '↵', onInput: post, onSubmit: post })] }),
    ],
  })
}
