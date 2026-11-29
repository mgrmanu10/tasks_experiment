/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The mental-effort rating asks for the mental effort of the case, on the 9-point scale
 * of Paas (1992), and names the case the way the participant knows it: its position and
 * the code name of its dossier.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { ratingPrompt } = require('./rating-prompt')
const { TRANSLATIONS, TRANSLATED_LANGUAGES } = require('./i18n')

// The word for mental effort in each language, in the question and in its label.
const MENTAL_EFFORT = { en: /mental effort/i, es: /esfuerzo mental/i, de: /geistige Anstrengung/i, it: /sforzo mentale/i, fr: /effort mental/i }

test('the rating asks for the mental effort of case N of the dossier, by its code name', () => {
  for (const language of TRANSLATED_LANGUAGES) {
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
  for (const language of TRANSLATED_LANGUAGES) {
    assert.ok(!TRANSLATIONS[language].dashboardCognitiveLoadPrompt.includes('{caseNumber}'), language)
  }
})

test('the tutorial describes the rating as mental effort too, not as difficulty', () => {
  for (const language of TRANSLATED_LANGUAGES) {
    assert.match(TRANSLATIONS[language].tutorialStep6, MENTAL_EFFORT[language], language)
  }
})

// Every text of the rating: the question, its label, its help, its two errors and the tutorial.
const RATING_TEXTS = [
  'dashboardCognitiveLoadPrompt', 'dashboardCognitiveLoadLabel', 'dashboardCognitiveLoadPlaceholder',
  'dashboardCognitiveLoadErrorRequired', 'dashboardCognitiveLoadErrorRange', 'tutorialStep6'
]

// #63: the scale of Paas goes from 1 to 9. The NASA-TLX keeps its 0-10 sliders, in its own texts.
test('every text of the rating gives the range as 1 to 9, never 0 to 10', () => {
  for (const language of TRANSLATED_LANGUAGES) {
    for (const key of RATING_TEXTS) {
      const text = TRANSLATIONS[language][key].replace(/^6- /, '') // the tutorial step carries its own number
      assert.match(text, /\b1\b/, `${language} ${key}: ${text}`)
      assert.match(text, /\b9\b/, `${language} ${key}: ${text}`)
      assert.doesNotMatch(text, /\b(0|10)\b/, `${language} ${key}: ${text}`)
    }
  }
})

test('the tutorial says what the two ends of the scale mean', () => {
  const SCALE_ENDS = {
    en: [/very, very low/i, /very, very high/i],
    es: [/muy, muy bajo/i, /muy, muy alto/i],
    de: [/sehr, sehr geringe/i, /sehr, sehr hohe/i],
    it: [/molto, molto basso/i, /molto, molto alto/i],
    fr: [/très, très faible/i, /très, très élevé/i]
  }
  for (const language of TRANSLATED_LANGUAGES) {
    for (const end of SCALE_ENDS[language]) assert.match(TRANSLATIONS[language].tutorialStep6, end, language)
  }
})
