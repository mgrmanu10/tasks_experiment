/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The chain of Prof (#96), read from each note the way a participant reads it: every
 * inherited value deduced from the sentence that gives it, and every rule judged with the
 * value it inherits. What comes out must be the solutions and the breaches the material
 * stores, so that the correct marks follow from the notes and not from the annotation.
 *
 *   R1  the credits taught in each area, and the teaching certificate
 *       -> V1, the area with the most credits taught
 *   R2  the applicant is a doctor, or is accredited, in V1
 *       -> V2, the day the accreditation expires: the day it was granted plus its years
 *   R3  the contract does not start after V2
 *       -> V3, the day the contract ends: the day it starts plus the years it lasts
 *   R4  the application carries the participation letter that who directs the research
 *       project signs, and the external funding of the project reaches V3
 *       -> V4, who directs the project: who signs the letter
 *   R5  an article in a journal of V1, or an article signed with V4
 *       -> V5, articles declared
 *   R6  V5 is not more than the articles the library has on record
 */
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const dossiers = require(path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))
const prof = dossiers.filter(d => d.name.startsWith('2_'))
const cases = prof.flatMap(d => d.cases.map(c => ({ dossier: d, case: c, sentences: c.visibleData[0].sentences_es })))

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const NUMBERS = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 }
const NUMBER = new RegExp(`\\b(${Object.keys(NUMBERS).join('|')})\\b`, 'g')
const DATE = new RegExp(`\\b(\\d{1,2}) de (${MONTHS.join('|')}) de (\\d{4})`, 'g')
const PERSON = /\b(?:profesora?|doctora?) \p{Lu}\p{L}+/gu
// An area is the one name a note writes with a capital after «de»: «el área de Genética»,
// «la de Ecología», «una revista de Óptica». Months and common nouns go in lower case.
const AREA = /\bde (\p{Lu}\p{L}+)/gu
// Each article a note declares, with no ordinal and no total: «un artículo», «otro».
const ARTICLE = /\bun artículo\b|\botro\b/g
// How a note says a document comes with the application: it opens with the verb, or says
// the application carries it. A certificate the applicant waits for, or a letter someone
// signs, is not yet one the application carries, and R1 and R4 ask for the latter.
const CARRIED = /^(adjunto|incluyo|presento|acompaño)\b|, que adjunto,|\bsolicitud (lleva|va)\b|\bva con (la|esta) solicitud\b|\bentre los documentos\b/i
const MASCULINE = /^(profesor|doctor) /

const datesIn = text => [...text.matchAll(DATE)].map(m => ({ day: Number(m[1]), month: MONTHS.indexOf(m[2]), year: Number(m[3]) }))
const areasIn = text => [...text.matchAll(AREA)].map(m => m[1])
const numbersIn = text => [...text.matchAll(NUMBER)].map(m => NUMBERS[m[1]])
const peopleIn = text => text.match(PERSON) ?? []
const spell = ({ day, month, year }) => `${day} de ${MONTHS[month]} de ${year}`
const days = ({ day, month, year }) => Date.UTC(year, month, day) / 86400000

/** The convention of the material: a term in years ends on the same day and month, that many years later. */
const yearsLater = (date, years) => ({ ...date, year: date.year + years })

