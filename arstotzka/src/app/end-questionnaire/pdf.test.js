/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const zlib = require('node:zlib')

const { buildFullExperimentPdf, pngSize } = require('./pdf')
const { pdfInput } = require('./pdf-fixture')

/**
 * The images and the lines of text of each page, read from the page content streams that
 * pdfkit writes. Heights are measured from the top of the page, as pdfkit places them:
 * an image spans `top` to `bottom`, and a line of text sits at `y`.
 */
const pagesOf = pdf => {
  const pages = []
  const streams = /stream\r?\n([\s\S]*?)\r?\nendstream/g
  for (let match; (match = streams.exec(pdf.toString('latin1'))); ) {
    let content
    try {
      content = zlib.inflateSync(Buffer.from(match[1], 'latin1')).toString('latin1')
    } catch {
      continue
    }
    const pageHeight = content.match(/^1 0 0 -1 0 ([\d.]+) cm/)
    if (!pageHeight) continue
    const height = Number(pageHeight[1])
    const images = [...content.matchAll(/([\d.]+) 0 0 -([\d.]+) ([\d.]+) ([\d.]+) cm\n\/I\d+ Do/g)]
      .map(([, , h, , y]) => ({ top: Number(y) - Number(h), bottom: Number(y) }))
    const texts = [...content.matchAll(/1 0 0 1 [\d.-]+ ([\d.-]+) Tm\n\/F\d+ [\d.]+ Tf\n\[(.*)\] TJ/g)]
      .map(([, y, parts]) => ({
        y: height - Number(y),
        text: [...parts.matchAll(/<([0-9a-f]*)>/g)].map(([, hex]) => Buffer.from(hex, 'hex').toString('latin1')).join('')
      }))
    pages.push({ images, texts })
  }
  return pages
}

/** The last page holding the line `text`, and that line: section titles also appear in the table of contents. */
const lineOf = (pages, text) => {
  for (const page of [...pages].reverse()) {
    const line = page.texts.find(t => t.text === text)
    if (line) return { page, line }
  }
  assert.fail(`no line "${text}" in the PDF`)
}

/** The values the key-value tables of the report give to `label`: the text on the line of each label. */
const valuesOf = (pages, label) => pages.flatMap(page => page.texts
  .filter(t => t.text === label)
  .map(l => page.texts.find(t => t !== l && Math.abs(t.y - l.y) < 1)?.text))

/** The first image of `page` that starts below `y`. */
const imageBelow = (page, y) => page.images.filter(i => i.top >= y).sort((a, b) => a.top - b.top)[0]

/** Laps of a case taking `ms` milliseconds each, numbered from 1. */
const lapsOfMs = ms => ms.map((sessionTimeMs, i) => ({ lapNumber: i + 1, sessionTimeSecs: Math.round(sessionTimeMs / 1000), sessionTimeMs }))

let pagesPromise
const pages = () => (pagesPromise ??= buildFullExperimentPdf(pdfInput).then(pagesOf))

test('pngSize reads the width and height of a PNG, and rejects anything else', () => {
  const png = Buffer.alloc(24)
  Buffer.from('89504e470d0a1a0a', 'hex').copy(png, 0)
  png.write('IHDR', 12, 'ascii')
  png.writeUInt32BE(600, 16)
  png.writeUInt32BE(400, 20)
  assert.deepEqual(pngSize(png), { width: 600, height: 400 })
  assert.throws(() => pngSize(Buffer.from('not a png at all, really')), /not a PNG/)
})

test('no line of text is drawn over an image, and no image over another', async () => {
  for (const [index, page] of (await pages()).entries()) {
    for (const image of page.images) {
      const covered = page.texts.filter(t => t.y > image.top + 1 && t.y < image.bottom - 1)
      assert.deepEqual(covered.map(t => t.text), [], `text over an image on page ${index + 1}`)
      for (const other of page.images.filter(o => o !== image)) {
        assert.ok(other.bottom <= image.top + 1 || other.top >= image.bottom - 1, `two images overlap on page ${index + 1}`)
      }
    }
  }
})

