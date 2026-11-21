/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const { computeCompleteness } = require('./completeness')

const seed = require(path.join(__dirname, '../../../prisma/seed/seed_data/dossiers.json'))

const tlx = { overallScore: 50 }

/** A dossier of the seed data as the export loads it, every case answered and rated. */
const dossierOf = (d, overrides = {}) => ({
  orderIndex: d.orderIndex,
  dossierKey: d.name,
  dossierName: d.displayName || d.name,
  sessionStatus: 'COMPLETED',
  cases: d.cases.map(c => ({ caseNumber: c.caseNumber, decision: 'REJECT', mentalEffort: 6 })),
  nasaTlx: tlx,
  ...overrides
})

/** The warmup and the 12 experimental dossiers of a participant who did everything. */
const completeParticipant = () => seed.map(d => dossierOf(d))

const byKey = (dossiers, key) => dossiers.find(d => d.dossierKey === key)

test('a participant who did everything is complete: 12/12 NASA-TLX, 36/36 ratings and 36/36 verdicts', () => {
  const result = computeCompleteness(completeParticipant())
  assert.deepEqual(result.nasaTlx, { done: 12, total: 12 })
  assert.deepEqual(result.ratings, { done: 36, total: 36 })
  assert.deepEqual(result.verdicts, { done: 36, total: 36 })
  assert.deepEqual(result.gaps, [])
  assert.equal(result.complete, true)
})

test('a missing NASA-TLX is counted and named by its dossier', () => {
  const dossiers = completeParticipant()
  byKey(dossiers, '2_D_I_Assistant Professor Contract').nasaTlx = null
  const result = computeCompleteness(dossiers)
  assert.deepEqual(result.nasaTlx, { done: 11, total: 12 })
  assert.deepEqual(result.ratings, { done: 36, total: 36 })
  assert.deepEqual(result.gaps, [
    { kind: 'NASA_TLX', dossierName: 'Exp 34-Maple Prof', dossierKey: '2_D_I_Assistant Professor Contract' }
  ])
  assert.equal(result.complete, false)
})

test('a missing rating is counted and named by its case', () => {
  const dossiers = completeParticipant()
  const dossier = byKey(dossiers, '1_E_NI_International Mobility (Ph.D.)')
  dossier.cases[1].mentalEffort = ''
  const result = computeCompleteness(dossiers)
  assert.deepEqual(result.ratings, { done: 35, total: 36 })
  assert.deepEqual(result.verdicts, { done: 36, total: 36 })
  assert.deepEqual(result.gaps, [{
    kind: 'RATING',
    dossierName: 'Exp 24-Marten IntPhD',
    dossierKey: '1_E_NI_International Mobility (Ph.D.)',
    caseNumber: dossier.cases[1].caseNumber
  }])
})

// #63: the scale of Paas goes from 1 to 9. A 0 or a 10 can only come from the old scale.
test('a rating that is not on the 1-9 scale is a missing rating', () => {
  for (const offScale of [0, 10, '0', '10', 5.5, 'abc']) {
    const dossiers = completeParticipant()
    byKey(dossiers, '1_E_NI_International Mobility (Ph.D.)').cases[0].mentalEffort = offScale
    const result = computeCompleteness(dossiers)
    assert.deepEqual(result.ratings, { done: 35, total: 36 }, String(offScale))
    assert.equal(result.gaps.length, 1, String(offScale))
    assert.equal(result.gaps[0].kind, 'RATING', String(offScale))
  }
})

test('every point of the scale is a rating, as a number or as the text of an export', () => {
  for (const onScale of [1, 9, '1', '9', '5']) {
    const dossiers = completeParticipant()
    byKey(dossiers, '1_E_NI_International Mobility (Ph.D.)').cases[0].mentalEffort = onScale
    assert.deepEqual(computeCompleteness(dossiers).ratings, { done: 36, total: 36 }, String(onScale))
  }
})

test('a participant who stopped halfway lacks everything of the dossiers they never did, and nothing else', () => {
  const dossiers = completeParticipant()
  // Did the warmup and the IntPhD dossiers; never started Prof nor SpinOff.
  const notStarted = dossiers.filter(d => /^[23]_/.test(d.dossierKey))
  for (const d of notStarted) {
    d.sessionStatus = 'NOT_STARTED'
    d.nasaTlx = null
    for (const c of d.cases) {
      c.decision = 'N/A'
      c.mentalEffort = ''
    }
  }
  const result = computeCompleteness(dossiers)
  assert.deepEqual(result.nasaTlx, { done: 4, total: 12 })
  assert.deepEqual(result.ratings, { done: 12, total: 36 })
  assert.deepEqual(result.verdicts, { done: 12, total: 36 })
  assert.equal(result.gaps.length, 8 + 24 + 24)
  assert.deepEqual(new Set(result.gaps.map(g => g.dossierKey)), new Set(notStarted.map(d => d.dossierKey)))
  // In seed order: the first gaps are those of the first Prof dossier of the dropdown.
  assert.equal(result.gaps[0].dossierName, 'Exp 34-Birch Prof')
})

test('the warmup counts for nothing: a warmup without NASA-TLX or ratings leaves the participant complete', () => {
  const dossiers = completeParticipant()
  for (const d of dossiers.filter(x => x.dossierKey.startsWith('W_T_'))) {
    d.nasaTlx = null
    for (const c of d.cases) c.mentalEffort = ''
  }
  assert.equal(computeCompleteness(dossiers).complete, true)
})

test('a verdict saved without a rating is a verdict, not a rating', () => {
  const dossiers = completeParticipant()
  byKey(dossiers, '3_E_I_Technology Transfer (Spin-off)').cases[2].mentalEffort = ''
  const result = computeCompleteness(dossiers)
  assert.deepEqual(result.verdicts, { done: 36, total: 36 })
  assert.deepEqual(result.ratings, { done: 35, total: 36 })
  assert.deepEqual(result.gaps.map(g => g.kind), ['RATING'])
})
