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

const heading = ({ Text }, words) => Text({ bold: true, children: [words.toUpperCase()] })

// data: { code, friends, bonds, giftOpen, gift: { code, note } or null, thanks, noteTyped }:
// bonds the points by trainer number, thanks whether a box was opened today to thank for, and
// noteTyped the characters typed in the note's field
export function friendsScreen(elements, { code, friends, bonds, giftOpen, gift, thanks, noteTyped, columns }) {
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
            Text({ children: [f.name + ' · ' + (f.variant === 'shiny' ? 'shiny ' : '') + displayName(f.mon) + (f.trainer ? ' · 💞 ' + rankOf(bonds[f.trainer] ?? 0).name : '')] }),
            ...(statsWords(f) ? [Text({ dimColor: true, children: [statsWords(f)] })] : []),
          ],
        }),
        buttonsClient(elements, 'friend-row-' + i, [...(f.trainer ? [{ key: 'friend-cheer-' + friendKey(f), label: '📣 Cheer', frame: FRAME_GREY }] : []), { key: 'friend-remove-' + friendKey(f), label: '✕', plain: true }]),
      ],
    }),
  )
  const friendsPart = [
    heading(elements, 'Friends'),
    Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [Text({ children: ['Your code: ' + code] }), buttonsClient(elements, 'friend-copy', [{ key: 'friend-copy', label: '📋 Copy', frame: FRAME_GREY }])] }),
    Text({ dimColor: true, children: ["Send it to a friend. Add theirs below, and their partner drops by your scene once a day at most while you work."] }),
    fieldClient(elements, { key: 'friendCode', icon: '🤝', placeholder: "A friend's FRND-… code", button: '➕ Add', command: '/pokemon friend <code> adds a friend.' }),
    ...(friendRows.length > 0 ? friendRows : [Text({ dimColor: true, children: ['No friends yet.'] })]),
    Text({ dimColor: true, children: ['Open what a friend sent you: a Mystery box, a thank-you, or a cheer.'] }),
    fieldClient(elements, { key: 'redeemLine', icon: '🎁', placeholder: 'The line a friend sent', button: '📥 Open', command: '/pokemon redeem <code> opens what a friend sent.' }),
  ]
  const tooLong = noteTyped > NOTE_WORDS
  const giftPart = !giftOpen
    ? [sectionBreak(elements, '🎁 MYSTERY GIFT', columns), Text({ dimColor: true, children: ['Mystery boxes open with the Bag.'] })]
    : [
        sectionBreak(elements, '🎁 MYSTERY GIFT', columns),
        gift
          ? Text({ children: ["Today's box: " + gift.code + (gift.note ? ' · 💌 ' + gift.note : '')] })
          : Text({ dimColor: true, children: ['One box a day to send a friend, a note with it if you like.'] }),
        Box({
          flexDirection: 'column',
          children: [
            fieldClient(elements, { key: 'giftNote', icon: '✏️', placeholder: 'A note to send with it', button: '💌 Set note', counts: true, alert: tooLong, command: '/pokemon gift <words> sets a note.' }),
            // How much of the note's room is typed, and past it, red, that it's too long; with the
            // Clients down there's no field to count
            ...(clientsDown() ? [] : [Box({
              flexDirection: 'row',
              justifyContent: 'flex-end',
              columnGap: 1,
              paddingX: 2,
              children: [
                ...(tooLong ? [Text({ color: 'error', children: ['The note is too long, cut at ' + NOTE_WORDS + ' characters'] })] : []),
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
                Text({ children: ['📋 Copy'] }),
                buttonsClient(elements, 'gift-actions', [{ key: 'gift-copy-line', label: 'Redeem line', frame: FRAME_GREY }, { key: 'gift-copy-code', label: 'Redeem code', frame: FRAME_GREY }]),
              ],
            })
          : buttonsClient(elements, 'gift-actions', [{ key: 'gift-make', label: "🎁 Make today's box", variant: 'primary', frame: FRAME_GREY }]),
        // A box opened today, a thank-you to send back for it
        ...(thanks ? [buttonsClient(elements, 'gift-thanks', [{ key: 'gift-thanks', label: "💌 Copy a thank-you for today's box", frame: FRAME_GREY }])] : []),
      ]
  return Box({ flexDirection: 'column', gap: 1, children: [Text({ bold: true, children: ['💌 Friends'] }), ...friendsPart, ...giftPart] })
}
