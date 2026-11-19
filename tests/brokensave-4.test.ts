import { brokenSaveTest, KEYS } from './brokensave.ts'

KEYS.forEach((_, i) => i % 4 === 3 && brokenSaveTest(i))
