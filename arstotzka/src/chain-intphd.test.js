/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The chain of IntPhD (#95), read from each note the way a participant reads it: every
 * inherited value deduced from the sentence that gives it, and every rule judged with the
 * value it inherits. What comes out must be the solutions and the breaches the material
 * stores, so that the correct marks follow from the notes and not from the annotation.
 *
 *   R1  the stay has its two dates, and the approval of the academic committee
 *       -> V1, complete months of the stay
 *   R2  the leave permit signed by the thesis director, or the leave of the doctoral
 *       school, covers V1  -> V2, who directs the thesis: who signs the permit
 *   R3  V2 is not who signs the acceptance letter  -> V3, who directs the host group
 *   R4  V3 has authorised the use of a piece of equipment, and its safety course is passed
 *       -> V4, complete months of access to the equipment
 *   R5  as many monthly payments are asked for as V1, or as V4  -> V5, payments asked for
 *   R6  V5 is not more than the home university endorses
 */
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const dossiers = require(path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))
const cases = dossiers
  .filter(d => d.name.startsWith('1_'))
  .flatMap(d => d.cases.map(c => ({ dossier: d, case: c, sentences: c.visibleData[0].sentences_es })))

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const NUMBERS = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 }
const MONTH_NAME = new RegExp(`\\b(${MONTHS.join('|')})\\b`, 'g')
const DATE = new RegExp(`\\b(\\d{1,2}) de (${MONTHS.join('|')})(?: de (\\d{4}))?`, 'g')
const PERSON = /\b(?:profesora?|doctora?) \p{Lu}\p{L}+/gu

/** The dates a sentence gives. One without a year takes the year of the next: «del 12 de febrero al 20 de mayo de 2028». */
function datesIn (text) {
  const dates = [...text.matchAll(DATE)].map(m => ({ day: Number(m[1]), month: MONTHS.indexOf(m[2]), year: m[3] && Number(m[3]) }))
  for (let i = dates.length - 2; i >= 0; i--) dates[i].year ??= dates[i + 1].year
  return dates
}

/** The convention of the tutorial: a complete month goes from a day to the same day of the next month. */
const completeMonths = ([from, to]) => (to.year - from.year) * 12 + to.month - from.month - (to.day < from.day ? 1 : 0)

/** The figure a sentence gives in a unit: «de tres meses», «avala el pago de dos mensualidades». */
function figureIn (text, unit) {
  const figure = NUMBERS[text.match(new RegExp(`(\\p{L}+) ${unit}\\b`, 'u'))?.[1]]
  assert.ok(figure, `no figure in ${unit} to read in «${text}»`)
  return figure
}
const monthsIn = text => figureIn(text, 'mes(?:es)?')

/** The people a sentence names: «la profesora Okafor», «del doctor Bauer». */
const peopleIn = text => text.match(PERSON) ?? []

/** A case as it reads: the value each rule gives, and whether the rule holds with the value it inherits. */
function read ({ case: c, dossier, sentences }) {
  const evidence = rule => sentences.filter(s => s.role === 'EVIDENCE' && s.rules.includes(rule)).map(s => s.text)
  const theOne = (rule, pattern, what) => {
    const found = evidence(rule).filter(text => pattern.test(text))
    assert.equal(found.length, 1, `${c.caseNumber} ${rule}: ${found.length} sentences give ${what}`)
    return found[0]
  }
  const some = (rule, pattern) => evidence(rule).some(text => pattern.test(text))
  const signer = (text, what) => {
    const people = peopleIn(text)
    assert.equal(people.length, 1, `${c.caseNumber}: ${people.length} people in ${what}, «${text}»`)
    return people[0]
  }
  const period = (text, what) => {
    const dates = datesIn(text)
    assert.equal(dates.length, 2, `${c.caseNumber}: ${dates.length} dates in ${what}, «${text}»`)
    return dates
  }

  const stay = period(theOne('rule_1', /\d{4}/, 'the dates of the stay'), 'the stay')
  const V1 = completeMonths(stay)

  const permit = theOne('rule_2', /permiso de ausencia/, 'the leave permit')
  const leave = theOne('rule_2', /licencia/, 'the leave of the doctoral school')
  assert.match(leave, /escuela de doctorado/, c.caseNumber)
  const V2 = signer(permit, 'the leave permit')
  const V3 = signer(theOne('rule_3', /carta de aceptación/, 'the acceptance letter'), 'the acceptance letter')

  const values = { V1, V2, V3 }
  const periods = { stay }
  const leaves = { permit: monthsIn(permit), leave: monthsIn(leave) }
  const holds = {
    rule_1: some('rule_1', /visto bueno .*comisión académica|comisión académica .*visto bueno/),
    rule_2: leaves.permit >= V1 || leaves.leave >= V1,
    rule_3: V2 !== V3
  }
  // What a rule that fails lacks: a datum it asks for (an omission) or nothing, and then the note goes against it.
  const omitted = { rule_1: !holds.rule_1 }

  if (dossier.rules.length === 6) {
    const authorisation = theOne('rule_4', /autoriza/, 'the authorisation')
    periods.access = period(authorisation, 'the authorisation')
    values.V4 = completeMonths(periods.access)
    values.V5 = (theOne('rule_5', /mensualidades/, 'the monthly payments').match(MONTH_NAME) ?? []).length
    const byTheGroupDirector = signer(authorisation, 'the authorisation') === V3
    const course = some('rule_4', /curso de seguridad/)
    holds.rule_4 = byTheGroupDirector && course
    holds.rule_5 = values.V5 === V1 || values.V5 === values.V4
    holds.rule_6 = values.V5 <= figureIn(theOne('rule_6', /aval/, 'what the home university endorses'), 'mensualidades')
    omitted.rule_4 = byTheGroupDirector && !course
  }
  return { values, holds, omitted, periods, leaves }
}

