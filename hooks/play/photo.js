// /pokemon photo and the pane's 📷: the scene as it's drawn now, the mon with its foe or its
// party and today's place, its buddies' rows under it, saved as a page under
// ~/.claude/pokemon-photos named by the moment, with a caption, and opened in the browser. The
// Trainer Cards saved go in a folder of their own in it, so the pictures are all in one place.

import { claudeDir } from '../backups.js'
import { buddySvg, svgNow } from '../paint.js'
import { levelOf, nameOf } from '../records.js'
import { visitNow } from '../routes.js'
import { S } from '../state.js'
import { openOnHost } from './trainer.js'
import { t } from '../i18n.js'
import { buttonsClient } from '../clients.js'

const PAGE_HEAD = '<!doctype html>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
const STYLE =
  '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1e1e24;color:#e8e8ee;font:15px system-ui,sans-serif}' +
  'figure{margin:24px;width:min(960px,92vw)}.shot svg{display:block;width:100%;height:auto;image-rendering:pixelated}' +
  'figcaption{margin-top:12px;text-align:center;opacity:.8}</style>\n'

const escaped = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const two = (n) => String(n).padStart(2, '0')

// The folder the photos go in, and the Trainer Cards' folder in it, or null with no home folder
export async function photosDir($) {
  const dir = await claudeDir($)
  return dir ? dir + '/pokemon-photos' : null
}
export async function cardsDir($) {
  const dir = await photosDir($)
  return dir ? dir + '/trainer-cards' : null
}

export async function photoCommand($) {
  const place = visitNow()
  const shots = [svgNow(), ...S.buddies.filter((b) => b.shown).map(buddySvg)].map((svg) => '<div class="shot">' + svg + '</div>')
  return savePhoto($, shots, [nameOf(S.mon) + ', Lv. ' + levelOf(S.mon), ...(place ? [place.icon + ' ' + place.name] : [])])
}

// A tab's picture in its layers as a photo's shot: the back, what moves over it, and the light
export function layeredShot(back, front, light, above = null) {
  const over = (svg) => '<div style="position:absolute;inset:0">' + svg + '</div>'
  return '<div class="shot" style="position:relative">' + back + over(front) + (above ? over(above) : '') + (light ? over(light) : '') + '</div>'
}
// A tab's 📷, a small thing in its bottom corner, words over it while the pointer is, as hover posts
export function photoCorner(elements, { key, hover, words }) {
  const { Box, Text } = elements
  const tip = words ? [Box({ position: 'absolute', top: -1, right: 0, children: [Text({ dimColor: true, wrap: 'truncate-end', children: [words] })] })] : []
  return Box({ flexDirection: 'row', justifyContent: 'flex-end', position: 'relative', children: [buttonsClient(elements, key, [{ key, label: '📷', dimColor: true }], null, hover), ...tip] })
}
// The tip a tab shows as the pointer comes over name or leaves it, from the one shown now
export const tipAfter = (now, name, over) => (over ? name : now === name ? null : now)

// A photo saved as a page, its shots one under another, its caption the words given and the
// moment, named by the moment, and opened in the browser
export async function savePhoto($, shots, words) {
  const dir = await photosDir($)
  if (!dir) return { text: t('No home folder to save the photo in.') }
  const when = new Date(await $.clock.now())
  const day = when.getFullYear() + '-' + two(when.getMonth() + 1) + '-' + two(when.getDate())
  const time = two(when.getHours()) + ':' + two(when.getMinutes())
  const caption = [...words, day + ' ' + time].join(' · ')
  const path = dir + '/' + day + '_' + time.replace(':', '-') + '-' + two(when.getSeconds()) + '.html'
  await $.fs.write(path, PAGE_HEAD + '<title>' + escaped(caption) + '</title>\n' + STYLE + '<figure>\n' + shots.join('\n') + '\n<figcaption>' + escaped(caption) + '</figcaption>\n</figure>\n')
  const { exitCode } = await openOnHost($, path)
  return { text: t(exitCode === 0 ? '📷 Photo saved to {path} and opened.' : '📷 Photo saved to {path}.', { path }) }
}