test('each chart comes whole, right under its title, on the same page', async () => {
  const all = await pages()
  for (const title of ['Correct Rules by Dossier', 'NASA-TLX by Condition']) {
    const { page, line } = lineOf(all, title)
    const chart = imageBelow(page, line.y)
    assert.ok(chart, `"${title}" has no chart under it on its page`)
    assert.ok(chart.top - line.y < 20, `the chart of "${title}" starts ${chart.top - line.y} pt under its title`)
    assert.ok(chart.bottom <= 841.89 - 42, `the chart of "${title}" runs past the bottom margin`)
  }
})

test('in the global summary, the table comes under the card', async () => {
  const all = await pages()
  const { page, line: sectionTitle } = lineOf(all, 'GLOBAL SUMMARY')
  const card = imageBelow(page, sectionTitle.y)
  assert.ok(card, 'the global summary has no card')
  const firstRow = page.texts.find(t => t.text === 'Correct rules')
  assert.ok(firstRow, 'the global summary table is not on the page of the card')
  assert.ok(firstRow.y > card.bottom, `the table starts at ${firstRow.y}, above the card bottom at ${card.bottom}`)
})

// #63: the rating is the mental effort of the case on the 9-point scale of Paas.
test('each case shows its mental-effort rating with the range of the scale, never as a "Likert"', async () => {
  const lines = (await pages()).flatMap(page => page.texts.map(t => t.text))
  const caseLines = lines.filter(line => line.includes('Time spent:'))
  assert.equal(caseLines.length, 36)
  for (const line of caseLines) assert.match(line, /\| Mental effort \(1-9\): 6$/, line)
  assert.deepEqual(lines.filter(line => /likert/i.test(line)), [])
})

// ADR 0005: the time of a case is the sum of its laps in milliseconds, as TimeSpent_Ms of cases.csv.
test('each case gives its time in seconds with one decimal, from the milliseconds of its laps', async () => {
  const lines = (await pages()).flatMap(page => page.texts.map(t => t.text))
  const times = lines.filter(line => line.includes('Time spent:')).map(line => line.match(/Time spent: (\S+)/)[1])
  assert.deepEqual([...new Set(times)].sort(), ['41.5s', '42.5s', '43.5s'])
})

// #72: the mean time of the 2x2 summary is the one of conditions.csv, from the milliseconds.
test('the 2x2 summary gives the mean time of the cases of each cell from their milliseconds', async () => {
  const lines = (await pages()).flatMap(page => page.texts.map(t => t.text))
  // The cases of each cell take 41.48, 42.48 and 43.48 s: a mean of 42.48 s, where whole seconds give 42.0.
  assert.equal(lines.filter(line => line === '42.5s').length, 4)
})

// ADR 0005: each dossier with its two figures, as the participant is shown them.
test('each dossier gives its correct rules and the time on its cases', async () => {
  const all = await pages()
  assert.deepEqual(valuesOf(all, 'Time on the cases'), Array(12).fill('2:07'))
  assert.deepEqual(valuesOf(all, 'Correct rules').slice(0, 12), Array(12).fill('6 of 9'))
})

// ADR 0005: the experiment with its two figures, over the experimental cases.
test('the global summary gives the correct rules and the total time', async () => {
  const { page } = lineOf(await pages(), 'GLOBAL SUMMARY')
  assert.deepEqual([valuesOf([page], 'Correct rules'), valuesOf([page], 'Total time')], [['72 of 108'], ['25:29']])
})

