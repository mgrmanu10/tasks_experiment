/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The material against the brief of #92: the checks of src/lib/chain-material.ts on the 12
 * experimental dossiers, all of which have chained rules, and the table of breaches of the
 * brief. What is particular to the chain of one call (how each of its values is deduced)
 * has its own file: src/chain-intphd.test.js, src/chain-prof.test.js and
 * src/chain-spinoff.test.js.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const { declaresChain, dossierKey: keyOf, pendingValues, chainProblems, solutionProblems } = require('./lib/chain-material')
const { localizeRules, localizeVisibleData, joinSentences } = require('./lib/dossier-localization')
const { TRANSLATED_LANGUAGES } = require('./lib/i18n')

const dossiers = require(path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))
// Every experimental dossier, whether it declares a chain or not: one that does not fails
// the checks below instead of being left out of them.
const experimental = dossiers.filter(d => /^[123]_[ED]_(NI|I)_/.test(d.name))
const isEasy = d => keyOf(d).includes('_E_')

// The calls: 1 is IntPhD, 2 is Prof and 3 is SpinOff.
const CALLS = ['1', '2', '3']

test('the 12 experimental dossiers declare a chain, and the warm-up dossiers do not', () => {
  const expected = CALLS.flatMap(call => ['D_I', 'D_NI', 'E_I', 'E_NI'].map(rest => `${call}_${rest}`))
  assert.deepEqual(experimental.map(keyOf).sort(), expected.sort())
  assert.deepEqual(experimental.filter(d => !declaresChain(d)).map(keyOf), [])
  assert.deepEqual(dossiers.filter(d => d.name.startsWith('W_T_')).filter(declaresChain), [])
})

// Each rule from the second uses the value of the rule before it, and rule_5 the value of
// rule_1 too; the rules are stored in the order of the chain, each with the logical form of
// its position; an Easy dossier uses rule_1 to rule_3 and a Difficult one rule_1 to rule_6;
// the chain has at least one quantity and two values that are not.
test('each experimental dossier has the chain of the brief', () => {
  assert.deepEqual(experimental.flatMap(chainProblems), [])
})

// The table «Esquema de la cadena» of #92: what the difficulty loads in working memory.
test('one value is pending at a time in an Easy dossier, and two from rule_2 to rule_4 in a Difficult one', () => {
  const pendingAfter = d => pendingValues(d.rules).map(p => p.pending.length)
  for (const d of experimental) {
    assert.deepEqual(pendingAfter(d), isEasy(d) ? [1, 1, 0] : [1, 2, 2, 2, 1, 0], keyOf(d))
  }
})

test('a rule is the same, with the same link in the chain, in every dossier of its call', () => {
  for (const call of CALLS) {
    const [whole, ...others] = experimental.filter(d => d.name.startsWith(`${call}_`)).sort((a, b) => b.rules.length - a.rules.length)
    assert.equal(whole.rules.length, 6, keyOf(whole))
    for (const d of others) {
      for (const rule of d.rules) assert.deepEqual(rule, whole.rules.find(r => r.id === rule.id), `${keyOf(d)} ${rule.id}`)
    }
  }
})

// Each case stores the solution of the values its active rules use (V1 and V2 in Easy, V1
// to V5 in Difficult), of the type its rule declares; none of its forbidden expressions is
// in the note; and the value of rule_1 differs in the three cases of a dossier.
test('each case of an experimental dossier stores the solutions of its inherited values, and its note says none of their forbidden expressions', () => {
  assert.deepEqual(experimental.flatMap(solutionProblems), [])
})

