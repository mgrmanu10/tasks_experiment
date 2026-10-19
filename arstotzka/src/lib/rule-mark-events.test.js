/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const { marksFromEvents, toTimestamp } = require('./rule-mark-events')

test('marksFromEvents restores the last mark of every rule', () => {
  const marks = marksFromEvents([
    { ruleId: 'rule_1', mark: 'PASS', sequence: 1 },
    { ruleId: 'rule_2', mark: 'PASS', sequence: 2 },
    { ruleId: 'rule_2', mark: 'DENIED', sequence: 3 }
  ])
  assert.deepEqual(marks, { rule_1: 'PASS', rule_2: 'DENIED' })
})

test('marksFromEvents follows the sequence, not the array order', () => {
  const marks = marksFromEvents([
    { ruleId: 'rule_1', mark: 'DENIED', sequence: 2 },
    { ruleId: 'rule_1', mark: 'PASS', sequence: 1 }
  ])
  assert.deepEqual(marks, { rule_1: 'DENIED' })
})

test('marksFromEvents leaves an empty panel when nothing was marked', () => {
  assert.deepEqual(marksFromEvents([]), {})
})

test('toTimestamp keeps epoch milliseconds and rejects anything else', () => {
  assert.equal(toTimestamp(1760000000000).toISOString(), '2025-10-09T08:53:20.000Z')
  for (const bad of [null, undefined, 0, -5, Number.NaN, Infinity, '1760000000000']) {
    assert.equal(toTimestamp(bad), null)
  }
})
