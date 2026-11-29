/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const { canMarkRule, marksFromEvents, nextRuleToMark, toTimestamp } = require('./rule-mark-events')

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

const PANEL = ['rule_1', 'rule_2', 'rule_3', 'rule_4', 'rule_5', 'rule_6']
const markable = marks => PANEL.filter(id => canMarkRule(PANEL, marks, id))

test('canMarkRule lets only the first rule be marked on an empty panel', () => {
  assert.deepEqual(markable({}), ['rule_1'])
})

test('canMarkRule opens the k marked rules and the one after them, and no more', () => {
  assert.deepEqual(markable({ rule_1: 'PASS' }), ['rule_1', 'rule_2'])
  assert.deepEqual(markable({ rule_1: 'PASS', rule_2: 'DENIED', rule_3: 'PASS' }), ['rule_1', 'rule_2', 'rule_3', 'rule_4'])
})

test('canMarkRule opens every rule once all of them carry a mark', () => {
  const all = { rule_1: 'PASS', rule_2: 'PASS', rule_3: 'DENIED', rule_4: 'PASS', rule_5: 'PASS', rule_6: 'DENIED' }
  assert.deepEqual(markable(all), PANEL)
})

test('changing an earlier mark keeps the later rules open', () => {
  // Revising rule_1 from PASS to DENIED leaves rule_2 and rule_3 marked, so nothing locks again.
  assert.deepEqual(markable({ rule_1: 'DENIED', rule_2: 'PASS', rule_3: 'PASS' }), ['rule_1', 'rule_2', 'rule_3', 'rule_4'])
})

test('canMarkRule follows the stored order of the panel, not the rule ids', () => {
  // A panel stored as rule_3, rule_1, rule_2 is marked from rule_3.
  const panel = ['rule_3', 'rule_1', 'rule_2']
  assert.equal(canMarkRule(panel, {}, 'rule_3'), true)
  assert.equal(canMarkRule(panel, {}, 'rule_1'), false)
  assert.equal(canMarkRule(panel, { rule_3: 'PASS' }, 'rule_1'), true)
  assert.equal(canMarkRule(panel, { rule_3: 'PASS' }, 'rule_2'), false)
})

test('canMarkRule refuses a rule that is not on the panel', () => {
  assert.equal(canMarkRule(PANEL, {}, 'rule_7'), false)
})

test('marking in order does not assume 3 or 6 rules: the warm-up panels of 1 and 8', () => {
  assert.equal(canMarkRule(['w_1'], {}, 'w_1'), true)
  const hard = ['w_1', 'w_2', 'w_3', 'w_4', 'w_5', 'w_6', 'w_7', 'w_8']
  const sevenMarked = Object.fromEntries(hard.slice(0, 7).map(id => [id, 'PASS']))
  assert.equal(canMarkRule(hard, sevenMarked, 'w_8'), true)
  assert.equal(canMarkRule(hard, { w_1: 'PASS' }, 'w_8'), false)
  assert.equal(nextRuleToMark(hard, sevenMarked), 'w_8')
})

test('nextRuleToMark is the first rule without a mark, and null when all are marked', () => {
  assert.equal(nextRuleToMark(PANEL, {}), 'rule_1')
  assert.equal(nextRuleToMark(PANEL, { rule_1: 'PASS', rule_2: 'DENIED' }), 'rule_3')
  assert.equal(nextRuleToMark(['rule_1'], { rule_1: 'PASS' }), null)
})

test('a resumed case unlocks the same rule it had unlocked before', () => {
  // The marks come back from the stored events, and with them the rule to mark.
  const marks = marksFromEvents([
    { ruleId: 'rule_1', mark: 'PASS', sequence: 1 },
    { ruleId: 'rule_2', mark: 'PASS', sequence: 2 },
    { ruleId: 'rule_1', mark: 'DENIED', sequence: 3 }
  ])
  assert.equal(nextRuleToMark(PANEL, marks), 'rule_3')
  assert.deepEqual(markable(marks), ['rule_1', 'rule_2', 'rule_3'])
})
