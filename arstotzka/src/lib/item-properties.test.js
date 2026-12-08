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
const { storedDossier, storedCase } = require('./stored-material')

const material = require(path.join(__dirname, '..', '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))

/** A case of a dossier of the material, as prisma/seed/seed.ts writes it to the database. */
function storedCaseOf (dossier, caseNumber) {
  const index = dossier.cases.findIndex(c => c.caseNumber === caseNumber)
  return { rules: storedDossier(dossier).rules, ...storedCase(dossier.cases[index], index) }
}

/** A case of the material, as the seed stores it. */
function stored (caseNumber) {
  return storedCaseOf(material.find(d => d.cases.some(c => c.caseNumber === caseNumber)), caseNumber)
}

test('a stored case gives the logical form of each rule, the breach types and the rules of its two akin sentences', () => {
  const p = caseItemProperties(stored('1_D_I_1.2'))
  assert.deepEqual(p.logicalForms, {
    rule_1: 'CONJUNCTION', rule_2: 'DISJUNCTION', rule_3: 'NEGATION',
    rule_4: 'CONJUNCTION', rule_5: 'DISJUNCTION', rule_6: 'NEGATION'
  })
  assert.deepEqual(p.breachTypes, { rule_4: 'OMISSION', rule_5: 'CONTRADICTION', rule_6: 'CONTRADICTION' })
  // «Mi abono de transporte en la ciudad de destino solo dura un mes.» suggests that R2 is
  // breached; «La profesora Marchetti y el grupo de destino trabajan en países distintos.»,
  // that R3 holds.
  assert.deepEqual(p.akinLures, { rule_2: 'BREACH', rule_3: 'COMPLIANCE' })
  assert.equal(p.akinBreachRuleId, 'rule_2')
  assert.equal(p.akinBreachRuleLogicalForm, 'DISJUNCTION')
  assert.equal(p.akinComplianceRuleId, 'rule_3')
  assert.equal(p.akinComplianceRuleLogicalForm, 'NEGATION')
})

// The chain of IntPhD (#95), from the material to the properties the export carries.
test('a case of the chained material gives the chain of its dossier and the solutions of its inherited values', () => {
  assert.deepEqual(caseItemProperties(stored('1_D_I_1.2')).chain, {
    rule_1: { chainPosition: 1, inheritsFrom: [], producedValue: '4 meses completos', producedValueType: 'QUANTITY' },
    rule_2: { chainPosition: 2, inheritsFrom: ['rule_1'], producedValue: 'la profesora Marchetti', producedValueType: 'IDENTITY' },
    rule_3: { chainPosition: 3, inheritsFrom: ['rule_2'], producedValue: 'el doctor Bauer', producedValueType: 'IDENTITY' },
    rule_4: { chainPosition: 4, inheritsFrom: ['rule_3'], producedValue: '2 meses completos', producedValueType: 'QUANTITY' },
    rule_5: { chainPosition: 5, inheritsFrom: ['rule_4', 'rule_1'], producedValue: '5 mensualidades', producedValueType: 'QUANTITY' },
    rule_6: { chainPosition: 6, inheritsFrom: ['rule_5'], producedValue: undefined, producedValueType: undefined }
  })
  // An Easy dossier stops at rule_3: no rule uses its value, so the case stores no solution of it.
  assert.deepEqual(caseItemProperties(stored('1_E_NI_1.2')).chain, {
    rule_1: { chainPosition: 1, inheritsFrom: [], producedValue: '4 meses completos', producedValueType: 'QUANTITY' },
    rule_2: { chainPosition: 2, inheritsFrom: ['rule_1'], producedValue: 'la profesora Okafor', producedValueType: 'IDENTITY' },
    rule_3: { chainPosition: 3, inheritsFrom: ['rule_2'], producedValue: undefined, producedValueType: 'IDENTITY' }
  })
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
    akinComplianceRuleLogicalForm: undefined,
    chain: {}
  }
  assert.deepEqual(p, none)
  assert.deepEqual(caseItemProperties({ rules: 'not json', visibleData: 'not json', breachTypes: 'not json' }), none)
})

// #94: an example chain, not the real material. R1 gives a quantity, R2 uses it and gives
// an identity, R3 uses both, the way R5 of the reference chain uses V4 and V1.
const chained = {
  name: '1_E_NI_Example',
  rules: [
    { id: 'rule_1', text_es: 'Regla 1.', logicalForm: 'CONJUNCTION', chainPosition: 1, uses: [],
      produces: { id: 'V1', name: 'meses completos de la estancia', type: 'QUANTITY' } },
    { id: 'rule_2', text_es: 'Regla 2.', logicalForm: 'DISJUNCTION', chainPosition: 2, uses: ['V1'],
      produces: { id: 'V2', name: 'quién dirige la tesis', type: 'IDENTITY' } },
    { id: 'rule_3', text_es: 'Regla 3.', logicalForm: 'NEGATION', chainPosition: 3, uses: ['V2', 'V1'],
      produces: { id: 'V3', name: 'quién dirige el grupo de destino', type: 'IDENTITY' } }
  ],
  cases: [{
    caseNumber: '1_E_NI_1.1',
    visibleData: [{ label: 'Nota', value: 'Old note.', sentences_es: [{ text: 'Una frase.', role: 'EVIDENCE', rules: ['rule_1'] }] }],
    correctDecision: 'APPROVE',
    failedRules: [],
    breachTypes: {},
    chainSolutions: {
      V1: { value: '5 meses completos', type: 'QUANTITY', forbiddenExpressions: ['5 meses', 'cinco meses'] },
      V2: { value: 'la Dra. Ruiz', type: 'IDENTITY', forbiddenExpressions: ['dirige mi tesis la Dra. Ruiz'] }
    }
  }]
}

test('a stored case with a chain gives, by rule, its position, the rules it inherits from, and the solution and type of the value it produces', () => {
  const p = caseItemProperties(storedCaseOf(chained, '1_E_NI_1.1'))
  assert.deepEqual(p.chain, {
    rule_1: { chainPosition: 1, inheritsFrom: [], producedValue: '5 meses completos', producedValueType: 'QUANTITY' },
    rule_2: { chainPosition: 2, inheritsFrom: ['rule_1'], producedValue: 'la Dra. Ruiz', producedValueType: 'IDENTITY' },
    // No active rule uses V3, so the case stores no solution for it; the type is the rule's.
    rule_3: { chainPosition: 3, inheritsFrom: ['rule_2', 'rule_1'], producedValue: undefined, producedValueType: 'IDENTITY' }
  })
})

test('the solutions of a case keep their forbidden expressions through the seed', () => {
  const solutions = JSON.parse(storedCase(chained.cases[0], 0).chainSolutions)
  assert.deepEqual(solutions.V1.forbiddenExpressions, ['5 meses', 'cinco meses'])
  assert.deepEqual(solutions.V2, { value: 'la Dra. Ruiz', type: 'IDENTITY', forbiddenExpressions: ['dirige mi tesis la Dra. Ruiz'] })
})

test('a case stored without a chain, like the warmup, gives no chain properties and does not fail', () => {
  const warmup = material.find(d => d.name === 'W_T_2')
  assert.deepEqual(caseItemProperties(storedCaseOf(warmup, warmup.cases[0].caseNumber)).chain, {})
  assert.deepEqual(caseItemProperties({ rules: 'not json', visibleData: 'not json', breachTypes: null, chainSolutions: 'not json' }).chain, {})
})