// ADR 0005: the report gives no performance score. The NASA-TLX subscale of that name is
// another thing and stays.
test('no formula, row or chart of the report is a performance score: Performance is only the NASA-TLX subscale', async () => {
  const all = await pages()
  const report = all.slice(0, all.indexOf(lineOf(all, 'HOW TO READ THIS REPORT').page))
  const lines = report.flatMap(page => page.texts.map(t => t.text))
  assert.deepEqual([...new Set(lines.filter(line => /performance/i.test(line)))].sort(), ['Performance', 'Performance weight'])
  // Every row labelled Performance is the NASA-TLX rating, 40 in the fixture: no dossier has one of its own.
  assert.deepEqual([...new Set(valuesOf(report, 'Performance'))], ['40'])
})

// #74: the laps of an interrupted case are laps, as Lap_Number of the CSV files, and one
// interruption is said in the singular. With no event log (data recorded before it), every
// lap after the first is a resumption, and the database flag says the case was interrupted.
test('an interrupted case lists its laps as laps, with its interruptions in the singular or the plural', async () => {
  const [first, ...rest] = pdfInput.dossiers
  const [once, twice, ...others] = first.cases
  const input = {
    ...pdfInput,
    dossiers: [{ ...first, cases: [
      { ...once, lapsCount: 2, laps: lapsOfMs([7000, 8000]), interruptionFlag: true },
      { ...twice, lapsCount: 3, laps: lapsOfMs([5000, 6000, 4500]), interruptionFlag: true },
      ...others
    ] }, ...rest]
  }
  const lines = pagesOf(await buildFullExperimentPdf(input)).flatMap(page => page.texts.map(t => t.text))
  const interruptions = lines.filter(line => line.includes('Time spent:')).map(line => line.match(/\((\d+ \w+)\)$/)?.[1]).filter(Boolean)
  assert.deepEqual(interruptions, ['1 interruption', '2 interruptions'])
  assert.deepEqual(lines.filter(line => /^\s*Lap \d+:/.test(line)).map(line => line.trim()),
    ['Lap 1: 7.0s', 'Lap 2: 8.0s', 'Lap 1: 5.0s', 'Lap 2: 6.0s', 'Lap 3: 4.5s'])
  assert.deepEqual(lines.filter(line => /^\s*Session \d+:/.test(line)), [])
})

// #110: a reload or a logout opens a new lap too, but only a change of dossier interrupts
// the case, as Suspensions of full_experiment.csv. Every lap is still listed.
test('a case counts as interruptions only its suspensions, not a reload or a logout', async () => {
  let clock = 0
  const ev = (type, caseNumber, lapNumber, detail = null) =>
    ({ type, occurredAt: new Date(Date.UTC(2026, 0, 1, 12, 0, clock++)).toISOString(), caseNumber, lapNumber, detail })
  const [first, second, ...rest] = pdfInput.dossiers
  const [reloaded, loggedOut, ...firstOthers] = first.cases
  const [once, twice, ...secondOthers] = second.cases
  const input = {
    ...pdfInput,
    dossiers: [
      { ...first, cases: [
        { ...reloaded, lapsCount: 2, laps: lapsOfMs([7200, 10600]) },
        { ...loggedOut, lapsCount: 2, laps: lapsOfMs([3000, 4000]) },
        ...firstOthers
      ] },
      { ...second, cases: [
        { ...once, lapsCount: 2, laps: lapsOfMs([7000, 8000]) },
        { ...twice, lapsCount: 4, laps: lapsOfMs([5000, 6000, 2000, 4500]) },
        ...secondOthers
      ] },
      ...rest
    ],
    events: [
      ev('PAGE_RELOADED', reloaded.caseNumber, 1),
      ev('VERDICT', reloaded.caseNumber, 2),
      ev('DOSSIER_SUSPENDED', loggedOut.caseNumber, 1, 'LOGOUT'),
      ev('VERDICT', loggedOut.caseNumber, 2),
      ev('DOSSIER_SUSPENDED', once.caseNumber, 1),
      ev('VERDICT', once.caseNumber, 2),
      ev('DOSSIER_SUSPENDED', twice.caseNumber, 1),
      ev('PAGE_RELOADED', twice.caseNumber, 2),
      ev('DOSSIER_SUSPENDED', twice.caseNumber, 3),
      ev('VERDICT', twice.caseNumber, 4)
    ]
  }
  const lines = pagesOf(await buildFullExperimentPdf(input)).flatMap(page => page.texts.map(t => t.text))
  const timeLines = lines.filter(line => line.includes('Time spent:'))
  assert.deepEqual(timeLines.filter(line => /interruption/.test(line)).map(line => line.match(/\((\d+ \w+)\)$/)?.[1]),
    ['1 interruption', '2 interruptions'])
  assert.deepEqual(lines.filter(line => /^\s*Lap \d+:/.test(line)).map(line => line.trim()), [
    'Lap 1: 7.2s', 'Lap 2: 10.6s',
    'Lap 1: 3.0s', 'Lap 2: 4.0s',
    'Lap 1: 7.0s', 'Lap 2: 8.0s',
    'Lap 1: 5.0s', 'Lap 2: 6.0s', 'Lap 3: 2.0s', 'Lap 4: 4.5s'
  ])
})

