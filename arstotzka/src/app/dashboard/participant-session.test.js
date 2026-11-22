/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { applySessionAction, canChooseDossier, canLogOut, hasRunningClock, loadSession, readSession, showsLogOut, suspensionAt, isTimeUpWarningDue } = require('./participant-session')

// Wall-clock origin of every scenario; times are given in seconds after it.
const T0 = Date.UTC(2026, 10, 15, 10, 0, 0)
const at = secs => T0 + secs * 1000

const freshExperiment = { accumulatedMs: 0, runningSince: T0 }

/** A dossier as the server hands it over: a new one, unless overridden. */
const dossier = overrides => ({
  dossierId: 'dossier-1',
  caseIds: ['case-1', 'case-2', 'case-3'],
  caseIndex: 0,
  timeLimitSecs: 180,
  elapsedSecs: 0,
  previousLapsMs: 0,
  previousLapCount: 0,
  resumed: false,
  ...overrides
})

/** Picking another dossier in the drop-down. */
const chooseOther = { type: 'chooseDossier', choice: { dossierId: 'dossier-other', key: 'key-other' } }

/** Plays [seconds, action] pairs on a session that has just started at T0. */
function playSteps(steps) {
  let state = loadSession({ experiment: freshExperiment, finished: false, awaitingNasaTlx: false }, T0)
  const events = []
  for (const [secs, action] of steps) {
    const step = applySessionAction(state, action, at(secs))
    state = step.state
    events.push(...step.events)
  }
  return { state, events }
}

/** The session the steps lead to. */
const play = steps => playSteps(steps).state

/** Every event the steps record, in order. */
const recordedEvents = steps => playSteps(steps).events

test('while working on a case the experiment, dossier and case clocks all run', () => {
  const state = play([[10, { type: 'openDossier', dossier: dossier() }]])

  const reading = readSession(state, at(40))
  assert.equal(reading.experimentMs, 40_000)
  assert.equal(reading.dossier.remainingSecs, 150)
  assert.equal(reading.dossier.elapsedSecs, 30)
  assert.equal(reading.case.elapsedMs, 30_000)
})

test('while the mental-effort rating is open the three clocks are paused', () => {
  const state = play([
    [10, { type: 'openDossier', dossier: dossier() }],
    [40, { type: 'giveVerdict', decision: 'APPROVE' }]
  ])

  const reading = readSession(state, at(100))
  assert.equal(reading.experimentMs, 40_000)
  assert.equal(reading.dossier.remainingSecs, 150)
  assert.equal(reading.case.elapsedMs, 30_000)
})

// #63: no clock runs while the rating is asked, however long it stays open. When saving
// the verdict fails, the window opens again and the participant confirms a second time.
test('a failed save that reopens the rating leaves the three clocks paused', () => {
  const state = play([
    [10, { type: 'openDossier', dossier: dossier() }],
    [40, { type: 'giveVerdict', decision: 'APPROVE' }],
    [40.5, { type: 'openRating' }],
    [55, { type: 'confirmRating', rating: 7 }],
    [58, { type: 'openRating' }], // the save failed: the same window, with the same verdict
    [90, { type: 'confirmRating', rating: 7 }]
  ])

  assert.equal(hasRunningClock(state), false)
  const reading = readSession(state, at(300))
  assert.equal(reading.experimentMs, 40_000)
  assert.equal(reading.dossier.remainingSecs, 150)
  assert.equal(reading.dossier.elapsedSecs, 30)
  assert.equal(reading.case.elapsedMs, 30_000)
})

test('the lap runs from the opening of the case to the verdict click', () => {
  const state = play([
    [10, { type: 'openDossier', dossier: dossier() }],
    [40, { type: 'giveVerdict', decision: 'APPROVE' }]
  ])

  const reading = readSession(state, at(55))
  assert.equal(reading.case.lapStartedAt, at(10))
  assert.equal(reading.case.lapEndedAt, at(40))
  assert.equal(reading.case.lapMs, 30_000)
})

test('"Back" from the rating resumes the three clocks in the same lap', () => {
  const state = play([
    [10, { type: 'openDossier', dossier: dossier() }],
    [40, { type: 'giveVerdict', decision: 'APPROVE' }],
    [60, { type: 'backFromRating' }]
  ])

  const reading = readSession(state, at(70))
  assert.equal(reading.experimentMs, 50_000)
  assert.equal(reading.dossier.remainingSecs, 140)
  assert.equal(reading.case.elapsedMs, 40_000)
  assert.equal(reading.case.lapNumber, 1)
  assert.equal(reading.case.lapMs, 40_000)
  assert.equal(reading.case.lapStartedAt, at(10))
  assert.equal(reading.case.lapEndedAt, null)
})

