/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The properties of each item (#49), read from a dossier as the seed stores it: the
 * rules, the note and the breach types of each case, each one as JSON text.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const { caseItemProperties } = require('./item-properties')

const material = require(path.join(__dirname, '..', '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))

/** A case of the material, as prisma/seed/seed.ts writes it to the database. */
function stored (caseNumber) {
  const dossier = material.find(d => d.cases.some(c => c.caseNumber === caseNumber))
  const c = dossier.cases.find(x => x.caseNumber === caseNumber)
  return {
    rules: JSON.stringify(dossier.rules),
    visibleData: JSON.stringify(c.visibleData),
    breachTypes: JSON.stringify(c.breachTypes)
  }
}

test('a stored case gives the logical form of each rule, the breach types and the rule of its akin noise', () => {
  const p = caseItemProperties(stored('1_D_I_1.2'))
  assert.deepEqual(p.logicalForms, {
    rule_1: 'CONJUNCTION', rule_2: 'DISJUNCTION', rule_3: 'NEGATION',
    rule_4: 'CONJUNCTION', rule_5: 'DISJUNCTION', rule_6: 'NEGATION'
  })
  assert.deepEqual(p.breachTypes, { rule_4: 'OMISSION', rule_5: 'CONTRADICTION', rule_6: 'CONTRADICTION' })
  // «Antes de empezar el doctorado cursé un grado en Filosofía.» is akin to R2.
  assert.equal(p.akinRuleId, 'rule_2')
  assert.equal(p.akinRuleLogicalForm, 'DISJUNCTION')
})

test('a case that is approved has no breach types', () => {
  assert.deepEqual(caseItemProperties(stored('2_E_I_2.1')).breachTypes, {})
})

// Data seeded before #46 and #48, and the baseline dossier: plain text notes, rules
// without a form, no breach types. The export leaves those columns empty.
test('a case stored without the annotation gives no properties, and does not fail', () => {
  const p = caseItemProperties({
    rules: JSON.stringify([{ id: 'rule_1', text: 'Some rule.' }]),
    visibleData: JSON.stringify([{ label: 'Note', value: 'Some note.' }]),
    breachTypes: null
  })
  assert.deepEqual(p, { logicalForms: {}, breachTypes: {}, akinRuleId: undefined, akinRuleLogicalForm: undefined })
  assert.deepEqual(
    caseItemProperties({ rules: 'not json', visibleData: 'not json', breachTypes: 'not json' }),
    { logicalForms: {}, breachTypes: {}, akinRuleId: undefined, akinRuleLogicalForm: undefined })
})
