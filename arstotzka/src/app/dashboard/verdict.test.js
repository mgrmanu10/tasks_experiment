/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { formatVerdictExportColumns, resolveVerdictSubmission } = require('./verdict')

test('no-rules verdict resolves to approval and clears breached rules', () => {
  const result = resolveVerdictSubmission({
    verdictMode: 'NO_RULES_BREACHED',
    breachedRuleIds: ['rule_1'],
    availableRuleIds: ['rule_1', 'rule_2']
  })

  assert.deepEqual(result, {
    decision: 'APPROVE',
    breachedRuleIds: [],
    errorKey: null
  })
})

test('breach verdict rejects when no breached rules are selected', () => {
  const result = resolveVerdictSubmission({
    verdictMode: 'ONE_OR_MORE_RULES_WERE_BREACHED',
    breachedRuleIds: [],
    availableRuleIds: ['rule_1', 'rule_2']
  })

  assert.deepEqual(result, {
    decision: null,
    breachedRuleIds: [],
    errorKey: 'dashboardVerdictBreachedRulesRequired'
  })
})

test('export formatter replaces free text with structured verdict columns', () => {
  const result = formatVerdictExportColumns({
    decision: 'REJECT',
    verdictMode: null,
    breachedRuleIds: ['rule_4', 'rule_2']
  })

  assert.deepEqual(result, ['REJECT', 'ONE_OR_MORE_RULES_WERE_BREACHED', 'rule_2;rule_4'])
})
