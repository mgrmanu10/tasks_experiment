/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The chain of SpinOff (#97), read from each note the way a participant reads it: every
 * inherited value deduced from the sentence that gives it, and every rule judged with the
 * value it inherits. What comes out must be the solutions and the breaches the material
 * stores, so that the correct marks follow from the notes and not from the annotation.
 *
 *   R1  the shares each promoter will have in the new company, and the business plan
 *       -> V1, the promoter with the most shares
 *   R2  V1 is an inventor in the patent application that the holder of the technology
 *       files, or an author in the software registry  -> V2, the holder: who files it
 *   R3  V2 is not one of the external partners  -> V3, how many external partners
 *   R4  the report signed by who leads the tests of the product has at least V3 tests, and
 *       the proposal describes an advantage over a competitor
 *       -> V4, who leads the tests: who signs the report
 *   R5  V1, or V4, takes charge of the hiring plan  -> V5, hirings the plan foresees
 *   R6  V5 is not more than the desks the incubator lends to the new company
 *
 * Four rules can fail by omission (#97). What is missing then is the business plan (R1),
 * every inventor and author (R2), the advantage (R4) or whoever takes charge of the hiring
 * plan (R5): never the source of a value. In the Difficult dossiers R5 fails by
 * contradiction instead: someone who is neither V1 nor V4 takes charge.
 */
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const dossiers = require(path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))
const spinoff = dossiers.filter(d => d.name.startsWith('3_'))
const cases = spinoff.flatMap(d => d.cases.map(c => ({ dossier: d, case: c, sentences: c.visibleData[0].sentences_es })))

const NUMBERS = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 }
const FIGURE = Object.keys(NUMBERS).join('|')
// A figure of shares is two or more: «un» and «una» are articles there.
const SHARES = new RegExp(`\\b(${Object.keys(NUMBERS).filter(word => NUMBERS[word] > 1).join('|')})\\b`, 'g')
// One post of a hiring plan: «dos técnicas», «un contable».
const POST = new RegExp(`^(${FIGURE}) \\p{L}+$`, 'u')
const PERSON = /\b(?:profesora?|doctora?) \p{Lu}\p{L}+/gu
const ORGANISATION = /\b(?:empresa|fundación|cooperativa|centro|instituto|asociación) \p{Lu}\p{L}+/gu
// A list as a note writes it, «a, b y c», after what introduces it.
const itemsAfter = (text, introduction) => text.slice(text.indexOf(introduction) + introduction.length).replace(/\.$/, '').split(/, | y /)
// How a note says the business plan comes with the proposal. A plan that is being written
// is not yet one the proposal carries, and R1 asks for the latter.
const CARRIED = /\bpropuesta (lleva|incluye|se adjunta)\b|\bva con la propuesta\b|\bcon la propuesta va\b|\bentre los documentos\b|\bacompaña a la propuesta\b/i
const FEMININE = /^(profesora|doctora) /

const peopleIn = text => text.match(PERSON) ?? []
const organisationsIn = text => text.match(ORGANISATION) ?? []
const figuresIn = (text, pattern) => [...text.matchAll(pattern)].map(m => NUMBERS[m[1]])
/** The figures a sentence gives in a unit: «recoge cuatro pruebas», «cede tres mesas». Not the «dos» of «treinta y dos». */
const figuresOf = (text, unit) => figuresIn(text, new RegExp(`(?<!\\by )\\b(${FIGURE}) ${unit}\\b`, 'g'))
/** A name without what goes before it: the surname of «doctora Aguirre», the name of «instituto Candil». */
const bare = name => name.split(' ')[1]