test('IntPhD has 12 cases, 6 Easy and 6 Difficult', () => {
  assert.equal(cases.length, 12)
  assert.equal(cases.filter(x => x.dossier.rules.length === 3).length, 6)
})

test('the solution a case stores of each inherited value is the one its note gives', () => {
  for (const x of cases) {
    const { values } = read(x)
    const stored = Object.fromEntries(Object.entries(x.case.chainSolutions).map(([id, s]) => [id, s.value]))
    const months = n => `${n} ${n === 1 ? 'mes completo' : 'meses completos'}`
    const who = person => `${/^(profesora|doctora) /.test(person) ? 'la' : 'el'} ${person}`
    const expected = { V1: months(values.V1), V2: who(values.V2) }
    if (values.V5 !== undefined) Object.assign(expected, { V3: who(values.V3), V4: months(values.V4), V5: `${values.V5} mensualidades` })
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

// A complete month goes from a day to the same day of the next month. A period that ended
// on that day, or on the eve, would count one month more or less depending on whether its
// last day counts, and the value would have two answers.
test('no stay and no access to the equipment ends within three days of the day of the month it started on', () => {
  for (const x of cases) {
    for (const [what, [from, to]] of Object.entries(read(x).periods)) {
      assert.ok(from.day <= 28, `${x.case.caseNumber}: the ${what} starts on a day not every month has`)
      // Days between the last day and the nearest day with the number of the first one, in its month or the next.
      const daysOfLastMonth = new Date(to.year, to.month + 1, 0).getDate()
      const apart = Math.abs(to.day - from.day)
      assert.ok(Math.min(apart, daysOfLastMonth - apart) > 3, `${x.case.caseNumber}: the ${what} goes from day ${from.day} to day ${to.day}`)
    }
  }
})

// «Cubre» is «lasts at least as long as», of the permit or of the leave. Where neither
// does, the two together do not either: whoever adds them up reaches the same mark.
test('where R2 fails, the permit and the leave do not cover the stay even added together', () => {
  for (const x of cases) {
    const { values, holds, leaves } = read(x)
    if (!holds.rule_2) assert.ok(leaves.permit + leaves.leave < values.V1, `${x.case.caseNumber}: ${leaves.permit} + ${leaves.leave} months for a stay of ${values.V1}`)
  }
})

// A disjunction whose second option never decides is a rule with one option. Across the
// cases, each option of R2 and of R5 is the only one that makes the rule hold at least once.
test('each option of the two disjunctions is, in some case, the only one that holds', () => {
  const readings = cases.map(read)
  const covers = r => ({ permit: r.leaves.permit >= r.values.V1, leave: r.leaves.leave >= r.values.V1 })
  assert.ok(readings.some(r => covers(r).permit && !covers(r).leave), 'R2 never holds through the permit alone')
  assert.ok(readings.some(r => !covers(r).permit && covers(r).leave), 'R2 never holds through the leave alone')
  const difficult = readings.filter(r => r.values.V5 !== undefined)
  // The access to the equipment falls within the stay, so the two options of R5 never coincide.
  for (const { values } of difficult) assert.ok(values.V4 < values.V1, 'an access to the equipment as long as the stay')
  assert.ok(difficult.some(r => r.values.V5 === r.values.V1), 'R5 never holds through the months of the stay')
  assert.ok(difficult.some(r => r.values.V5 === r.values.V4), 'R5 never holds through the months of access')
})

// With one person in a note, whoever signs the acceptance letter can only be who directs
// the thesis, and R3 (and R4 after it) is judged without the inherited value (#82). Where
// one person signs both documents, an akin sentence names someone else.
test('every note names at least two people', () => {
  for (const x of cases) {
    const people = new Set(x.sentences.flatMap(s => peopleIn(s.text)))
    assert.ok(people.size >= 2, `${x.case.caseNumber} only names ${[...people].join(', ')}`)
  }
})
