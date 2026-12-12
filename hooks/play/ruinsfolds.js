// The folds of the Ruins' tab: the Unown Report, the diggers' register, the gallery of ornaments,
// the mosaic, the notebook's dictionary, and the readers' register, one open at a time
import { RUINS_ROLES } from '../ruinswork.js'
import { flagFold, roleFold } from './folds.js'

export function ruinsFolds() {
  const flags = ['ruinsReportOpen', 'ruinsDiggersOpen', 'ruinsOrnamentsOpen', 'ruinsMosaicOpen', 'ruinsDictionaryOpen']
  return { ...Object.fromEntries(flags.map((key) => [key, flagFold(key)])), ...Object.fromEntries(RUINS_ROLES.map((role) => [role, roleFold('readersRegisterOpen', role)])) }
}
