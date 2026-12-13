// Now and then the Unown letters floating over the Ruins of Alph line up into a word in the sky,
// for one of their periods in about SKY_ODDS: a word in the mod's language whose letters are all
// in your Unown Report, picked by the period, the same in every session. Once ever, a few words
// seen in, it's two rows instead: POKE in the sky, CLAUDE under the buildings. On a day of an event
// the mod knows, the word is one for the day; after midnight till NIGHT_UNTIL, a sleepy one; the
// first word period after a commit or a push spells commit, after tests that pass test; and about
// one word in SHINY_ODDS comes in shiny colors.
import { rnd } from './effects/draw.js'
import { hasGlyph } from './unown.js'

const SKY_ODDS = 1 / 12
const SHINY_ODDS = 1 / 50
const SALT = 41
const pool = (text) => text.split(/\s+/).filter(Boolean)
// Each word Unown's glyphs spell, a to z, ! and ?, at most ten, as a row fits the sky
export const SKY_WORDS = {
  en: pool(`hello hi! hey! alph ruins unown secret mystery riddle puzzle ancient legend stone tablet
    glyph symbol letters spell magic dream sleep awake who? why? where? when? how? what? yes! no!
    maybe? look! listen wait! hush quiet hidden echo shadow sun moon stars sky night dawn dusk rain
    wind storm cloud sea river grass forest cave tower bell gate door key map path home friend team
    trainer pokemon ball berry egg fossil amber helix dome johto kanto hoenn elm oak lugia suicune
    celebi thanks sorry oops! wow! yawn snack nap coffee tea book notebook pencil spiral circle
    psychic bug debug commit merge branch deploy refactor test build code loop error patch hello?
    treasure explore discovery adventure journey hope wonder gold silver crystal`),
  pl: pool(`hej! siema! alph ruiny unown sekret zagadka tajemnica legenda tablica znak symbol litera
    czar magia sen marzenie noc zmierzch kto? co? gdzie? kiedy? jak? dlaczego? tak! nie! patrz!
    czekaj! cicho cisza echo cienie gwiazda gwiazdy niebo deszcz wiatr burza chmura morze rzeka
    trawa las jaskinia dzwon brama drzwi klucz mapa dom trener pokemon pokeball jagoda jajo
    skamielina bursztyn helix dome johto kanto hoenn elm oak lugia suicune celebi ojej! oho! wow!
    ziew drzemka kawa herbata notatka notes spirala bug debug kod commit merge test build testy
    kompilacja skarb skarby ukryte tajne labirynt komnata podziemia runy misterium przygoda pikachu
    alfabet szyfr duch duchy wiosna lato zima woda ziemia powietrze halo? hop! uwaga! srebro
    odkrycie`),
}
// The words for the days of events, by the event's name
export const OCCASION_WORDS = {
  'New Year': { en: pool('cheers! hooray! fireworks newyear midnight party!'), pl: pool('sylwester fajerwerki szampan nowyrok hura! toast') },
  Halloween: { en: pool('boo! spooky ghost pumpkin candy trick treat'), pl: pool('buu! dynia duch cukierek psikus strach') },
  Winter: { en: pool('snow merry jingle cocoa sleigh present gift'), pl: pool('gwiazdka choinka prezent bombka kakao sanki renifer') },
  "Valentine's Day": { en: pool('love heart xoxo kiss hug crush'), pl: pool('kocham serce buziak serduszko walentynka') },
  'Pokémon Day': { en: pool('pokemon pikachu gotcha! kanto starter'), pl: pool('pokemon pikachu kanto starter pokedex') },
  'April Fools': { en: pool('gotcha! prank joke haha! lol! oops!'), pl: pool('psikus! haha! hihi! figiel') },
  'Fat Thursday': { en: pool('donut donuts sweet yum! sugar'), pl: pool('faworki chrust lukier mniam! cukier') },
  'Dyngus Day': { en: pool('splash! water wet! soaked bucket'), pl: pool('chlust! woda mokro! wiadro dyngus plusk!') },
  "Children's Day": { en: pool('play toys fun! yay! games'), pl: pool('zabawa zabawki hura! gry frajda') },
  "Programmers' Day": { en: pool('code debug compile hacker coffee bits'), pl: pool('kod debug kompilacja bity kawa program') },
  Birthday: { en: pool('happy cake party! candles hooray! wish'), pl: pool('stolat! tort impreza! prezent urodziny balony') },
}
// The words for the hours after midnight, till NIGHT_UNTIL
export const NIGHT_WORDS = {
  en: pool('sleep? bedtime yawn zzz nightowl moon dreams coffee? hush sleepy goodnight owl tired? midnight'),
  pl: pool('spanko? dobranoc ziew zzz sowa nocka kawa? drzemka? cisza sen gwiazdy marzenia jeszcze?'),
}
const NIGHT_UNTIL = 5
export const isLateNight = (ms) => new Date(ms).getHours() < NIGHT_UNTIL
// The words your work calls up: a commit or a push that works, and tests that pass
export const CUE_WORDS = { commit: { en: 'commit', pl: 'commit' }, test: { en: 'test', pl: 'testy' } }
// The two rows that come once ever, and how many words are seen before they may
export const ONCE_ROWS = ['poke', 'claude']
export const ONCE_AFTER = 5
const inLanguage = (words, language) => words?.[language] ?? words?.en
const dictionaries = new Map()
// Every word the sky may spell in a language, a to z
export function dictionaryOf(language) {
  if (!dictionaries.has(language)) {
    const of = (words) => inLanguage(words, language)
    dictionaries.set(language, [...new Set([...of(SKY_WORDS), ...of(NIGHT_WORDS), ...Object.values(OCCASION_WORDS).flatMap((words) => of(words) ?? []), ...Object.values(CUE_WORDS).map(of), ...ONCE_ROWS])].sort())
  }
  return dictionaries.get(language)
}

