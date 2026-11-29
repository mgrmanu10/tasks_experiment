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
const { declaresChain } = require('./lib/chain-material')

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
        assert.equal(s.noiseType, undefined, `${c.caseNumber}: evidence with a noise type`)
      } else {
        assert.equal(s.role, 'NOISE', `${c.caseNumber}: unknown role ${s.role}`)
        assert.equal(s.rules, undefined, `${c.caseNumber}: noise that serves a rule: "${s.text}"`)
      }
    }
  }
})

// Every note has the same composition (#48, #60): two noise sentences, both akin to a rule
// of its dossier: they look like its evidence without being it. An akin lures one of two
// ways. One that suggests the rule is breached (BREACH) brings a false alarm if the
// participant takes it for the rule's evidence; one that suggests the rule holds
// (COMPLIANCE) brings it only if the participant takes it for the evidence, dismisses it
// and stops looking. Each note has one of each, pointing to two different rules. The
// ambient noise sentence of each note (the cafeteria, the building) lured no one, and
// the IntPhD notes of case set 2 in Easy used to carry sentences of the unused triad
// on top of their two noise sentences (#47).
const LURES = ['BREACH', 'COMPLIANCE']

const akinsOf = ({ dossier, note }) => note.sentences_es
  .filter(s => s.noiseType === 'AKIN')
  .map(sentence => ({ sentence, rule: dossier.rules.find(r => r.id === sentence.akinRule) }))

test('each note has exactly two noise sentences, both akin to active rules: one suggests a breach and the other compliance, of two different rules', () => {
  let akins = 0
  for (const { dossier, case: c, note } of cases) {
    const active = new Set(dossier.rules.map(r => r.id))
    const noise = note.sentences_es.filter(s => s.role === 'NOISE')
    const where = `${c.caseNumber}: ${noise.map(s => `${s.noiseType} ${s.akinRule} ${s.akinLure} «${s.text}»`).join(' | ')}`
    assert.equal(noise.length, 2, where)
    for (const s of noise) {
      assert.equal(s.noiseType, 'AKIN', where)
      assert.ok(active.has(s.akinRule), where)
      akins++
    }
    assert.deepEqual(noise.map(s => s.akinLure).sort(), LURES, where)
    assert.notEqual(noise[0].akinRule, noise[1].akinRule, where)
  }
  assert.equal(akins, 72)
})

// So that the akin noise lures no more towards a logical form, a rule or a sense than
// another, in either difficulty (#60, decision 5): in each call and difficulty, each active
// rule has as many akins of one sense as of the other. In a call with chained rules the two
// Easy dossiers use rule_1 to rule_3 (#92), so each of the three has two akins of each
// sense; in Difficult, and in the Easy dossiers of a call not yet rewritten, which are
// spread over the two triads, each of the six rules has one of each. Either way each
// logical form has 24 akins, 12 in each sense, and each dossier three in each sense.
test('in each call and difficulty, each active rule has the same number of akins of each sense: two of each in the Easy dossiers of a chained call, one of each elsewhere', () => {
  for (const call of ['1', '2', '3']) {
    for (const difficulty of ['E', 'D']) {
      const casesOfLevel = cases.filter(x => x.dossier.name.startsWith(`${call}_${difficulty}_`))
      const active = [...new Set(casesOfLevel.flatMap(x => x.dossier.rules.map(r => r.id)))].sort()
      const chainedEasy = difficulty === 'E' && casesOfLevel.every(x => declaresChain(x.dossier))
      assert.deepEqual(active, Object.keys(TRIAD_FORMS).slice(0, chainedEasy ? 3 : 6), `${call}_${difficulty}`)
      const counts = {}
      for (const x of casesOfLevel) {
        for (const { sentence } of akinsOf(x)) {
          const key = `${sentence.akinRule} ${sentence.akinLure}`
          counts[key] = (counts[key] ?? 0) + 1
        }
      }
      const balanced = Object.fromEntries(active.flatMap(id => LURES.map(lure => [`${id} ${lure}`, chainedEasy ? 2 : 1])))
      assert.deepEqual(counts, balanced, `${call}_${difficulty}`)
    }
  }
  for (const form of FORMS) {
    const ofForm = cases.flatMap(akinsOf).filter(({ rule }) => rule.logicalForm === form)
    assert.deepEqual(LURES.map(lure => ofForm.filter(a => a.sentence.akinLure === lure).length), [12, 12], form)
  }
})

