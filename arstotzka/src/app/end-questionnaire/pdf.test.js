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

/** The first image of `page` that starts below `y`. */
const imageBelow = (page, y) => page.images.filter(i => i.top >= y).sort((a, b) => a.top - b.top)[0]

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
  for (const title of ['Dossier Accuracy Overview', 'Dossier Performance Overview', 'NASA-TLX by Dossier']) {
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
  const firstRow = page.texts.find(t => t.text === 'Global accuracy')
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