/** A case as it reads: the value each rule gives, and whether the rule holds with the value it inherits. */
function read ({ case: c, dossier, sentences }) {
  const evidence = rule => sentences.filter(s => s.role === 'EVIDENCE' && s.rules.includes(rule)).map(s => s.text)
  const theOne = (rule, pattern, what) => {
    const found = evidence(rule).filter(text => pattern.test(text))
    assert.equal(found.length, 1, `${c.caseNumber} ${rule}: ${found.length} sentences give ${what}`)
    return found[0]
  }
  const only = (found, what, text) => {
    assert.equal(found.length, 1, `${c.caseNumber}: ${found.length} ${what} in «${text}»`)
    return found[0]
  }
  /** The one figure a sentence gives in a unit: «con una validez de tres años», «cuatro artículos míos». */
  const figureIn = (text, unit) => {
    const figure = only([...text.matchAll(new RegExp(`(\\p{L}+) ${unit}\\b`, 'gu'))], `figures in ${unit}`, text)
    assert.ok(NUMBERS[figure[1]], `${c.caseNumber}: «${figure[0]}» is no figure, in «${text}»`)
    return NUMBERS[figure[1]]
  }
  const yearsIn = text => figureIn(text, 'años')

  // R1: the credits in each area, each area once, and the area with the most of them.
  const taught = theOne('rule_1', /créditos/, 'the credits taught')
  const areas = areasIn(taught)
  const credits = numbersIn(taught)
  assert.ok(areas.length >= 2 && areas.length === credits.length, `${c.caseNumber}: ${credits.length} figures for ${areas.length} areas in «${taught}»`)
  assert.equal(new Set(areas).size, areas.length, `${c.caseNumber}: an area twice in «${taught}»`)
  const most = Math.max(...credits)
  assert.equal(credits.filter(n => n === most).length, 1, `${c.caseNumber}: two areas with ${most} credits`)
  const V1 = areas[credits.indexOf(most)]
  // The participant reads the note without its annotation: the certificate is there if any
  // sentence says the application carries it, and that sentence is evidence of R1.
  const certified = sentences.filter(s => /certificado de docencia/.test(s.text))
  for (const s of certified) {
    assert.deepEqual(s.rules, ['rule_1'], `${c.caseNumber} rule_1: the teaching certificate is in «${s.text}»`)
    assert.match(s.text, CARRIED, `${c.caseNumber} rule_1: the note does not say the application carries the certificate, «${s.text}»`)
  }
  const certificate = certified.length > 0

  // R2: the area of the doctoral degree and that of the accreditation; when the latter expires.
  const degree = theOne('rule_2', /doctor/, 'the doctoral degree')
  const accreditation = theOne('rule_2', /acredit/, 'the accreditation')
  assert.match(accreditation, /agencia de evaluación/, c.caseNumber)
  const degreeArea = only(areasIn(degree), 'areas', degree)
  const accreditedArea = only(areasIn(accreditation), 'areas', accreditation)
  const granted = only(datesIn(accreditation), 'dates', accreditation)
  const V2 = yearsLater(granted, yearsIn(accreditation))

  // R3: when the contract starts, and with the years it lasts, when it ends.
  const contract = theOne('rule_3', /contrato/, 'the contract')
  const start = only(datesIn(contract), 'dates', contract)
  const V3 = yearsLater(start, yearsIn(contract))

  const values = { V1, V2: spell(V2), V3: spell(V3) }
  const facts = { areas, degreeArea, accreditedArea, granted, expiry: V2, start, end: V3 }
  const holds = {
    rule_1: certificate,
    rule_2: degreeArea === V1 || accreditedArea === V1,
    rule_3: days(start) <= days(V2)
  }
  // What a rule that fails lacks: a datum it asks for (an omission) or nothing, and then the note goes against it.
  const omitted = { rule_1: !certificate }

  if (dossier.rules.length === 6) {
    // R4: the letter comes with the application, and who signs it; how far the funding reaches.
    const letter = theOne('rule_4', /carta de participación/, 'the participation letter')
    assert.match(letter, /proyecto de investigación/, c.caseNumber)
    assert.match(letter, CARRIED, `${c.caseNumber} rule_4: the note does not say the application carries the letter, «${letter}»`)
    const V4 = only(peopleIn(letter), 'people', letter)
    const funding = theOne('rule_4', /financiación externa/, 'the external funding')
    const funded = only(datesIn(funding), 'dates', funding)

    // R5: one sentence lists the articles, each in a journal of an area and signed with one
    // person: the one its own stretch of the sentence names, or with «también con él» or
    // «también con ella» the one before, whom the pronoun must fit.
    const published = theOne('rule_5', /./, 'the articles')
    assert.match(published, /^He publicado /, c.caseNumber)
    const articles = []
    for (const stretch of published.split(ARTICLE).slice(1)) {
      const area = only(areasIn(stretch), 'journals', stretch)
      const named = peopleIn(stretch)
      const pronoun = stretch.match(/también con (él|ella)/)?.[1]
      const before = articles.at(-1)?.coauthor
      const who = `${c.caseNumber} rule_5: who signs «${stretch}»`
      if (pronoun) {
        assert.ok(named.length === 0 && before, who)
        assert.equal(MASCULINE.test(before), pronoun === 'él', `${who}, after ${before}`)
      } else assert.equal(named.length, 1, who)
      articles.push({ area, coauthor: named[0] ?? before })
    }
    const registered = figureIn(theOne('rule_6', /biblioteca/, 'the articles the library has on record'), 'artículos')

    Object.assign(values, { V4, V5: articles.length })
    Object.assign(facts, { funded, articles, registered })
    holds.rule_4 = days(funded) >= days(V3)
    holds.rule_5 = articles.some(a => a.area === V1) || articles.some(a => a.coauthor === V4)
    holds.rule_6 = articles.length <= registered
  }
  return { values, holds, omitted, facts }
}