/** A case as it reads: the value each rule gives, and whether the rule holds with the value it inherits. */
function read ({ case: c, dossier, sentences }) {
  // The participant reads the note without its annotation: a datum is there if any sentence
  // gives it, and the sentence that gives it is evidence of its rule.
  const theOne = (rule, pattern, what, { optional = false } = {}) => {
    const found = sentences.filter(s => pattern.test(s.text))
    for (const s of found) assert.deepEqual(s.rules, [rule], `${c.caseNumber} ${rule}: ${what} is in «${s.text}»`)
    assert.ok(found.length === 1 || (optional && found.length === 0), `${c.caseNumber} ${rule}: ${found.length} sentences give ${what}`)
    return found[0]?.text
  }
  const only = (found, what, text) => {
    assert.equal(found.length, 1, `${c.caseNumber}: ${found.length} ${what} in «${text}»`)
    return found[0]
  }

  // R1: the shares of each promoter, with no tie, and who has the most of them. The note
  // says the people with shares are the promoters: R1 asks for those of each promoter.
  const shares = theOne('rule_1', /participaciones/, 'the shares')
  assert.match(shares, /promotor|promuev/i, `${c.caseNumber} rule_1: the note does not say who the promoters are, «${shares}»`)
  const promoters = peopleIn(shares)
  assert.ok(promoters.length >= 2, `${c.caseNumber} rule_1: ${promoters.length} promoters in «${shares}»`)
  // Each promoter has the one figure that follows the name, up to the next promoter.
  const held = shares.split(PERSON).slice(1).map(stretch => only(figuresIn(stretch, SHARES), 'figures of shares', stretch))
  const most = Math.max(...held)
  assert.equal(held.filter(n => n === most).length, 1, `${c.caseNumber} rule_1: two promoters with ${most} shares`)
  const V1 = promoters[held.indexOf(most)]
  const plan = theOne('rule_1', /plan de negocio/, 'the business plan', { optional: true })
  if (plan) assert.match(plan, CARRIED, `${c.caseNumber} rule_1: the note does not say the proposal carries the business plan, «${plan}»`)

  // R2: who files the one patent application and whom it names as inventors; the authors
  // of the software registry, if the note has one.
  const application = theOne('rule_2', /solicitud de patente/, 'the patent application')
  const V2 = only(organisationsIn(application), 'organisations', application)
  const inventors = peopleIn(application)
  const registry = theOne('rule_2', /registro de software/, 'the software registry', { optional: true })
  const authors = registry ? peopleIn(registry) : []
  if (registry) assert.ok(authors.length > 0, `${c.caseNumber} rule_2: a software registry with no author, «${registry}»`)

  // R3: the list of the external partners.
  const partnership = theOne('rule_3', /socios externos/, 'the external partners')
  assert.match(partnership, /socios externos de la propuesta son /, `${c.caseNumber} rule_3: the list of partners does not read as complete`)
  const partners = organisationsIn(partnership)
  assert.ok(partners.length >= 2 && new Set(partners).size === partners.length, `${c.caseNumber} rule_3: partners ${partners.join(', ')}`)
  // Every item of the list is an organisation the count takes in.
  assert.deepEqual(itemsAfter(partnership, ' son ').map(item => item.replace(/^(el|la) /, '')), partners, `${c.caseNumber} rule_3: the list of «${partnership}»`)

  const values = { V1, V2, V3: partners.length }
  // Whether the note gives the holder before the list of partners R3 looks the holder up in.
  const holderFirst = sentences.findIndex(s => s.text === application) < sentences.findIndex(s => s.text === partnership)
  const facts = { promoters, inventors, authors, holderFirst }
  const holds = {
    rule_1: !!plan,
    rule_2: inventors.includes(V1) || authors.includes(V1),
    rule_3: !partners.includes(V2)
  }
  // What a rule that fails lacks: a datum it asks for (an omission) or nothing, and then the note goes against it.
  const omitted = { rule_1: !plan, rule_2: inventors.length === 0 && authors.length === 0 }

  if (dossier.rules.length === 6) {
    // R4: who signs the test report and how many tests it has; the advantage over a competitor.
    const report = theOne('rule_4', /informe de pruebas/, 'the test report')
    const V4 = only(peopleIn(report), 'people', report)
    const tests = only(figuresOf(report, 'pruebas'), 'figures of tests', report)
    const advantage = theOne('rule_4', /ventaja/, 'the advantage', { optional: true })
    if (advantage) assert.match(advantage, /competidor/, `${c.caseNumber} rule_4: an advantage over no competitor, «${advantage}»`)

    // R5: the people the hiring plan foresees, added up, and who takes charge of the plan.
    const hiring = theOne('rule_5', /plan de contratación prevé/, 'the hiring plan')
    assert.deepEqual(peopleIn(hiring), [], `${c.caseNumber} rule_5: the hiring plan names a person, «${hiring}»`)
    const V5 = itemsAfter(hiring, ' prevé ').reduce((sum, post) => {
      assert.match(post, POST, `${c.caseNumber} rule_5: «${post}» is not a figure and a post, in «${hiring}»`)
      return sum + NUMBERS[POST.exec(post)[1]]
    }, 0)
    const charge = theOne('rule_5', /responsable del plan de contratación/, 'who takes charge of the hiring plan', { optional: true })
    const inCharge = charge ? only(peopleIn(charge), 'people', charge) : undefined

    // R6: the desks the incubator lends.
    const incubator = theOne('rule_6', /incubadora cede/, 'the desks of the incubator')
    const desks = only(figuresOf(incubator, 'mesas'), 'figures of desks', incubator)

    Object.assign(values, { V4, V5 })
    Object.assign(facts, { tests, inCharge, desks })
    assert.ok(tests >= partners.length, `${c.caseNumber} rule_4: ${tests} tests for ${partners.length} partners, a contradiction the table of #97 does not have`)
    holds.rule_4 = !!advantage
    holds.rule_5 = inCharge === V1 || inCharge === V4
    holds.rule_6 = V5 <= desks
    omitted.rule_4 = !advantage
    omitted.rule_5 = !inCharge
  }
  return { values, holds, omitted, facts }
}

