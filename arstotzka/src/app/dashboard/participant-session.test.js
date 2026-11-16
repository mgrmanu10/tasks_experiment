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
  caseCount: 3,
  caseIndex: 0,
  timeLimitSecs: 180,
  elapsedSecs: 0,
  previousLapsMs: 0,
  previousLapCount: 0,
  ...overrides
})

/** Plays [seconds, action] pairs on a session that has just started at T0. */
function play(steps) {
  let state = loadSession({ experiment: freshExperiment, finished: false, awaitingNasaTlx: false }, T0)
  for (const [secs, action] of steps) state = applySessionAction(state, action, at(secs))
  return state
}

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
    [40, { type: 'giveVerdict' }]
  ])

  const reading = readSession(state, at(100))
  assert.equal(reading.experimentMs, 40_000)
  assert.equal(reading.dossier.remainingSecs, 150)
  assert.equal(reading.case.elapsedMs, 30_000)
})

test('the lap runs from the opening of the case to the verdict click', () => {
  const state = play([
    [10, { type: 'openDossier', dossier: dossier() }],
    [40, { type: 'giveVerdict' }]
  ])

  const reading = readSession(state, at(55))
  assert.equal(reading.case.lapStartedAt, at(10))
  assert.equal(reading.case.lapEndedAt, at(40))
  assert.equal(reading.case.lapMs, 30_000)
})

test('"Back" from the rating resumes the three clocks in the same lap', () => {
  const state = play([
    [10, { type: 'openDossier', dossier: dossier() }],
    [40, { type: 'giveVerdict' }],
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
    [30, { type: 'giveVerdict' }],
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
    [40, { type: 'giveVerdict' }],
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
    [40, { type: 'giveVerdict' }],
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
    [30, { type: 'giveVerdict' }]
  ])

  assert.equal(readSession(state, at(30)).dossier.remainingSecs, 150)
})

test('choosing another dossier pauses the dossier and case clocks; the experiment clock goes on', () => {
  const state = play([
    [0, { type: 'openDossier', dossier: dossier() }],
    [30, { type: 'chooseDossier' }]
  ])

  const reading = readSession(state, at(90))
  assert.equal(reading.experimentMs, 90_000)
  assert.equal(reading.dossier.remainingSecs, 150)
  assert.equal(reading.case.elapsedMs, 30_000)
})

test('confirming stores the suspension with the lap ended at the choice, not at the confirmation', () => {
  const state = play([
    [0, { type: 'openDossier', dossier: dossier({ caseIndex: 1, previousLapsMs: 20_000, previousLapCount: 1 }) }],
    [30, { type: 'chooseDossier' }]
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
    [30, { type: 'giveVerdict' }]
  ])
  assert.equal(suspensionAt(rating, at(40)), null)
  assert.equal(suspensionAt(play([]), at(40)), null)

  const cancelled = applySessionAction(
    play([[0, { type: 'openDossier', dossier: dossier() }], [30, { type: 'chooseDossier' }]]),
    { type: 'cancelDossierChange' },
    at(40)
  )
  assert.equal(suspensionAt(cancelled, at(50)).lapEndedAt, at(50))
})

test('cancelling the change resumes the same lap; the time with the confirmation open does not count', () => {
  const state = play([
    [0, { type: 'openDossier', dossier: dossier({ previousLapsMs: 20_000, previousLapCount: 1 }) }],
    [30, { type: 'chooseDossier' }],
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
  assert.equal(applySessionAction(working, { type: 'cancelDossierChange' }, at(10)), working)

  const noDossier = play([])
  assert.equal(applySessionAction(noDossier, { type: 'cancelDossierChange' }, at(10)), noDossier)
})

test('confirming the chosen dossier starts its clocks while the experiment clock goes on', () => {
  const state = play([
    [0, { type: 'openDossier', dossier: dossier() }],
    [30, { type: 'chooseDossier' }],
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

  const backOnTheList = applySessionAction(state, { type: 'closeDossier' }, at(200))
  assert.equal(readSession(backOnTheList, at(230)).experimentMs, 70_000)
})

test('finishing the experiment stops its clock for good, also after a reload', () => {
  const state = play([
    [10, { type: 'openDossier', dossier: dossier({ caseIndex: 2 }) }],
    [40, { type: 'giveVerdict' }],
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
  const rating = applySessionAction(working, { type: 'giveVerdict' }, at(30))
  const nasaTlx = applySessionAction(rating, { type: 'confirmRating' }, at(40))

  assert.equal(hasRunningClock(play([])), true)
  assert.equal(hasRunningClock(working), true)
  assert.equal(hasRunningClock(applySessionAction(working, { type: 'chooseDossier' }, at(30))), true)
  assert.equal(hasRunningClock(rating), false)
  assert.equal(hasRunningClock(nasaTlx), false)
  assert.equal(hasRunningClock(applySessionAction(nasaTlx, { type: 'finishExperiment' }, at(50))), false)
})
