/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The mental-effort rating asked after each verdict is the 9-point rating scale of Paas
 * (1992): an integer from 1 to 9, each point with its verbal label (#63). It replaces the
 * platform's own 0-10 scale, so neither 0 nor 10 is an answer any more.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  MENTAL_EFFORT_MIN, MENTAL_EFFORT_MAX, isMentalEffort, readTypedMentalEffort, mentalEffortLabels
} = require('./mental-effort')
const { TRANSLATIONS, TRANSLATED_LANGUAGES } = require('./i18n')

// The word for mental effort in each language, as the question and the tutorial say it.
const MENTAL_EFFORT = { en: /mental effort/i, es: /esfuerzo mental/i, de: /geistige Anstrengung/i, it: /sforzo mentale/i, fr: /effort mental/i }

test('the scale goes from 1 to 9', () => {
  assert.equal(MENTAL_EFFORT_MIN, 1)
  assert.equal(MENTAL_EFFORT_MAX, 9)
})

test('every integer from 1 to 9 is a rating, and nothing else is', () => {
  for (let rating = 1; rating <= 9; rating++) assert.equal(isMentalEffort(rating), true, String(rating))
  for (const notARating of [0, 10, -1, 5.5, NaN, Infinity, '5', '', null, undefined, true]) {
    assert.equal(isMentalEffort(notARating), false, String(notARating))
  }
})

test('a typed digit from 1 to 9 is read as its rating', () => {
  for (let rating = 1; rating <= 9; rating++) {
    assert.deepEqual(readTypedMentalEffort(String(rating)), { rating, problem: null })
  }
})

test('an empty field asks for a rating', () => {
  assert.deepEqual(readTypedMentalEffort(''), { rating: null, problem: 'required' })
  assert.deepEqual(readTypedMentalEffort('  '), { rating: null, problem: 'required' })
})

// 0 and 10 were answers of the old scale; "09" would pass as 9 if only its value counted.
test('0, 10, a leading zero and anything that is not a digit are out of range', () => {
  for (const typed of ['0', '10', '09', '00', '11', '55', '5.5', '-3', 'a', '5a']) {
    assert.deepEqual(readTypedMentalEffort(typed), { rating: null, problem: 'range' }, typed)
  }
})

test('the nine labels of Paas (1992) are the English ones, word for word', () => {
  assert.deepEqual(mentalEffortLabels(TRANSLATIONS.en).map(label => label.toLowerCase()), [
    'very, very low mental effort',
    'very low mental effort',
    'low mental effort',
    'rather low mental effort',
    'neither low nor high mental effort',
    'rather high mental effort',
    'high mental effort',
    'very high mental effort',
    'very, very high mental effort'
  ])
})

test('every language has nine different labels, and each one names mental effort', () => {
  for (const language of TRANSLATED_LANGUAGES) {
    const labels = mentalEffortLabels(TRANSLATIONS[language])
    assert.equal(labels.length, 9, language)
    assert.equal(new Set(labels).size, 9, `${language}: two points share a label`)
    for (const label of labels) {
      assert.equal(typeof label, 'string', language)
      assert.match(label, MENTAL_EFFORT[language], `${language}: ${label}`)
    }
  }
})

// The scale is symmetrical around its fifth point: low and high mirror each other.
test('the Spanish labels are the literal translation, with the same word order in the nine points', () => {
  assert.deepEqual(mentalEffortLabels(TRANSLATIONS.es), [
    'Esfuerzo mental muy, muy bajo',
    'Esfuerzo mental muy bajo',
    'Esfuerzo mental bajo',
    'Esfuerzo mental más bien bajo',
    'Esfuerzo mental ni bajo ni alto',
    'Esfuerzo mental más bien alto',
    'Esfuerzo mental alto',
    'Esfuerzo mental muy alto',
    'Esfuerzo mental muy, muy alto'
  ])
})

// No label carries its number: the window shows the number beside it.
test('no label repeats its number', () => {
  for (const language of TRANSLATED_LANGUAGES) {
    for (const label of mentalEffortLabels(TRANSLATIONS[language])) assert.doesNotMatch(label, /\d/, `${language}: ${label}`)
  }
})
