/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The translation of the material (#104). Each call was written in Spanish (#92). A call
 * that is translated has, in English, German, Italian and French, the text of each rule and
 * the note of each case sentence by sentence, and each language shows its own; one that is
 * not yet translated keeps no text in another language, so every language shows the
 * Spanish and nothing of the earlier material. The label of the note («Nota») is not
 * material of the call, and keeps its translations.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const { dossierKey: keyOf } = require('./lib/chain-material')
const { localizeRules, localizeVisibleData, joinSentences, ruleTextField, sentencesField, TRANSLATION_LANGUAGES } = require('./lib/dossier-localization')
const { translationProblems } = require('./lib/material-translation')

const dossiers = require(path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))
const experimental = dossiers.filter(d => /^[123]_[ED]_(NI|I)_/.test(d.name))

// The calls translated so far: 1 is IntPhD, 2 is Prof and 3 is SpinOff.
const TRANSLATED_CALLS = ['1', '2']
const isTranslated = d => TRANSLATED_CALLS.includes(d.name[0])

test('each rule and each note of a translated call is translated sentence by sentence into the four languages, with no forbidden expression of its language', () => {
  assert.deepEqual(experimental.filter(isTranslated).flatMap(d => translationProblems(d)), [])
})

test('a rule has the same translation in every dossier of its call', () => {
  for (const lang of TRANSLATION_LANGUAGES) {
    const byRule = new Map()
    for (const d of experimental.filter(isTranslated)) {
      for (const rule of d.rules) {
        const key = `${d.name[0]} ${rule.id}`
        const text = rule[ruleTextField(lang)]
        if (byRule.has(key)) assert.equal(text, byRule.get(key), `${keyOf(d)} ${rule.id} in ${lang}`)
        else byRule.set(key, text)
      }
    }
  }
})

test('each language shows the translation of a translated call, and Spanish shows the Spanish', () => {
  for (const d of experimental.filter(isTranslated)) {
    assert.deepEqual(localizeRules(d.rules, 'es').map(r => r.text), d.rules.map(r => r.text_es), keyOf(d))
    for (const lang of TRANSLATION_LANGUAGES) {
      assert.deepEqual(localizeRules(d.rules, lang).map(r => r.text), d.rules.map(r => r[ruleTextField(lang)]), `${keyOf(d)} in ${lang}`)
    }
    for (const case_ of d.cases) {
      const [note] = case_.visibleData
      assert.equal(localizeVisibleData([note], 'es')[0].value, joinSentences(note.sentences_es), case_.caseNumber)
      for (const lang of TRANSLATION_LANGUAGES) {
        assert.equal(localizeVisibleData([note], lang)[0].value, note[sentencesField(lang)].join(' '), `${case_.caseNumber} in ${lang}`)
      }
    }
  }
})

const RULE_TEXT_IN_OTHER_LANGUAGES = ['text', 'text_de', 'text_it', 'text_fr']
const NOTE_TEXT_IN_OTHER_LANGUAGES = ['value', 'value_de', 'value_it', 'value_fr', 'sentences_en', 'sentences_de', 'sentences_it', 'sentences_fr']

test('a call not yet translated keeps no text in another language, and every language shows the Spanish', () => {
  for (const d of experimental.filter(d => !isTranslated(d))) {
    for (const rule of d.rules) {
      for (const field of RULE_TEXT_IN_OTHER_LANGUAGES) assert.equal(rule[field], undefined, `${keyOf(d)} ${rule.id} keeps ${field}`)
      assert.ok(rule.text_es, `${keyOf(d)} ${rule.id} has no Spanish text`)
    }
    for (const case_ of d.cases) {
      assert.equal(case_.visibleData.length, 1, `${case_.caseNumber} has a field that is not its note`)
      const [note] = case_.visibleData
      for (const field of NOTE_TEXT_IN_OTHER_LANGUAGES) assert.equal(note[field], undefined, `${case_.caseNumber} keeps ${field}`)
      for (const lang of ['es', ...TRANSLATION_LANGUAGES]) {
        assert.equal(localizeVisibleData([note], lang)[0].value, joinSentences(note.sentences_es), `${case_.caseNumber} in ${lang}`)
      }
    }
    for (const lang of ['es', ...TRANSLATION_LANGUAGES]) {
      assert.deepEqual(localizeRules(d.rules, lang).map(r => r.text), d.rules.map(r => r.text_es), `${keyOf(d)} in ${lang}`)
    }
  }
})

test('every case of the material has exactly its note', () => {
  for (const d of experimental) {
    for (const case_ of d.cases) assert.equal(case_.visibleData.length, 1, `${case_.caseNumber} has a field that is not its note`)
  }
})
