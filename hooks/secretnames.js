// The names the welcome knows, case and spaces round them aside: an Ash oversleeps the three
// starters, and an Ash, a Misty, a Brock, or a Blue starts in their look, their names from the
// faraway lands too; Professor Oak greets a Red, as quiet as ever, and a Blue or a Gary, his
// grandson's name, his own way. In the welcome alone he has a word for a few more: his own name,
// Jessie's and James's, MissingNo., Gold and Silver from the region to the west, Bill, who once
// turned into a Clefairy, a Pikachu, a Claude, the heroes of other games, and a name typed by
// mashing the keyboard.

export const nameKey = (name) => String(name ?? '').trim().toLowerCase()

const ASH_NAMES = ['ash', 'ash ketchum']
export const overslept = (name) => ASH_NAMES.includes(nameKey(name))

// Your rival's names, Blue and as the faraway lands call him, which Professor Oak can't quite place
const RIVAL_NAMES = ['blue', 'gary', 'gary oak', 'shigeru']
// The built-in look (play/outfits.js) each name dresses you in
const DRESSED_BY_NAME = new Map([
  ...[...ASH_NAMES, 'satoshi'].map((name) => [name, 'ash']),
  ...['misty', 'kasumi'].map((name) => [name, 'misty']),
  ...['brock', 'takeshi'].map((name) => [name, 'brock']),
  ...RIVAL_NAMES.map((name) => [name, 'blue']),
])
export const dressedAs = (name) => DRESSED_BY_NAME.get(nameKey(name)) ?? null

export const isRed = (name) => nameKey(name) === 'red'
export const isRival = (name) => RIVAL_NAMES.includes(nameKey(name))

const WELCOME_NAMES = new Map([
  ...['oak', 'professor oak', 'prof. oak', 'prof oak', 'samuel oak'].map((name) => [name, 'oak']),
  ...['jessie', 'james'].map((name) => [name, 'rocket']),
  ...['missingno', 'missingno.', 'missing no'].map((name) => [name, 'missingno']),
  ...['gold', 'silver'].map((name) => [name, 'johto']),
  ['bill', 'bill'],
  ['mario', 'mario'],
  ['luigi', 'luigi'],
  ['link', 'link'],
  ...['zelda', 'princess zelda'].map((name) => [name, 'zelda']),
  ...['peach', 'princess peach'].map((name) => [name, 'peach']),
  ['bowser', 'bowser'],
  ['yoshi', 'yoshi'],
  ...['donkey kong', 'dk'].map((name) => [name, 'dk']),
  ['kirby', 'kirby'],
  ...['samus', 'samus aran'].map((name) => [name, 'samus']),
  ...['ganondorf', 'ganon'].map((name) => [name, 'ganondorf']),
  ...['sonic', 'sonic the hedgehog'].map((name) => [name, 'sonic']),
  ...['pac-man', 'pacman', 'pac man'].map((name) => [name, 'pacman']),
  ['steve', 'steve'],
  ...['geralt', 'geralt of rivia', 'geralt z rivii'].map((name) => [name, 'geralt']),
  ...['snake', 'solid snake'].map((name) => [name, 'snake']),
  ...['master chief', 'chief'].map((name) => [name, 'chief']),
  ...['gordon', 'freeman', 'gordon freeman'].map((name) => [name, 'gordon']),
  ...['cloud', 'cloud strife'].map((name) => [name, 'cloud']),
  ['kratos', 'kratos'],
  ...['satoshi', 'kasumi', 'takeshi'].map((name) => [name, 'faraway']),
  ['pikachu', 'pikachu'],
  ...['claude', 'klaudiusz'].map((name) => [name, 'claude']),
  ['janusz', 'janusz'],
  ...['lara', 'lara croft'].map((name) => [name, 'lara']),
  ...['crash', 'crash bandicoot'].map((name) => [name, 'crash']),
  ...['asdf', 'asd', 'qwerty', 'qwertz', 'qwe', 'zxc', 'asdfgh', 'asdfghjkl'].map((name) => [name, 'keyboard']),
])
// A name of one letter over and over, like aaa, as a keyboard mashed gives too
const MASHED = /^(.)\1{2,}$/u
// Every kind of name the welcome has a word for, each with its words in play/trainer.js
export const WELCOME_IDS = [...new Set(WELCOME_NAMES.values())]
// Which of the welcome's own names this is, or null
export const welcomeSecret = (name) => WELCOME_NAMES.get(nameKey(name)) ?? (MASHED.test(nameKey(name)) ? 'keyboard' : null)
