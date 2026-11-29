/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The checks of a chained material (#92, #95), on example chains: what each one lets
 * through and what it names when the material breaks the brief. src/chain-material.test.js
 * runs them on the real material.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { declaresChain, pendingValues, chainProblems, solutionProblems } = require('./chain-material')

const FORMS = ['CONJUNCTION', 'DISJUNCTION', 'NEGATION', 'CONJUNCTION', 'DISJUNCTION', 'NEGATION']
const TYPES = ['QUANTITY', 'IDENTITY', 'IDENTITY', 'QUANTITY', 'QUANTITY']

/** The first `n` rules of an example chain with the scheme of the brief. */
function chain (n) {
  return FORMS.slice(0, n).map((logicalForm, i) => ({
    id: `rule_${i + 1}`,
    text_es: `Regla ${i + 1}.`,
    logicalForm,
    chainPosition: i + 1,
    uses: i === 0 ? [] : i === 4 ? ['V4', 'V1'] : [`V${i}`],
    ...(i < 5 ? { produces: { id: `V${i + 1}`, name: `valor ${i + 1}`, type: TYPES[i] } } : {})
  }))
}

const pendingAfter = rules => pendingValues(rules).map(p => `${p.ruleId}: ${p.pending.join(', ') || '—'}`)

// The table «Esquema de la cadena» of #92.
test('in an Easy chain one value is pending at a time', () => {
  assert.deepEqual(pendingAfter(chain(3)), ['rule_1: V1', 'rule_2: V2', 'rule_3: —'])
})

test('in a Difficult chain V1 stays pending until rule_5 uses it, next to the value of the rule before', () => {
  assert.deepEqual(pendingAfter(chain(6)), [
    'rule_1: V1', 'rule_2: V1, V2', 'rule_3: V1, V3', 'rule_4: V1, V4', 'rule_5: V5', 'rule_6: —'
  ])
})

/** An example dossier: Easy with the first three rules of the chain, Difficult with the six. */
const dossier = (key, rules, cases = []) => ({ name: `${key}_Example`, rules, cases })
const changed = (rules, id, change) => rules.map(r => (r.id === id ? { ...r, ...change } : r))

test('a chain with the scheme of the brief has no problems, in Easy and in Difficult', () => {
  assert.deepEqual(chainProblems(dossier('1_E_NI', chain(3))), [])
  assert.deepEqual(chainProblems(dossier('1_D_I', chain(6))), [])
})

test('a rule that does not use the value of the rule before it is named', () => {
  const rules = changed(chain(3), 'rule_3', { uses: ['V1'] })
  assert.deepEqual(chainProblems(dossier('1_E_NI', rules)), [
    '1_E_NI rule_3: uses V1 and should use V2'
  ])
})

test('a rule that uses the value of a later rule is named', () => {
  const rules = changed(chain(3), 'rule_2', { uses: ['V3'] })
  assert.deepEqual(chainProblems(dossier('1_E_I', rules)), [
    '1_E_I rule_2: uses V3 and should use V1'
  ])
})

test('the rules are stored in the order of the chain, each with its position', () => {
  const [r1, r2, r3] = chain(3)
  assert.deepEqual(chainProblems(dossier('1_E_NI', [r2, r1, r3])), [
    '1_E_NI: the rules are rule_2, rule_1, rule_3 and an Easy dossier uses rule_1, rule_2, rule_3, in that order'
  ])
  assert.deepEqual(chainProblems(dossier('1_E_NI', changed(chain(3), 'rule_2', { chainPosition: 3 }))), [
    '1_E_NI rule_2: declares position 3 in the chain and is stored at position 2'
  ])
})

test('an Easy dossier uses rule_1 to rule_3 and a Difficult one rule_1 to rule_6', () => {
  assert.deepEqual(chainProblems(dossier('1_E_I', chain(6).slice(3))), [
    '1_E_I: the rules are rule_4, rule_5, rule_6 and an Easy dossier uses rule_1, rule_2, rule_3, in that order'
  ])
  assert.deepEqual(chainProblems(dossier('1_D_NI', chain(3))), [
    '1_D_NI: the rules are rule_1, rule_2, rule_3 and a Difficult dossier uses rule_1, rule_2, rule_3, rule_4, rule_5, rule_6, in that order'
  ])
})

test('a dossier that is not one of the experiment is named', () => {
  assert.deepEqual(chainProblems(dossier('W_T_2', chain(3))), ['W_T_2_Example: not a dossier of the experiment'])
})

test('each rule has the logical form of its position: a conjunction, a disjunction and a negation in each triad', () => {
  const rules = changed(chain(6), 'rule_4', { logicalForm: 'NEGATION' })
  assert.deepEqual(chainProblems(dossier('1_D_I', rules)), [
    '1_D_I rule_4: is a NEGATION and the rule at position 4 is a CONJUNCTION'
  ])
})

test('rule_5 uses the value of rule_4 and the value of rule_1 too, the one that is kept in Difficult', () => {
  const rules = changed(chain(6), 'rule_5', { uses: ['V4'] })
  assert.deepEqual(chainProblems(dossier('1_D_NI', rules)), [
    '1_D_NI rule_5: uses V4 and should use V4 and V1',
    '1_D_NI: at most 1 value is pending at a time, and a Difficult dossier needs 2'
  ])
})

test('rule_1 to rule_5 produce an inherited value of one of the four types, and rule_6 none', () => {
  const noValue = chain(6).map(r => (r.id === 'rule_4' ? { ...r, produces: undefined } : r))
  assert.deepEqual(chainProblems(dossier('1_D_NI', noValue)), [
    '1_D_NI rule_4: produces no inherited value',
    '1_D_NI rule_5: uses V4 and V1 and should use V1'
  ])
  const noType = changed(chain(3), 'rule_2', { produces: { id: 'V2', name: 'valor 2', type: 'NUMBER' } })
  assert.deepEqual(chainProblems(dossier('1_E_NI', noType)), [
    '1_E_NI rule_2: produces V2 of type NUMBER, which is not a type of inherited value'
  ])
  const last = changed(chain(6), 'rule_6', { produces: { id: 'V6', name: 'valor 6', type: 'QUANTITY' } })
  assert.deepEqual(chainProblems(dossier('1_D_I', last)), [
    '1_D_I rule_6: produces V6, and the last rule of the chain produces no value'
  ])
})

test('a chain has at least one quantity and at least two values that are not quantities', () => {
  const quantity = id => ({ id, name: 'valor', type: 'QUANTITY' })
  const onlyOne = chain(6).map(r => (r.id === 'rule_2' ? { ...r, produces: quantity('V2') } : r))
  assert.deepEqual(chainProblems(dossier('1_D_NI', onlyOne)), [
    '1_D_NI: the chain has 4 quantities and 1 value that is not, and needs at least one quantity and two that are not'
  ])
  const none = chain(6).map(r => (r.produces ? { ...r, produces: { ...r.produces, type: 'CATEGORY' } } : r))
  assert.deepEqual(chainProblems(dossier('1_D_NI', none)), [
    '1_D_NI: the chain has 0 quantities and 5 values that are not, and needs at least one quantity and two that are not'
  ])
})

const solution = (value, type, ...forbiddenExpressions) => ({ value, type, forbiddenExpressions })
const months = (n, word) => solution(`${n} meses completos`, 'QUANTITY', `${n} meses`, `${word} meses`)
const director = name => solution(name, 'IDENTITY', 'dirige mi tesis')

/** A case of an example Easy dossier: its note, and the solutions of V1 and V2, the values its rules use. */
const easyCase = (n, chainSolutions, ...sentences) => ({
  caseNumber: `1_E_NI_1.${n}`,
  visibleData: [{ label: 'Nota', sentences_es: sentences.map(text => ({ text, role: 'EVIDENCE', rules: ['rule_1'] })) }],
  chainSolutions
})

const easyCases = () => [
  easyCase(1, { V1: months(4, 'cuatro'), V2: director('la profesora Okafor') }, 'La estancia empieza el 3 de marzo y termina el 15 de julio.'),
  easyCase(2, { V1: months(5, 'cinco'), V2: director('el profesor Varga') }, 'El permiso es de seis meses.'),
  easyCase(3, { V1: months(2, 'dos'), V2: director('la doctora Jensen') }, 'La licencia es de tres meses.')
]
const easyDossier = cases => dossier('1_E_NI', chain(3), cases)

test('cases that store the solution of each value their active rules use have no problems', () => {
  assert.deepEqual(solutionProblems(easyDossier(easyCases())), [])
})

test('a case with no solution of a value one of its active rules uses is named, with the rule', () => {
  const cases = easyCases()
  delete cases[1].chainSolutions.V2
  delete cases[2].chainSolutions
  assert.deepEqual(solutionProblems(easyDossier(cases)), [
    '1_E_NI_1.2 V2: no solution, and rule_3 uses it',
    '1_E_NI_1.3 V1: no solution, and rule_2 uses it',
    '1_E_NI_1.3 V2: no solution, and rule_3 uses it'
  ])
})

test('a case with the solution of a value none of its active rules uses is named', () => {
  const cases = easyCases()
  cases[0].chainSolutions.V3 = solution('el doctor Brandt', 'IDENTITY', 'dirige el grupo')
  assert.deepEqual(solutionProblems(easyDossier(cases)), [
    '1_E_NI_1.1 V3: a solution of a value no active rule uses'
  ])
})

test('a solution has the type of the value its rule produces', () => {
  const cases = easyCases()
  cases[0].chainSolutions.V2 = solution('la profesora Okafor', 'CATEGORY', 'dirige mi tesis')
  assert.deepEqual(solutionProblems(easyDossier(cases)), [
    '1_E_NI_1.1 V2: the solution is of type CATEGORY and rule_2 produces a value of type IDENTITY'
  ])
})

test('a forbidden expression of a solution that the note of its case says is named, whatever its capitals', () => {
  const cases = easyCases()
  cases[0] = easyCase(1, { V1: months(4, 'cuatro'), V2: director('la profesora Okafor') },
    'El permiso es de 4 meses.', 'Cuatro meses dura también la licencia.', 'La profesora Okafor dirige mi tesis.')
  assert.deepEqual(solutionProblems(easyDossier(cases)), [
    '1_E_NI_1.1 V1: the note says «4 meses»',
    '1_E_NI_1.1 V1: the note says «cuatro meses»',
    '1_E_NI_1.1 V2: the note says «dirige mi tesis»'
  ])
})

test('a longer figure or word that ends like a forbidden expression is not that expression', () => {
  const cases = easyCases()
  cases[0] = easyCase(1, { V1: months(4, 'cuatro'), V2: director('la profesora Okafor') },
    'El seguro cubre 14 meses.', 'El contrato dura veinticuatro meses.', 'Son cuatro mesesitos.')
  assert.deepEqual(solutionProblems(easyDossier(cases)), [])
})

test('a solution with no forbidden expressions, or with no value, is named', () => {
  const cases = easyCases()
  cases[0].chainSolutions.V1 = solution('4 meses completos', 'QUANTITY')
  cases[1].chainSolutions.V2 = solution('', 'IDENTITY', 'dirige mi tesis')
  assert.deepEqual(solutionProblems(easyDossier(cases)), [
    '1_E_NI_1.1 V1: no forbidden expressions',
    '1_E_NI_1.2 V2: no value'
  ])
})

// So that no value can be carried over from the case before; it also means that no two
// cases of a dossier share the solution of every value.
test('the value of rule_1 has a different solution in each case of a dossier', () => {
  const cases = easyCases()
  cases[2].chainSolutions.V1 = months(4, 'cuatro')
  assert.deepEqual(solutionProblems(easyDossier(cases)), [
    '1_E_NI_1.1 and 1_E_NI_1.3 V1: the same solution, «4 meses completos»'
  ])
})

// The calls rewritten with chained rules are told from the earlier material, and from the
// warmup, by their rules: the checks above only apply to them.
test('a dossier declares a chain when its rules declare their link in it', () => {
  assert.equal(declaresChain(dossier('1_E_NI', chain(3))), true)
  const unchained = [{ id: 'rule_1', text_es: 'Regla 1.', logicalForm: 'CONJUNCTION' }]
  assert.equal(declaresChain(dossier('2_E_NI', unchained)), false)
})
