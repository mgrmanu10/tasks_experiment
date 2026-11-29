/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Part 2 of the NASA-TLX, the weighting: in each of the 15 pairs of subscales the
 * participant picks the one that was the more important source of workload, and each
 * subscale's weight is how many times it was picked. From the second experimental dossier
 * on, the participant can load the weighting of the last questionnaire sent (#79).
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { TLX_PAIRS, tlxWeights, isTlxWeightingComplete, loadPreviousTlxWeighting, offersPreviousTlxWeighting, previousTlxWeightingAfter } = require('./tlx-weighting')
const { TRANSLATIONS, TRANSLATED_LANGUAGES } = require('./i18n')

const SUBSCALES = ['mental', 'physical', 'temporal', 'performance', 'effort', 'frustration']

test('the weighting asks for the 15 pairs of the six subscales, each pair once, in the order shown', () => {
  assert.deepEqual(TLX_PAIRS, [
    ['mental', 'physical'], ['mental', 'temporal'], ['mental', 'performance'], ['mental', 'effort'], ['mental', 'frustration'],
    ['physical', 'temporal'], ['physical', 'performance'], ['physical', 'effort'], ['physical', 'frustration'],
    ['temporal', 'performance'], ['temporal', 'effort'], ['temporal', 'frustration'],
    ['performance', 'effort'], ['performance', 'frustration'],
    ['effort', 'frustration']
  ])
  const seen = new Set(TLX_PAIRS.map(pair => [...pair].sort().join('+')))
  assert.equal(seen.size, 15)
  for (const pair of TLX_PAIRS) for (const subscale of pair) assert.ok(SUBSCALES.includes(subscale), subscale)
})

// A weighting is the subscale picked in each pair, by the position of the pair.
const pickingFirst = () => Object.fromEntries(TLX_PAIRS.map((pair, i) => [i, pair[0]]))
const pickingSecond = () => Object.fromEntries(TLX_PAIRS.map((pair, i) => [i, pair[1]]))
// A previous weighting that is neither all-first nor all-second picks.
const PREVIOUS = Object.fromEntries(TLX_PAIRS.map((pair, i) => [i, pair[i % 3 === 0 ? 1 : 0]]))

test('each weight is how many times its subscale was picked', () => {
  // Picking the first of each pair favours the subscales listed earlier: 5, 4, 3, 2, 1, 0.
  assert.deepEqual(tlxWeights(pickingFirst()), {
    mental: 5, physical: 4, temporal: 3, performance: 2, effort: 1, frustration: 0
  })
  assert.deepEqual(tlxWeights(pickingSecond()), {
    mental: 0, physical: 1, temporal: 2, performance: 3, effort: 4, frustration: 5
  })
})

test('the weights of a complete weighting go from 0 to 5 and add up to 15', () => {
  for (const weighting of [pickingFirst(), pickingSecond(), PREVIOUS]) {
    const weights = Object.values(tlxWeights(weighting))
    assert.equal(weights.reduce((sum, w) => sum + w, 0), 15)
    for (const w of weights) assert.ok(w >= 0 && w <= 5, String(w))
  }
})

test('a weighting is complete only when all 15 pairs are answered', () => {
  assert.equal(isTlxWeightingComplete({}), false)
  const fourteen = pickingFirst()
  delete fourteen[7]
  assert.equal(isTlxWeightingComplete(fourteen), false)
  assert.equal(isTlxWeightingComplete(pickingFirst()), true)
})

test('loading the previous weighting answers all 15 pairs as it did', () => {
  const loaded = loadPreviousTlxWeighting(PREVIOUS)
  assert.deepEqual(loaded, PREVIOUS)
  assert.equal(isTlxWeightingComplete(loaded), true)
  // Worked by hand: mental wins pairs 1, 2 and 4; physical 0, 5, 7 and 8; temporal 10 and 11;
  // performance 6, 9 and 13; effort 3, 12 and 14; frustration none.
  assert.deepEqual(tlxWeights(loadPreviousTlxWeighting(PREVIOUS)), {
    mental: 3, physical: 4, temporal: 2, performance: 3, effort: 3, frustration: 0
  })
})

test('changing a pair after loading leaves the previous weighting as it was', () => {
  const loaded = loadPreviousTlxWeighting(PREVIOUS)
  loaded[0] = 'mental'
  assert.equal(PREVIOUS[0], 'physical')
  assert.deepEqual(loadPreviousTlxWeighting(PREVIOUS), PREVIOUS)
})

test('the button that loads the previous weighting is named in every language', () => {
  const expected = { es: 'Cargar la ponderación anterior' }
  for (const language of TRANSLATED_LANGUAGES) {
    const label = TRANSLATIONS[language].tlxLoadPreviousWeighting
    assert.equal(typeof label, 'string', language)
    assert.ok(label.trim().length > 0, language)
    if (expected[language]) assert.equal(label, expected[language])
  }
})

// Internal dossier names, as in dossiers.json.
const WARMUP = 'W_T_2_Conference Funding'
const EXPERIMENTAL = '1_E_NI_International Mobility (Ph.D.)'
const OTHER = pickingSecond()

test('only the NASA-TLX of an experimental dossier offers the previous weighting', () => {
  assert.equal(offersPreviousTlxWeighting(EXPERIMENTAL), true)
  assert.equal(offersPreviousTlxWeighting('3_D_I_Spin-off'), true)
  assert.equal(offersPreviousTlxWeighting(WARMUP), false)
  assert.equal(offersPreviousTlxWeighting('W_T_1_External Book'), false)
})

test('the previous weighting is the one of the last experimental NASA-TLX sent; the warm-up does not count', () => {
  assert.equal(previousTlxWeightingAfter(null, WARMUP, PREVIOUS), null)
  assert.deepEqual(previousTlxWeightingAfter(null, EXPERIMENTAL, PREVIOUS), PREVIOUS)
  assert.deepEqual(previousTlxWeightingAfter(PREVIOUS, EXPERIMENTAL, OTHER), OTHER)
  assert.deepEqual(previousTlxWeightingAfter(PREVIOUS, WARMUP, OTHER), PREVIOUS)
})
