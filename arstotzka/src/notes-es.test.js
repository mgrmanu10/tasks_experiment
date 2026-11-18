/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Structure of the Spanish notes (#46): each note is a list of sentences, each one
 * evidence of an active rule or noise; each rule has its logical form and each breach
 * its type. These checks are what the corrections of #47 and #48 build on.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const { localizeVisibleData } = require('./lib/dossier-localization')

const dossiers = require(path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))
const experimental = dossiers.filter(d => /^[123]_[ED]_(NI|I)_/.test(d.name))
const cases = experimental.flatMap(d => d.cases.map(c => ({ dossier: d, case: c, note: c.visibleData[0] })))

const FORMS = ['CONJUNCTION', 'DISJUNCTION', 'NEGATION']
// Each triad is a conjunction, a disjunction and a negation, in every call. SpinOff R6
// was the one atomic rule until #59.
const TRIAD_FORMS = {
  rule_1: 'CONJUNCTION', rule_2: 'DISJUNCTION', rule_3: 'NEGATION',
  rule_4: 'CONJUNCTION', rule_5: 'DISJUNCTION', rule_6: 'NEGATION'
}
const BREACH_TYPES = ['OMISSION', 'CONTRADICTION']

const evidenceOf = note => new Set(note.sentences_es.filter(s => s.role === 'EVIDENCE').flatMap(s => s.rules))

test('the 36 Spanish notes are annotated sentence by sentence', () => {
  assert.equal(cases.length, 36)
  for (const { case: c, note } of cases) {
    assert.ok(Array.isArray(note.sentences_es) && note.sentences_es.length > 0, `${c.caseNumber} has no sentences`)
    assert.equal(note.value_es, undefined, `${c.caseNumber}: the Spanish text comes from its sentences, not from value_es`)
    for (const s of note.sentences_es) assert.ok(typeof s.text === 'string' && s.text.trim() === s.text && s.text.length > 0)
  }
})

test('each sentence is evidence of active rules of its dossier, or noise', () => {
  for (const { dossier, case: c, note } of cases) {
    const active = new Set(dossier.rules.map(r => r.id))
    for (const s of note.sentences_es) {
      if (s.role === 'EVIDENCE') {
        assert.ok(Array.isArray(s.rules) && s.rules.length > 0, `${c.caseNumber}: evidence of no rule: "${s.text}"`)
        for (const rule of s.rules) assert.ok(active.has(rule), `${c.caseNumber}: evidence of ${rule}, not active in ${dossier.name}`)
        assert.equal(s.inactiveRule, undefined)
      } else {
        assert.equal(s.role, 'NOISE', `${c.caseNumber}: unknown role ${s.role}`)
        assert.equal(s.rules, undefined, `${c.caseNumber}: noise that serves a rule: "${s.text}"`)
        // Sentences about a rule the dossier does not have are noise, and say which rule.
        if (s.inactiveRule) assert.ok(!active.has(s.inactiveRule), `${c.caseNumber}: ${s.inactiveRule} is active`)
      }
    }
  }
})

// The IntPhD notes of case set 2 in Easy used to carry sentences of the unused triad
// (dates, thesis topic) on top of their two noise sentences (#47).
test('no note has more than two noise sentences', () => {
  for (const { case: c, note } of cases) {
    const noise = note.sentences_es.filter(s => s.role === 'NOISE')
    assert.ok(noise.length <= 2, `${c.caseNumber} has ${noise.length} noise sentences: ${noise.map(s => s.text).join(' | ')}`)
  }
})

test('each rule has a logical form, the same for a rule in every dossier of its call', () => {
  const formOf = new Map()
  for (const d of experimental) {
    for (const r of d.rules) {
      assert.ok(FORMS.includes(r.logicalForm), `${d.name} ${r.id}: ${r.logicalForm}`)
      assert.equal(r.logicalForm, TRIAD_FORMS[r.id], `${d.name} ${r.id}`)
      const key = `${d.name[0]} ${r.id}`
      if (formOf.has(key)) assert.equal(r.logicalForm, formOf.get(key), key)
      formOf.set(key, r.logicalForm)
    }
  }
  assert.equal(formOf.size, 18)
})

