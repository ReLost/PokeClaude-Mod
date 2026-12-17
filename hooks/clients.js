// The desktop's Clients: their keys, whether they're down, and the buttons, fields, and frames
// drawn with them, plain text while they're down.

import { S } from './state.js'
import { cellsOf } from './cells.js'
import { t } from './i18n.js'

// The desktop runs every Client of the plugin in one frame, which under a heavy load may not
// start within the app's ten seconds, or is dropped for an answer too late. Each Client
// holding it then shows the fault until it's drawn anew, and only a new Client asks for a
// fresh frame. So each Client's key carries the frame's generation, and a new generation, as
// a fault the desktop reports moves it to (play/buttons.js), draws them all anew in a fresh
// frame. Generation 0 keeps the keys as given.
export const clientKey = (key) => (S.clientGen === 0 ? key : key + '~' + S.clientGen)
// Whether a Client's key is of the generation drawn now: when the frame goes, each Client it held
// reports the fault, all of an older generation once the first moved it on
export const ofThisGeneration = (key) => (S.clientGen === 0 ? !key.includes('~') : key.endsWith('~' + S.clientGen))

// While a fault waits for its redraw, as it does through a busy turn, no Client is drawn, so
// none shows the desktop's fault in its place: buttons are drawn as plain text, and the spots
// over the pictures not at all, until the next generation is drawn
export const clientsDown = () => S.clientsFaulted

// Buttons for a choice of one, radio style: the one chosen lit with a full dot, the others
// dim with an empty one. choices are { key, label } and chosen the key of the one on.
export const radioButtons = (choices, chosen) =>
  choices.map(({ key, label }) => (key === chosen ? { key, label: '● ' + label, variant: 'primary' } : { key, label: '○ ' + label, dimColor: true }))

// The frames a big button stands in, so it reads as one where the desktop draws it as bare
// text: gold for a fight or a moment to celebrate, grey for the rest, as theme keys, so they
// follow the app's light or dark theme. A frame takes a row over the button and one under it.
export const FRAME_GOLD = 'warning'
export const FRAME_GREY = 'inactive'
// The frame of a button that lets something go for good
export const FRAME_RED = 'error'
// Every other row's stripe, in Settings and the tables: a grey see-through enough for the light
// theme and the dark
export const STRIPE = 'rgba(128, 128, 128, 0.12)'
export const FRAME_ROWS = 2

// The desktop's buttons are drawn by a Client, buttons-client.js, which posts the key of
// the one pressed. The desktop builds the pane anew on every redraw, many a second while
// the mon moves, so a Button drawn in it would be a new one each time: its hover would
// blink, and a click whose press and release span a redraw would be lost. A Client's
// region is kept across redraws and drawn again only when its props change.
// Laid out 'spread', the buttons take even columns across the whole row, as under a picture
// grid; 'cards', each group in a round frame as wide as the widest, so they line up in even
// columns; 'end', the lines a long row wraps into keep to the right
// With hoverKey its pointer coming and going is posted to the pane, which shows the tip itself
export function buttonsClient(elements, key, buttons, layout = null, hoverKey = null) {
  // An entry with text and no key is words, not a button, as buttons-client.js draws it
  if (clientsDown()) return elements.Text({ dimColor: true, children: ['⏳ ' + buttons.flatMap((b) => b.group ?? [b]).map((b) => b.text ?? b.label).join('   ')] })
  const room = layout === 'spread'
    ? { width: '100%', props: { buttons, spread: true } }
    : layout === 'cards'
      ? { props: { buttons, cards: true } }
      : layout === 'column'
        ? { props: { buttons, column: true } }
        : { ...(layout === 'grow' ? { flexGrow: 1 } : {}), props: { buttons, ...(layout === 'end' ? { end: true } : {}), ...(hoverKey ? { hoverKey } : {}) } }
  return elements.Client({ key: clientKey(key), ...room, module: './buttons-client.js' })
}

// While the Clients wait for their redraw, a line saying the buttons are paused, atop the pane
// and each tab, and a shorter one atop the band, so the plain text under it doesn't pass for
// buttons that do nothing; the desktop alone has Clients
const busyOn = (e) => e.surface === 'desktop' && clientsDown()
const busyLine = ({ Text }, e, words) => (busyOn(e) ? [Text({ bold: true, wrap: 'truncate-end', children: ['⏳ ' + t(words)] })] : [])
export const clientsBusyLine = (elements, e) => busyLine(elements, e, 'The app is busy, so the buttons are paused. They come back in a moment.')
export const bandBusyLine = (elements, e) => busyLine(elements, e, 'Buttons paused: the app is busy.')
// A tab's tree with the line over it, and the rows the line and its gap take, for the tabs that
// fit their pictures to their rows
const BUSY_GAP = 1
export const busyTabRows = (e) => (busyOn(e) ? 1 + BUSY_GAP : 0)
export function withBusyLine(elements, e, tree) {
  const line = clientsBusyLine(elements, e)
  return line.length > 0 ? elements.Box({ flexDirection: 'column', gap: BUSY_GAP, children: [...line, tree] }) : tree
}

// The columns a framed button takes: its label, the frame and padding, and two to spare, as a
// label's letters may draw wider than the columns counted
export const framedColumns = (label) => cellsOf(label) + 6

// A field to type or paste into, by field-client.js, in a frame as wide as the pane, grey, or
// red with field.alert, what's typed posted under field.key; with the Clients down,
// field.command, the command that does the same, as words
// A field's Client keyed by client if given, so one drawn for another thing starts empty
export function fieldClient(elements, { key, client, command, alert, ...field }) {
  if (clientsDown()) return elements.Text({ dimColor: true, children: [command] })
  return elements.Client({ key: clientKey(client ?? key), module: './field-client.js', width: '100%', props: { frame: FRAME_GREY, post: key, alert: Boolean(alert), ...field } })
}