test('once the verdict is stored the next case starts, from zero', () => {
  const state = play([
    [0, { type: 'openDossier', dossier: dossier() }],
    [30, { type: 'giveVerdict', decision: 'APPROVE' }],
    [40, { type: 'verdictStored' }]
  ])

  const reading = readSession(state, at(50))
  assert.equal(reading.case.index, 1)
  assert.equal(reading.case.elapsedMs, 10_000)
  assert.equal(reading.case.lapNumber, 1)
  assert.equal(reading.case.lapStartedAt, at(40))
  assert.equal(reading.dossier.remainingSecs, 140)
  assert.equal(reading.experimentMs, 40_000)
})

test('during the NASA-TLX the experiment clock is paused and the dossier and case clocks are stopped', () => {
  const state = play([
    [10, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }],
    [40, { type: 'giveVerdict', decision: 'APPROVE' }],
    [50, { type: 'verdictStored' }]
  ])

  assert.equal(state.phase, 'nasaTlx')
  const reading = readSession(state, at(200))
  assert.equal(reading.experimentMs, 40_000)
  assert.equal(reading.dossier.remainingSecs, 150)
  assert.equal(reading.case.index, 2)
  assert.equal(reading.case.elapsedMs, 30_000)
})

test('with no dossier open only the experiment clock runs', () => {
  const beforeAnyDossier = readSession(play([]), at(30))
  assert.equal(beforeAnyDossier.experimentMs, 30_000)
  assert.equal(beforeAnyDossier.dossier, null)
  assert.equal(beforeAnyDossier.case, null)

  // Back on the dossier list after the NASA-TLX of a finished dossier.
  const state = play([
    [10, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }],
    [40, { type: 'giveVerdict', decision: 'APPROVE' }],
    [50, { type: 'verdictStored' }],
    [100, { type: 'closeDossier' }]
  ])
  const afterDossier = readSession(state, at(130))
  assert.equal(afterDossier.experimentMs, 70_000)
  assert.equal(afterDossier.dossier, null)
  assert.equal(afterDossier.case, null)
})

test('the countdown stays at 0 s while the hidden dossier time keeps counting', () => {
  const state = play([[0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 170 }) }]])

  const justAfter = readSession(state, at(15))
  assert.equal(justAfter.dossier.remainingSecs, 0)
  assert.equal(justAfter.dossier.elapsedSecs, 185)

  const later = readSession(state, at(60))
  assert.equal(later.dossier.remainingSecs, 0)
  assert.equal(later.dossier.elapsedSecs, 230)
  assert.equal(later.case.elapsedMs, 60_000)
  assert.equal(later.experimentMs, 60_000)
})

test('the countdown reaches 0 s after exactly 180 real seconds', () => {
  const state = play([[0, { type: 'openDossier', dossier: dossier() }]])

  assert.equal(readSession(state, at(179.999)).dossier.remainingSecs, 1)
  assert.equal(readSession(state, at(180)).dossier.remainingSecs, 0)
})

test('a 30 s gap between two actions, with no repaint in between, takes 30 s off the countdown', () => {
  // The participant reads the boss in Teams and the browser repaints nothing meanwhile.
  const state = play([
    [0, { type: 'openDossier', dossier: dossier() }],
    [30, { type: 'giveVerdict', decision: 'APPROVE' }]
  ])

  assert.equal(readSession(state, at(30)).dossier.remainingSecs, 150)
})

test('choosing another dossier pauses the dossier and case clocks; the experiment clock goes on', () => {
  const state = play([
    [0, { type: 'openDossier', dossier: dossier() }],
    [30, chooseOther]
  ])

  const reading = readSession(state, at(90))
  assert.equal(reading.experimentMs, 90_000)
  assert.equal(reading.dossier.remainingSecs, 150)
  assert.equal(reading.case.elapsedMs, 30_000)
})

test('confirming stores the suspension with the lap ended at the choice, not at the confirmation', () => {
  const state = play([
    [0, { type: 'openDossier', dossier: dossier({ caseIndex: 1, previousLapsMs: 20_000, previousLapCount: 1 }) }],
    [30, chooseOther]
  ])

  // Taken when the participant confirms, 15 s after choosing.
  assert.deepEqual(suspensionAt(state, at(45)), {
    caseIndex: 1,
    remainingSecs: 150,
    elapsedSecs: 30,
    lapMs: 30_000,
    lapStartedAt: at(0),
    lapEndedAt: at(30)
  })
})

test('a reload while working suspends the lap at the reload', () => {
  const state = play([[0, { type: 'openDossier', dossier: dossier() }]])

  const suspension = suspensionAt(state, at(20))
  assert.equal(suspension.lapEndedAt, at(20))
  assert.equal(suspension.lapMs, 20_000)
  assert.equal(suspension.remainingSecs, 160)
})

