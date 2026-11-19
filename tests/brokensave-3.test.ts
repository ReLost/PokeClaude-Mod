import { brokenSaveTest, KEYS } from './brokensave.ts'

KEYS.forEach((_, i) => i % 4 === 2 && brokenSaveTest(i))
