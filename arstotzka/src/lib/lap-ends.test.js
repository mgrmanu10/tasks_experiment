/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Why each lap ended, from the event log, and which laps resume a case after a change
 * of dossier. A reload or a logout also opens a new lap, but there is no interruption
 * behind it, so it stays out of the resumption measures.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { lapEndReasons, lapsOf } = require('./lap-ends')

let clock = 0
const ev = (type, caseNumber, lapNumber, detail = null) => ({
  type,
  occurredAt: new Date(Date.UTC(2026, 10, 19, 9, 0, clock++)).toISOString(),
  caseNumber,
  lapNumber,
  detail
})

test('a lap ends with the verdict, a change of dossier, a reload or a logout', () => {
  const reasons = lapEndReasons([
    ev('VERDICT', 'A_1.1', 1),
    ev('DOSSIER_SUSPENDED', 'A_1.2', 1),
    ev('PAGE_RELOADED', 'A_1.2', 2),
    ev('DOSSIER_SUSPENDED', 'A_1.2', 3, 'LOGOUT'),
    ev('VERDICT', 'A_1.2', 4)
  ])
  assert.deepEqual(Object.fromEntries(reasons), {
    'A_1.1#1': 'VERDICT',
    'A_1.2#1': 'SWITCH',
    'A_1.2#2': 'RELOAD',
    'A_1.2#3': 'LOGOUT',
    'A_1.2#4': 'VERDICT'
  })
})

test('a verdict taken back from the rating does not end the lap; a reload with the rating open does not either', () => {
  const reasons = lapEndReasons([
    ev('VERDICT', 'A_1.1', 1),
    ev('RATING_BACK', 'A_1.1', 1),
    ev('DOSSIER_SUSPENDED', 'A_1.1', 1),
    ev('VERDICT', 'A_1.2', 1),
    ev('PAGE_RELOADED', 'A_1.2', 1)
  ])
  assert.equal(reasons.get('A_1.1#1'), 'SWITCH')
  assert.equal(reasons.get('A_1.2#1'), 'VERDICT')
})

test('events outside a lap (the NASA-TLX, the start of the experiment) end no lap', () => {
  assert.equal(lapEndReasons([ev('PAGE_RELOADED', null, null), ev('NASA_TLX_SUBMITTED', 'A_1.3', null)]).size, 0)
})

test('only the lap after a change of dossier resumes the case; the lap after a reload or a logout does not', () => {
  const laps = lapsOf([
    ev('DOSSIER_SUSPENDED', 'A_1.2', 1),
    ev('PAGE_RELOADED', 'A_1.2', 2),
    ev('DOSSIER_SUSPENDED', 'A_1.2', 3, 'LOGOUT'),
    ev('VERDICT', 'A_1.2', 4)
  ])
  assert.deepEqual([1, 2, 3, 4].map(n => laps.isResumption('A_1.2', n)), [false, true, false, false])
  assert.equal(laps.endReason('A_1.2', 3), 'LOGOUT')
})

test('a case is interrupted when a lap resumes it after a change of dossier, not after a reload alone', () => {
  const laps = lapsOf([
    ev('DOSSIER_SUSPENDED', 'A_1.2', 1),
    ev('VERDICT', 'A_1.2', 2),
    ev('PAGE_RELOADED', 'B_1.2', 1),
    ev('VERDICT', 'B_1.2', 2)
  ])
  const caseWith = (caseNumber, interruptionFlag) => ({ caseNumber, laps: [{ lapNumber: 1 }, { lapNumber: 2 }], interruptionFlag })
  assert.equal(laps.interrupted(caseWith('A_1.2', true)), true)
  assert.equal(laps.interrupted(caseWith('B_1.2', true)), false)
})

// Sessions recorded before the event log existed have no reasons: every lap after the
// first counts, as it did then, and the database flag says whether the case was interrupted.
test('without an event log every lap after the first is a resumption, and the stored flag decides', () => {
  const laps = lapsOf(undefined)
  assert.equal(laps.isResumption('A_1.2', 1), false)
  assert.equal(laps.isResumption('A_1.2', 2), true)
  assert.equal(laps.endReason('A_1.2', 1), undefined)
  assert.equal(laps.interrupted({ caseNumber: 'A_1.2', laps: [], interruptionFlag: true }), true)
})
