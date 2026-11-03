// A field to type or paste into, for play/: Enter, or the button beside it, posts what's typed
// as { [props.post]: text }, for the hooks module to act on, the button saying what Enter
// does, props.icon before the field and props.placeholder in it, in a frame of props.frame's
// color, or red with props.alert, drawn here so the field's own focus ring has the frame's rows
// to draw over, as it's cut at the Client's edge; with props.counts, how many characters
// are typed is posted as { typing: props.post, length } at each change, for the pane to count.
// In a Client so the field keeps its text and focus while the pane draws again around it, as
// it does on every frame of the scene.

// The cells the desktop's field takes, which it draws at its own width whatever room it's
// given: the room kept for it, so the button goes under it in a narrow pane, not over it
const FIELD_CELLS = 24

export default function Field(props, surface) {
  const { Box, Button, Input, Text } = surface.elements
  // What's typed, kept in an object the state holds and changed in place, with no setState: a
  // redraw as each key is typed sends the desktop's field back to its start, or loses what's
  // typed, so the field never draws again for it
  const typed = surface.state ?? { text: '' }
  if (!surface.state) {
    surface.setState(typed)
    if (props.counts) surface.post({ typing: props.post, length: 0 })
  }
  const onInput = (value) => {
    typed.text = value
    if (props.counts) surface.post({ typing: props.post, length: [...value].length })
  }
  const send = (value) => {
    if (value.trim() !== '') surface.post({ [props.post]: value })
  }
  return Box({
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 1,
    borderStyle: 'round',
    borderColor: props.alert ? 'error' : props.frame,
    paddingX: 1,
    children: [
      Box({
        flexDirection: 'row',
        flexShrink: 0,
        columnGap: 1,
        children: [Text({ children: [props.icon] }), Box({ flexShrink: 0, minWidth: FIELD_CELLS, children: [Input({ key: props.post, placeholder: props.placeholder, submitLabel: '', onInput, onSubmit: send })] })],
      }),
      Box({ flexShrink: 0, children: [Button({ key: props.post + '-send', label: props.button, variant: 'primary', onPress: () => send(typed.text) })] }),
    ],
  })
}
