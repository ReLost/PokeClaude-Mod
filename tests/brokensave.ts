import { expect, mock, test } from './kit.ts'

// A save someone edited by hand, or one an old version left, can hold anything under any
// key. Each key the mod reads gets a value of the wrong kind, in turn null, text, a number,
// an array, and an object of other fields, and a session runs on it: it starts, draws every
// pane and the band, answers a turn and the commands, and runs past its 30 s saves, and
// nothing fails or loses what the rest of the save holds. The keys are split in four files,
// part of them each, so the runner runs them side by side.
export const KEYS = [
  'askBirthday', 'autoEvolve', 'bag', 'birthday', 'calls', 'cozyTold', 'phoneTold', 'labTold', 'quizShelf', 'typeQuiz', 'typeQuizShelf', 'loreQuiz', 'loreQuizClaim', 'loreQuizShelf', 'oakSlips', 'oakDawn', 'oakDawnClaim', 'momSandwich', 'momSandwichClaim', 'oakSlipsClaim', 'rumours', 'diary', 'orange', 'orangeTold', 'sketches', 'truck', 'truckClaim', 'porygonTv', 'kadabraBinder', 'kadabraBinderClaim', 'loreToldClaim', 'buttonPlaces', 'buttonOrder', 'research', 'dexNote', 'ranchPals', 'callRuns', 'shinyDay', 'labWorkTold', 'workDays', 'labTask', 'specimen', 'specimenAsk', 'incubator', 'specimens', 'buddies', 'buddy', 'bugs', 'bugsFixed', 'cardTheme', 'day',
  'daycareTurns', 'debug', 'dex', 'dexFlavor', 'difficulty', 'egg', 'eggTurns', 'emoji', 'eventGift', 'eventSeen',
  'events', 'evolved', 'favorite', 'feeds', 'foesFight', 'giftCode', 'graveyard', 'hatched', 'images', 'journal', 'lastYear',
  'lucky', 'mewAt', 'mode', 'mon', 'motion', 'needs', 'nuzlocke', 'pane', 'paneButtons', 'paneWidth', 'partyAgents',
  'partyPicks', 'pets', 'presents', 'questing', 'quests', 'redeemed', 'bonds', 'kudosOpened', 'rested', 'seenAt', 'shinyEggDue', 'size', 'monSize', 'soothe',
  'stats', 'streak', 'sync', 'tipsSeen', 'toolsSeen', 'toolTotals', 'fullMoon', 'rematches', 'tower', 'challengesTold', 'trainer', 'trainerId', 'trainerLook', 'trainerWalks', 'looksTried', 'optionsSeen', 'rocketMotto', 'elsewhere', 'lookPresets', 'outfitsTold', 'turnsTotal', 'tutorial', 'unlocked', 'variant',
  'wander', 'weather', 'week', 'wildAt', 'year', 'yearShown', 'autoCatch', 'autoFeed',
  'gyms', 'league', 'tradesOut', 'tradesIn', 'buddyBonds', 'buddyGift', 'buddyNoted', 'buddyTaught', 'oakNews', 'guided', 'travelOpen', 'keysTold', 'loreTold', 'bagMoved', 'versionSeen',
  'autoGarden', 'garden', 'gardenPlots', 'gardenWork', 'gardenWorkClaim', 'gymOpenTold', 'newsSeen', 'newsBefore', 'versionBefore', 'updateCheck', 'updateTold', 'updateNotes', 'updateCheckClaim', 'probe', 'showAll', 'stoneButton', 'trainerLevel',
  'released', 'route', 'kantoMap', 'tour', 'roadBlock', 'bicycle', 'masterBall', 'errands', 'story', 'toasts', 'focus', 'todayOpen', 'settingsFolded', 'dexTypesOpen', 'mapLegendOpen', 'cardOpen', 'cardSeen', 'cardTapped', 'legendLuck', 'legendHinted', 'dexLegendsOpen', 'legendTrail', 'dexShow', 'heatDay', 'rainDay', 'focusDay', 'heatDayClaim', 'rainDayClaim', 'focusDayClaim', 'birdsDue', 'legendRest', 'language', 'trip', 'agentTypes', 'travelTold', 'giftOpened', 'storyFight', 'fishAt', 'sessions', 'restoredAt', 'cozyLevels', 'streakClaim', 'gardenClaim', 'levelClaim', 'cozyLevelsClaim', 'oakCall', 'oakCallClaim', 'dexRated', 'dexRatedClaim', 'oakNotes', 'friends', 'friendVisits', 'eventGiftYears', 'eventSeenYears', 'eggsWaiting', 'cozyAutos', 'errandsHidden',
  'wildCaught', 'elmEgg', 'habitatsDone', 'catchChain', 'dexOrder', 'lookByName', 'journeyStart', 'grandparents', 'wildGate', 'ranchFinds', 'ranchEgg', 'ranchFriend', 'ranchOnBand', 'ranchSeed', 'itemsOwed', 'ranchProgress', 'ranchKept', 'ranchMinute', 'questsPaid', 'gateWait', 'cutDay', 'flashGift', 'berryJuice', 'berryJuiceClaim',
  'courierWork', 'courierWorkClaim', 'ruinsWork', 'incubatorWork', 'incubatorWorkClaim', 'ruinsWorkClaim', 'centerWork', 'centerWorkClaim', 'dojoWork', 'dojoWorkClaim', 'iceWork', 'iceWorkClaim', 'forgeWork', 'forgeWorkClaim', 'iceCream', 'iceCreamClaim', 'apricorns', 'apricornsClaim', 'newsTold',
]
const WRONG = [null, 'garbage', 7, [], { a: 1 }]

