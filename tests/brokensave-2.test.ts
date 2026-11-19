import { brokenSaveTest, KEYS } from './brokensave.ts'

KEYS.forEach((_, i) => i % 4 === 1 && brokenSaveTest(i))