// #73: the NASA-TLX title of a dossier goes to the next page with its table rather than stay
// alone at the foot of a page. Each rule detail of a case is one more line before the title,
// so adding them one by one brings the title down to the foot of the page, and over to the next.
test('the NASA-TLX title of a dossier never stays alone at the foot of a page', async () => {
  const [first, ...rest] = pdfInput.dossiers
  const [firstCase, secondCase, lastCase] = first.cases
  for (const nasaTlx of [first.nasaTlx, null]) {
    let movedToNextPage = false
    for (let ruleCount = 0; ruleCount <= 30; ruleCount++) {
      const ruleResults = Array.from({ length: ruleCount }, (_, i) => ({ ruleId: `R${i + 1}`, userMark: 'PASS', correctMark: 'PASS', isCorrect: true }))
      const input = { ...pdfInput, dossiers: [{ ...first, nasaTlx, cases: [firstCase, secondCase, { ...lastCase, ruleResults }] }, ...rest] }
      const all = pagesOf(await buildFullExperimentPdf(input))
      // The dossier pages: the 2x2 summary before them has a NASA-TLX column of its own.
      const dossierPages = all.slice(all.indexOf(lineOf(all, 'EXPERIMENT DOSSIERS').page), all.indexOf(lineOf(all, 'CHARTS').page))
      for (const page of dossierPages.filter(p => p.texts.some(t => t.text === 'NASA-TLX'))) {
        const title = page.texts.find(t => t.text === 'NASA-TLX')
        const next = page.texts.filter(t => t.y > title.y && !t.text.startsWith('Page ')).sort((a, b) => a.y - b.y)[0]
        assert.ok(next, `with ${ruleCount} rule details${nasaTlx ? '' : ' and no NASA-TLX'}, the NASA-TLX title is alone at the foot of its page`)
        assert.match(next.text, /^(Mental demand|Not submitted)/)
        // At the top margin, 42 pt, and the first line of the page.
        if (title.y < 52) movedToNextPage = true
      }
    }
    assert.ok(movedToNextPage, `no number of rule details${nasaTlx ? '' : ' with no NASA-TLX'} takes the title to the foot of a page`)
  }
})

// #71: the summary of a dossier says whether its 180 s clock reached zero, as Timed_Out of
// dossiers.csv: those dossiers are not comparable.
test('the summary of each dossier says whether its time ran out', async () => {
  const input = { ...pdfInput, dossiers: pdfInput.dossiers.map((d, i) => i === 2 ? { ...d, remainingTime: 0, timedOut: true } : d) }
  const timedOut = valuesOf(pagesOf(await buildFullExperimentPdf(input)), 'Timed out')
  assert.deepEqual(timedOut, ['No', 'No', 'Yes', ...Array(9).fill('No')])
})
