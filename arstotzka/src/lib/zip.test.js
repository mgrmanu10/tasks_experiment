/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { createZip } = require('./zip')

/**
 * A DOS time and date as APPNOTE.TXT 4.4.6 stores them, two little-endian 16-bit
 * words, time first: seconds/2 in bits 0-4, minute in 5-10, hour in 11-15; then day
 * in bits 0-4, month in 5-8, year - 1980 in 9-15.
 */
const dosStamp = (zip, at) => {
  const time = zip.readUInt16LE(at)
  const date = zip.readUInt16LE(at + 2)
  return {
    year: (date >> 9) + 1980, month: (date >> 5) & 0x0f, day: date & 0x1f,
    hour: time >> 11, minute: (time >> 5) & 0x3f, second: (time & 0x1f) * 2
  }
}

/** Each entry's stamp in the central directory (+12) and in its local header (+10). */
const stamps = zip => {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  const found = []
  for (let i = 0, at = zip.readUInt32LE(end + 16); i < zip.readUInt16LE(end + 10); i++) {
    const nameLength = zip.readUInt16LE(at + 28)
    found.push({
      name: zip.toString('utf8', at + 46, at + 46 + nameLength),
      central: dosStamp(zip, at + 12),
      local: dosStamp(zip, zip.readUInt32LE(at + 42) + 10)
    })
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32)
  }
  return found
}

test('every file in the ZIP carries the date and time the ZIP was made', async () => {
  const zip = await createZip(
    [{ name: 'a.csv', content: 'a' }, { name: 'b.pdf', content: Buffer.from('%PDF') }],
    new Date(Date.UTC(2026, 10, 29, 19, 47, 37))
  )
  const madeAt = { year: 2026, month: 11, day: 29, hour: 19, minute: 47, second: 36 }
  assert.deepEqual(stamps(zip), [
    { name: 'a.csv', central: madeAt, local: madeAt },
    { name: 'b.pdf', central: madeAt, local: madeAt }
  ])
})
