// A trainer in a Polish sentence. titled() in gyms.js names them as a heading does, "Lider
// Brock", "Liderka Misty", "Lorelei z Elitarnej Czwórki", "Giovanni, szef Zespołu R"; a
// sentence takes them in its case, every word of the title and the name that Polish declines
// going into it: who (nominative, inside a sentence), ofWhom (genitive, "od Lidera Brocka"),
// whom (accusative, "pokonujesz Liderkę Misty"), withWhom (instrumental, "z Liderem
// Brockiem"). A word not in WORDS stays as it is: Misty, Lorelei, Blue, and Jessie, which
// Polish leaves alone, and "Lt.", "z Elitarnej Czwórki", or "Zespołu R". A title that is no
// rank, rywal, szef, or członek, goes small inside a sentence.

// Each word's nominative, genitive, dative, accusative, and instrumental
const WORDS = {
  Lider: ['Lider', 'Lidera', 'Liderowi', 'Lidera', 'Liderem'],
  Liderka: ['Liderka', 'Liderki', 'Liderce', 'Liderkę', 'Liderką'],
  Mistrz: ['Mistrz', 'Mistrza', 'Mistrzowi', 'Mistrza', 'Mistrzem'],
  Rywal: ['rywal', 'rywala', 'rywalowi', 'rywala', 'rywalem'],
  szef: ['szef', 'szefa', 'szefowi', 'szefa', 'szefem'],
  Członek: ['członek', 'członka', 'członkowi', 'członka', 'członkiem'],
  Brock: ['Brock', 'Brocka', 'Brockowi', 'Brocka', 'Brockiem'],
  Surge: ['Surge', "Surge'a", "Surge'owi", "Surge'a", "Surge'em"],
  Erika: ['Erika', 'Eriki', 'Erice', 'Erikę', 'Eriką'],
  Koga: ['Koga', 'Kogi', 'Kodze', 'Kogę', 'Kogą'],
  Sabrina: ['Sabrina', 'Sabriny', 'Sabrinie', 'Sabrinę', 'Sabriną'],
  Blaine: ['Blaine', "Blaine'a", "Blaine'owi", "Blaine'a", "Blaine'em"],
  Giovanni: ['Giovanni', 'Giovanniego', 'Giovanniemu', 'Giovanniego', 'Giovannim'],
  Archer: ['Archer', 'Archera', 'Archerowi', 'Archera', 'Archerem'],
  Agatha: ['Agatha', 'Agathy', 'Agacie', 'Agathę', 'Agathą'],
  Bruno: ['Bruno', 'Bruna', 'Brunowi', 'Bruna', 'Brunem'],
  Lance: ['Lance', "Lance'a", "Lance'owi", "Lance'a", "Lance'em"],
  James: ['James', 'Jamesa', 'Jamesowi', 'Jamesa', 'Jamesem'],
  // Johto's
  Falkner: ['Falkner', 'Falknera', 'Falknerowi', 'Falknera', 'Falknerem'],
  Bugsy: ['Bugsy', "Bugsy'ego", "Bugsy'emu", "Bugsy'ego", 'Bugsym'],
  Morty: ['Morty', "Morty'ego", "Morty'emu", "Morty'ego", 'Mortym'],
  Chuck: ['Chuck', 'Chucka', 'Chuckowi', 'Chucka', 'Chuckiem'],
  Pryce: ['Pryce', "Pryce'a", "Pryce'owi", "Pryce'a", "Pryce'em"],
  Will: ['Will', 'Willa', 'Willowi', 'Willa', 'Willem'],
  Red: ['Red', 'Reda', 'Redowi', 'Reda', 'Redem'],
  Proton: ['Proton', 'Protona', 'Protonowi', 'Protona', 'Protonem'],
  Petrel: ['Petrel', 'Petrela', 'Petrelowi', 'Petrela', 'Petrelem'],
  Ariana: ['Ariana', 'Ariany', 'Arianie', 'Arianę', 'Arianą'],
  Tancerka: ['Tancerka', 'Tancerki', 'Tancerce', 'Tancerkę', 'Tancerką'],
  // The Orange Crew
  Danny: ['Danny', 'Danny’ego', 'Danny’emu', 'Danny’ego', 'Dannym'],
  Rudy: ['Rudy', 'Rudy’ego', 'Rudy’emu', 'Rudy’ego', 'Rudym'],
  Luana: ['Luana', 'Luany', 'Luanie', 'Luanę', 'Luaną'],
  Drake: ['Drake', 'Drake’a', 'Drake’owi', 'Drake’a', 'Drake’em'],
  // The Battle Tower's own trainers
  Obozowiczka: ['Obozowiczka', 'Obozowiczki', 'Obozowiczce', 'Obozowiczkę', 'Obozowiczką'],
  Naukowiec: ['Naukowiec', 'Naukowca', 'Naukowcowi', 'Naukowca', 'Naukowcem'],
  Karateka: ['Karateka', 'Karateki', 'Karatece', 'Karatekę', 'Karateką'],
  Żeglarz: ['Żeglarz', 'Żeglarza', 'Żeglarzowi', 'Żeglarza', 'Żeglarzem'],
  Czarownica: ['Czarownica', 'Czarownicy', 'Czarownicy', 'Czarownicę', 'Czarownicą'],
  Weteran: ['Weteran', 'Weterana', 'Weteranowi', 'Weterana', 'Weteranem'],
  Ted: ['Ted', 'Teda', 'Tedowi', 'Teda', 'Tedem'],
  Ken: ['Ken', 'Kena', 'Kenowi', 'Kena', 'Kenem'],
  Duncan: ['Duncan', 'Duncana', 'Duncanowi', 'Duncana', 'Duncanem'],
  Morgana: ['Morgana', 'Morgany', 'Morganie', 'Morganę', 'Morganą'],
  Gus: ['Gus', 'Gusa', 'Gusowi', 'Gusa', 'Gusem'],
}

// The trainers a sentence speaks of as women: their verbs and titles take her forms
const WOMEN = ['Liderka', 'Misty', 'Erika', 'Sabrina', 'Lorelei', 'Agatha', 'Obozowiczka', 'Lily', 'Czarownica', 'Morgana', 'Whitney', 'Jasmine', 'Clair', 'Karen', 'Ariana', 'Tancerka', 'Cissy', 'Luana']

const declined = (trainer, form) => String(trainer).replace(/\p{L}+/gu, (word) => (Object.hasOwn(WORDS, word) ? WORDS[word][form] : word))

export const who = (trainer) => declined(trainer, 0)
export const ofWhom = (trainer) => declined(trainer, 1)
export const whom = (trainer) => declined(trainer, 3)
export const withWhom = (trainer) => declined(trainer, 4)

// Jessie i James, two trainers as one, take a plural verb
export const many = (trainer) => String(trainer).includes(' i ')
export const woman = (trainer) => !many(trainer) && String(trainer).split(/[\s,]+/).some((word) => WOMEN.includes(word))

// A gym's leader, the name alone given, with the title by who leads: "Lider Brock", "Liderka Misty"
export const leaderTitled = (name) => (woman(name) ? 'Liderka ' : 'Lider ') + name

// A trainer with words to follow: a name set off by a comma, "Giovanni, szef Zespołu R", closes
// with one
export const followed = (trainer) => (String(trainer).includes(',') ? trainer + ',' : trainer)
