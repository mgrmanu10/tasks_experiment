/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { applySessionAction, hasRunningClock, loadSession, readSession, suspensionAt } = require('./participant-session')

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

/** Picking another dossier in the drop-down, identified by its key. */
const chooseOther = { type: 'chooseDossier', chosenDossierKey: 'key-other' }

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

test('while the 0-10 rating is open the three clocks are paused', () => {
  const state = play([
    [10, { type: 'openDossier', dossier: dossier() }],
    [40, { type: 'giveVerdict', decision: 'APPROVE' }]
  ])

  const reading = readSession(state, at(100))
  assert.equal(reading.experimentMs, 40_000)
  assert.equal(reading.dossier.remainingSecs, 150)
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

test('confirming the rating moves on to the next case, which starts from zero', () => {
  const state = play([
    [0, { type: 'openDossier', dossier: dossier() }],
    [30, { type: 'giveVerdict', decision: 'APPROVE' }],
    [40, { type: 'confirmRating' }]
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
    [50, { type: 'confirmRating' }]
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
    [50, { type: 'confirmRating' }],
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

test('there is nothing to suspend without a lap in progress', () => {
  const rating = play([
    [0, { type: 'openDossier', dossier: dossier() }],
    [30, { type: 'giveVerdict', decision: 'APPROVE' }]
  ])
  assert.equal(suspensionAt(rating, at(40)), null)
  assert.equal(suspensionAt(play([]), at(40)), null)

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
    [50, { type: 'confirmRating' }],
    [120, { type: 'finishExperiment' }]
  ])
  assert.equal(state.phase, 'finished')
  assert.equal(readSession(state, at(300)).experimentMs, 40_000)

  const reloaded = loadSession({ experiment: state.experiment, finished: true, awaitingNasaTlx: false }, at(500))
  assert.equal(reloaded.phase, 'finished')
  assert.equal(readSession(reloaded, at(600)).experimentMs, 40_000)
})

test('a clock is running in every phase except the rating, the NASA-TLX and the finished experiment', () => {
  const working = play([[0, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }]])
  const rating = applySessionAction(working, { type: 'giveVerdict', decision: 'APPROVE' }, at(30)).state
  const nasaTlx = applySessionAction(rating, { type: 'confirmRating' }, at(40)).state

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

test('picking a dossier with none in progress is recorded too, and so is cancelling it', () => {
  const events = recordedEvents([
    [10, chooseOther],
    [20, { type: 'cancelDossierChange' }]
  ])

  assert.deepEqual(events, [
    { type: 'DOSSIER_CHOSEN', occurredAt: at(10), dossierId: null, caseId: null, lapNumber: null, detail: 'key-other' },
    { type: 'DOSSIER_CHANGE_CANCELLED', occurredAt: at(20), dossierId: null, caseId: null, lapNumber: null, detail: 'key-other' }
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

test('confirming with no dossier in progress records the confirmation alone', () => {
  const events = recordedEvents([
    [10, chooseOther],
    [20, { type: 'confirmDossierChange' }]
  ])

  assert.deepEqual(events.map(e => [e.type, e.detail]), [
    ['DOSSIER_CHOSEN', 'key-other'],
    ['DOSSIER_CHANGE_CONFIRMED', 'key-other']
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

  assert.deepEqual(events, [
    { type: 'VERDICT', occurredAt: at(20), dossierId: 'dossier-1', caseId: 'case-1', lapNumber: 1, detail: 'APPROVE' },
    { type: 'VERDICT', occurredAt: at(32), dossierId: 'dossier-1', caseId: 'case-1', lapNumber: 1, detail: 'REJECT' }
  ])
})
