/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { buildDossierTimelines } = require('./timeline')

const DOSSIER_A = { orderIndex: 3, dossierKey: '1_E_I_International Mobility (Ph.D.)', dossierName: 'Exp 24-003 IntPhD' }
const DOSSIER_B = { orderIndex: 4, dossierKey: '1_D_NI_International Mobility (Ph.D.)', dossierName: 'Exp 24-002 IntPhD' }

/** An event of the log, at a given second after 10:00:00 UTC. */
const event = (type, secs, place = {}, detail = null) => ({
  type,
  occurredAt: new Date(Date.UTC(2026, 0, 1, 10, 0, 0) + secs * 1000).toISOString(),
  dossierOrderIndex: place.dossier ?? null,
  caseNumber: place.case ?? null,
  lapNumber: place.lap ?? null,
  detail
})

const timelinesOf = events => buildDossierTimelines({ dossiers: [DOSSIER_A, DOSSIER_B], events })
const timelineOf = (events, dossier) => timelinesOf(events).find(t => t.orderIndex === dossier.orderIndex).entries

test('a dossier suspended and resumed shows the change, the suspension and the resumption, each lasting until the next event of the dossier', () => {
  const inA = lap => ({ dossier: DOSSIER_A.orderIndex, case: '1_E_I_1.2', lap })
  const entries = timelineOf([
    event('DOSSIER_CHOSEN', 10, inA(1), DOSSIER_B.dossierKey),
    event('DOSSIER_CHANGE_CONFIRMED', 12, inA(1), DOSSIER_B.dossierKey),
    event('DOSSIER_SUSPENDED', 12, inA(1)),
    // Meanwhile, in the other dossier: not part of this one's timeline.
    event('VERDICT', 40, { dossier: DOSSIER_B.orderIndex, case: '1_D_NI_1.1', lap: 1 }, 'REJECT'),
    event('DOSSIER_RESUMED', 70, inA(2)),
    event('VERDICT', 85, inA(2), 'APPROVE')
  ], DOSSIER_A)

  assert.deepEqual(entries.map(e => [e.type, e.occurredAt.slice(11, 19), e.lapNumber, e.durationMs]), [
    ['DOSSIER_CHOSEN', '10:00:10', 1, 2_000],
    ['DOSSIER_CHANGE_CONFIRMED', '10:00:12', 1, 0],
    ['DOSSIER_SUSPENDED', '10:00:12', 1, 58_000],
    ['DOSSIER_RESUMED', '10:01:10', 2, 15_000],
    ['VERDICT', '10:01:25', 2, null]
  ])
  // The dossier picked is shown by the name the participant saw.
  assert.equal(entries[0].detail, 'Exp 24-002 IntPhD')
  assert.equal(entries[0].caseNumber, '1_E_I_1.2')
  assert.equal(entries[4].detail, 'APPROVE')
})

test('a dossier entered through a change starts with the change confirmed, without the case and lap of the dossier left', () => {
  const inA = { dossier: DOSSIER_A.orderIndex, case: '1_E_I_1.2', lap: 1 }
  const entries = timelineOf([
    event('DOSSIER_CHOSEN', 10, inA, DOSSIER_B.dossierKey),
    event('DOSSIER_CHANGE_CONFIRMED', 12, inA, DOSSIER_B.dossierKey),
    event('DOSSIER_SUSPENDED', 12, inA),
    event('VERDICT', 40, { dossier: DOSSIER_B.orderIndex, case: '1_D_NI_1.1', lap: 1 }, 'REJECT')
  ], DOSSIER_B)

  assert.deepEqual(entries.map(e => [e.type, e.caseNumber, e.lapNumber, e.detail, e.durationMs]), [
    ['DOSSIER_CHANGE_CONFIRMED', null, null, null, 28_000],
    ['VERDICT', '1_D_NI_1.1', 1, 'REJECT', null]
  ])
})

test('a suspended dossier picked again from the list shows that pick between its suspension and its resumption', () => {
  const inA = lap => ({ dossier: DOSSIER_A.orderIndex, case: '1_E_I_1.2', lap })
  const entries = timelineOf([
    event('DOSSIER_SUSPENDED', 12, inA(1)),
    // Back on the list after another dossier: the pick sits in the dossier picked.
    event('DOSSIER_CHOSEN', 200, { dossier: DOSSIER_A.orderIndex }, DOSSIER_A.dossierKey),
    event('DOSSIER_CHANGE_CONFIRMED', 203, { dossier: DOSSIER_A.orderIndex }, DOSSIER_A.dossierKey),
    event('DOSSIER_RESUMED', 203.2, inA(2))
  ], DOSSIER_A)

  assert.deepEqual(entries.map(e => [e.type, e.detail, e.durationMs]), [
    ['DOSSIER_SUSPENDED', null, 188_000],
    ['DOSSIER_CHOSEN', null, 3_000],
    ['DOSSIER_CHANGE_CONFIRMED', null, 200],
    ['DOSSIER_RESUMED', null, null]
  ])
})

test('a cancelled change shows the pause it caused and no suspension, and is not part of the dossier it would have opened', () => {
  const inA = { dossier: DOSSIER_A.orderIndex, case: '1_E_I_1.1', lap: 1 }
  const events = [
    event('DOSSIER_CHOSEN', 30, inA, DOSSIER_B.dossierKey),
    event('DOSSIER_CHANGE_CANCELLED', 34.5, inA, DOSSIER_B.dossierKey),
    event('VERDICT', 50, inA, 'APPROVE')
  ]

  assert.deepEqual(timelineOf(events, DOSSIER_A).map(e => [e.type, e.durationMs]), [
    ['DOSSIER_CHOSEN', 4_500],
    ['DOSSIER_CHANGE_CANCELLED', 15_500],
    ['VERDICT', null]
  ])
  assert.deepEqual(timelineOf(events, DOSSIER_B), [])
})

test('a dossier that ran out of time shows when, among its other events; the start and end of the experiment sit in no dossier', () => {
  const inA = { dossier: DOSSIER_A.orderIndex, case: '1_E_I_1.3', lap: 1 }
  const timelines = timelinesOf([
    event('EXPERIMENT_STARTED', 0),
    event('DOSSIER_RESUMED', 100, inA),
    event('DOSSIER_TIME_UP', 105, inA),
    event('VERDICT', 120, inA, 'REJECT'),
    event('EXPERIMENT_FINISHED', 900)
  ])

  assert.deepEqual(timelines.find(t => t.orderIndex === DOSSIER_A.orderIndex).entries.map(e => [e.type, e.occurredAt.slice(11, 19), e.durationMs]), [
    ['DOSSIER_RESUMED', '10:01:40', 5_000],
    ['DOSSIER_TIME_UP', '10:01:45', 15_000],
    ['VERDICT', '10:02:00', null]
  ])
  assert.deepEqual(timelines.find(t => t.orderIndex === DOSSIER_B.orderIndex).entries, [])
})
