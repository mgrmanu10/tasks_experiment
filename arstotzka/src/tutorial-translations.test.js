/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Step 3 of the tutorial in the other four languages is the translation of the Spanish
 * summary (#108, #104): the same three paragraphs (how the rules are marked, the chain of
 * the three calls, the closed-world convention), not the earlier step that said the rules
 * came in a different order in each case. src/tutorial-es.test.js checks the Spanish.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { TRANSLATIONS } = require('./lib/i18n')

// What each paragraph says, in each language: marking in order, the chain, and the rule
// that fails because the text contradicts it or lacks its datum.
const STEP3 = {
  en: [/marked in order/, /In IntPhD, Prof and SpinOff, the rules form a chain/, /A rule FAILS if the text contradicts it/],
  de: [/der Reihe nach markiert/, /In IntPhD, Prof und SpinOff bilden die Regeln eine Kette/, /Eine Regel ist NICHT BESTANDEN, wenn der Text ihr widerspricht/],
  it: [/Si contrassegnano in ordine/, /In IntPhD, Prof e SpinOff, le regole formano una catena/, /Una regola NON È SUPERATA se il testo la contraddice/],
  fr: [/Elles se marquent dans l'ordre/, /Dans IntPhD, Prof et SpinOff, les règles forment une chaîne/, /Une règle est en ÉCHEC si le texte la contredit/]
}

// The earlier step 3 told the participant that the order of the rules changed in each case.
const DIFFERENT_ORDER = {
  en: /different order/,
  de: /anderen Reihenfolge/,
  it: /ordine diverso/,
  fr: /ordre différent/
}

test('step 3 has, in each language, the three paragraphs of the Spanish summary', () => {
  const paragraphs = TRANSLATIONS.es.tutorialStep3.split('\n\n').length
  for (const [lang, expected] of Object.entries(STEP3)) {
    const step3 = TRANSLATIONS[lang].tutorialStep3
    const parts = step3.split('\n\n')
    assert.equal(parts.length, paragraphs, `${lang} has ${parts.length} paragraphs`)
    expected.forEach((says, i) => assert.match(parts[i], says, `${lang}, paragraph ${i + 1}`))
  }
})

test('no language still says that the rules come in a different order in each case', () => {
  for (const [lang, says] of Object.entries(DIFFERENT_ORDER)) {
    assert.doesNotMatch(TRANSLATIONS[lang].tutorialStep3, says, lang)
  }
})

// Step 5 names the two buttons of the panel by the text they show.
test('step 5 names the approve and reject buttons as the panel shows them, in each language', () => {
  for (const lang of ['en', 'es', 'de', 'it', 'fr']) {
    const t = TRANSLATIONS[lang]
    assert.ok(t.tutorialStep5.toUpperCase().includes(t.dashboardApprove.toUpperCase()), `${lang}: step 5 does not name «${t.dashboardApprove}»`)
    assert.ok(t.tutorialStep5.toUpperCase().includes(t.dashboardReject.toUpperCase()), `${lang}: step 5 does not name «${t.dashboardReject}»`)
  }
})