// An akin sentence must never change the verdict. It points to a rule that holds on its
// own evidence in the same note: next to an omission it could pass for the missing
// evidence. The one exception is an Easy case where only one rule holds (#60, decision 5):
// its compliance akin goes to that rule, and its breach akin to the rule the note
// contradicts, which the evidence already breaches. Whether an akin reads as evidence is
// for the researcher to judge; this is what a test can check.
test('the rule an akin points to holds in its case, except the breach akin of an Easy case where only one rule holds, which points to the contradicted rule', () => {
  const exceptions = []
  for (const x of cases) {
    const { dossier, case: c, note } = x
    for (const { sentence, rule } of akinsOf(x)) {
      const where = `${c.caseNumber}: «${sentence.text}» is akin to ${rule.id}`
      if (!c.failedRules.includes(rule.id)) {
        assert.ok(evidenceOf(note).has(rule.id), `${where}, which has no evidence of its own`)
        continue
      }
      const held = dossier.rules.filter(r => !c.failedRules.includes(r.id))
      assert.ok(sentence.akinLure === 'BREACH' && dossier.name.includes('_E_') && held.length === 1, `${where}, which is breached`)
      assert.equal(c.breachTypes[rule.id], 'CONTRADICTION', `${where}, which is breached by omission`)
      exceptions.push(c.caseNumber)
    }
  }
  assert.deepEqual(exceptions.sort(), ['1_E_I_1.2', '1_E_NI_1.2', '2_E_I_2.2', '2_E_NI_2.2', '3_E_I_3.1', '3_E_NI_3.2'])
})

