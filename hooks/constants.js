// The band's clock, and the timings and sizes its parts share

export const TICK_MS = 50
// A gap between a session's beats longer than this was time off, as a sleeping laptop leaves
export const OFF_AFTER_MS = 60 * 1000
// A turn spanning a night's wait or a sleeping laptop counts an hour of work at most
export const LONGEST_TURN_MS = 60 * 60 * 1000
// How long a mon that ran away stays away before it may come back
export const RUNAWAY_BACK_MS = 30 * 60 * 1000
// A sprite's palette, a color to a letter in this order, as frames, fetched mons, and the eyes
// read them
export const PALETTE_LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
// CSS pixels per sprite pixel on the desktop
export const PIXEL_PX = 4
// The most CSS pixels a scene's pixel takes on the desktop at the big /pokemon monsize, and
// about how many a cell of its text is wide, so a pane wider than the scene drawn so widens
// the scene instead
export const SCENE_MAX_PX = 7.92
export const DESKTOP_CELL_PX = 8
// About how many CSS pixels a row of the desktop's text is tall, a little under its line, so
// the rows counted for a picture's pixels are never too few
export const DESKTOP_LINE_PX = 16
// Image pixels per sprite pixel. The terminal scales the Image to its box, so sending
// each pixel as a block keeps its edges sharp.
export const IMAGE_UP = 4
// How long a terminal that drew an Image's alt gets half blocks before the Image is asked
// for again, from the first wait to the longest
export const IMAGE_WAIT_TICKS = [(2 * 1000) / TICK_MS, (5 * 60 * 1000) / TICK_MS]
export const MOVE_TICKS = 3
export const HOP_TICKS = 12
export const SLEEP_AFTER_MS = 5 * 60 * 1000
export const REST_TICKS = [60, 160]
export const STRIP_COLUMNS = 40
export const HEAD_ROWS = 1
export const HEAD_PIXELS = 8
export const DEFAULT_COLOR = 0x01000000
export const HEART_COUNT = 7
export const HEART_GAP_TICKS = 7
export const HEART_RISE_TICKS = 3
export const PET_TICKS = 60
export const FALL_TICKS = 2
export const EAT_TICKS = 30
export const YUM_TICKS = 30
export const FLINCH_TICKS = 24
export const SHAKE_TICKS = 12
export const DRIP_TICKS = 8

// The tools that run commands in a shell, whichever the system uses
export const SHELL_TOOLS = ['Bash', 'PowerShell']
