// The folds of your room's tab: setting up your room and the couriers' register, one open at a time
import { COURIER_ROLES } from '../courierwork.js'
import { roleFold, savedFold } from './folds.js'
import { ROOM_SETUP_OPEN_KEY } from '../storekeys.js'

export function roomFolds() {
  return { setup: savedFold('roomSetupOpen', ROOM_SETUP_OPEN_KEY), ...Object.fromEntries(COURIER_ROLES.map((role) => [role, roleFold('couriersRegisterOpen', role)])) }
}