// #54: with the mental-effort rating open, the verdict is not stored yet. A reload there must keep
// the lap, its marks and the dossier time, as with any case in progress. The lap ended at
// the verdict: the time on the rating is not work on the case.
test('a reload with the rating open suspends the lap ended at the verdict', () => {
  const steps = [
    [0, { type: 'openDossier', dossier: dossier({ caseIndex: 1, elapsedSecs: 50, previousLapsMs: 20_000, previousLapCount: 1 }) }],
    [40, { type: 'giveVerdict', decision: 'REJECT' }]
  ]
  const expected = {
    caseIndex: 1,
    remainingSecs: 90,
    elapsedSecs: 90,
    lapMs: 40_000,
    lapStartedAt: at(0),
    lapEndedAt: at(40)
  }
  // During the stamp, with the rating on screen, and while the confirmed verdict is being sent.
  assert.deepEqual(suspensionAt(play(steps), at(40.3)), expected)
  assert.deepEqual(suspensionAt(play([...steps, [40.5, { type: 'openRating' }]]), at(52)), expected)
  assert.deepEqual(suspensionAt(play([...steps, [40.5, { type: 'openRating' }], [55, { type: 'confirmRating', rating: 6 }]]), at(56)), expected)
})

test('there is nothing to suspend without a lap in progress', () => {
  assert.equal(suspensionAt(play([]), at(40)), null)
  // The last verdict is stored: the dossier is finished and owes its NASA-TLX.
  const nasaTlx = play([
    [0, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }],
    [30, { type: 'giveVerdict', decision: 'APPROVE' }],
    [35, { type: 'confirmRating', rating: 4 }],
    [36, { type: 'verdictStored' }]
  ])
  assert.equal(suspensionAt(nasaTlx, at(40)), null)

  const cancelled = applySessionAction(
    play([[0, { type: 'openDossier', dossier: dossier() }], [30, chooseOther]]),
    { type: 'cancelDossierChange' },
    at(40)
  ).state
  assert.equal(suspensionAt(cancelled, at(50)).lapEndedAt, at(50))
})

test('cancelling the change resumes the same lap; the time with the confirmation open does not count', () => {
  const state = play([
    [0, { type: 'openDossier', dossier: dossier({ previousLapsMs: 20_000, previousLapCount: 1 }) }],
    [30, chooseOther],
    [50, { type: 'cancelDossierChange' }]
  ])

  assert.equal(state.phase, 'working')
  const reading = readSession(state, at(60))
  assert.equal(reading.experimentMs, 60_000)
  assert.equal(reading.dossier.remainingSecs, 140)
  assert.equal(reading.case.elapsedMs, 60_000)
  assert.equal(reading.case.lapNumber, 2)
  assert.equal(reading.case.lapStartedAt, at(0))
  assert.equal(reading.case.lapEndedAt, null)
  assert.equal(reading.case.lapMs, 40_000)
})

test('cancelling does nothing when no change of dossier is pending', () => {
  const working = play([[0, { type: 'openDossier', dossier: dossier() }]])
  assert.equal(applySessionAction(working, { type: 'cancelDossierChange' }, at(10)).state, working)

  const noDossier = play([])
  assert.equal(applySessionAction(noDossier, { type: 'cancelDossierChange' }, at(10)).state, noDossier)
})

test('confirming the chosen dossier starts its clocks while the experiment clock goes on', () => {
  const state = play([
    [0, { type: 'openDossier', dossier: dossier() }],
    [30, chooseOther],
    [40, { type: 'openDossier', dossier: dossier() }]
  ])

  const reading = readSession(state, at(50))
  assert.equal(state.phase, 'working')
  assert.equal(reading.experimentMs, 50_000)
  assert.equal(reading.dossier.remainingSecs, 170)
  assert.equal(reading.case.elapsedMs, 10_000)
})

test('a suspended dossier resumes its countdown and its case in progress, in a new lap', () => {
  const suspended = dossier({ caseIndex: 1, elapsedSecs: 100, previousLapsMs: 20_000, previousLapCount: 1 })
  const state = play([[60, { type: 'openDossier', dossier: suspended }]])

  const reading = readSession(state, at(65))
  assert.equal(reading.dossier.remainingSecs, 75)
  assert.equal(reading.dossier.elapsedSecs, 105)
  assert.equal(reading.case.index, 1)
  assert.equal(reading.case.elapsedMs, 25_000)
  assert.equal(reading.case.lapNumber, 2)
  assert.equal(reading.case.lapMs, 5_000)
  assert.equal(reading.case.lapStartedAt, at(60))
})

test('after a reload the experiment clock goes on from where it was, and counts the reload if it was running', () => {
  const wasRunning = loadSession({ experiment: { accumulatedMs: 0, runningSince: T0 }, finished: false, awaitingNasaTlx: false }, at(100))
  assert.equal(readSession(wasRunning, at(110)).experimentMs, 110_000)

  // Reloaded during the rating, when the clock was paused: it starts again at the reload.
  const wasPaused = loadSession({ experiment: { accumulatedMs: 40_000, runningSince: null }, finished: false, awaitingNasaTlx: false }, at(100))
  assert.equal(readSession(wasPaused, at(110)).experimentMs, 50_000)
  assert.equal(wasPaused.phase, 'noDossier')
})

