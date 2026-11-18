/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Structure of the Spanish notes (#46): each note is a list of sentences, each one
 * evidence of an active rule or noise; each rule has its logical form and each breach
 * its type. These checks are what the corrections of #47 and #48 build on.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const { localizeVisibleData } = require('./lib/dossier-localization')

const dossiers = require(path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))
const experimental = dossiers.filter(d => /^[123]_[ED]_(NI|I)_/.test(d.name))
const cases = experimental.flatMap(d => d.cases.map(c => ({ dossier: d, case: c, note: c.visibleData[0] })))

const FORMS = ['CONJUNCTION', 'DISJUNCTION', 'NEGATION', 'ATOMIC']
const BREACH_TYPES = ['OMISSION', 'CONTRADICTION']

/**
 * Active rules that hold with no sentence of evidence, against the closed-world
 * convention: R6 of IntPhD in the Difficult dossier of case set 1 (research report,
 * 14.2). To be fixed by the corrections ticket (#47); this list must then shrink.
 */
const KNOWN_EXCEPTIONS = [
  '1_D_NI_1.1 rule_6',
  '1_D_NI_1.3 rule_6'
]

const evidenceOf = note => new Set(note.sentences_es.filter(s => s.role === 'EVIDENCE').flatMap(s => s.rules))

test('the 36 Spanish notes are annotated sentence by sentence', () => {
  assert.equal(cases.length, 36)
  for (const { case: c, note } of cases) {
    assert.ok(Array.isArray(note.sentences_es) && note.sentences_es.length > 0, `${c.caseNumber} has no sentences`)
    assert.equal(note.value_es, undefined, `${c.caseNumber}: the Spanish text comes from its sentences, not from value_es`)
    for (const s of note.sentences_es) assert.ok(typeof s.text === 'string' && s.text.trim() === s.text && s.text.length > 0)
  }
})

test('each sentence is evidence of active rules of its dossier, or noise', () => {
  for (const { dossier, case: c, note } of cases) {
    const active = new Set(dossier.rules.map(r => r.id))
    for (const s of note.sentences_es) {
      if (s.role === 'EVIDENCE') {
        assert.ok(Array.isArray(s.rules) && s.rules.length > 0, `${c.caseNumber}: evidence of no rule: "${s.text}"`)
        for (const rule of s.rules) assert.ok(active.has(rule), `${c.caseNumber}: evidence of ${rule}, not active in ${dossier.name}`)
        assert.equal(s.inactiveRule, undefined)
      } else {
        assert.equal(s.role, 'NOISE', `${c.caseNumber}: unknown role ${s.role}`)
        assert.equal(s.rules, undefined, `${c.caseNumber}: noise that serves a rule: "${s.text}"`)
        // Sentences about a rule the dossier does not have are noise, and say which rule.
        if (s.inactiveRule) assert.ok(!active.has(s.inactiveRule), `${c.caseNumber}: ${s.inactiveRule} is active`)
      }
    }
  }
})

test('each rule has a logical form, the same for a rule in every dossier of its call', () => {
  const formOf = new Map()
  for (const d of experimental) {
    for (const r of d.rules) {
      assert.ok(FORMS.includes(r.logicalForm), `${d.name} ${r.id}: ${r.logicalForm}`)
      const key = `${d.name[0]} ${r.id}`
      if (formOf.has(key)) assert.equal(r.logicalForm, formOf.get(key), key)
      formOf.set(key, r.logicalForm)
    }
  }
  assert.equal(formOf.size, 18)
  // Each triad is a conjunction, a disjunction and a negation, but SpinOff R6, which is atomic.
  assert.deepEqual([...formOf].filter(([, form]) => form === 'ATOMIC').map(([key]) => key), ['3 rule_6'])
})

test('each breached rule has its type: 51 breaches, 18 of them omissions', () => {
  const types = []
  for (const { case: c } of cases) {
    assert.deepEqual(Object.keys(c.breachTypes).sort(), [...c.failedRules].sort(), `${c.caseNumber}: types and breaches differ`)
    for (const type of Object.values(c.breachTypes)) assert.ok(BREACH_TYPES.includes(type), `${c.caseNumber}: ${type}`)
    types.push(...Object.values(c.breachTypes))
  }
  assert.equal(types.length, 51)
  assert.equal(types.filter(t => t === 'OMISSION').length, 18)
})

test('every active rule that holds has evidence, and every active rule without evidence is breached by omission', () => {
  const exceptions = []
  for (const { dossier, case: c, note } of cases) {
    const evidence = evidenceOf(note)
    for (const { id } of dossier.rules) {
      if (evidence.has(id)) continue
      if (c.breachTypes[id] === 'OMISSION') continue
      exceptions.push(`${c.caseNumber} ${id}`)
    }
  }
  assert.deepEqual(exceptions, KNOWN_EXCEPTIONS)
})

test('a breach by contradiction has a sentence that contradicts the rule', () => {
  for (const { case: c, note } of cases) {
    const evidence = evidenceOf(note)
    for (const [rule, type] of Object.entries(c.breachTypes)) {
      if (type === 'CONTRADICTION') assert.ok(evidence.has(rule), `${c.caseNumber} ${rule}: a contradiction with no sentence`)
    }
  }
})

test('the participant reads the sentences joined, and never their roles', () => {
  const { note } = cases.find(x => x.case.caseNumber === '1_E_NI_1.2')
  const [shown] = localizeVisibleData([note], 'es')
  assert.equal(shown.value, note.sentences_es.map(s => s.text).join(' '))
  assert.ok(shown.value.startsWith('Para desplazarme al campus utilizo la línea 7 de metro. Mi tesis doctoral'))
  assert.deepEqual(Object.keys(shown).sort(), ['fullWidth', 'label', 'value'])
  // The other languages keep their own text.
  assert.equal(localizeVisibleData([note], 'en')[0].value, note.value)
})
