import { brokenSaveTest, KEYS } from './brokensave.ts'

KEYS.forEach((_, i) => i % 3 === 1 && brokenSaveTest(i))
