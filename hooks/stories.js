import { TICK_MS } from './constants.js'
import { displayName } from './names.js'
import { S } from './state.js'
import { pad2 } from './texts.js'
import { t } from './i18n.js'

// The story of a special mon's coming, kept with its first catch in the Pokédex: why it came,
// as the moment that brought it left it, the project the session worked in, and the first
// words of the prompt last sent. Like "Came when Claude first used the skill
// translate, in my-app, as you asked: "Add a Czech locale to the…"".

// The prompt's words kept, past which it's cut with an ellipsis
const PROMPT_CHARS = 60

// A time taken, like "1 min 40 s" or "2 h 5 min"
function duration(ms) {
  const total = Math.round(ms / 1000)
  const [h, m, s] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60]
  if (h > 0) return h + ' h' + (m > 0 ? ' ' + m + ' min' : '')
  return m + ' min' + (s > 0 ? ' ' + s + ' s' : '')
}

// A tool, a skill as skill:<name>, as its name reads to a person: long in a sentence, like
// "the MCP tool search (github)", and short in a list, like "search (github)"
export function toolLabel(tool) {
  if (tool.startsWith('skill:')) return { long: t('the skill {name}', { name: tool.slice('skill:'.length) }), short: tool.slice('skill:'.length) + ' (skill)' }
  const [, server, name] = tool.match(/^mcp__(.+?)__(.+)$/) ?? []
  return server ? { long: t('the MCP tool {name} ({server})', { name, server }), short: name + ' (' + server + ')' } : { long: tool, short: tool }
}

// A file's path from the project down, or its last two parts when it lies elsewhere
function fileText(file, cwd) {
  const path = file.replaceAll('\\', '/')
  const root = (cwd ?? '').replaceAll('\\', '/').replace(/\/?$/, '/')
  if (root !== '/' && path.toLowerCase().startsWith(root.toLowerCase())) return path.slice(root.length)
  return path.split('/').slice(-2).join('/')
}

const dayText = (ms) => new Date(ms).getFullYear() + '-' + pad2(new Date(ms).getMonth() + 1) + '-' + pad2(new Date(ms).getDate())

// Why each special mon came, from the facts read as it came
const REASONS = {
  snorlax: (f) => t('Came to sleep in the way with the context {percent}% full', { percent: f.percent }),
  mew: (f) => t('Came on answered turn {turns}', { turns: f.turns }),
  mewtwo: () => t('Came once every other mon was caught'),
  porygon: (f) => t('Came when Claude first used {tool}', { tool: toolLabel(f.tool).long }),
  abra: (f) => t('Came after Claude thought for {time}', { time: duration(f.thoughtMs) }),
  omanyte: (f) => t('Dug up from {file}, untouched since {day}', { file: fileText(f.file, f.cwd), day: dayText(f.fileAt) }),
  dratini: (f) => t('Came after {time} of work with no failed call', { time: duration(f.cleanMs) }),
  zapdos: (f) => t('Came in the rain, after {n} failed calls', { n: f.fails }),
  articuno: () => t("Came in Winter's snow"),
  moltres: (f) => t("Came with the fireworks of New Year's {year}", { year: f.year }),
  lapras: () => t('Came on a Friday afternoon'),
  gyarados: (f) => t('Came in a downpour of {n} errors', { n: f.fails }),
  ditto: (f) => t('Hid as a wild {name} until it was found out', { name: displayName(f.disguise) }),
}
REASONS.kabuto = REASONS.omanyte
REASONS.aerodactyl = REASONS.omanyte

// The project a session works in, the last part of its folder, or '' with none
export const projectOf = (cwd) => (cwd ? cwd.replaceAll('\\', '/').replace(/\/$/, '').split('/').pop() : '')

// The prompt as one line, cut to PROMPT_CHARS
function promptText(prompt) {
  const line = prompt.replace(/\s+/g, ' ').trim()
  return line.length > PROMPT_CHARS ? line.slice(0, PROMPT_CHARS - 1).trimEnd() + '…' : line
}

// The story of mon's coming from facts: the reason's own, and cwd and prompt for where it
// came. Null for a mon that comes of no reason.
export function storyOf(mon, facts) {
  // One that came at today's place, its legendary mon, says where
  const reason = facts.place ? (f) => t('Came at {place}', { place: f.place }) : REASONS[mon]
  if (!reason) return null
  const project = projectOf(facts.cwd)
  const where = project ? t(', in {project}', { project }) : ''
  const asked = facts.prompt?.trim() ? t(', as you asked: "{prompt}"', { prompt: promptText(facts.prompt) }) : ''
  return reason(facts) + where + asked
}

// The story of mon's coming now, from what the session has read of its moments, with
// extra facts the caller holds: turns for Mew, disguise for Ditto
export function storyNow(mon, ms, extra = {}) {
  const date = new Date(ms)
  return storyOf(mon, {
    cwd: S.cwd,
    prompt: S.lastPrompt,
    percent: S.contextPercent,
    tool: S.newToolName,
    thoughtMs: S.longThoughtMs,
    file: S.oldFile?.file,
    fileAt: S.oldFile?.at,
    cleanMs: (S.tick - S.cleanSince) * TICK_MS,
    fails: S.failedAt.length,
    // The fireworks of the night of Dec 31 are the next year's
    year: date.getFullYear() + (date.getMonth() === 11 ? 1 : 0),
    ...extra,
  })
}