const FULL = { value: 100, at: 0 }
const SAVE = {
  mon: 'pidgeotto',
  stats: { pidgeotto: { xp: 8000, food: FULL, happiness: FULL, friendship: 120 }, gastly: { xp: 3000, food: FULL, happiness: FULL, parked: true } },
  dex: { pidgey: { seen: 3, caught: 1 }, gastly: { seen: 2, caught: 1 }, rattata: { seen: 1 } },
  bag: { Potion: 2, 'Rare Candy': 1 },
  journal: [{ at: 0, kind: 'catch', text: 'Caught Gastly', mon: 'gastly' }],
  difficulty: 'pallet',
  mode: 'trainer',
  buddies: ['gastly'],
}

// The test for the key at index i of KEYS
export function brokenSaveTest(i: number) {
  const key = KEYS[i]
  const wrong = WRONG[i % WRONG.length]
  test('a save with ' + JSON.stringify(wrong) + ' under ' + key + ' runs, and keeps the rest', { timeoutMs: 60000 }, async ($, on) => {
    const saved: Record<string, any> = { ...structuredClone(SAVE), [key]: structuredClone(wrong) }
    const before = structuredClone(saved)
    const clock = mock.clock(on, { now: new Date(2026, 9, 31, 12).getTime() })
    on('store.get', ($, e) => ({ value: saved[e.key] }))
    on('store.set', ($, e) => {
      saved[e.key] = structuredClone(e.value)
      return { value: undefined }
    })
    on('store.keys', () => ({ value: Object.keys(saved) }))
    on('store.delete', ($, e) => {
      delete saved[e.key]
      return { value: undefined }
    })
    on('env.get', () => ({ value: undefined }))
    on('fs.write', () => ({ value: undefined }))
    on('fs.exists', () => ({ value: false }))
    on('fs.list', () => ({ value: [] }))
    on('http.fetch', () => ({ value: { status: 500, ok: false, headers: {}, text: '' } }))
    on('session.start', () => ({ cwd: '/work' }))
    on('session.surfaces', () => ({ value: ['desktop'] }))
    on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1000, tokens: 400, percent: 40 }, rateLimits: [] } }))
    on('command.register', () => ({ value: undefined }))
    on('command.list', () => ({ value: [] }))
    on('config.list', () => ({ value: [] }))
    on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
    on('ui.panes', () => ({ value: [] }))
    on('ui.open', () => ({ value: { isPlaced: true } }))
    on('ui.close', () => ({ value: undefined }))
    on('ui.toast', () => ({ value: undefined }))
    on('ui.blit', () => ({ value: {} }))
    on('agent.list', () => ({ value: [] }))
    on('turn.start', ($, e) => ({ turnId: e.turnId }))
    on('turn.complete', () => ({ text: '' }))
    on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
    // A failure the mod catches is logged, so the log tells of any
    const logged: string[] = []
    on('ui.log', ($, e) => {
      logged.push(e.text)
      return { value: undefined }
    })
    await $.session.start({ cwd: '/work', surface: 'desktop', isInteractive: true })
    const props = { title: 'Pokémon', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} }
    for (const requestId of ['pokemon', 'pokedex', 'journal', 'box', 'settings', 'year']) {
      await (await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId, props })).drawn()
    }
    const bandProps = { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} }
    await (await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 }, props: bandProps })).drawn()
    await $.turn.start({ text: 'hi', turnId: 't' })
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 30000, isAborted: false, reason: 'answer' })
    for (const args of ['', 'stats', 'box', 'dex', 'journal', 'settings', 'bag', 'party', 'card', 'year', 'quests', 'feed', 'pet']) {
      await $.command.run({ command: 'pokemon', args })
    }
    await clock.advance(31000)
    // A sprite fetched from GitHub fails as the mock above answers every fetch, which says
    // nothing of the broken save
    expect(logged.filter((line) => !line.includes('GitHub answered'))).toEqual([])
    if (key !== 'stats') {
      expect(saved.stats.pidgeotto.xp).toBeGreaterThanOrEqual(before.stats.pidgeotto.xp)
      expect(saved.stats.gastly.xp).toBeGreaterThanOrEqual(before.stats.gastly.xp)
    }
    if (key !== 'dex') expect(Object.keys(saved.dex)).toEqual(expect.arrayContaining(Object.keys(before.dex)))
    if (key !== 'bag') expect(saved.bag).toBeDefined()
  })
}
