// /pokemon photo and the pane's 📷: the scene as it's drawn now, the mon with its foe or its
// party and today's place, its buddies' rows under it, saved as a page under
// ~/.claude/pokemon-photos named by the moment, with a caption, and opened in the browser.

import { claudeDir } from '../backups.js'
import { buddySvg, svgNow } from '../paint.js'
import { levelOf, nameOf } from '../records.js'
import { placeNow } from '../routes.js'
import { S } from '../state.js'
import { openOnHost } from './trainer.js'

const PAGE_HEAD = '<!doctype html>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
const STYLE =
  '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1e1e24;color:#e8e8ee;font:15px system-ui,sans-serif}' +
  'figure{margin:24px;width:min(960px,92vw)}.shot svg{display:block;width:100%;height:auto;image-rendering:pixelated}' +
  'figcaption{margin-top:12px;text-align:center;opacity:.8}</style>\n'

const escaped = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const two = (n) => String(n).padStart(2, '0')

export async function photoCommand($) {
  const dir = await claudeDir($)
  if (!dir) return { text: 'No home folder to save the photo in.' }
  const when = new Date(await $.clock.now())
  const day = when.getFullYear() + '-' + two(when.getMonth() + 1) + '-' + two(when.getDate())
  const time = two(when.getHours()) + ':' + two(when.getMinutes())
  const place = placeNow()
  const caption = [nameOf(S.mon) + ', Lv. ' + levelOf(S.mon), ...(place ? [place.icon + ' ' + place.name] : []), day + ' ' + time].join(' · ')
  const shots = [svgNow(), ...S.buddies.filter((b) => b.shown).map(buddySvg)].map((svg) => '<div class="shot">' + svg + '</div>').join('\n')
  const path = dir + '/pokemon-photos/' + day + '_' + time.replace(':', '-') + '-' + two(when.getSeconds()) + '.html'
  await $.fs.write(path, PAGE_HEAD + '<title>' + escaped(caption) + '</title>\n' + STYLE + '<figure>\n' + shots + '\n<figcaption>' + escaped(caption) + '</figcaption>\n</figure>\n')
  const { exitCode } = await openOnHost($, path)
  return { text: '📷 Photo saved to ' + path + (exitCode === 0 ? ' and opened.' : '.') }
}