export const spellable = (word, report) => [...word].every((glyph) => hasGlyph(report, glyph))
// A word period, as often as more times SKY_ODDS, as a reader at the Ruins has it
const isWordPeriod = (period, more = 1) => rnd(period, 7, SALT) < SKY_ODDS * more
// The first period from period on in which the letters spell a word, more times as often as they do
export function wordPeriodFrom(period, more = 1) {
  while (!isWordPeriod(period, more)) period++
  return period
}
function pickWord(report, period, words) {
  const spelled = (words ?? []).filter((word) => spellable(word, report))
  return spelled.length > 0 ? spelled[Math.floor(rnd(period, 8, SALT) * spelled.length)] : null
}
// A word as the notebook noted it, its rows and its sparkle
const seenWord = (words) => ({ rows: words.replace(/ ✨$/, '').toLowerCase().split(' '), shiny: words.endsWith(' ✨'), once: false })
// What the letters line up into in a period, or null for none: { rows, shiny, once }. The once-ever
// two in the period they came, never shiny; the word noted in the period, if it was, so a letter
// caught then doesn't change it; the once-ever two, once due; else your work's word in the period
// it's for, the day's word on an event's day, a sleepy word late at night, or the period's word. sky
// is the notebook's: the period the two came in, or null, how many words were seen, and the words
// seen since its last entry; occasion the event's name on now, or null; cue the word your work
// called up and the period it's for, or null; night whether it's after midnight, before NIGHT_UNTIL;
// more how many times as often words come, with a reader at the Ruins; a word seen in a period stays
// to its end, the reader gone or not.
export function skyRows(report, period, { language, sky, occasion = null, cue = null, night = false, more = 1 }) {
  const once = { rows: ONCE_ROWS, shiny: false, once: true }
  if (sky.once === period) return once
  const noted = sky.seen?.find((seen) => seen.period === period)
  if (noted) return seenWord(noted.words)
  // A word your work called up comes in its period, the reader changed meanwhile or not
  if (!isWordPeriod(period, more) && cue?.period !== period) return null
  if (sky.once === null && sky.spelled >= ONCE_AFTER && ONCE_ROWS.every((row) => spellable(row, report))) return once
  const of = (words) => inLanguage(words, language)
  const cued = cue?.period === period ? pickWord(report, period, [of(CUE_WORDS[cue.kind])]) : null
  const word = cued ?? pickWord(report, period, of(OCCASION_WORDS[occasion])) ?? (night ? pickWord(report, period, of(NIGHT_WORDS)) : null) ?? pickWord(report, period, of(SKY_WORDS))
  return word ? { rows: [word], shiny: rnd(period, 9, SALT) < SHINY_ODDS, once: false } : null
}
export const rowsWords = ({ rows, shiny }) => rows.map((row) => row.toUpperCase()).join(' ') + (shiny ? ' ✨' : '')
