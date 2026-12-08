/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { evaluateCaseScore } = require('./verdict')

test('all rules PASS, correct decision APPROVE', () => {
  const result = evaluateCaseScore({
    userMarks: [
      { ruleId: 'rule_1', mark: 'PASS' },
      { ruleId: 'rule_2', mark: 'PASS' }
    ],
    availableRuleIds: ['rule_1', 'rule_2'],
    correctDecision: 'APPROVE',
    failedRule: null
  })
  assert.equal(result.decision, 'APPROVE')
  assert.equal(result.isCorrect, true)
  assert.equal(result.caseAccuracy, 1.0)
  assert.equal(result.correctRulesCount, 2)
  assert.equal(result.totalRulesCount, 2)
})

test('one rule DENIED correctly, REJECT decision', () => {
  const result = evaluateCaseScore({
    userMarks: [
      { ruleId: 'rule_1', mark: 'PASS' },
      { ruleId: 'rule_2', mark: 'DENIED' }
    ],
    availableRuleIds: ['rule_1', 'rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.equal(result.decision, 'REJECT')
  assert.equal(result.isCorrect, true)
  assert.equal(result.caseAccuracy, 1.0)
})

test('partial accuracy: marked wrong rule', () => {
  const result = evaluateCaseScore({
    userMarks: [
      { ruleId: 'rule_1', mark: 'DENIED' },
      { ruleId: 'rule_2', mark: 'PASS' }
    ],
    availableRuleIds: ['rule_1', 'rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.equal(result.correctRulesCount, 0)
  assert.equal(result.caseAccuracy, 0)
  assert.equal(result.isCorrect, false)
})

// ADR 0005: the time of the case is reported apart, never divided into its accuracy.
test('the evaluation of a case gives no performance score', () => {
  const result = evaluateCaseScore({
    userMarks: [{ ruleId: 'rule_1', mark: 'PASS' }],
    availableRuleIds: ['rule_1'],
    correctDecision: 'APPROVE',
    failedRule: null
  })
  assert.equal('casePerformance' in result, false)
})

test('empty availableRuleIds yields zero accuracy', () => {
  const result = evaluateCaseScore({
    userMarks: [],
    availableRuleIds: [],
    correctDecision: 'APPROVE',
    failedRule: null
  })
  assert.equal(result.totalRulesCount, 0)
  assert.equal(result.caseAccuracy, 0)
  assert.equal(result.decision, 'APPROVE')
})

test('stray user marks for unknown rules are ignored', () => {
  const result = evaluateCaseScore({
    userMarks: [
      { ruleId: 'rule_1', mark: 'PASS' },
      { ruleId: 'unknown_rule', mark: 'DENIED' }
    ],
    availableRuleIds: ['rule_1'],
    correctDecision: 'APPROVE',
    failedRule: null
  })
  assert.equal(result.decision, 'APPROVE')
  assert.equal(result.correctRulesCount, 1)
  assert.equal(result.totalRulesCount, 1)
  assert.equal(result.ruleEvaluations.length, 1)
})

test('missing user marks default to PASS', () => {
  const result = evaluateCaseScore({
    userMarks: [],
    availableRuleIds: ['rule_1', 'rule_2'],
    correctDecision: 'APPROVE',
    failedRule: null
  })
  assert.equal(result.decision, 'APPROVE')
  assert.equal(result.correctRulesCount, 2)
  assert.equal(result.caseAccuracy, 1.0)
  assert.equal(result.ruleEvaluations[0].userMark, 'PASS')
  assert.equal(result.ruleEvaluations[1].userMark, 'PASS')
})

test('multi-rule failedRule string parsed correctly', () => {
  const result = evaluateCaseScore({
    userMarks: [
      { ruleId: 'rule_1', mark: 'DENIED' },
      { ruleId: 'rule_2', mark: 'DENIED' },
      { ruleId: 'rule_3', mark: 'PASS' }
    ],
    availableRuleIds: ['rule_1', 'rule_2', 'rule_3'],
    correctDecision: 'REJECT',
    failedRule: 'rule_1, rule_2'
  })
  assert.equal(result.decision, 'REJECT')
  assert.equal(result.isCorrect, true)
  assert.equal(result.correctRulesCount, 3)
  assert.equal(result.caseAccuracy, 1.0)
})