test('a reload that lands on a pending NASA-TLX keeps the experiment clock paused', () => {
  const state = loadSession({ experiment: { accumulatedMs: 40_000, runningSince: null }, finished: false, awaitingNasaTlx: true }, at(100))

  assert.equal(state.phase, 'nasaTlx')
  assert.equal(readSession(state, at(200)).experimentMs, 40_000)

  const backOnTheList = applySessionAction(state, { type: 'closeDossier' }, at(200)).state
  assert.equal(readSession(backOnTheList, at(230)).experimentMs, 70_000)
})

test('finishing the experiment stops its clock for good, also after a reload', () => {
  const state = play([
    [10, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }],
    [40, { type: 'giveVerdict', decision: 'APPROVE' }],
    [50, { type: 'verdictStored' }],
    [120, { type: 'finishExperiment' }]
  ])
  assert.equal(state.phase, 'finished')
  assert.equal(readSession(state, at(300)).experimentMs, 40_000)

  const reloaded = loadSession({ experiment: state.experiment, finished: true, awaitingNasaTlx: false }, at(500))
  assert.equal(reloaded.phase, 'finished')
  assert.equal(readSession(reloaded, at(600)).experimentMs, 40_000)
})

// #56: the drop-down is under no overlay during the 0.5 s stamp, and a change chosen
// there was confirmed later with nothing to suspend. The stamp and the open rating are
// one phase: the verdict has been given and no case is in progress.
test('another dossier can be chosen only while working on a case or with no dossier open', () => {
  const working = [[0, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }]]
  const rating = [...working, [30, { type: 'giveVerdict', decision: 'APPROVE' }]]
  const nasaTlx = [...rating, [35, { type: 'confirmRating', rating: 4 }], [36, { type: 'verdictStored' }]]
  const finished = [...nasaTlx, [50, { type: 'finishExperiment' }]]

  assert.equal(canChooseDossier(play([])), true)
  assert.equal(canChooseDossier(play(working)), true)
  for (const steps of [rating, nasaTlx, finished]) {
    const state = play(steps)
    assert.equal(canChooseDossier(state), false, state.phase)
    // Nor does choosing there leave a change to confirm later, or record anything.
    const chosen = applySessionAction(state, chooseOther, at(60))
    assert.equal(chosen.state.choice, null)
    assert.deepEqual(chosen.events, [])
  }
})

test('no other dossier can be chosen while a change waits for its confirmation', () => {
  assert.equal(canChooseDossier(play([[0, { type: 'openDossier', dossier: dossier() }], [30, chooseOther]])), false)
  assert.equal(canChooseDossier(play([[30, chooseOther]])), false)
})

test('a clock is running in every phase except the rating, the NASA-TLX and the finished experiment', () => {
  const working = play([[0, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }]])
  const rating = applySessionAction(working, { type: 'giveVerdict', decision: 'APPROVE' }, at(30)).state
  const nasaTlx = applySessionAction(rating, { type: 'verdictStored' }, at(40)).state

  assert.equal(hasRunningClock(play([])), true)
  assert.equal(hasRunningClock(working), true)
  assert.equal(hasRunningClock(applySessionAction(working, chooseOther, at(30)).state), true)
  assert.equal(hasRunningClock(rating), false)
  assert.equal(hasRunningClock(nasaTlx), false)
  assert.equal(hasRunningClock(applySessionAction(nasaTlx, { type: 'finishExperiment' }, at(50)).state), false)
})

test('choosing another dossier records it as chosen, in the dossier, case and lap in progress', () => {
  const events = recordedEvents([
    [0, { type: 'openDossier', dossier: dossier({ caseIndex: 1, previousLapsMs: 5_000, previousLapCount: 1 }) }],
    [30, chooseOther]
  ])

  assert.deepEqual(events, [
    { type: 'DOSSIER_CHOSEN', occurredAt: at(30), dossierId: 'dossier-1', caseId: 'case-2', lapNumber: 2, detail: 'key-other' }
  ])
})

test('a cancelled change is recorded as chosen and cancelled, never as a suspension', () => {
  const events = recordedEvents([
    [0, { type: 'openDossier', dossier: dossier() }],
    [30, chooseOther],
    [45, { type: 'cancelDossierChange' }]
  ])

  assert.deepEqual(events.map(e => [e.type, e.occurredAt, e.dossierId, e.caseId, e.lapNumber, e.detail]), [
    ['DOSSIER_CHOSEN', at(30), 'dossier-1', 'case-1', 1, 'key-other'],
    ['DOSSIER_CHANGE_CANCELLED', at(45), 'dossier-1', 'case-1', 1, 'key-other']
  ])
})

