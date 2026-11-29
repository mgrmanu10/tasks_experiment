/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The Spanish tutorial prepares the participant for chained rules (#98): step 3, the one
 * that explains the rules, says that they are marked in order, that each one needs a
 * datum obtained when judging the one before, gives an example of each type of inherited
 * value and explains the conventions the three calls use (#95, #96, #97). The closed-world
 * convention stays in the tutorial, and separates a datum that can be deduced from one
 * that is missing; the screen no longer recalls it (#103).
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const { TRANSLATIONS } = require('./lib/i18n')
const { tutorialStepBlocks } = require('./lib/tutorial-step')

const es = TRANSLATIONS.es
const step3 = es.tutorialStep3
const items = tutorialStepBlocks(step3).flatMap(b => (b.kind === 'list' ? b.items : []))

const dossiers = require(path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))
const experimental = dossiers.filter(d => /^[123]_[ED]_(NI|I)_/.test(d.name))
// Everything a case of the experiment says or stores: its rules, its note and its solutions.
const caseTexts = experimental.flatMap(d => [
  ...d.rules.map(r => r.text_es),
  ...d.cases.flatMap(c => [
    ...c.visibleData.flatMap(v => (v.sentences_es || []).map(s => s.text)),
    JSON.stringify(c.chainSolutions || {})
  ])
])
const inSomeCase = fragment => {
  const word = new RegExp(`(^|[^\\p{L}\\p{N}])${fragment}(?![\\p{L}\\p{N}])`, 'iu')
  return caseTexts.some(text => word.test(text))
}

test('step 3 says that all rules are in view, that they are marked in order and that a mark can be revised', () => {
  assert.match(step3, /todas las reglas están a la vista/i)
  assert.match(step3, /se marcan en orden/)
  assert.match(step3, /la siguiente se desbloquea cuando marcas la anterior/)
  assert.match(step3, /una marca ya puesta se puede revisar/i)
  assert.doesNotMatch(step3, /orden distinto/, 'the panel is no longer shuffled (ADR 0006)')
})

test('step 3 says that each rule needs an inherited value from the rule before, which the text does not write', () => {
  // Only the three calls: the warmup has no chain (ADR 0006).
  assert.match(step3, /En IntPhD, Prof y SpinOff, las reglas forman una cadena\./)
  assert.match(step3, /cada regla necesita un dato que obtienes al juzgar la anterior, tanto si esa regla pasa como si falla/)
  assert.match(step3, /ese dato no está escrito en el texto: tienes que deducirlo/i)
})

const VALUE_TYPES = ['Una cantidad', 'Una categoría', 'Una identidad', 'Una fecha o un periodo']

test('step 3 gives an example of each of the four types of inherited value', () => {
  for (const type of VALUE_TYPES) {
    const examples = items.filter(item => item.startsWith(`${type}:`))
    assert.equal(examples.length, 1, `one example of «${type}»`)
    assert.match(examples[0], /^[^:]+: si /i, `the example of «${type}» is a worked case`)
  }
})

// The conventions each call delivered for the tutorial, in the words of its commit. The
// example of a complete month is not the one of #95: its dates were those of a case.
const CONVENTIONS = {
  'En todas las convocatorias': [
    /^En una regla con «o» basta con que se cumpla una de las dos partes\.$/,
    /^Dos nombres distintos son siempre dos personas o dos entidades distintas\.$/
  ],
  'En IntPhD': [
    /^Mes completo: va de un día al mismo día del mes siguiente\. Del (\d+) de \p{L}+ al \d+ de \p{L}+ hay \d+ meses completos \(el \p{L}+ se cumpliría el \1 de \p{L}+\)\. Se cuenta igual si el periodo cruza el año\.$/u,
    /^«Cubre» quiere decir «dura al menos tanto como», y lo cumple el permiso o la licencia por separado: sus meses no se suman\.$/
  ],
  'En Prof': [
    /^Un plazo en años se cuenta de fecha a fecha: /,
    /^«No después» y «al menos hasta» incluyen el propio día\.$/,
    /^Dos áreas solo coinciden si tienen el mismo nombre; ninguna área incluye a otra\.$/,
    /^La acreditación es el visto bueno de la agencia de evaluación para dar clase en un área, y tiene un plazo de validez\. El solicitante tiene una sola, y la regla que compara el inicio del contrato con el día en que caduca la acreditación se juzga con ella, sea del área que sea\.$/,
    /^La carta de participación la firma siempre quien dirige el proyecto: quien la firma es quien lo dirige, aunque el texto no lo diga\.$/,
    /^Los artículos que declara el solicitante son solo los que el texto enumera como publicados, y cada uno cuenta una vez\. Los que la biblioteca tiene registrados no cuentan como declarados\.$/
  ],
  'En SpinOff': [
    /^Las personas promotoras son quienes fundan la nueva empresa, y el texto las nombra a todas\. Cada participación es una parte igual de la propiedad\.$/,
    /^Quien presenta la solicitud de patente es el titular de la tecnología, aunque el texto no lo diga\.$/,
    /^Quien firma el informe de pruebas es quien dirige las pruebas del producto, aunque el texto no lo diga\.$/,
    /^Una lista que el texto da está completa: inventores, autores y socios externos son solo los que el texto nombra como tales\. Ni el competidor, ni la incubadora, ni quien presenta la solicitud son socios externos si no están en la lista\.$/,
    /^«Al menos tantas… como» y «no más… que» incluyen la igualdad\.$/,
    /^Las contrataciones del plan son las personas que el texto enumera en él, sumadas\. La incubadora es el espacio de la universidad que acoge a las empresas nuevas\.$/
  ]
}

test('step 3 explains each convention of the three calls, under the name the participant sees', () => {
  const blocks = tutorialStepBlocks(step3)
  for (const [heading, conventions] of Object.entries(CONVENTIONS)) {
    const at = blocks.findIndex(b => b.kind === 'paragraph' && b.text === `${heading}:`)
    assert.ok(at >= 0, `a paragraph «${heading}:»`)
    const list = blocks[at + 1]
    assert.equal(list?.kind, 'list', `«${heading}» introduces a list`)
    assert.equal(list.items.length, conventions.length, `the conventions of «${heading}»`)
    conventions.forEach((convention, i) => assert.match(list.items[i], convention, heading))
  }
})

test('the worked example of a complete month counts right', () => {
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  const ORDINALS = { segundo: 2, tercero: 3, cuarto: 4, quinto: 5, sexto: 6, séptimo: 7 }
  const [, fromDay, fromMonth, toDay, toMonth, months, ordinal, nextMonth] = step3.match(
    /Del (\d+) de (\p{L}+) al (\d+) de (\p{L}+) hay (\d+) meses completos \(el (\p{L}+) se cumpliría el \d+ de (\p{L}+)\)/u
  )
  const from = MONTHS.indexOf(fromMonth)
  const to = MONTHS.indexOf(toMonth)
  const complete = (to - from + 12) % 12 - (Number(toDay) < Number(fromDay) ? 1 : 0)
  assert.equal(Number(months), complete)
  assert.equal(ORDINALS[ordinal], complete + 1)
  assert.equal(MONTHS.indexOf(nextMonth), (from + complete + 1) % 12)
  assert.ok(Math.abs(Number(toDay) - Number(fromDay)) >= 4, 'the count does not hang on whether the last day counts')
})

test('the worked example of a term in years counts right', () => {
  const sentence = items.find(item => item.startsWith('Un plazo en años'))
  const WORDS = { un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5 }
  const terms = [...sentence.matchAll(/el (\d+ de \p{L}+) de (\d{4}) con una validez de (\p{L}+) años? caduca el (\d+ de \p{L}+) de (\d{4})|de (\p{L}+) años? que empieza el (\d+ de \p{L}+) de (\d{4}) termina el (\d+ de \p{L}+) de (\d{4})/gu)]
  assert.equal(terms.length, 2)
  for (const m of terms) {
    const [day, year, years, endDay, endYear] = m[1] ? [m[1], m[2], m[3], m[4], m[5]] : [m[7], m[8], m[6], m[9], m[10]]
    assert.equal(endDay, day)
    assert.equal(Number(endYear) - Number(year), WORDS[years])
  }
})

test('no example of the tutorial is taken from a case of the experiment', () => {
  const dates = [...step3.matchAll(/\d+ de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/g)].map(m => m[0])
  assert.ok(dates.length >= 7, 'the examples of a complete month, a term in years and a date')
  for (const date of dates) assert.ok(!inSomeCase(date), `«${date}» is a date of a case`)

  // Names and areas: capitalised words that do not start a sentence, an item or a quote.
  const SHOWN_ANYWAY = new Set(['IntPhD', 'Prof', 'SpinOff', 'FALLA'])
  const names = [...step3.matchAll(/(?<=[\p{Ll},] )(\p{Lu}\p{L}+)/gu)].map(m => m[1]).filter(w => !SHOWN_ANYWAY.has(w))
  assert.ok(names.length >= 5, `the examples name people, places and areas: ${names}`)
  for (const name of names) assert.ok(!inSomeCase(name), `«${name}» is in a case`)

  const solutions = experimental.flatMap(d => d.cases.flatMap(c => Object.values(c.chainSolutions || {}).map(s => String(s.value))))
  for (const type of VALUE_TYPES) {
    const example = items.find(item => item.startsWith(`${type}:`))
    for (const value of solutions) assert.ok(!example.includes(value), `the example of «${type}» gives the value «${value}» of a case`)
  }
})

// A datum the text does not write is not missing when it can be deduced: from a rule before
// (an inherited value), from the rule's own words (IntPhD R3: «quien dirige el grupo de
// destino, que es quien firma la carta») or from a convention of the tutorial.
const CLOSED_WORLD = /[Uu]na regla FALLA tanto si el texto la contradice como si el texto no aporta el dato que la regla exige\./
const DEDUCIBLE = /Un dato que no está escrito, pero que se deduce del texto al juzgar una regla anterior, por lo que dice la propia regla o por (una de las convenciones de abajo|una convención del tutorial), no falta\./
const MISSING = /Falta el dato que ni está escrito ni se puede deducir así, y entonces la regla falla\./

test('step 3 keeps the closed-world convention and separates a datum that can be deduced from one that is missing', () => {
  for (const sentence of [CLOSED_WORLD, DEDUCIBLE, MISSING]) assert.match(step3, sentence)
})

// The screen no longer shows the instruction (#103); the tutorial step on time carries it,
// as ADR 0005 and the method of the paper cite it.
test('step 7, the one on time, asks to work as fast as possible without making mistakes', () => {
  assert.match(es.tutorialStep7, /lo más rápido posible sin cometer errores/)
})
