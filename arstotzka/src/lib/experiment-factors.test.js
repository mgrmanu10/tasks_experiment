/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { canSetVersion, interruptionOf, nextVersion, parseExperimentFactors, toVersion } = require('./experiment-factors')

test('versions alternate A, B, A, B by order of signup', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(nextVersion), ['A', 'B', 'A', 'B', 'A'])
})

test('nextVersion refuses a count that is not a whole number of participants', () => {
  for (const count of [-1, 1.5, NaN]) {
    assert.throws(() => nextVersion(count), /invalid participant count/)
  }
})

test('version A meets set 1 without interruptions and set 2 with them; version B, the reverse', () => {
  assert.equal(interruptionOf(1, 'A'), 'NI')
  assert.equal(interruptionOf(2, 'A'), 'I')
  assert.equal(interruptionOf(1, 'B'), 'I')
  assert.equal(interruptionOf(2, 'B'), 'NI')
})

test('a stored version is A or B, and anything else is an error', () => {
  assert.equal(toVersion('A'), 'A')
  assert.equal(toVersion('B'), 'B')
  for (const value of ['', 'a', 'C', null, undefined]) {
    assert.throws(() => toVersion(value), /Invalid participant version/)
  }
})

test('the NI/I segment of the key gives the case set, and the version the interruption', () => {
  const setOne = '1_E_NI_International Mobility (Ph.D.)'
  const setTwo = '3_D_I_Technology Transfer (Spin-off)'

  const a1 = parseExperimentFactors(setOne, 'A')
  assert.deepEqual(
    [a1.caseSet, a1.version, a1.interruption, a1.interruptionLabel, a1.condition, a1.difficulty, a1.rulesCount, a1.call],
    [1, 'A', 'NI', 'Not interleaved', 'E_NI', 'E', 3, 1]
  )
  const b1 = parseExperimentFactors(setOne, 'B')
  assert.deepEqual([b1.caseSet, b1.interruption, b1.interruptionLabel, b1.condition], [1, 'I', 'Interleaved', 'E_I'])

  const a2 = parseExperimentFactors(setTwo, 'A')
  assert.deepEqual([a2.caseSet, a2.interruption, a2.condition, a2.rulesCount, a2.callLabel], [2, 'I', 'D_I', 6, 'SpinOff'])
  const b2 = parseExperimentFactors(setTwo, 'B')
  assert.deepEqual([b2.caseSet, b2.interruption, b2.condition], [2, 'NI', 'D_NI'])
})

test('a case number gives the same factors as its dossier key', () => {
  for (const version of ['A', 'B']) {
    const fromCase = parseExperimentFactors('2_D_NI_1.3', version)
    const fromKey = parseExperimentFactors('2_D_NI_Assistant Professor', version)
    assert.deepEqual(fromCase, fromKey)
  }
})

test('warmup dossiers carry the version but no case set nor condition', () => {
  for (const name of ['W_T_1', 'W1.1']) {
    const f = parseExperimentFactors(name, 'B')
    assert.deepEqual([f.version, f.caseSet, f.interruption, f.condition], ['B', '', '', ''])
  }
})

// The experimenter fixes a test signup or gives a replacement the version of the
// participant excluded, but only before the participant meets the design.
test('the version can be set until the first experimental dossier is started, also after the warmup', () => {
  assert.equal(canSetVersion([]), true)
  assert.equal(canSetVersion(['W_T_1', 'W_T_2']), true)
  assert.equal(canSetVersion(['W_T_1', '2_E_I_Assistant Professor Contract']), false)
  assert.equal(canSetVersion(['1_D_NI_International Mobility (Ph.D.)']), false)
})
