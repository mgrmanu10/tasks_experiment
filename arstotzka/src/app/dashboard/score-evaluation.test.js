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
    failedRule: null,
    timeSpentSeconds: 30
  })
  assert.equal(result.decision, 'APPROVE')
  assert.equal(result.isCorrect, true)
  assert.equal(result.caseAccuracy, 1.0)
  assert.equal(result.correctRulesCount, 2)
  assert.equal(result.totalRulesCount, 2)
  assert.ok(result.casePerformance > 0)
})

test('one rule DENIED correctly, REJECT decision', () => {
  const result = evaluateCaseScore({
    userMarks: [
      { ruleId: 'rule_1', mark: 'PASS' },
      { ruleId: 'rule_2', mark: 'DENIED' }
    ],
    availableRuleIds: ['rule_1', 'rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2',
    timeSpentSeconds: 60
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
    failedRule: 'rule_2',
    timeSpentSeconds: 60
  })
  assert.equal(result.correctRulesCount, 0)
  assert.equal(result.caseAccuracy, 0)
  assert.equal(result.isCorrect, false)
})

test('safe time prevents divide-by-zero', () => {
  const result = evaluateCaseScore({
    userMarks: [{ ruleId: 'rule_1', mark: 'PASS' }],
    availableRuleIds: ['rule_1'],
    correctDecision: 'APPROVE',
    failedRule: null,
    timeSpentSeconds: 0
  })
  assert.ok(Number.isFinite(result.casePerformance))
})

test('empty availableRuleIds yields zero accuracy and finite performance', () => {
  const result = evaluateCaseScore({
    userMarks: [],
    availableRuleIds: [],
    correctDecision: 'APPROVE',
    failedRule: null,
    timeSpentSeconds: 30
  })
  assert.equal(result.totalRulesCount, 0)
  assert.equal(result.caseAccuracy, 0)
  assert.equal(result.casePerformance, 0)
  assert.equal(result.decision, 'APPROVE')
  assert.ok(Number.isFinite(result.casePerformance))
})

test('stray user marks for unknown rules are ignored', () => {
  const result = evaluateCaseScore({
    userMarks: [
      { ruleId: 'rule_1', mark: 'PASS' },
      { ruleId: 'unknown_rule', mark: 'DENIED' }
    ],
    availableRuleIds: ['rule_1'],
    correctDecision: 'APPROVE',
    failedRule: null,
    timeSpentSeconds: 10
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
    failedRule: null,
    timeSpentSeconds: 20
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
    failedRule: 'rule_1, rule_2',
    timeSpentSeconds: 60
  })
  assert.equal(result.decision, 'REJECT')
  assert.equal(result.isCorrect, true)
  assert.equal(result.correctRulesCount, 3)
  assert.equal(result.caseAccuracy, 1.0)
})

test('safe time exact value when timeSpentSeconds is 0', () => {
  const result = evaluateCaseScore({
    userMarks: [{ ruleId: 'rule_1', mark: 'PASS' }],
    availableRuleIds: ['rule_1'],
    correctDecision: 'APPROVE',
    failedRule: null,
    timeSpentSeconds: 0
  })
  // safeTime = 1, accuracy = 1.0, so performance = 1.0
  assert.equal(result.casePerformance, 1.0)
})
