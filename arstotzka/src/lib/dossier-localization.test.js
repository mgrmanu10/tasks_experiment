/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * A rule or a note with no text in the participant's language is shown in Spanish,
 * never with the field without suffix (#100; see pickLocalized).
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { localizeRules, localizeVisibleData } = require('./dossier-localization')
const dossiers = require('../../prisma/seed/seed_data/dossiers.json')

const rule = { id: 'rule_1', text: 'Old English rule', text_es: 'Regla en español', text_de: 'Deutsche Regel' }
const note = {
  label: 'Old English label',
  label_es: 'Etiqueta',
  value: 'Old English note',
  sentences_es: [
    { text: 'Primera frase.', role: 'EVIDENCE', rules: ['rule_1'] },
    { text: 'Segunda frase.', role: 'NOISE' }
  ]
}

test('a rule with no text in the requested language is shown in Spanish', () => {
  for (const language of ['it', 'fr']) {
    assert.equal(localizeRules([rule], language)[0].text, 'Regla en español', language)
  }
})

// A call rewritten in Spanish only (#92) has no field without suffix.
test('a rule and a note with Spanish text only are shown in Spanish in every language', () => {
  const rewritten = { id: 'rule_1', text_es: 'Regla en español' }
  const rewrittenNote = { label: 'Note', label_es: 'Nota', sentences_es: note.sentences_es }
  for (const language of ['en', 'es', 'de', 'it', 'fr']) {
    assert.equal(localizeRules([rewritten], language)[0].text, 'Regla en español', language)
    assert.equal(localizeVisibleData([rewrittenNote], language)[0].value, 'Primera frase. Segunda frase.', language)
  }
  // With no text at all there is nothing to show; the last test of this file keeps the material from getting there.
  assert.equal(localizeRules([{ id: 'rule_1' }], 'es')[0].text, '')
})

test('a rule keeps its own text in a language that has one', () => {
  assert.equal(localizeRules([rule], 'de')[0].text, 'Deutsche Regel')
  assert.equal(localizeRules([rule], 'es')[0].text, 'Regla en español')
})

test('a note with no text in the requested language is shown in Spanish', () => {
  for (const language of ['de', 'it', 'fr']) {
    const [shown] = localizeVisibleData([note], language)
    assert.equal(shown.label, 'Etiqueta', language)
    assert.equal(shown.value, 'Primera frase. Segunda frase.', language)
  }
})

// The warm-up is shown through the same functions (dashboard/actions.ts), and its notes keep
// a Spanish text in value_es, not in sentences. Its own loader went with the unused warm-up
// page (#99).
test('a warm-up note, with its Spanish text in value_es, falls back to Spanish too', () => {
  const warmupNote = { label: 'Old English label', label_es: 'Etiqueta', value: 'Old English note', value_es: 'Nota' }
  assert.deepEqual(localizeVisibleData([warmupNote], 'fr')[0], { label: 'Etiqueta', value: 'Nota', fullWidth: undefined })
})

// So the field without suffix is never what the current material falls back to.
test('every rule, label and note of the material has its Spanish text', () => {
  for (const d of dossiers) {
    for (const r of d.rules) assert.ok(r.text_es, `${d.name} ${r.id}`)
    for (const c of d.cases) {
      for (const f of c.visibleData) {
        assert.ok(f.label_es, `${c.caseNumber} label`)
        assert.ok(f.sentences_es || f.value_es, `${c.caseNumber} ${f.label}`)
      }
    }
  }
})