// Two noise sentences gave a budget in EUR, which reads like evidence of an amount (the
// market of SpinOff R5, the funding of Prof R4). They were reviewed in #48.
test('no noise sentence gives an amount in EUR', () => {
  for (const { case: c, note } of cases) {
    for (const s of note.sentences_es) {
      if (s.role === 'NOISE') assert.doesNotMatch(s.text, /\bEUR\b|€|\beuros?\b|presupuesto/i, `${c.caseNumber}: «${s.text}»`)
    }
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

// Each case set goes with a different interruption condition in each version (ADR 0003),
// so whatever tells one set from the other adds noise to the effect of the interruption.
// The interrupted case breaches the same logical forms in the same way in both sets (#60).
test('case 2 has the same breaches, by logical form and type, in both case sets of a call and difficulty', () => {
  const composition = d => {
    const c = d.cases[1]
    return c.failedRules.map(id => `${d.rules.find(r => r.id === id).logicalForm} ${c.breachTypes[id]}`).sort().join(', ')
  }
  for (const call of ['1', '2']) {
    for (const difficulty of ['E', 'D']) {
      const [set1, set2] = ['NI', 'I'].map(set => experimental.find(d => d.name.startsWith(`${call}_${difficulty}_${set}_`)))
      assert.equal(composition(set1), composition(set2), `${set1.cases[1].caseNumber} and ${set2.cases[1].caseNumber}`)
    }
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

// A breach of an affirmative rule is told by what the application does, not by a negated
// sentence no applicant would write («No me comprometo a ningún entregable…»), which gave
// the breach away (#60). R4 and R6 of IntPhD, whose evidence was negative by nature, went
// with the chained rules (#95): an omission is told by what the note leaves out, and a
// contradiction by a figure or a name that does not fit the inherited value.
const NEGATED = /\b(no|nunca|jamás|ningún|ninguna|ninguno|nada|nadie|tampoco)\b/i

test('no evidence sentence is a negated sentence', () => {
  for (const { case: c, note } of cases) {
    for (const s of note.sentences_es.filter(s => s.role === 'EVIDENCE')) {
      assert.doesNotMatch(s.text, NEGATED, `${c.caseNumber}: «${s.text}»`)
    }
  }
})

// A sentence that comes back word for word teaches the participant to recognise it rather
// than read it (#60): the R6 evidence of IntPhD was the same in six notes and the dates
// of R1 followed two templates. A formula can come back once; an akin, never.
test('no evidence sentence is the same in more than two notes, and no noise sentence in more than one', () => {
  const notesOf = new Map()
  for (const { case: c, note } of cases) {
    for (const s of note.sentences_es) {
      const key = `${s.role}: «${s.text}»`
      notesOf.set(key, [...(notesOf.get(key) ?? []), c.caseNumber])
    }
  }
  for (const [key, notes] of notesOf) {
    assert.ok(notes.length <= (key.startsWith('EVIDENCE') ? 2 : 1), `${key} is in ${notes.join(', ')}`)
  }
})

test('the dates of a stay vary their wording: no note says «El plan de trabajo» twice', () => {
  for (const { case: c, note } of cases) {
    const planned = note.sentences_es.filter(s => s.text.includes('El plan de trabajo'))
    assert.ok(planned.length <= 1, `${c.caseNumber}: ${planned.map(s => `«${s.text}»`).join(' ')}`)
  }
})

// R5 of Prof read two ways: «al menos dos en revista o en congreso» against «al menos
// dos en revista, o al menos dos en congreso». It added both up (#47), and «sumando
// revistas indexadas y congresos indexados» then read as «both kinds are needed», with
// no «o» for a disjunction. It now counts each work in either venue (#60).
test('R5 of Prof counts works in an indexed journal or an indexed conference, and the evidence says «congresos indexados»', () => {
  const prof = experimental.filter(d => d.name.startsWith('2_'))
  const r5 = prof.flatMap(d => d.rules.filter(r => r.id === 'rule_5'))
  assert.equal(r5.length, 3)
  for (const r of r5) assert.equal(r.text_es, 'El solicitante ha publicado al menos dos trabajos, cada uno en una revista indexada o en un congreso indexado.')
  // An akin sentence of R5 may talk about a conference; the evidence never just says «congreso».
  const conferences = cases.filter(x => x.dossier.name.startsWith('2_'))
    .flatMap(x => x.note.sentences_es.filter(s => s.role === 'EVIDENCE' && /congreso/i.test(s.text)).map(s => `${x.case.caseNumber}: ${s.text}`))
  assert.equal(conferences.length, 3)
  for (const s of conferences) assert.match(s, /congresos indexados/)
})

// R6 of SpinOff is a negation of an exclusivity, like R3 of IntPhD and R6 of Prof (#59).
// It speaks of the research staff only, so the other posts in a hiring plan (a manager,
// a technician, a salesperson) neither make it hold nor break it.
test('R6 of SpinOff says the research staff of the hiring plan is not exclusively senior', () => {
  const r6 = experimental.filter(d => d.name.startsWith('3_')).flatMap(d => d.rules.filter(r => r.id === 'rule_6'))
  assert.equal(r6.length, 3)
  for (const r of r6) {
    assert.equal(r.text_es, 'El personal investigador del plan de contratación no está compuesto exclusivamente por perfiles sénior (de nivel postdoctoral en adelante).')
  }
})

// The six negations said «no debe» and the affirmative rules were in the indicative, so
// the deontic modality went with the negation (#60). Every rule is in the indicative now.
test('no Spanish rule says «debe»', () => {
  for (const d of experimental) {
    for (const r of d.rules) assert.doesNotMatch(r.text_es, /\bdeb(e|en|er)\b/i, `${d.name} ${r.id}: ${r.text_es}`)
  }
})

// The connective a participant sees matches the logical form (#60): «y» or «tanto… como»
// in a conjunction, «no» in a negation, «o» in a disjunction and in no other rule.
test('each Spanish rule shows the connective of its logical form, and only the disjunctions say «o»', () => {
  for (const d of experimental) {
    for (const r of d.rules) {
      const where = `${d.name} ${r.id}: ${r.text_es}`
      if (r.logicalForm === 'CONJUNCTION') assert.match(r.text_es, / y |\btanto\b/, where)
      if (r.logicalForm === 'NEGATION') assert.match(r.text_es, /\bno\b/, where)
      if (r.logicalForm === 'DISJUNCTION') assert.match(r.text_es, / o /, where)
      else assert.doesNotMatch(r.text_es, / o /, where)
    }
  }
})

// Wordings of the rules that the notes do not use, or that admit two readings (#60).
test('the ambiguous wordings are gone from the Spanish rules', () => {
  const text = experimental.flatMap(d => d.rules.map(r => r.text_es)).join(' ')
  for (const wording of [
    'co-publicado', // not in the dictionary (IntPhD R6)
    'Ingeniería técnica', // the three-year degree before Bologna, and two groupings (Prof R2)
    'estratégicos', // the notes say «socios externos» (SpinOff R3)
    'limitarse exclusivamente', // redundant (Prof R6)
    'propiedad industrial' // registered software is intellectual property in Spanish law (SpinOff R2)
  ]) assert.ok(!text.includes(wording), `a rule still says «${wording}»`)
})

// Wordings that admitted two readings, and an erratum (research report, 14.1 and 14.2).
// Then the terms that were not the ones of the rule, and the lures inside the evidence
// that no annotation recorded (#60).
test('the ambiguous wordings and the erratum are gone from the Spanish notes', () => {
  const text = cases.flatMap(x => x.note.sentences_es.map(s => s.text)).join(' ')
  for (const wording of [
    'transparencias proyectadas', // could count as a digital method (Prof R3)
    'Ciencia de Datos', // neither Computer Science nor technical Engineering (Prof R2)
    '800 unidades anuales', // a hybrid magnitude for the potential clients (SpinOff R5)
    'equipo de investigadores', // «un equipo de investigadores español», without «exclusivamente» (IntPhD R3)
    'en la los libros', // erratum (research report, 14.1)
    'centro de origen', // the rule says «universidad de origen» (IntPhD R4)
    'equipo previsto', // the rule says «plan de contratación» (SpinOff R6)
    'publicación conjunta', // reads as a co-authorship with the host group in a case that is approved (IntPhD R6)
    'hospital universitario', // a partner that may belong to a university (SpinOff R3)
    'Registro de Propiedad', // the register is «de la Propiedad Intelectual» (SpinOff R2)
    'CIRCE', // a technology centre tied to the University of Zaragoza (SpinOff R3)
    'documentalista', // a doubtful job outside academia, in an archive (Prof R6)
    'director científico', // the judgement needs to assume a PhD (SpinOff R6)
    'gestor de transferencia', // the judgement depends on whether the post is research staff (SpinOff R6)
    'Horizon 2020', // the 2014-2020 programme, with a grant dated 2022 (Prof R4)
    'proyecto europeo SmartDev', // suggests external funding where the note says nothing of it (Prof R4)
    'artículo de opinión' // an akin that mentions a publication where R5 is breached (IntPhD)
  ]) assert.ok(!text.includes(wording), `still says «${wording}»`)
})

// Dates must not give the verdict away while the data are being collected (#60,
// decisions 2 and 3): no stay of IntPhD starts before the end of the collection, and no
// funding that makes R4 of Prof hold comes near the limit of the last five years. R1 of
// IntPhD gives the dates of the stay, and its other evidence (the approval of the academic
// committee) has no date; R4 gives the dates of the access to the equipment.
const yearsIn = text => (text.match(/\b(19|20)\d\d\b/g) ?? []).map(Number)

test('the stays of IntPhD are in 2028 or later, and the funding that makes R4 of Prof hold is from 2024 or later', () => {
  for (const { dossier, case: c, note } of cases) {
    const evidence = rule => note.sentences_es.filter(s => s.role === 'EVIDENCE' && s.rules.includes(rule))
    if (dossier.name.startsWith('1_')) {
      const stay = evidence('rule_1').flatMap(s => yearsIn(s.text))
      assert.ok(stay.length > 0, `${c.caseNumber}: the stay has no year`)
      for (const s of note.sentences_es) {
        assert.ok(yearsIn(s.text).every(y => y >= 2028), `${c.caseNumber}: «${s.text}»`)
      }
    }
    if (dossier.name.startsWith('2_') && dossier.rules.some(r => r.id === 'rule_4') && !c.failedRules.includes('rule_4')) {
      const years = evidence('rule_4').flatMap(s => yearsIn(s.text))
      assert.ok(years.length > 0 && years.every(y => y >= 2024), `${c.caseNumber}: funding of ${years.join(', ') || 'no year'}`)
    }
  }
})

// The anti-mnemonic rules of dossiers.test.js, read from the annotation of the Spanish
// notes: the participant cannot answer by position instead of by reading.
const annotatedEvidenceOrder = note => [...new Set(note.sentences_es.flatMap(s => s.role === 'EVIDENCE' ? s.rules : []))].join(',')

// Only in the calls not yet rewritten with chained rules: the brief of #92 asks a chained
// call for an evidence order that differs between the three cases of a dossier, the next
// test, and no longer for one that differs from the panel (ADR 0006). It goes with #99.
test('the evidence order of a Spanish note of a call not yet rewritten is neither the panel order nor ascending rule order', () => {
  for (const { dossier, case: c, note } of cases.filter(x => !declaresChain(x.dossier))) {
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
  assert.ok(shown.value.startsWith('La profesora Okafor ha firmado mi permiso de ausencia, que es de tres meses. La estancia empieza'))
  assert.deepEqual(Object.keys(shown).sort(), ['fullWidth', 'label', 'value'])
  // A call not yet rewritten keeps its own text in the other languages.
  const { note: earlier } = cases.find(x => x.case.caseNumber === '2_E_NI_2.2')
  assert.equal(localizeVisibleData([earlier], 'en')[0].value, earlier.value)
})
