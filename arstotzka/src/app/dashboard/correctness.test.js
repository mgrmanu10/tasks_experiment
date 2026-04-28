/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { evaluateCaseCorrectness } = require('./verdict')

test('APPROVE correct, no rules selected', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'APPROVE',
    userBreachedRuleIds: [],
    correctDecision: 'APPROVE',
    failedRule: null
  })
  assert.deepEqual(result, { decisionCorrect: true, rulesCorrect: true, isCorrect: true })
})

test('APPROVE correct but user marked rules', () => {
  // edge case: user picked APPROVE but somehow had rules selected; rules set must be empty
  const result = evaluateCaseCorrectness({
    userDecision: 'APPROVE',
    userBreachedRuleIds: ['rule_2'],
    correctDecision: 'APPROVE',
    failedRule: null
  })
  assert.equal(result.decisionCorrect, true)
  assert.equal(result.rulesCorrect, false)
  assert.equal(result.isCorrect, false)
})

test('REJECT with one failed rule, user marks exactly that one', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.deepEqual(result, { decisionCorrect: true, rulesCorrect: true, isCorrect: true })
})

test('REJECT with one failed rule, user marks a different rule', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_3'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.equal(result.decisionCorrect, true)
  assert.equal(result.rulesCorrect, false)
  assert.equal(result.isCorrect, false)
})

test('REJECT with two failed rules, user marks only one (subset)', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2, rule_4'
  })
  assert.equal(result.rulesCorrect, false)
  assert.equal(result.isCorrect, false)
})

test('REJECT with two failed rules, user marks both plus an extra (superset)', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2', 'rule_4', 'rule_5'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2, rule_4'
  })
  assert.equal(result.rulesCorrect, false)
  assert.equal(result.isCorrect, false)
})

test('REJECT with two failed rules, user marks both exactly (any order)', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_4', 'rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2, rule_4'
  })
  assert.deepEqual(result, { decisionCorrect: true, rulesCorrect: true, isCorrect: true })
})

test('Correct decision was REJECT but user chose APPROVE', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'APPROVE',
    userBreachedRuleIds: [],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.equal(result.decisionCorrect, false)
  assert.equal(result.isCorrect, false)
})

test('failedRule with no space after comma also parses', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2', 'rule_4'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2,rule_4'
  })
  assert.equal(result.rulesCorrect, true)
})

test('Empty failedRule string is treated as empty set', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'APPROVE',
    userBreachedRuleIds: [],
    correctDecision: 'APPROVE',
    failedRule: ''
  })
  assert.equal(result.isCorrect, true)
})

test('User submits duplicate rule ids; treated as a set', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2', 'rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.equal(result.rulesCorrect, true)
})

test('failedRule undefined is treated like null (empty set)', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'APPROVE',
    userBreachedRuleIds: [],
    correctDecision: 'APPROVE',
    failedRule: undefined
  })
  assert.deepEqual(result, { decisionCorrect: true, rulesCorrect: true, isCorrect: true })
})

test('failedRule order does not matter; ground truth in different order matches user set', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2', 'rule_4'],
    correctDecision: 'REJECT',
    failedRule: 'rule_4, rule_2'
  })
  assert.deepEqual(result, { decisionCorrect: true, rulesCorrect: true, isCorrect: true })
})

test('REJECT decision correct but user submitted no breached rules (empty user set vs non-empty correct set)', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: [],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.equal(result.decisionCorrect, true)
  assert.equal(result.rulesCorrect, false)
  assert.equal(result.isCorrect, false)
})
