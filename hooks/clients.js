import { S } from './state.js'

// The desktop runs every Client of the plugin in one frame, which under a heavy load may not
// start within the app's ten seconds, or is dropped for an answer too late. Each Client
// holding it then shows the fault until it's drawn anew, and only a new Client asks for a
// fresh frame. So each Client's key carries the frame's generation, and a new generation, as
// a fault the desktop reports moves it to (play/buttons.js), draws them all anew in a fresh
// frame. Generation 0 keeps the keys as given.
export const clientKey = (key) => (S.clientGen === 0 ? key : key + '~' + S.clientGen)

// While a fault waits for its redraw, as it does through a busy turn, no Client is drawn, so
// none shows the desktop's fault in its place: buttons are drawn as plain text, and the spots
// over the pictures not at all, until the next generation is drawn
export const clientsDown = () => S.clientsFaulted