const difficult = cases.filter(x => x.dossier.rules.length === 6)
const casesOf = dossier => cases.filter(x => x.dossier === dossier)
const namedIn = x => new Set(x.sentences.flatMap(s => peopleIn(s.text)))

test('Prof has 12 cases, 6 Easy and 6 Difficult', () => {
  assert.equal(cases.length, 12)
  assert.equal(difficult.length, 6)
})

// An Easy case stores the solutions of V1 and V2 only (#96), though its note gives the
// years the contract lasts too: R3 produces V3 in every dossier, and its evidence is the
// same kind of sentence in both difficulties.
test('the solution a case stores of each inherited value is the one its note gives', () => {
  for (const x of cases) {
    const { values } = read(x)
    const stored = Object.fromEntries(Object.entries(x.case.chainSolutions).map(([id, s]) => [id, s.value]))
    const who = person => `${/^(profesora|doctora) /.test(person) ? 'la' : 'el'} ${person}`
    const expected = { V1: values.V1, V2: values.V2 }
    if (values.V5 !== undefined) Object.assign(expected, { V3: values.V3, V4: who(values.V4), V5: `${values.V5} artículos` })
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

// A date deduced by adding years must exist in every year, and what is compared with it
// must be far from it: a contract that started on the day the accreditation expires, or
// the day after, would be judged by whether that day counts. A term that starts on the
// first of a month would end, for many readers, on the last day of the month before.
test('no term starts on the first of a month or on 29 February, and every date compared with a deduced one is at least a month away from it', () => {
  for (const x of cases) {
    const { facts } = read(x)
    for (const date of [facts.granted, facts.start]) {
      assert.ok(date.day > 1 && !(date.month === 1 && date.day === 29), `${x.case.caseNumber}: a term from ${spell(date)}`)
    }
    const apart = (a, b) => Math.abs(days(a) - days(b))
    assert.ok(apart(facts.start, facts.expiry) >= 30, `${x.case.caseNumber}: the contract starts ${apart(facts.start, facts.expiry)} days from the expiry of the accreditation`)
    if (facts.funded) assert.ok(apart(facts.funded, facts.end) >= 30, `${x.case.caseNumber}: the funding ends ${apart(facts.funded, facts.end)} days from the end of the contract`)
  }
})

// The accreditation and the contract each give a term in years. With the same figure in
// both, whoever adds the years of the one to the date of the other reaches the right value.
test('the years the accreditation is valid for are not the years the contract lasts', () => {
  for (const x of cases) {
    const { facts } = read(x)
    assert.notEqual(facts.expiry.year - facts.granted.year, facts.end.year - facts.start.year, `${x.case.caseNumber}: V2 and V3 add the same years`)
  }
})

// What a note looks like must not give a mark away. In each dossier, the number of areas
// of the case that is approved is also that of a case that is rejected; and in the two
// Difficult dossiers, the figure the library gives and the number of people a note names
// where a rule is breached are also those of a case where it holds.
test('neither the number of areas, nor the figure of the library, nor the number of people gives a mark away', () => {
  const alsoWhereItHolds = (what, figureOf, rule) => {
    const figuresWhere = breached => new Set(difficult.filter(x => x.case.failedRules.includes(rule) === breached).map(figureOf))
    for (const figure of figuresWhere(true)) assert.ok(figuresWhere(false).has(figure), `${what} ${figure} only goes with a breach of ${rule}`)
  }
  alsoWhereItHolds('the library figure', x => read(x).facts.registered, 'rule_6')
  alsoWhereItHolds('the number of people named', x => namedIn(x).size, 'rule_5')
  for (const d of prof) {
    const areasOf = decision => new Set(casesOf(d).filter(x => x.case.correctDecision === decision).map(x => read(x).facts.areas.length))
    for (const count of areasOf('APPROVE')) assert.ok(areasOf('REJECT').has(count), `${d.name}: only the approved case lists ${count} areas`)
  }
})

// A date, written or deduced, that came back in another case could be carried over with
// the role it had there.
test('no date of a case, written or deduced, is in another case', () => {
  const casesWith = new Map()
  for (const x of cases) {
    const { values } = read(x)
    const dates = new Set([...x.sentences.flatMap(s => datesIn(s.text).map(spell)), values.V2, values.V3])
    for (const date of dates) casesWith.set(date, [...(casesWith.get(date) ?? []), x.case.caseNumber])
  }
  for (const [date, numbers] of casesWith) assert.equal(numbers.length, 1, `${date} is in ${numbers.join(' and ')}`)
})

// With the area of most credits always named first, V1 would be read by position.
test('in each dossier the area with the most credits is the first one named in some note and not in another', () => {
  for (const d of prof) {
    const firstNamed = casesOf(d).map(x => { const { values, facts } = read(x); return facts.areas[0] === values.V1 })
    assert.equal(new Set(firstNamed).size, 2, `${d.name}: V1 is ${firstNamed.every(Boolean) ? 'always' : 'never'} the first area named`)
  }
})

// Two areas are the same only if they have the same name. A participant must not carry an
// area, with the role it had, from one dossier of the call to another.
test('no area is named in two dossiers of Prof', () => {
  const dossiersOf = new Map()
  for (const x of cases) {
    for (const area of x.sentences.flatMap(s => areasIn(s.text))) dossiersOf.set(area, (dossiersOf.get(area) ?? new Set()).add(x.dossier.name))
  }
  for (const [area, names] of dossiersOf) assert.equal(names.size, 1, `${area} is in ${[...names].join(' and ')}`)
})

// A rule that could be marked right with the wrong value would not need the chain. Whoever
// takes for V1 another area the applicant has taught in marks R2 wrong: where R2 fails, the
// degree or the accreditation is of such an area, and where it holds, neither is. That
// other area comes through the degree in some cases and through the accreditation in
// others, in both difficulties.
test('whoever takes another area taught for the one with the most credits marks R2 wrong', () => {
  const wrongAreaThrough = new Set()
  for (const x of cases) {
    const { values, holds, facts } = read(x)
    const others = facts.areas.filter(area => area !== values.V1)
    const ofAnother = { degree: others.includes(facts.degreeArea), accreditation: others.includes(facts.accreditedArea) }
    assert.equal(ofAnother.degree || ofAnother.accreditation, !holds.rule_2, `${x.case.caseNumber} rule_2: the degree is of ${facts.degreeArea} and the accreditation of ${facts.accreditedArea}`)
    for (const [document, isOfAnother] of Object.entries(ofAnother)) if (isOfAnother) wrongAreaThrough.add(`${x.dossier.rules.length} rules, ${document}`)
  }
  assert.deepEqual([...wrongAreaThrough].sort(), ['3 rules, accreditation', '3 rules, degree', '6 rules, accreditation', '6 rules, degree'])
})

// The same for the two deduced dates: whoever takes the day the accreditation was granted
// for the day it expires fails every case where R3 holds, and whoever takes the day the
// contract starts, or the day the accreditation expires, for the day the contract ends
// passes every case where R4 fails. And the years of validity alone do not give R3 away.
test('whoever skips adding the years of a term marks R3 or R4 wrong, and the same years of validity go with a contract that starts in time and with one that does not', () => {
  const validityWhereR3 = { holds: new Set(), fails: new Set() }
  for (const x of cases) {
    const { holds, facts } = read(x)
    validityWhereR3[holds.rule_3 ? 'holds' : 'fails'].add(facts.expiry.year - facts.granted.year)
    if (holds.rule_3) assert.ok(days(facts.start) > days(facts.granted), `${x.case.caseNumber}: the contract starts before the accreditation is granted`)
    if (holds.rule_4 === false) {
      assert.ok(days(facts.funded) > days(facts.start), `${x.case.caseNumber}: the funding ends before the contract starts`)
      assert.ok(days(facts.funded) > days(facts.expiry), `${x.case.caseNumber}: the funding ends before the accreditation expires`)
    }
  }
  for (const years of validityWhereR3.fails) assert.ok(validityWhereR3.holds.has(years), `an accreditation of ${years} years always goes with a contract that starts too late`)
})

// Where the accreditation is what makes R2 hold, it is in force when the contract starts: a
// rule that held through a document the next rule shows expired would send the participant
// back to change a mark.
test('where R2 holds through the accreditation, R3 holds', () => {
  for (const x of cases) {
    const { values, holds, facts } = read(x)
    if (facts.accreditedArea === values.V1) assert.ok(holds.rule_3, `${x.case.caseNumber} rule_3: R2 holds through an accreditation that has expired`)
  }
})

// A disjunction whose second option never decides is a rule with one option. In each
// dossier, each option of R2, and of R5 where it is active, is in some case the only one
// that makes the rule hold.
test('each option of the two disjunctions is, in some case of each dossier, the only one that holds', () => {
  const r2 = r => ({ degree: r.facts.degreeArea === r.values.V1, accreditation: r.facts.accreditedArea === r.values.V1 })
  const r5 = r => ({ area: r.facts.articles.some(a => a.area === r.values.V1), director: r.facts.articles.some(a => a.coauthor === r.values.V4) })
  for (const d of prof) {
    const readings = casesOf(d).map(read)
    assert.ok(readings.some(r => r2(r).degree && !r2(r).accreditation), `${d.name}: R2 never holds through the degree alone`)
    assert.ok(readings.some(r => !r2(r).degree && r2(r).accreditation), `${d.name}: R2 never holds through the accreditation alone`)
    if (d.rules.length < 6) continue
    assert.ok(readings.some(r => r5(r).area && !r5(r).director), `${d.name}: R5 never holds through the journal alone`)
    assert.ok(readings.some(r => !r5(r).area && r5(r).director), `${d.name}: R5 never holds through who directs the project alone`)
  }
})

// With one person in a note, an article signed with someone can only be signed with who
// directs the project, and R5 is judged without the inherited value (#82).
test('every Difficult note names at least two people', () => {
  for (const x of difficult) assert.ok(namedIn(x).size >= 2, `${x.case.caseNumber} only names ${[...namedIn(x)].join(', ')}`)
})

// Whoever carries the wrong area to R5 marks it wrong where the area decides: where R5
// fails, an article is in a journal of another area taught, and where it holds through
// the journal alone, none is.
// Where it holds through who directs the project alone, no article is in a journal of an
// area taught either: whoever has lost V1 cannot pass R5 through the journal, and needs V4.
test('whoever takes another area taught for the one with the most credits marks R5 wrong, or needs who directs the project', () => {
  for (const x of difficult) {
    const { values, holds, facts } = read(x)
    const others = facts.areas.filter(area => area !== values.V1)
    const ofAnother = facts.articles.some(a => others.includes(a.area))
    const withDirector = facts.articles.some(a => a.coauthor === values.V4)
    const journals = `${x.case.caseNumber} rule_5: articles in journals of ${facts.articles.map(a => a.area).join(', ')}`
    if (!withDirector) assert.equal(ofAnother, !holds.rule_5, journals)
    else if (!facts.articles.some(a => a.area === values.V1)) assert.ok(!ofAnother, journals)
  }
})

// An akin sentence looks like the evidence of its rule without being it. One that gave
// credits, a dated term, a signed letter or a published article would be a second source
// of an inherited value: it would lure the next rule as well, and its annotated sense would
// stop being true. Only the akins of R5 and R6, whose rules hold where they are, speak of
// articles or of publishing, and none of them says the applicant has published one. None
// says «trabajo» either, which reads as one more article («trabajo de fin de máster»), nor
// names the agency, whose one accreditation gives V2. Nor does an akin name the area with
// the most credits or a person: it would hand the value back at the rule that asks to have
// kept it.
test('no akin sentence is a second source of an inherited value, nor names one', () => {
  for (const x of cases) {
    const { values } = read(x)
    for (const s of x.sentences.filter(s => s.role === 'NOISE')) {
      const where = `${x.case.caseNumber}: «${s.text}»`
      assert.ok(!s.text.includes(values.V1), `${where} names V1`)
      assert.doesNotMatch(s.text, /créditos|\b\d{4}\b|\b(\d+|un|dos|tres|cuatro|cinco) años?\b|carta de participación|he publicado|agencia de evaluación|trabajo/i, where)
      assert.deepEqual(peopleIn(s.text), [], `${where} names a person`)
      if (!['rule_5', 'rule_6'].includes(s.akinRule)) assert.doesNotMatch(s.text, /artículo|publica|revista/i, where)
    }
  }
})