test('each breached rule has its type: 51 breaches, 18 of them omissions', () => {
  const types = []
  for (const { case: c } of cases) {
    assert.deepEqual(Object.keys(c.breachTypes).sort(), [...c.failedRules].sort(), `${c.caseNumber}: types and breaches differ`)
    for (const type of Object.values(c.breachTypes)) assert.ok(BREACH_TYPES.includes(type), `${c.caseNumber}: ${type}`)
    types.push(...Object.values(c.breachTypes))
  }
  assert.equal(types.length, 51)
  assert.equal(types.filter(t => t === 'OMISSION').length, 18)
})

// The interruption comes during case 2 (ADR 0001). In IntPhD and Prof it is always a
// rejection, so that a breach can still slip past after the interruption (ADR 0003).
test('case 2 of the IntPhD and Prof dossiers is a rejection with 2 breaches in Easy and 3 in Difficult', () => {
  const intPhdAndProf = experimental.filter(d => /^[12]_/.test(d.name))
  assert.equal(intPhdAndProf.length, 8)
  for (const d of intPhdAndProf) {
    const interrupted = d.cases[1]
    const expectedBreaches = d.name.includes('_E_') ? 2 : 3
    assert.equal(interrupted.correctDecision, 'REJECT', `${interrupted.caseNumber} is not a rejection`)
    assert.equal(interrupted.failedRules.length, expectedBreaches, `${interrupted.caseNumber} has ${interrupted.failedRules.length} breaches`)
  }
})

test('each case is numbered after its position in the dossier', () => {
  for (const d of experimental) {
    d.cases.forEach((c, i) => assert.ok(c.caseNumber.endsWith(`.${i + 1}`), `${c.caseNumber} is case ${i + 1} of ${d.name}`))
  }
})

// The closed-world instruction: a rule only holds when the note says so. R6 of IntPhD
// in 1_D_NI 1.1 and 1.3 was the last exception, fixed in #47.
test('every active rule that holds has evidence, and every active rule without evidence is breached by omission', () => {
  const exceptions = []
  for (const { dossier, case: c, note } of cases) {
    const evidence = evidenceOf(note)
    for (const { id } of dossier.rules) {
      if (evidence.has(id)) continue
      if (c.breachTypes[id] === 'OMISSION') continue
      exceptions.push(`${c.caseNumber} ${id}`)
    }
  }
  assert.deepEqual(exceptions, [])
})

test('a breach by contradiction has a sentence that contradicts the rule', () => {
  for (const { case: c, note } of cases) {
    const evidence = evidenceOf(note)
    for (const [rule, type] of Object.entries(c.breachTypes)) {
      if (type === 'CONTRADICTION') assert.ok(evidence.has(rule), `${c.caseNumber} ${rule}: a contradiction with no sentence`)
    }
  }
})

// R5 of Prof read two ways: «al menos dos en revista o en congreso» against «al menos
// dos en revista, o al menos dos en congreso». It now adds both up (#47).
test('R5 of Prof adds up indexed journals and indexed conferences, and the notes say «congresos indexados»', () => {
  const prof = experimental.filter(d => d.name.startsWith('2_'))
  const r5 = prof.flatMap(d => d.rules.filter(r => r.id === 'rule_5'))
  assert.equal(r5.length, 3)
  for (const r of r5) assert.equal(r.text_es, 'El solicitante ha publicado al menos dos trabajos, sumando revistas indexadas y congresos indexados.')
  const conferences = cases.filter(x => x.dossier.name.startsWith('2_'))
    .flatMap(x => x.note.sentences_es.filter(s => /congreso/i.test(s.text)).map(s => `${x.case.caseNumber}: ${s.text}`))
  assert.equal(conferences.length, 3)
  for (const s of conferences) assert.match(s, /congresos indexados/)
})

