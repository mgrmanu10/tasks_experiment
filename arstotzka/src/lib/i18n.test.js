/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Until the new material is translated, the platform is used in Spanish only (#100):
 * Spanish is the one allowed language and the default, and any other language a
 * participant had saved or sends is taken as Spanish.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { ALLOWED_LANGUAGES, DEFAULT_LANGUAGE, TRANSLATED_LANGUAGES, TRANSLATIONS, normalizeLanguage } = require('./i18n')

test('Spanish is today the one allowed language, and the default', () => {
  assert.deepEqual([...ALLOWED_LANGUAGES], ['es'])
  assert.equal(DEFAULT_LANGUAGE, 'es')
})

test('a participant with no language chosen gets Spanish', () => {
  assert.equal(normalizeLanguage(undefined), 'es')
  assert.equal(normalizeLanguage(null), 'es')
  assert.equal(normalizeLanguage(''), 'es')
})

test('a saved or received language that is not allowed is taken as Spanish', () => {
  for (const language of ['en', 'de', 'it', 'fr', 'pt', 'garbage']) {
    assert.equal(normalizeLanguage(language), 'es', language)
  }
  assert.equal(normalizeLanguage('es'), 'es')
})

test('the interface keeps its texts in the other four languages, for the translation', () => {
  assert.deepEqual(Object.keys(TRANSLATIONS).sort(), ['de', 'en', 'es', 'fr', 'it'])
  assert.deepEqual([...TRANSLATED_LANGUAGES].sort(), ['de', 'en', 'es', 'fr', 'it'])
  for (const language of TRANSLATED_LANGUAGES.filter(l => l !== 'es')) {
    const missing = Object.keys(TRANSLATIONS.es).filter(key => !TRANSLATIONS[language][key])
    assert.deepEqual(missing, [], `${language} lacks texts the Spanish interface has`)
  }
})

test('each rule in the rules panel is titled in the singular, in the five languages', () => {
  const titles = Object.fromEntries(TRANSLATED_LANGUAGES.map(l => [l, TRANSLATIONS[l].dashboardRuleTitle.replace('{n}', '1')]))
  assert.deepEqual(titles, { en: 'Rule 1:', es: 'Regla 1:', de: 'Regel 1:', it: 'Regola 1:', fr: 'Règle 1 :' })
})

// The screen no longer shows the closed-world notice above the rules panel nor the goal box
// of the right column (#103).
test('the screen has no texts for the closed-world notice nor for the goal box, in any language', () => {
  for (const language of TRANSLATED_LANGUAGES) {
    for (const key of ['dashboardRuleEvidenceHint', 'dashboardGoalLabel', 'dashboardGoalBody']) {
      assert.ok(!(key in TRANSLATIONS[language]), `${language} still has ${key}`)
    }
  }
})
