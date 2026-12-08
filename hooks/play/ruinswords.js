// The words on the Ruins of Alph's walls read as they become readable, looked at once a minute:
// a letter or a chamber's mon caught, a save loaded, or another session's catch. Each is read once
// across the sessions, its niche's items given, or owed till the Bag opens, with their toast, or
// the wall's own while owed, and a line in the journal.
import { TICK_MS } from '../constants.js'
import { t } from '../i18n.js'
import { displayName } from '../names.js'
import { ruinsOpen, wordReadable, WORDS, wordsOf } from '../ruins.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { giveBundle, giveOrOwe } from './bag.js'
import { note } from './journaling.js'
import { panesChanged, setDrawn } from './panes.js'
import { claimOnce, restoreSettled } from './saving.js'
import { toast } from './toasts.js'
import { ALPH_WORD_CLAIM_PREFIX, ALPH_WORDS_KEY } from '../storekeys.js'

const CHECK_TICKS = 60000 / TICK_MS

// The words read, as last read here
const wordsRead = () => S.alphWords ?? {}

// Each word claimed for good under its own key, saying when: the session claiming it gives its
// niche, and one finding it claimed but not saved, as two sessions' writes crossed, saves it as
// claimed, giving nothing; none while a restore is under way or landed since the save was read
async function readWalls($) {
  if (!ruinsOpen() || !(await restoreSettled($))) return
  S.alphWords = wordsOf(await $.store.get(ALPH_WORDS_KEY))
  for (const entry of WORDS) {
    if (S.alphWords[entry.word] || !wordReadable(entry)) continue
    const key = ALPH_WORD_CLAIM_PREFIX + entry.word
    const won = await claimOnce($, key, (claim) => claim != null, S.nowMs)
    const at = won ? S.nowMs : (await $.store.get(key))?.value
    if (!(at > 0)) continue
    const read = wordsOf(await $.store.get(ALPH_WORDS_KEY))
    S.alphWords = read[entry.word] ? read : { ...read, [entry.word]: at }
    if (!read[entry.word]) {
      await setDrawn($, ALPH_WORDS_KEY, S.alphWords)
      panesChanged()
    }
    if (won) await nicheOpened($, entry)
  }
}

async function nicheOpened($, entry) {
  const chamber = displayName(entry.mon)
  const reads = t('The wall of the {chamber} chamber at the Ruins of Alph reads {word}', { chamber, word: entry.word.toUpperCase() })
  note($, 'quest', reads, 'unown')
  // Its find tells of itself as it comes, but not owed: the wall does then
  if (!isOpen('bag')) toast($, '🗿 ' + reads)
  const from = t('in a niche of the {chamber} chamber at the Ruins of Alph', { chamber })
  const items = Object.entries(entry.items)
  if (items.length === 1 && items[0][1] === 1) await giveOrOwe($, items[0][0], from, true)
  else await giveBundle($, entry.items, from)
}

// Once a minute while a word is still to read
export async function stepWalls($) {
  if (S.tick % CHECK_TICKS !== 0 || !ruinsOpen() || WORDS.every(({ word }) => wordsRead()[word])) return
  await readWalls($)
}