const difficult = cases.filter(x => x.dossier.rules.length === 6)
const casesOf = dossier => cases.filter(x => x.dossier === dossier)
const namedIn = x => x.sentences.flatMap(s => [...peopleIn(s.text), ...organisationsIn(s.text)])

test('SpinOff has 12 cases, 6 Easy and 6 Difficult', () => {
  assert.equal(cases.length, 12)
  assert.equal(difficult.length, 6)
})

// An Easy case stores the solutions of V1 and V2 only (#97), though its note lists the
// external partners, which give V3: the list is what R3 is judged with.
test('the solution a case stores of each inherited value is the one its note gives', () => {
  for (const x of cases) {
    const { values } = read(x)
    const stored = Object.fromEntries(Object.entries(x.case.chainSolutions).map(([id, s]) => [id, s.value]))
    const the = name => `${/^(profesora|doctora|empresa|fundación|cooperativa|asociación) /.test(name) ? 'la' : 'el'} ${name}`
    const expected = { V1: the(values.V1), V2: the(values.V2) }
    if (values.V5 !== undefined) Object.assign(expected, { V3: `${values.V3} socios externos`, V4: the(values.V4), V5: `${values.V5} contrataciones` })
    assert.deepEqual(stored, expected, x.case.caseNumber)
  }
})

test('the rules a case breaches are the ones that fail when judged with the values they inherit, by omission when the datum they ask for is missing', () => {
  for (const x of cases) {
    const { holds, omitted } = read(x)
    const breaches = Object.fromEntries(Object.keys(holds).filter(rule => !holds[rule]).map(rule => [rule, omitted[rule] ? 'OMISSION' : 'CONTRADICTION']))
    assert.deepEqual(x.case.breachTypes, breaches, x.case.caseNumber)
  }
})

// A person is «el doctor», «la doctora», «el profesor» or «la profesora» and a surname, and
// an organisation one of six kinds and a name: every proper name of a note is one or the
// other, so that the checks below, which look for them, miss none.
test('every name in a note is that of a person or of an organisation', () => {
  for (const x of cases) {
    for (const s of x.sentences) {
      const rest = s.text.replace(PERSON, '').replace(ORGANISATION, '')
      assert.deepEqual(rest.match(/(?<=\s)\p{Lu}\p{L}+/gu) ?? [], [], `${x.case.caseNumber}: «${s.text}»`)
    }
  }
})

// Two names are two people or two organisations. One that came back in another case could
// be carried over with the role it had there.
test('no person and no organisation is named in two cases of SpinOff', () => {
  const casesWith = new Map()
  for (const x of cases) {
    for (const name of new Set(namedIn(x))) casesWith.set(name, [...(casesWith.get(name) ?? []), x.case.caseNumber])
  }
  for (const [name, numbers] of casesWith) assert.equal(numbers.length, 1, `${name} is in ${numbers.join(' and ')}`)
})

// A rule that could be marked right with the wrong value would not need the chain. Whoever
// takes another promoter for the one with the most shares marks R2 wrong: where R2 is
// contradicted, another promoter is an inventor or an author, and where it holds, none is.
test('whoever takes another promoter for the one with the most shares marks R2 wrong', () => {
  let contradicted = 0
  for (const x of cases) {
    const { values, holds, omitted, facts } = read(x)
    if (omitted.rule_2) continue
    const others = facts.promoters.filter(person => person !== values.V1)
    const named = [...facts.inventors, ...facts.authors]
    assert.equal(others.some(person => named.includes(person)), !holds.rule_2, `${x.case.caseNumber} rule_2: inventors and authors ${named.join(', ')}`)
    if (!holds.rule_2) contradicted++
  }
  assert.equal(contradicted, 1, 'the table of #97 has one case where R2 is contradicted, 3_E_I_3.3')
})