test('picking a dossier with none in progress is recorded in the dossier picked, and so is cancelling it', () => {
  // Placed in the dossier picked, so that picking a warmup dossier counts as warmup.
  const events = recordedEvents([
    [10, chooseOther],
    [20, { type: 'cancelDossierChange' }]
  ])

  assert.deepEqual(events, [
    { type: 'DOSSIER_CHOSEN', occurredAt: at(10), dossierId: 'dossier-other', caseId: null, lapNumber: null, detail: 'key-other' },
    { type: 'DOSSIER_CHANGE_CANCELLED', occurredAt: at(20), dossierId: 'dossier-other', caseId: null, lapNumber: null, detail: 'key-other' }
  ])
})

test('confirming the change records it, and the suspension of the dossier left behind', () => {
  const { state, events } = playSteps([
    [0, { type: 'openDossier', dossier: dossier({ caseIndex: 2, previousLapsMs: 4_000, previousLapCount: 1 }) }],
    [30, chooseOther],
    [45, { type: 'confirmDossierChange' }]
  ])

  assert.deepEqual(events.slice(1), [
    { type: 'DOSSIER_CHANGE_CONFIRMED', occurredAt: at(45), dossierId: 'dossier-1', caseId: 'case-3', lapNumber: 2, detail: 'key-other' },
    { type: 'DOSSIER_SUSPENDED', occurredAt: at(45), dossierId: 'dossier-1', caseId: 'case-3', lapNumber: 2, detail: null }
  ])
  // Until the chosen dossier opens, an unload still suspends the one left behind,
  // with its lap ended at the choice; and there is nothing left to cancel.
  assert.equal(suspensionAt(state, at(50)).lapEndedAt, at(30))
  assert.deepEqual(applySessionAction(state, { type: 'cancelDossierChange' }, at(50)).events, [])
})

// #55: logging out navigates inside the app, so neither beforeunload nor pagehide fire:
// the dashboard stores the suspension itself before it logs out.
const loggedOutMidCase = [
  [0, { type: 'openDossier', dossier: dossier({ caseIndex: 1, elapsedSecs: 50, previousLapsMs: 20_000, previousLapCount: 1 }) }],
  [40, { type: 'logOut' }]
]

test('logging out mid-case suspends it, with its lap ended at the logout, and records the suspension', () => {
  const { state, events } = playSteps(loggedOutMidCase)

  assert.deepEqual(events, [
    { type: 'DOSSIER_SUSPENDED', occurredAt: at(40), dossierId: 'dossier-1', caseId: 'case-2', lapNumber: 2, detail: 'LOGOUT' }
  ])
  // The suspension is stored after the click: the time it takes is not work on the case.
  assert.deepEqual(suspensionAt(state, at(41)), {
    caseIndex: 1,
    remainingSecs: 90,
    elapsedSecs: 90,
    lapMs: 40_000,
    lapStartedAt: at(0),
    lapEndedAt: at(40)
  })
})

test('while the logout is being stored nothing else can be done on the case', () => {
  const leaving = play(loggedOutMidCase)

  assert.equal(canChooseDossier(leaving), false)
  assert.equal(canLogOut(leaving), false)
  for (const action of [{ type: 'giveVerdict', decision: 'REJECT' }, chooseOther, { type: 'logOut' }, { type: 'timeUp' }]) {
    assert.deepEqual(applySessionAction(leaving, action, at(41)), { state: leaving, events: [] }, action.type)
  }
})

test('a logout that cannot be stored goes on in the same lap; the time it took does not count', () => {
  const state = play([...loggedOutMidCase, [43, { type: 'cancelLogOut' }]])

  const reading = readSession(state, at(50))
  assert.equal(reading.dossier.remainingSecs, 83)
  assert.equal(reading.case.lapNumber, 2)
  assert.equal(reading.case.lapMs, 47_000)
  assert.equal(canLogOut(state), true)
})

test('logging out with no case in progress neither suspends nor records anything', () => {
  const lastCase = [[0, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }]]
  const nasaTlx = [...lastCase, [30, { type: 'giveVerdict', decision: 'APPROVE' }], [35, { type: 'confirmRating', rating: 4 }], [36, { type: 'verdictStored' }]]
  for (const steps of [[], nasaTlx, [...nasaTlx, [50, { type: 'finishExperiment' }]]]) {
    const before = play(steps)
    assert.equal(canLogOut(before), true, before.phase)
    assert.deepEqual(applySessionAction(before, { type: 'logOut' }, at(60)), { state: before, events: [] }, before.phase)
  }
})

// The 0.5 s stamp of the verdict leaves the header within reach; the rating window and
// the confirmation of another dossier cover it.
test('no logout while the verdict is stamped or rated, or another dossier waits for its confirmation', () => {
  const working = [[0, { type: 'openDossier', dossier: dossier() }]]
  assert.equal(canLogOut(play([...working, [30, { type: 'giveVerdict', decision: 'REJECT' }]])), false)
  assert.equal(canLogOut(play([...working, [30, chooseOther]])), false)
})

