// The ids the desktop's panes are opened and drawn under: the mon's own pane, each tab, and the
// Ranch on the band, which keeps its tree under one too.

// /pokemon pane moves the scene from the band into a pane, docked beside the transcript in
// the fullscreen layout so Claude's replies keep the rest of the screen. It's drawn there
// once the surface places it; until then the band goes on drawing it.
export const PANE_ID = 'pokemon'
// /pokemon dex on the desktop also opens the Pokédex in a pane of its own, as a grid
export const DEX_PANE_ID = 'pokedex'
// The journal of what happened to your mons, a pane of its own on the desktop too
export const JOURNAL_PANE_ID = 'journal'
// Your box as a grid on the desktop, where a click shows a mon or makes it a buddy
export const BOX_PANE_ID = 'box'
// The year in review, a tab of its own on the desktop
export const YEAR_PANE_ID = 'year'
// The bag's items as tiles, where a click uses one on a mon
export const BAG_PANE_ID = 'bag'
// Every setting with a button, a tab of its own on the desktop
export const SETTINGS_PANE_ID = 'settings'
// What the latest updates added, a tab of its own on the desktop
export const NEWS_PANE_ID = 'whatsnew'
// The berry garden's plots, a tab of its own on the desktop
export const GARDEN_PANE_ID = 'garden'
// The gyms and their badges, a tab of its own on the desktop
export const GYMS_PANE_ID = 'gyms'
// Kanto's map in a tab of its own, with Fast Travel, while the Pokédex leaves it out
export const MAP_PANE_ID = 'map'
// The Ranch, the box's mons on a meadow, opened from the Box
export const RANCH_PANE_ID = 'ranch'
// The Ranch on the band, its own count drawing it again as the meadow moves
export const RANCH_BAND_ID = 'ranchband'
// The party, the mon on show, and the buddies, with their HP and what they're up to
export const PARTY_PANE_ID = 'party'
// The Trainer Card, simple, with its theme and the full card a button away
export const CARD_PANE_ID = 'card'
// Your trainer's look made, a tab of its own, opened in front and closed by its ✔ Done
export const LOOK_PANE_ID = 'look'
// Friends and Mystery Gift, codes to copy and fields to paste a friend's in
export const FRIENDS_PANE_ID = 'friends'
// Professor Oak's Lab: his lab drawn, his tip of the day, rating, research desk, quiz shelf, notes
export const LAB_PANE_ID = 'lab'
// Your room in Pallet Town: you, your mon, Mom now and then, the decorations earned, and the TV
export const ROOM_PANE_ID = 'room'
// What Johto brings, in small frames, where setting off for it is decided
export const JOHTO_PANE_ID = 'johtointro'
// Professor Elm's line: his riddle and a panel's puzzle from the Ruins of Alph, while one waits
export const ELM_PANE_ID = 'elm'
// Lenny's notebook of rumours, opened from the Journal
export const RUMOURS_PANE_ID = 'rumours'
// The mon's diary, opened from the Journal
export const DIARY_PANE_ID = 'diary'
