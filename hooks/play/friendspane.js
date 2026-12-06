// The Friends tab beside the mon's on the desktop: your friend code to copy, one field for a
// friend's code or what they sent, your friends with how far along they are and your bond, a
// cheer for each; and Mystery Gift, today's box with its note, the line to send
// a friend copied at a press, and a thank-you for a box opened. Cozy mode sets it aside.

import { friendKey, rankOf, statsWords } from '../friends.js'
import { clientsDown } from '../clients.js'
import { displayName } from '../names.js'
import { buttonsClient, fieldClient, FRAME_GREY } from './buttons.js'
import { keptWords, NOTE_WORDS } from './gifting.js'
import { sectionBreak } from './panes.js'
import { t } from '../i18n.js'
import { opensAt } from '../trainerlevel.js'


// data: { code, friends, bonds, giftOpen, held, gift: { code, note } or null, thanks, noteTyped, asking }:
// bonds the points by trainer number, held the boxes Mom keeps, thanks whether a box was opened today to thank for,
// noteTyped the characters typed in the note's field, and asking the key of the friend whose ✕
// waits for a yes
export function friendsScreen(elements, { code, friends, bonds, giftOpen, held, gift, thanks, noteTyped, asking, columns }) {
  const { Box, Text } = elements
  // A friend's partner and name, how far along they are, and your bond, from a code with their
  // trainer number, which a cheer needs too
  const friendRow = (f, i) =>
    Box({
      flexDirection: 'row',
      gap: 1,
      alignItems: 'center',
      children: [
        Box({
          flexDirection: 'column',
          flexShrink: 1,
          children: [
            Text({ children: [f.name + ' · ' + (f.variant === 'shiny' ? 'shiny ' : '') + displayName(f.mon) + (f.trainer ? ' · 💞 ' + t(rankOf(bonds[f.trainer] ?? 0).name) : '')] }),
            ...(statsWords(f) ? [Text({ dimColor: true, children: [statsWords(f)] })] : []),
          ],
        }),
        buttonsClient(elements, 'friend-row-' + i, [...(f.trainer ? [{ key: 'friend-cheer-' + friendKey(f), label: t('📣 Cheer'), frame: FRAME_GREY }] : []), { key: 'friend-remove-' + friendKey(f), label: '✕', plain: true }]),
      ],
    })
  // A friend's ✕ asks first, as a trade does, right under the friend, gone for good once taken off
  const ask = (f) => [
    Text({ color: 'warning', children: [t('Remove {name} from your friends?', { name: f.name })] }),
    buttonsClient(elements, 'friend-ask', [
      { key: 'friend-removeyes-' + asking, label: t('✕ Yes, remove'), variant: 'primary', frame: FRAME_GREY },
      { key: 'friend-removeno', label: t('Cancel'), plain: true },
    ]),
  ]
  const friendRows = friends.flatMap((f, i) => [friendRow(f, i), ...(friendKey(f) === asking ? ask(f) : [])])
  const friendsPart = [
    sectionBreak(elements, t('💌 FRIENDS'), columns),
    Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [Text({ children: [t('Your code: {code}', { code })] }), buttonsClient(elements, 'friend-copy', [{ key: 'friend-copy', label: t('📋 Copy'), frame: FRAME_GREY }])] }),
    Text({ dimColor: true, children: [t('Send it to a friend, and their partner drops by your scene once a day at most while you work. Paste below what a friend sends you: their code adds them, and a Mystery box, a thank-you, or a cheer opens.')] }),
    fieldClient(elements, { key: 'friendLine', icon: '🤝', placeholder: t("A friend's code, or what they sent"), button: t('📥 Add or open'), command: t('/pokemon friend <code> adds a friend, and /pokemon redeem <code> opens what a friend sent.') }),
    ...(friendRows.length > 0 ? friendRows : [Text({ dimColor: true, children: [t('No friends yet.')] })]),
  ]
  const tooLong = noteTyped > NOTE_WORDS
  // A box opened today, a thank-you to send back for it, Mom keeping the box or not
  const thanksButton = thanks ? [buttonsClient(elements, 'gift-thanks', [{ key: 'gift-thanks', label: t("💌 Copy a thank-you for today's box"), frame: FRAME_GREY }])] : []
  const kept = held > 0 ? [Text({ children: ['🎁 ' + keptWords(held)] })] : []
  const giftPart = !giftOpen
    ? [sectionBreak(elements, t('🎁 MYSTERY GIFT'), columns), Text({ dimColor: true, children: [t('Making Mystery boxes for friends opens with the Bag, at Trainer Lv. {level}. You can take one a friend sends you already: Mom keeps it till then.', { level: opensAt('bag') })] }), ...kept, ...thanksButton]
    : [
        sectionBreak(elements, t('🎁 MYSTERY GIFT'), columns),
        gift
          ? Text({ children: [t("Today's box: {code}", { code: gift.code }) + (gift.note ? ' · 💌 ' + gift.note : '')] })
          : Text({ dimColor: true, children: [t('One box a day to send a friend, a note with it if you like.')] }),
        Box({
          flexDirection: 'column',
          children: [
            fieldClient(elements, { key: 'giftNote', icon: '✏️', placeholder: t('A note to send with it'), button: t('💌 Set note'), counts: true, alert: tooLong, command: t('/pokemon gift <words> sets a note.') }),
            // How much of the note's room is typed, and past it, red, that it's too long; with the
            // Clients down there's no field to count
            ...(clientsDown() ? [] : [Box({
              flexDirection: 'row',
              justifyContent: 'flex-end',
              columnGap: 1,
              paddingX: 2,
              children: [
                ...(tooLong ? [Text({ color: 'error', children: [t('The note is too long, cut at {n} characters', { n: NOTE_WORDS })] })] : []),
                Text({ dimColor: !tooLong, color: tooLong ? 'error' : undefined, children: [noteTyped + '/' + NOTE_WORDS] }),
              ],
            })]),
          ],
        }),
        gift
          ? Box({
              flexDirection: 'row',
              gap: 1,
              alignItems: 'center',
              children: [
                buttonsClient(elements, 'gift-actions', [{ key: 'gift-copy-line', label: t('📋 Copy line'), frame: FRAME_GREY }, { key: 'gift-copy-code', label: t('📋 Copy code'), frame: FRAME_GREY }]),
              ],
            })
          : buttonsClient(elements, 'gift-actions', [{ key: 'gift-make', label: t("🎁 Make today's box"), variant: 'primary', frame: FRAME_GREY }]),
        ...thanksButton,
      ]
  return Box({ flexDirection: 'column', gap: 1, children: [...friendsPart, ...giftPart] })
}
