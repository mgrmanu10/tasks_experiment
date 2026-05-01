const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')

const casesDir = path.join(__dirname, '..', 'public', 'attachments', 'cases')

test('after running generator, 12 dean PDFs exist (Topic 2)', { skip: !fs.existsSync(casesDir) }, () => {
  const files = fs.readdirSync(casesDir).filter((f) => f.endsWith('_dean.pdf'))
  assert.equal(files.length, 12, `expected 12 dean PDFs, found ${files.length}`)
  for (const f of files) {
    const stats = fs.statSync(path.join(casesDir, f))
    assert.ok(stats.size > 0, `${f} is empty`)
  }
})

test('after running generator, 12 cva PDFs exist (Topic 3)', { skip: !fs.existsSync(casesDir) }, () => {
  const files = fs.readdirSync(casesDir).filter((f) => f.endsWith('_cva.pdf'))
  assert.equal(files.length, 12, `expected 12 cva PDFs, found ${files.length}`)
  for (const f of files) {
    const stats = fs.statSync(path.join(casesDir, f))
    assert.ok(stats.size > 0, `${f} is empty`)
  }
})

test('after running generator, 12 spinoff PDFs exist (Topic 3)', { skip: !fs.existsSync(casesDir) }, () => {
  const files = fs.readdirSync(casesDir).filter((f) => f.endsWith('_spinoff.pdf'))
  assert.equal(files.length, 12, `expected 12 spinoff PDFs, found ${files.length}`)
  for (const f of files) {
    const stats = fs.statSync(path.join(casesDir, f))
    assert.ok(stats.size > 0, `${f} is empty`)
  }
})

test('total of 36 PDFs in cases folder', { skip: !fs.existsSync(casesDir) }, () => {
  const files = fs.readdirSync(casesDir).filter((f) => f.endsWith('.pdf'))
  assert.equal(files.length, 36)
})
