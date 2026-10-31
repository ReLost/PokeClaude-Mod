// The trainer's name field for the welcome, for play/welcome.js: Enter posts the name typed,
// and Skip posts none. In a Client so the field keeps its text and focus while the pane draws
// again around it.
export default function Name(props, surface) {
  const { Box, Button, Input } = surface.elements
  return Box({
    flexDirection: 'row',
    gap: 1,
    alignItems: 'center',
    children: [
      Box({ flexGrow: 1, minWidth: 0, children: [Input({ key: 'trainer-name', placeholder: 'Your name', submitLabel: 'save', autoFocus: true, onSubmit: (value) => surface.post({ trainerName: value }) })] }),
      Button({ key: 'skip-name', label: 'Skip', onPress: () => surface.post({ trainerName: '' }) }),
    ],
  })
}
