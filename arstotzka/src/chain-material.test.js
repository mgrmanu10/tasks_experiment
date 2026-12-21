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

// Keep the original table as an independent control for the experimental
// balance. Locations may change within a dossier, but counts per case,
// verdicts, and totals by rule and breach type must not.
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

test('the redistributed answers preserve each case load and each dossier’s breach profile', () => {
  const profile = rows => rows.flatMap(row => Object.entries(row).map(([rule, type]) => rule + ':' + type)).sort()
  assert.deepEqual(experimental.map(keyOf).sort(), Object.keys(BRIEF_BREACHES).sort())
  for (const d of experimental) {
    const expected = BRIEF_BREACHES[keyOf(d)]
    assert.deepEqual(profile(d.cases.map(c => c.breachTypes)), profile(expected), d.name)
    assert.equal(d.cases.length, expected.length, keyOf(d))
    d.cases.forEach((c, i) => {
      const count = Object.keys(expected[i]).length
      assert.equal(c.failedRules.length, count, c.caseNumber)
      assert.equal(c.correctDecision, count ? 'REJECT' : 'APPROVE', c.caseNumber)
      assert.deepEqual([...c.failedRules].sort(), Object.keys(c.breachTypes).sort(), c.caseNumber)
    })
  }
})

test('inverting the visible R1 after resumption succeeds only twice per set, with all four pairs represented', () => {
  const candidates = experimental.filter(d => /^[12]_/.test(d.name))
  const pair = d => ['rule_1', 'rule_2'].map(r => Number(!d.cases[1].failedRules.includes(r))).join('')
  for (const set of ['I', 'NI']) {
    const pairs = candidates.filter(d => d.name.split('_')[2] === set).map(pair)
    assert.deepEqual(pairs.sort(), ['00', '01', '10', '11'], set)
  }
})

test('no two adjacent answers coincide throughout a difficult call, including R4 and R5', () => {
  for (const call of CALLS) {
    const rows = experimental.filter(d => d.name.startsWith(call + '_D_')).flatMap(d => d.cases)
    for (let r = 1; r < 6; r++) {
      const same = rows.filter(c => c.failedRules.includes('rule_' + r) === c.failedRules.includes('rule_' + (r + 1)))
      assert.ok(same.length > 0 && same.length < rows.length, call + ' R' + r)
      if (r === 4) assert.ok(same.length <= 4, call + ' R4/R5')
    }
  }
})