// R6 of SpinOff is a negation of an exclusivity, like R3 of IntPhD and R6 of Prof (#59).
// It speaks of the research staff only, so the other posts in a hiring plan (a manager,
// a technician, a salesperson) neither make it hold nor break it.
test('R6 of SpinOff says the research staff of the hiring plan must not be exclusively senior', () => {
  const r6 = experimental.filter(d => d.name.startsWith('3_')).flatMap(d => d.rules.filter(r => r.id === 'rule_6'))
  assert.equal(r6.length, 3)
  for (const r of r6) {
    assert.equal(r.text_es, 'El personal investigador del plan de contratación no debe estar compuesto exclusivamente por perfiles sénior (nivel postdoctoral o superior).')
  }
})

// Wordings that admitted two readings, and an erratum (research report, 14.1 and 14.2).
test('the ambiguous wordings and the erratum are gone from the Spanish notes', () => {
  const text = cases.flatMap(x => x.note.sentences_es.map(s => s.text)).join(' ')
  for (const wording of [
    'transparencias proyectadas', // could count as a digital method (Prof R3)
    'Ciencia de Datos', // neither Computer Science nor technical Engineering (Prof R2)
    '800 unidades anuales', // a hybrid magnitude for the potential clients (SpinOff R5)
    'equipo de investigadores', // «un equipo de investigadores español», without «exclusivamente» (IntPhD R3)
    'en la los libros' // erratum (research report, 14.1)
  ]) assert.ok(!text.includes(wording), `still says «${wording}»`)
})

// The anti-mnemonic rules of dossiers.test.js, read from the annotation of the Spanish
// notes: the participant cannot answer by position instead of by reading.
const annotatedEvidenceOrder = note => [...new Set(note.sentences_es.flatMap(s => s.role === 'EVIDENCE' ? s.rules : []))].join(',')

test('the evidence order of a Spanish note is neither the panel order nor ascending rule order', () => {
  for (const { dossier, case: c, note } of cases) {
    const panel = dossier.rules.map(r => r.id)
    const ascending = [...panel].sort((a, b) => Number(a.split('_')[1]) - Number(b.split('_')[1]))
    for (const order of [panel, ascending]) {
      assert.notEqual(annotatedEvidenceOrder(note), order.join(','), `${c.caseNumber} lays evidence out in panel or rule order`)
    }
  }
})

test('the 3 Spanish notes of a dossier do not share an evidence order', () => {
  for (const d of experimental) {
    const orders = d.cases.map(c => annotatedEvidenceOrder(c.visibleData[0]))
    assert.equal(new Set(orders).size, 3, `${d.name} repeats an evidence order: ${orders.join(' | ')}`)
  }
})

test('the last sentence of a Spanish note is noise in fewer than half the cases', () => {
  const lastIsNoise = cases.filter(({ note }) => note.sentences_es.at(-1).role === 'NOISE').length
  assert.ok(lastIsNoise / cases.length < 0.5, `"skip the last sentence" is a usable shortcut: ${lastIsNoise}/${cases.length}`)
})

test('the participant reads the sentences joined, and never their roles', () => {
  const { note } = cases.find(x => x.case.caseNumber === '1_E_NI_1.2')
  const [shown] = localizeVisibleData([note], 'es')
  assert.equal(shown.value, note.sentences_es.map(s => s.text).join(' '))
  assert.ok(shown.value.startsWith('Para desplazarme al campus utilizo la línea 7 de metro. Mi tesis doctoral'))
  assert.deepEqual(Object.keys(shown).sort(), ['fullWidth', 'label', 'value'])
  // The other languages keep their own text.
  assert.equal(localizeVisibleData([note], 'en')[0].value, note.value)
})