// The table of breaches of the brief (#92): the same rules fail in the same position as in
// the earlier material, and in the Easy dossiers of set 2, which go from R4–R6 to R1–R3,
// each rule gives way to the one in its place in the triad. Case 2 of IntPhD and Prof is
// the interrupted case (ADR 0003). As in the table, `o` is a breach by omission and `c`
// one by contradiction. In the two Difficult dossiers of SpinOff, R5 is contradicted in
// case 3, where the brief had it omitted: an omission of R5 is marked right without the
// values it inherits, and R5 is the rule that keeps V1 pending (researcher's decision,
// 2026-11-29). The interrupted case keeps 2 breaches in Easy and 3 in Difficult, with the
// same composition in both sets: src/notes-es.test.js checks it.
const o = 'OMISSION'
const c = 'CONTRADICTION'
const BRIEF_BREACHES = {
  '1_E_NI': [{ rule_2: c }, { rule_1: o, rule_3: c }, {}],
  '1_E_I': [{}, { rule_1: o, rule_3: c }, { rule_2: c }],
  '1_D_NI': [{ rule_2: c, rule_3: c }, { rule_4: o, rule_5: c, rule_6: c }, {}],
  '1_D_I': [{}, { rule_4: o, rule_5: c, rule_6: c }, { rule_2: c, rule_3: c }],
  '2_E_NI': [{ rule_2: c }, { rule_1: o, rule_3: c }, {}],
  '2_E_I': [{}, { rule_1: o, rule_3: c }, { rule_2: c }],
  '2_D_NI': [{ rule_2: c, rule_3: c }, { rule_4: c, rule_5: c, rule_6: c }, {}],
  '2_D_I': [{}, { rule_4: c, rule_5: c, rule_6: c }, { rule_1: o, rule_2: c, rule_3: c }],
  '3_E_NI': [{ rule_1: o }, { rule_2: o, rule_3: c }, {}],
  '3_E_I': [{ rule_1: o, rule_3: c }, {}, { rule_2: c }],
  '3_D_NI': [{ rule_1: o, rule_3: c, rule_4: o }, {}, { rule_2: o, rule_5: c, rule_6: c }],
  '3_D_I': [{ rule_2: o, rule_4: o, rule_6: c }, {}, { rule_1: o, rule_3: c, rule_5: c }]
}

test('the breaches of the 36 cases, with their type, are those of the table of the brief', () => {
  assert.deepEqual(experimental.map(keyOf).sort(), Object.keys(BRIEF_BREACHES).sort())
  assert.equal(experimental.flatMap(d => d.cases).length, 36)
  for (const d of experimental) {
    assert.equal(d.cases.length, BRIEF_BREACHES[keyOf(d)].length, `${keyOf(d)} has ${d.cases.length} cases`)
    d.cases.forEach((case_, i) => {
      const expected = BRIEF_BREACHES[keyOf(d)][i]
      assert.deepEqual(case_.breachTypes, expected, `${case_.caseNumber}: the brief breaches ${Object.keys(expected).join(', ') || 'no rule'}`)
      assert.deepEqual([...case_.failedRules].sort(), Object.keys(expected).sort(), `${case_.caseNumber}: failedRules and breachTypes differ`)
    })
  }
})

// A call is rewritten in Spanish only (#92, «Idioma»). The statement of its rules and the
// text of its notes have no field in another language, so nothing of the earlier material
// can be shown: without a translation, every language shows the Spanish. The label of the
// note («Nota») is not material of the call, and keeps its translations.
const RULE_TEXT_IN_OTHER_LANGUAGES = ['text', 'text_de', 'text_it', 'text_fr']
const NOTE_TEXT_IN_OTHER_LANGUAGES = ['value', 'value_de', 'value_it', 'value_fr']

test('the rules and notes of an experimental dossier keep no text in another language, and every language shows the Spanish', () => {
  for (const d of experimental) {
    for (const rule of d.rules) {
      for (const field of RULE_TEXT_IN_OTHER_LANGUAGES) assert.equal(rule[field], undefined, `${keyOf(d)} ${rule.id} keeps ${field}`)
      assert.ok(rule.text_es, `${keyOf(d)} ${rule.id} has no Spanish text`)
    }
    for (const case_ of d.cases) {
      assert.equal(case_.visibleData.length, 1, `${case_.caseNumber} has a field that is not its note`)
      const [note] = case_.visibleData
      for (const field of NOTE_TEXT_IN_OTHER_LANGUAGES) assert.equal(note[field], undefined, `${case_.caseNumber} keeps ${field}`)
      for (const language of TRANSLATED_LANGUAGES) {
        assert.equal(localizeVisibleData([note], language)[0].value, joinSentences(note.sentences_es), `${case_.caseNumber} in ${language}`)
      }
    }
    for (const language of TRANSLATED_LANGUAGES) {
      assert.deepEqual(localizeRules(d.rules, language).map(r => r.text), d.rules.map(r => r.text_es), `${keyOf(d)} in ${language}`)
    }
  }
})
