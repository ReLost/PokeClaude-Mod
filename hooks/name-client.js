// The trainer's name field for the welcome, for play/welcome.js: Enter posts the name typed,
// and Skip posts none. The field stands in a frame of props.frame's color, so it reads as a
// place to type. In a Client so the field keeps its text and focus while the pane draws again
// around it.
export default function Name(props, surface) {
  const { Box, Button, Input, Text } = surface.elements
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
          Text({ children: ['✏️ '] }),
          Box({ flexGrow: 1, minWidth: 0, children: [Input({ key: 'trainer-name', placeholder: props.placeholder ?? 'Your name', submitLabel: props.submit ?? 'save', autoFocus: true, onSubmit: (value) => surface.post({ trainerName: value }) })] }),
        ],
      }),
      Button({ key: 'skip-name', label: props.skip ?? 'Skip', onPress: () => surface.post({ trainerName: '' }) }),
    ],
  })
}