// R5 is the rule that keeps V1 pending while R2 to R4 are judged. Where it is contradicted,
// who takes charge of the hiring plan is another promoter: whoever has kept the wrong one
// marks it held. And R5 is contradicted, not omitted, in both Difficult dossiers, so that
// «someone takes charge» is not enough to mark it.
test('where R5 is contradicted, another promoter takes charge of the hiring plan, and R5 is never omitted', () => {
  let contradicted = 0
  for (const x of difficult) {
    const { values, holds, omitted, facts } = read(x)
    assert.ok(!omitted.rule_5 || holds.rule_5, `${x.case.caseNumber} rule_5: nobody takes charge of the hiring plan`)
    if (holds.rule_5) continue
    contradicted++
    assert.ok(facts.promoters.includes(facts.inCharge) && facts.inCharge !== values.V1, `${x.case.caseNumber} rule_5: ${facts.inCharge} takes charge`)
  }
  assert.equal(contradicted, 2, 'R5 is contradicted in 3_D_NI_3.3 and 3_D_I_3.3')
})

// A disjunction whose second option never decides is a rule with one option. In each
// dossier, each option of R2, and of R5 where it is active, is in some case the only one
// that makes the rule hold. Who leads the tests is never a promoter, an inventor or an
// author, so that who takes charge of the hiring plan is one of the two and not both.
test('each option of the two disjunctions is, in some case of each dossier, the only one that holds', () => {
  for (const d of spinoff) {
    const readings = casesOf(d).map(read)
    const inventor = r => r.facts.inventors.includes(r.values.V1)
    const author = r => r.facts.authors.includes(r.values.V1)
    assert.ok(readings.some(r => inventor(r) && !author(r)), `${d.name}: R2 never holds through the patent application alone`)
    assert.ok(readings.some(r => !inventor(r) && author(r)), `${d.name}: R2 never holds through the software registry alone`)
    if (d.rules.length < 6) continue
    assert.ok(readings.some(r => r.facts.inCharge === r.values.V1), `${d.name}: R5 never holds through the promoter with the most shares`)
    assert.ok(readings.some(r => r.facts.inCharge === r.values.V4), `${d.name}: R5 never holds through who leads the tests`)
    for (const r of readings) {
      assert.ok(![...r.facts.promoters, ...r.facts.inventors, ...r.facts.authors].includes(r.values.V4), `${d.name}: ${r.values.V4} leads the tests and is a promoter, an inventor or an author`)
    }
  }
})

// What a note looks like must not give V1 away: the promoter with the most shares is not
// the only promoter the note names twice, nor always in the same place of the list, nor in
// the first where R5 holds through that promoter, nor always a woman or always a man in a
// dossier; and the number of promoters of the case that is approved is that of a case that
// is rejected.
test('neither the place, nor the sex, nor the number of the promoters, nor a promoter named twice gives the one with the most shares away', () => {
  for (const x of cases) {
    const { values, facts } = read(x)
    const sentencesWith = person => x.sentences.filter(s => peopleIn(s.text).includes(person)).length
    const others = facts.promoters.filter(person => person !== values.V1)
    assert.ok(others.some(person => sentencesWith(person) >= 2), `${x.case.caseNumber}: no promoter but ${values.V1} is named twice`)
    if (facts.inCharge === values.V1) assert.notEqual(facts.promoters[0], values.V1, `${x.case.caseNumber} rule_5: the promoter in charge is the first one named`)
  }
  for (const d of spinoff) {
    const ofDossier = casesOf(d)
    const women = ofDossier.map(x => FEMININE.test(read(x).values.V1))
    assert.ok(new Set(women).size > 1, `${d.name}: the promoter with the most shares is always a ${women[0] ? 'woman' : 'man'}`)
    const place = ofDossier.map(x => { const { values, facts } = read(x); return facts.promoters.indexOf(values.V1) })
    assert.ok(new Set(place).size > 1, `${d.name}: the promoter with the most shares is always in place ${place[0] + 1}`)
    const promotersOf = decision => new Set(ofDossier.filter(x => x.case.correctDecision === decision).map(x => read(x).facts.promoters.length))
    for (const count of promotersOf('APPROVE')) assert.ok(promotersOf('REJECT').has(count), `${d.name}: only the approved case has ${count} promoters`)
  }
})