// A logout mid-dossier ends its lap, and the lap that resumes it would count as a
// resumption with no interruption behind it: the header hides the button meanwhile.
test('«Cerrar sesión» is hidden while a case is in progress', () => {
  const working = [[0, { type: 'openDossier', dossier: dossier() }]]
  assert.equal(showsLogOut(play(working)), false)
  assert.equal(showsLogOut(play([...working, [30, { type: 'giveVerdict', decision: 'REJECT' }]])), false)
  const lastCase = [[0, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }]]
  const nasaTlx = [...lastCase, [30, { type: 'giveVerdict', decision: 'APPROVE' }], [35, { type: 'confirmRating', rating: 4 }], [36, { type: 'verdictStored' }]]
  for (const steps of [[], nasaTlx, [...nasaTlx, [50, { type: 'finishExperiment' }]]]) {
    const state = play(steps)
    assert.equal(showsLogOut(state), true, state.phase)
  }
})

test('confirming with no dossier in progress records the confirmation alone', () => {
  const events = recordedEvents([
    [10, chooseOther],
    [20, { type: 'confirmDossierChange' }]
  ])

  assert.deepEqual(events.map(e => [e.type, e.dossierId, e.detail]), [
    ['DOSSIER_CHOSEN', 'dossier-other', 'key-other'],
    ['DOSSIER_CHANGE_CONFIRMED', 'dossier-other', 'key-other']
  ])
})

test('opening a dossier left unfinished records its resumption, in its new lap; a new dossier records nothing', () => {
  const suspended = dossier({ dossierId: 'dossier-2', caseIndex: 1, previousLapsMs: 9_000, previousLapCount: 1, resumed: true })

  assert.deepEqual(recordedEvents([[60, { type: 'openDossier', dossier: suspended }]]), [
    { type: 'DOSSIER_RESUMED', occurredAt: at(60), dossierId: 'dossier-2', caseId: 'case-2', lapNumber: 2, detail: null }
  ])
  assert.deepEqual(recordedEvents([[60, { type: 'openDossier', dossier: dossier() }]]), [])
})

test('every verdict click is recorded in its case and lap, with the decision', () => {
  const events = recordedEvents([
    [0, { type: 'openDossier', dossier: dossier() }],
    [20, { type: 'giveVerdict', decision: 'APPROVE' }],
    [25, { type: 'backFromRating' }],
    [32, { type: 'giveVerdict', decision: 'REJECT' }],
    // Clicking again while the rating is open does nothing.
    [33, { type: 'giveVerdict', decision: 'REJECT' }]
  ])

  assert.deepEqual(events.filter(e => e.type === 'VERDICT'), [
    { type: 'VERDICT', occurredAt: at(20), dossierId: 'dossier-1', caseId: 'case-1', lapNumber: 1, detail: 'APPROVE' },
    { type: 'VERDICT', occurredAt: at(32), dossierId: 'dossier-1', caseId: 'case-1', lapNumber: 1, detail: 'REJECT' }
  ])
})

test('the rating window opening is recorded in the case and lap it rates', () => {
  const events = recordedEvents([
    [0, { type: 'openDossier', dossier: dossier() }],
    [20, { type: 'giveVerdict', decision: 'APPROVE' }],
    // The window shows once the stamp animation is over.
    [20.5, { type: 'openRating' }]
  ])

  assert.deepEqual(events.slice(1), [
    { type: 'RATING_OPENED', occurredAt: at(20.5), dossierId: 'dossier-1', caseId: 'case-1', lapNumber: 1, detail: null }
  ])
  assert.deepEqual(recordedEvents([[0, { type: 'openDossier', dossier: dossier() }], [5, { type: 'openRating' }]]), [])
})

test('"Back" from the rating and its confirmation are recorded, the confirmation with the rating given', () => {
  const { state, events } = playSteps([
    [0, { type: 'openDossier', dossier: dossier() }],
    [20, { type: 'giveVerdict', decision: 'APPROVE' }],
    [20.5, { type: 'openRating' }],
    [24, { type: 'backFromRating' }],
    [30, { type: 'giveVerdict', decision: 'APPROVE' }],
    [30.5, { type: 'openRating' }],
    [36, { type: 'confirmRating', rating: 7 }]
  ])

  assert.deepEqual(events.map(e => [e.type, e.occurredAt, e.caseId, e.lapNumber, e.detail]), [
    ['VERDICT', at(20), 'case-1', 1, 'APPROVE'],
    ['RATING_OPENED', at(20.5), 'case-1', 1, null],
    ['RATING_BACK', at(24), 'case-1', 1, null],
    ['VERDICT', at(30), 'case-1', 1, 'APPROVE'],
    ['RATING_OPENED', at(30.5), 'case-1', 1, null],
    ['RATING_CONFIRMED', at(36), 'case-1', 1, '7']
  ])
  // Confirming does not move on yet: the next case starts once the verdict is stored.
  assert.equal(state.phase, 'rating')
  assert.equal(readSession(state, at(40)).case.index, 0)
})

