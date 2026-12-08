/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The checks of the translation of the material (#104), on an example dossier: what they
 * let through and what they name. src/translations.test.js runs them on the material.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { translationProblems } = require('./material-translation')
const { localizeRules, localizeVisibleData } = require('./dossier-localization')

/** An Easy dossier with one case, translated into English and German. */
function dossier () {
  return {
    name: '1_E_NI_International Mobility (Ph.D.)',
    rules: [{ id: 'rule_1', text_es: 'La estancia dura tres meses.', text: 'The stay lasts three months.', text_de: 'Der Aufenthalt dauert drei Monate.' }],
    cases: [{
      caseNumber: '1_E_NI_1.1',
      visibleData: [{
        label: 'Note',
        label_es: 'Nota',
        sentences_es: [
          { text: 'La estancia empieza el 3 de mayo.', role: 'EVIDENCE', rules: ['rule_1'] },
          { text: 'Mi grupo es pequeño.', role: 'NOISE', noiseType: 'AKIN', akinRule: 'rule_1', akinLure: 'BREACH' }
        ],
        sentences_en: ['The stay starts on 3 May.', 'My group is small.'],
        sentences_de: ['Der Aufenthalt beginnt am 3. Mai.', 'Meine Gruppe ist klein.']
      }],
      chainSolutions: {
        V1: {
          value: '3 meses completos',
          type: 'QUANTITY',
          forbiddenExpressions: ['3 meses'],
          forbiddenExpressions_en: ['3 months'],
          forbiddenExpressions_de: ['3 Monate']
        }
      }
    }]
  }
}

const EN_DE = ['en', 'de']

test('a dossier translated sentence by sentence, with its forbidden expressions, has no problems', () => {
  assert.deepEqual(translationProblems(dossier(), EN_DE), [])
})

test('a language with no rule, no note or no forbidden expressions is named, and by default the check asks for the four languages', () => {
  assert.deepEqual(translationProblems(dossier()), [
    '1_E_NI rule_1: no text in it',
    '1_E_NI_1.1: no note in it',
    '1_E_NI_1.1 V1: no forbidden expressions in it',
    '1_E_NI rule_1: no text in fr',
    '1_E_NI_1.1: no note in fr',
    '1_E_NI_1.1 V1: no forbidden expressions in fr'
  ])
})

test('a note with a sentence more, or less, than the Spanish one is named, and so is an empty sentence', () => {
  const d = dossier()
  d.cases[0].visibleData[0].sentences_en = ['The stay starts on 3 May. My group is small.']
  d.cases[0].visibleData[0].sentences_de = ['Der Aufenthalt beginnt am 3. Mai.', ' ']
  assert.deepEqual(translationProblems(d, EN_DE), [
    '1_E_NI_1.1: the note has 1 sentences in en and 2 in Spanish',
    '1_E_NI_1.1: sentence 2 is empty in de'
  ])
})

test('a rule or a sentence left in Spanish is named', () => {
  const d = dossier()
  d.rules[0].text_de = 'La estancia dura tres meses.'
  d.cases[0].visibleData[0].sentences_en[1] = 'Mi grupo es pequeño.'
  assert.deepEqual(translationProblems(d, EN_DE), [
    '1_E_NI_1.1: sentence 2 in en is the Spanish one',
    '1_E_NI rule_1: the text in de is the Spanish one'
  ])
})

test('a forbidden expression of a language that its note says is named, whatever its capitals, and not one of another language', () => {
  const d = dossier()
  d.cases[0].visibleData[0].sentences_en[1] = 'It lasts 3 Months.'
  d.cases[0].visibleData[0].sentences_de[1] = 'Ich bleibe 3 meses.'
  assert.deepEqual(translationProblems(d, EN_DE), ['1_E_NI_1.1 V1: the note in en says «3 months»'])
})

test('each language shows its translation: the rule and the sentences of the note, joined', () => {
  const d = dossier()
  assert.equal(localizeRules(d.rules, 'en')[0].text, 'The stay lasts three months.')
  assert.equal(localizeRules(d.rules, 'de')[0].text, 'Der Aufenthalt dauert drei Monate.')
  assert.equal(localizeVisibleData(d.cases[0].visibleData, 'en')[0].value, 'The stay starts on 3 May. My group is small.')
  assert.equal(localizeVisibleData(d.cases[0].visibleData, 'de')[0].value, 'Der Aufenthalt beginnt am 3. Mai. Meine Gruppe ist klein.')
  assert.equal(localizeVisibleData(d.cases[0].visibleData, 'es')[0].value, 'La estancia empieza el 3 de mayo. Mi grupo es pequeño.')
  // A language with no translation still shows the Spanish.
  assert.equal(localizeVisibleData(d.cases[0].visibleData, 'fr')[0].value, 'La estancia empieza el 3 de mayo. Mi grupo es pequeño.')
})
