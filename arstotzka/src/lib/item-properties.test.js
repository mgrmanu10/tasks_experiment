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

test('a stored case gives the logical form of each rule, the breach types and the rules of its two akin sentences', () => {
  const p = caseItemProperties(stored('1_D_I_1.2'))
  assert.deepEqual(p.logicalForms, {
    rule_1: 'CONJUNCTION', rule_2: 'DISJUNCTION', rule_3: 'NEGATION',
    rule_4: 'CONJUNCTION', rule_5: 'DISJUNCTION', rule_6: 'NEGATION'
  })
  assert.deepEqual(p.breachTypes, { rule_4: 'OMISSION', rule_5: 'CONTRADICTION', rule_6: 'CONTRADICTION' })
  // «Antes de empezar el doctorado cursé un grado en Filosofía.» suggests that R2 is
  // breached; «Ya he reservado los vuelos de ida y vuelta para la estancia.», that R1 holds.
  assert.deepEqual(p.akinLures, { rule_2: 'BREACH', rule_1: 'COMPLIANCE' })
  assert.equal(p.akinBreachRuleId, 'rule_2')
  assert.equal(p.akinBreachRuleLogicalForm, 'DISJUNCTION')
  assert.equal(p.akinComplianceRuleId, 'rule_1')
  assert.equal(p.akinComplianceRuleLogicalForm, 'CONJUNCTION')
})

// Material seeded before #60: one ambient and one akin sentence, with no sense.
test('an akin sentence stored without its sense gives no akin rule', () => {
  const p = caseItemProperties({
    rules: JSON.stringify([{ id: 'rule_1', logicalForm: 'CONJUNCTION' }]),
    visibleData: JSON.stringify([{
      label: 'Nota',
      value: 'Some note.',
      sentences_es: [
        { text: 'La cafetería abre a las ocho.', role: 'NOISE', noiseType: 'AMBIENT' },
        { text: 'Comencé mi doctorado en octubre de 2023.', role: 'NOISE', noiseType: 'AKIN', akinRule: 'rule_1' }
      ]
    }]),
    breachTypes: '{}'
  })
  assert.deepEqual(p.akinLures, {})
  assert.equal(p.akinBreachRuleId, undefined)
  assert.equal(p.akinComplianceRuleId, undefined)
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
  const none = {
    logicalForms: {},
    breachTypes: {},
    akinLures: {},
    akinBreachRuleId: undefined,
    akinBreachRuleLogicalForm: undefined,
    akinComplianceRuleId: undefined,
    akinComplianceRuleLogicalForm: undefined
  }
  assert.deepEqual(p, none)
  assert.deepEqual(caseItemProperties({ rules: 'not json', visibleData: 'not json', breachTypes: 'not json' }), none)
})