test('the NASA-TLX opening and its submission are recorded in the dossier and case they follow', () => {
  const place = { dossierId: 'dossier-1', caseId: 'case-3' }
  const events = recordedEvents([
    [0, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }],
    [20, { type: 'giveVerdict', decision: 'APPROVE' }],
    [24, { type: 'confirmRating', rating: 5 }],
    [24.2, { type: 'verdictStored' }],
    [24.3, { type: 'openNasaTlx', place }],
    [70, { type: 'submitNasaTlx', place }]
  ])

  assert.deepEqual(events.slice(-2), [
    { type: 'NASA_TLX_OPENED', occurredAt: at(24.3), dossierId: 'dossier-1', caseId: 'case-3', lapNumber: null, detail: null },
    { type: 'NASA_TLX_SUBMITTED', occurredAt: at(70), dossierId: 'dossier-1', caseId: 'case-3', lapNumber: null, detail: null }
  ])
  // Nothing is recorded while working on a case.
  assert.deepEqual(recordedEvents([[0, { type: 'openDossier', dossier: dossier() }], [5, { type: 'openNasaTlx', place }]]), [])
})

test('a pending NASA-TLX that a reload opens again is recorded in its own dossier', () => {
  const reloaded = loadSession({ experiment: { accumulatedMs: 40_000, runningSince: null }, finished: false, awaitingNasaTlx: true }, at(100))

  assert.deepEqual(applySessionAction(reloaded, { type: 'openNasaTlx', place: { dossierId: 'dossier-9', caseId: 'case-27' } }, at(101)).events, [
    { type: 'NASA_TLX_OPENED', occurredAt: at(101), dossierId: 'dossier-9', caseId: 'case-27', lapNumber: null, detail: null }
  ])
})

test('running out of time is recorded at the 180 real seconds of the dossier, however late the screen notices', () => {
  const events = recordedEvents([
    [0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 170 }) }],
    [9, { type: 'timeUp' }],
    // A throttled repaint notices it 2.6 s late, and then again.
    [12.6, { type: 'timeUp' }],
    [13, { type: 'timeUp' }]
  ])

  assert.deepEqual(events, [
    { type: 'DOSSIER_TIME_UP', occurredAt: at(10), dossierId: 'dossier-1', caseId: 'case-1', lapNumber: 1, detail: null }
  ])
})

test('running out of time is recorded even when the next action comes before the screen notices', () => {
  const events = recordedEvents([
    [0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 175 }) }],
    [5.1, { type: 'giveVerdict', decision: 'REJECT' }]
  ])

  assert.deepEqual(events.map(e => [e.type, e.occurredAt]), [
    ['DOSSIER_TIME_UP', at(5)],
    ['VERDICT', at(5.1)]
  ])
})

test('a dossier that ran out of time before it was left is not recorded as running out again', () => {
  const events = recordedEvents([
    [0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 200, resumed: true }) }],
    [5, { type: 'timeUp' }],
    [6, chooseOther]
  ])

  assert.deepEqual(events.map(e => e.type), ['DOSSIER_RESUMED', 'DOSSIER_CHOSEN'])
})

// #57: the alarm and the warning are stimuli while ECG and gaze are recorded, so they
// come once per dossier, not on every return to it.
test('the time-up warning is due once the countdown reaches 0 on a case, and only until it is given', () => {
  const opened = play([[0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 170 }) }]])
  assert.equal(isTimeUpWarningDue(opened, at(9.9)), false)
  assert.equal(isTimeUpWarningDue(opened, at(10)), true)

  const warned = applySessionAction(opened, { type: 'timeUp' }, at(10.2)).state
  assert.equal(isTimeUpWarningDue(warned, at(11)), false)
  assert.equal(isTimeUpWarningDue(applySessionAction(warned, { type: 'timeUp' }, at(12)).state, at(13)), false)
})

test('a dossier that ran out of time before it was left gives no new warning when it opens again', () => {
  // Coming back from another dossier and reloading both reopen it as the server has it.
  assert.equal(isTimeUpWarningDue(play([[0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 200, resumed: true }) }]]), at(5)), false)
  assert.equal(isTimeUpWarningDue(play([[0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 180, resumed: true }) }]]), at(5)), false)
})

