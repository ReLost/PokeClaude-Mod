// The Friends tab beside the mon's on the desktop: your friend code to copy, a field for a
// friend's, your friends with how far along they are and your bond, a cheer for each, and a
// field for what a friend sent; and Mystery Gift, today's box with its note, the line to send
// a friend copied at a press, and a thank-you for a box opened. Cozy mode sets it aside.

import { friendKey, rankOf, statsWords } from '../friends.js'
import { clientsDown } from '../clients.js'
import { displayName } from '../names.js'
import { buttonsClient, fieldClient, FRAME_GREY } from './buttons.js'
import { NOTE_WORDS } from './gifting.js'
import { sectionBreak } from './panes.js'
import { t } from '../i18n.js'
import { opensAt } from '../trainerlevel.js'


// data: { code, friends, bonds, giftOpen, gift: { code, note } or null, thanks, noteTyped, asking }:
// bonds the points by trainer number, thanks whether a box was opened today to thank for,
// noteTyped the characters typed in the note's field, and asking the key of the friend whose ✕
// waits for a yes
export function friendsScreen(elements, { code, friends, bonds, giftOpen, gift, thanks, noteTyped, asking, columns }) {
  const { Box, Text } = elements
  // A friend's partner and name, how far along they are, and your bond, from a code with their
  // trainer number, which a cheer needs too
  const friendRows = friends.map((f, i) =>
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
    }),
  )
  // A friend's ✕ asks first, as a trade does, the friend gone for good once taken off
  const asked = friends.find((f) => friendKey(f) === asking)
  const ask = asked
    ? [
        Text({ children: [t('Remove {name} from your friends?', { name: asked.name })] }),
        buttonsClient(elements, 'friend-ask', [
          { key: 'friend-removeyes-' + asking, label: t('✕ Yes, remove'), variant: 'primary', frame: FRAME_GREY },
          { key: 'friend-removeno', label: t('Cancel'), plain: true },
        ]),
      ]
    : []
  const friendsPart = [
    sectionBreak(elements, t('💌 FRIENDS'), columns),
    Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [Text({ children: [t('Your code: {code}', { code })] }), buttonsClient(elements, 'friend-copy', [{ key: 'friend-copy', label: t('📋 Copy'), frame: FRAME_GREY }])] }),
    Text({ dimColor: true, children: [t('Send it to a friend. Add theirs below, and their partner drops by your scene once a day at most while you work.')] }),
    fieldClient(elements, { key: 'friendCode', icon: '🤝', placeholder: t("A friend's FRND-… code"), button: t('➕ Add'), command: t('/pokemon friend <code> adds a friend.') }),
    ...(friendRows.length > 0 ? friendRows : [Text({ dimColor: true, children: [t('No friends yet.')] })]),
    ...ask,
    Text({ dimColor: true, children: [t('Open what a friend sent you: a Mystery box, a thank-you, or a cheer.')] }),
    fieldClient(elements, { key: 'redeemLine', icon: '🎁', placeholder: t('The line a friend sent'), button: t('📥 Open'), command: t('/pokemon redeem <code> opens what a friend sent.') }),
  ]
  const tooLong = noteTyped > NOTE_WORDS
  const giftPart = !giftOpen
    ? [sectionBreak(elements, t('🎁 MYSTERY GIFT'), columns), Text({ dimColor: true, children: [t('Mystery boxes open with the Bag, at Trainer Lv. {level}.', { level: opensAt('bag') })] })]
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
        // A box opened today, a thank-you to send back for it
        ...(thanks ? [buttonsClient(elements, 'gift-thanks', [{ key: 'gift-thanks', label: t("💌 Copy a thank-you for today's box"), frame: FRAME_GREY }])] : []),
      ]
  return Box({ flexDirection: 'column', gap: 1, children: [...friendsPart, ...giftPart] })
}
