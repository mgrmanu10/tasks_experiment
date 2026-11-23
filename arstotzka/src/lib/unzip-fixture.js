/* eslint-disable @typescript-eslint/no-require-imports */
const zlib = require('node:zlib')

/**
 * The files inside a ZIP, by name, as buffers, for the tests that open a ZIP or an
 * .xlsx. Walks the central directory (APPNOTE.TXT 4.3.12 and 4.3.16): the end record
 * gives the entry count (+10) and the directory offset (+16); each entry, its method
 * (+10), compressed size (+20), name, extra and comment lengths (+28, +30, +32), local
 * header offset (+42) and name (+46).
 */
function unzip (zip) {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  const files = {}
  for (let i = 0, at = zip.readUInt32LE(end + 16); i < zip.readUInt16LE(end + 10); i++) {
    const nameLength = zip.readUInt16LE(at + 28)
    const name = zip.toString('utf8', at + 46, at + 46 + nameLength)
    const local = zip.readUInt32LE(at + 42)
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
    const data = zip.subarray(start, start + zip.readUInt32LE(at + 20))
    files[name] = zip.readUInt16LE(at + 10) === 8 ? zlib.inflateRawSync(data) : data
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32)
  }
  return files
}

module.exports = { unzip }