test('a time-up recorded by another action is still warned once the participant is back on a case', () => {
  const steps = [
    [0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 175 }) }],
    // The verdict comes before the screen notices the countdown at 0.
    [5.1, { type: 'giveVerdict', decision: 'REJECT' }]
  ]
  assert.equal(isTimeUpWarningDue(play(steps), at(6)), false)

  const nextCase = play([...steps, [6, { type: 'confirmRating', rating: 3 }], [7, { type: 'verdictStored' }]])
  assert.equal(isTimeUpWarningDue(nextCase, at(7)), true)
  const { state, events } = applySessionAction(nextCase, { type: 'timeUp' }, at(7.2))
  assert.deepEqual(events, [])
  assert.equal(isTimeUpWarningDue(state, at(8)), false)
})

test('no time-up warning off a case: rating, choosing another dossier or the NASA-TLX', () => {
  // The countdown reaches 0 at 5 s, just before each of these, and is not warned yet.
  const lastCase = [[0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 175, caseIndex: 2 }) }]]
  const rating = [...lastCase, [5.1, { type: 'giveVerdict', decision: 'APPROVE' }]]
  assert.equal(isTimeUpWarningDue(play(rating), at(6)), false)
  assert.equal(isTimeUpWarningDue(play([...lastCase, [5.1, chooseOther]]), at(6)), false)
  assert.equal(isTimeUpWarningDue(play([...rating, [6, { type: 'confirmRating', rating: 2 }], [7, { type: 'verdictStored' }]]), at(8)), false)
})

test('a reload with a dossier in progress is recorded, and so is the resumption after it, so the gap can be measured', () => {
  assert.deepEqual(recordedEvents([
    [0, { type: 'openDossier', dossier: dossier() }],
    [30, { type: 'reloadPage' }]
  ]), [
    { type: 'PAGE_RELOADED', occurredAt: at(30), dossierId: 'dossier-1', caseId: 'case-1', lapNumber: 1, detail: null }
  ])

  // The reloaded page resumes the dossier 4 s later, in a new lap.
  const reloaded = loadSession({ experiment: { accumulatedMs: 30_000, runningSince: T0 }, finished: false, awaitingNasaTlx: false }, at(34))
  const resumed = dossier({ elapsedSecs: 30, previousLapsMs: 30_000, previousLapCount: 1, resumed: true })
  assert.deepEqual(applySessionAction(reloaded, { type: 'openDossier', dossier: resumed }, at(34)).events.map(e => [e.type, e.occurredAt, e.lapNumber]), [
    ['DOSSIER_RESUMED', at(34), 2]
  ])

  // A countdown that ran out unnoticed before the reload is recorded first.
  assert.deepEqual(recordedEvents([
    [0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 175 }) }],
    [10, { type: 'reloadPage' }]
  ]).map(e => [e.type, e.occurredAt]), [
    ['DOSSIER_TIME_UP', at(5)],
    ['PAGE_RELOADED', at(10)]
  ])
})

test('leaving the page once the experiment has finished is not a reload', () => {
  const finished = loadSession({ experiment: { accumulatedMs: 900_000, runningSince: null }, finished: true, awaitingNasaTlx: false }, at(0))

  assert.deepEqual(applySessionAction(finished, { type: 'reloadPage' }, at(10)).events, [])
})

test('the end of the experiment is recorded once, outside any dossier', () => {
  const { state, events } = playSteps([
    [0, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }],
    [20, { type: 'giveVerdict', decision: 'APPROVE' }],
    [24, { type: 'confirmRating', rating: 5 }],
    [24.2, { type: 'verdictStored' }],
    [60, { type: 'finishExperiment' }]
  ])

  assert.deepEqual(events.slice(-1), [
    { type: 'EXPERIMENT_FINISHED', occurredAt: at(60), dossierId: null, caseId: null, lapNumber: null, detail: null }
  ])
  assert.deepEqual(applySessionAction(state, { type: 'finishExperiment' }, at(70)).events, [])
})

test('choosing another dossier also records a time-up the screen had not noticed', () => {
  const events = recordedEvents([
    [0, { type: 'openDossier', dossier: dossier({ elapsedSecs: 178 }) }],
    [2.4, chooseOther]
  ])

  assert.deepEqual(events.map(e => [e.type, e.occurredAt]), [
    ['DOSSIER_TIME_UP', at(2)],
    ['DOSSIER_CHOSEN', at(2.4)]
  ])
})

test('a reload during a NASA-TLX that an earlier reload reopened sits in the dossier it rates', () => {
  const reloaded = loadSession({ experiment: { accumulatedMs: 40_000, runningSince: null }, finished: false, awaitingNasaTlx: true }, at(100))
  const onQuestionnaire = applySessionAction(reloaded, { type: 'openNasaTlx', place: { dossierId: 'dossier-9', caseId: 'case-27' } }, at(101)).state

  assert.deepEqual(applySessionAction(onQuestionnaire, { type: 'reloadPage' }, at(130)).events, [
    { type: 'PAGE_RELOADED', occurredAt: at(130), dossierId: 'dossier-9', caseId: 'case-27', lapNumber: null, detail: null }
  ])
})
