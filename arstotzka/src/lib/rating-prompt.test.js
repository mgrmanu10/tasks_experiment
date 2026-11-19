/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The 0-10 rating asks for the mental effort of the case, after Paas, and names the case
 * the way the participant knows it: its position and the code name of its dossier.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { ratingPrompt } = require('./rating-prompt')
const { TRANSLATIONS, SUPPORTED_LANGUAGES } = require('./i18n')

// The word for mental effort in each language, in the question and in its label.
const MENTAL_EFFORT = { en: /mental effort/i, es: /esfuerzo mental/i, de: /geistige Anstrengung/i, it: /sforzo mentale/i, fr: /effort mental/i }

test('the rating asks for the mental effort of case N of the dossier, by its code name', () => {
  for (const language of SUPPORTED_LANGUAGES) {
    const t = TRANSLATIONS[language]
    const prompt = ratingPrompt(t.dashboardCognitiveLoadPrompt, 1, 'Exp 24-Badger IntPhD')
    assert.match(prompt, MENTAL_EFFORT[language], language)
    assert.match(t.dashboardCognitiveLoadLabel, MENTAL_EFFORT[language], language)
    assert.ok(prompt.includes(' 2 ') && prompt.includes('Exp 24-Badger IntPhD'), `${language}: ${prompt}`)
    assert.doesNotMatch(prompt, /[{}]/, `${language}: a placeholder is left`)
  }
})

// The internal case number (1_D_I_1.2) tells the difficulty and the set (ADR 0002).
test('no rating question has room for the internal case number', () => {
  for (const language of SUPPORTED_LANGUAGES) {
    assert.ok(!TRANSLATIONS[language].dashboardCognitiveLoadPrompt.includes('{caseNumber}'), language)
  }
})

test('the tutorial describes the rating as mental effort too, not as difficulty', () => {
  for (const language of SUPPORTED_LANGUAGES) {
    assert.match(TRANSLATIONS[language].tutorialStep6, MENTAL_EFFORT[language], language)
  }
})
