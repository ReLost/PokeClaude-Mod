// The types in Polish, keyed by the English name types.js gives each, as Polish fans say
// "Pokémon typu ognistego": each type's adjective as a label names it, and its genitive after
// "typu". Kept apart from the words t reads, where 'Ghost' is the Pokémon Tower's ghost and a
// Bug the one a failed command calls. Imported by i18n.js and the lang files, it imports nothing.

const TYPES_PL = {
  Normal: ['Normalny', 'normalnego'],
  Fire: ['Ognisty', 'ognistego'],
  Water: ['Wodny', 'wodnego'],
  Grass: ['Trawiasty', 'trawiastego'],
  Electric: ['Elektryczny', 'elektrycznego'],
  Ice: ['Lodowy', 'lodowego'],
  Fighting: ['Walczący', 'walczącego'],
  Poison: ['Trujący', 'trującego'],
  Ground: ['Ziemny', 'ziemnego'],
  Flying: ['Latający', 'latającego'],
  Psychic: ['Psychiczny', 'psychicznego'],
  Bug: ['Robaczy', 'robaczego'],
  Rock: ['Kamienny', 'kamiennego'],
  Ghost: ['Duchowy', 'duchowego'],
  Dragon: ['Smoczy', 'smoczego'],
  Dark: ['Mroczny', 'mrocznego'],
  Steel: ['Stalowy', 'stalowego'],
}

// The forms a type takes: 'name' as a label, heading, or button, "Ognisty"; 'word' inside a
// sentence, "typ ognisty"; 'of' after "typu", "Sala typu ognistego"
export const TYPE_FORMS = ['name', 'word', 'of']

// A type in Polish in the form asked, or as it is with no Polish
export function typePl(type, form = 'name') {
  if (!Object.hasOwn(TYPES_PL, type)) return type
  const [name, of] = TYPES_PL[type]
  return form === 'of' ? of : form === 'word' ? name.toLowerCase() : name
}
