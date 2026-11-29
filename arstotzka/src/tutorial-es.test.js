/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The Spanish tutorial prepares the participant for chained rules (#98). Step 3, the one
 * that explains the rules, is a summary of about the length of the other steps (#108): it
 * says what to decide, that the rules are marked in order, that each one needs a datum
 * obtained when judging the one before, and the closed-world convention, which separates
 * a datum that can be deduced from one that is missing. It gives neither examples nor the
 * conventions of each call.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { TRANSLATIONS } = require('./lib/i18n')

const es = TRANSLATIONS.es
const step3 = es.tutorialStep3
const words = text => text.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length

test('step 3 is a summary of 80 to 100 words', () => {
  const n = words(step3)
  assert.ok(n >= 80 && n <= 100, `step 3 has ${n} words`)
})

test('step 3 says what the participant decides', () => {
  assert.match(step3, /qué reglas pasan y cuáles fallan/)
})

test('step 3 says that the rules are marked in order and that a mark can be revised', () => {
  assert.match(step3, /se marcan en orden/)
  assert.match(step3, /la siguiente se desbloquea cuando marcas la anterior/)
  assert.match(step3, /una marca ya puesta se puede revisar/i)
  assert.doesNotMatch(step3, /orden distinto/, 'the panel is no longer shuffled (ADR 0006)')
})

test('step 3 says that each rule needs a datum from the rule before, which the text does not write', () => {
  // Only the three calls: the warmup has no chain (ADR 0006).
  assert.match(step3, /En IntPhD, Prof y SpinOff, las reglas forman una cadena/)
  assert.match(step3, /cada regla necesita un dato que obtienes al juzgar la anterior, pase o falle/)
  assert.match(step3, /El texto no lo escribe: tienes que deducirlo\./)
})

test('step 3 keeps the closed-world convention and says that a datum that can be deduced is not missing', () => {
  assert.match(step3, /Una regla FALLA si el texto la contradice o si no aporta el dato que exige\./)
  assert.match(step3, /Un dato que se puede deducir no falta\./)
})

// The screen no longer shows the instruction (#103); the tutorial step on time carries it,
// as ADR 0005 and the method of the paper cite it.
test('step 7, the one on time, asks to work as fast as possible without making mistakes', () => {
  assert.match(es.tutorialStep7, /lo más rápido posible sin cometer errores/)
})