// Nor a mark: an organisation named twice is not always a holder that is a partner; the
// holder comes before the partners both where R3 holds and where it fails; and the figure
// of the incubator where R6 fails is also that of a case where it holds.
test('neither an organisation named twice, nor the order of the holder and the partners, nor the figure of the incubator gives a mark away', () => {
  for (const d of spinoff) {
    const twice = x => { const named = x.sentences.flatMap(s => organisationsIn(s.text)); return new Set(named).size < named.length }
    assert.ok(casesOf(d).some(x => read(x).holds.rule_3 && twice(x)), `${d.name}: an organisation is only named twice where R3 fails`)
  }
  for (const rules of [3, 6]) {
    const orderWhere = holds => new Set(cases.filter(x => x.dossier.rules.length === rules).map(read).filter(r => r.holds.rule_3 === holds).map(r => r.facts.holderFirst))
    for (const holderFirst of orderWhere(false)) assert.ok(orderWhere(true).has(holderFirst), `with ${rules} rules, the holder comes ${holderFirst ? 'before' : 'after'} the partners only where R3 fails`)
  }
  const desksWhere = breached => new Set(difficult.filter(x => x.case.failedRules.includes('rule_6') === breached).map(x => read(x).facts.desks))
  for (const desks of desksWhere(true)) assert.ok(desksWhere(false).has(desks), `${desks} desks only go with a breach of rule_6`)
})

// R4 and R6 compare a figure with a count. Whoever counts one partner or one hiring too
// many marks wrong where the figure is just enough: in each Difficult dossier the tests
// equal the partners in some case, and the hirings equal the desks where R6 holds in some
// case of the call.
test('the count of partners and of hirings has to be exact', () => {
  for (const d of spinoff.filter(d => d.rules.length === 6)) {
    const readings = casesOf(d).map(read)
    assert.ok(readings.some(r => r.facts.tests === r.values.V3), `${d.name}: the tests are never just as many as the partners`)
    assert.ok(readings.some(r => r.facts.tests > r.values.V3), `${d.name}: the tests are always just as many as the partners`)
  }
  assert.ok(difficult.some(x => { const r = read(x); return r.values.V5 === r.facts.desks }), 'the hirings are never just as many as the desks')
  for (const x of difficult) {
    const { values, holds, facts } = read(x)
    if (!holds.rule_6) assert.equal(values.V5, facts.desks + 1, `${x.case.caseNumber} rule_6: where it fails, one hiring too many`)
  }
})

// An akin sentence looks like the evidence of its rule without being it. One that gave
// shares, filed a patent application, listed a partner, signed a report, or counted a
// test, a hiring or a desk would be a second source of an inherited value: it would lure
// the next rule as well, and its annotated sense would stop being true. The one person an
// akin may name is a promoter who does not have the most shares: it keeps V1 from being
// the only promoter the note names twice, and hands no value back. And the one
// organisation, a partner that is not the holder: a new one could be counted as a partner.
test('no akin sentence is a second source of an inherited value, nor names one', () => {
  for (const x of cases) {
    const { values, facts } = read(x)
    const evidence = x.sentences.filter(s => s.role === 'EVIDENCE').flatMap(s => organisationsIn(s.text))
    for (const s of x.sentences.filter(s => s.role === 'NOISE')) {
      const where = `${x.case.caseNumber}: «${s.text}»`
      assert.doesNotMatch(s.text, /participaciones|solicitud de patente|registro de software|socios? externos?|\bpruebas\b|plan de negocio|plan de contratación|contrataciones|incubadora cede|\bmesas\b/i, where)
      for (const value of [values.V1, values.V2, values.V4].filter(Boolean)) assert.ok(!s.text.includes(bare(value)), `${where} names ${value}`)
      for (const person of peopleIn(s.text)) assert.ok(facts.promoters.includes(person), `${where} names ${person}, who is not a promoter`)
      for (const organisation of organisationsIn(s.text)) assert.ok(evidence.includes(organisation), `${where} names ${organisation}, which the evidence does not`)
    }
  }
})
