/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The translation of the material (#104). Each call was written in Spanish (#92) and is
 * translated into English, German, Italian and French: the text of each rule, and the note
 * of each case sentence by sentence, so each sentence keeps the role of its Spanish one.
 * Each language shows its own. The label of the note («Nota») is not material of the call
 * and has kept its translations all along.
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

test('each rule and each note of the 12 experimental dossiers is translated sentence by sentence into the four languages, with no forbidden expression of its language', () => {
  assert.equal(experimental.length, 12)
  assert.deepEqual(experimental.flatMap(d => translationProblems(d)), [])
})

test('a rule has the same translation in every dossier of its call', () => {
  for (const lang of TRANSLATION_LANGUAGES) {
    const byRule = new Map()
    for (const d of experimental) {
      for (const rule of d.rules) {
        const key = `${d.name[0]} ${rule.id}`
        const text = rule[ruleTextField(lang)]
        if (byRule.has(key)) assert.equal(text, byRule.get(key), `${keyOf(d)} ${rule.id} in ${lang}`)
        else byRule.set(key, text)
      }
    }
  }
})

// Two different Spanish sentences keep two different translations, so the repetitions the
// Spanish notes allow (src/notes-es.test.js) are the only ones in every language.
test('two different Spanish sentences never share a translation', () => {
  for (const lang of TRANSLATION_LANGUAGES) {
    const spanishOf = new Map()
    for (const d of experimental) {
      for (const case_ of d.cases) {
        const [note] = case_.visibleData
        note[sentencesField(lang)].forEach((sentence, i) => {
          const spanish = note.sentences_es[i].text
          if (spanishOf.has(sentence)) assert.equal(spanishOf.get(sentence), spanish, `«${sentence}» (${lang}) translates two Spanish sentences`)
          else spanishOf.set(sentence, spanish)
        })
      }
    }
  }
})

test('each language shows its translation of the material, and Spanish shows the Spanish', () => {
  for (const d of experimental) {
    assert.deepEqual(localizeRules(d.rules, 'es').map(r => r.text), d.rules.map(r => r.text_es), keyOf(d))
    for (const lang of TRANSLATION_LANGUAGES) {
      assert.deepEqual(localizeRules(d.rules, lang).map(r => r.text), d.rules.map(r => r[ruleTextField(lang)]), `${keyOf(d)} in ${lang}`)
    }
    for (const case_ of d.cases) {
      assert.equal(case_.visibleData.length, 1, `${case_.caseNumber} has a field that is not its note`)
      const [note] = case_.visibleData
      assert.equal(localizeVisibleData([note], 'es')[0].value, joinSentences(note.sentences_es), case_.caseNumber)
      for (const lang of TRANSLATION_LANGUAGES) {
        assert.equal(localizeVisibleData([note], lang)[0].value, note[sentencesField(lang)].join(' '), `${case_.caseNumber} in ${lang}`)
      }
    }
  }
})

// The earlier material kept a whole translated note in `value`, `value_de`... A chained
// note has none of them, so nothing of that material can be shown in any language.
test('no note of the material keeps a whole text from the material before the chained rules', () => {
  for (const d of experimental) {
    for (const case_ of d.cases) {
      const [note] = case_.visibleData
      for (const field of ['value', 'value_es', 'value_de', 'value_it', 'value_fr']) {
        assert.equal(note[field], undefined, `${case_.caseNumber} keeps ${field}`)
      }
    }
  }
})
