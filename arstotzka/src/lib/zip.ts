import { deflateRaw } from 'zlib'
import { promisify } from 'util'

const deflate = promisify(deflateRaw)

// CRC32 lookup table
const CRC_TABLE: number[] = new Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
  }
  CRC_TABLE[n] = c >>> 0
}

function crc32(data: Buffer): number {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8)
  }
  return ((crc ^ 0xFFFFFFFF) >>> 0)
}

function dosDateTime(date = new Date()): number {
  const dt = date.getUTCDate()
  const mo = date.getUTCMonth() + 1
  const yr = date.getUTCFullYear()
  const h = date.getUTCHours()
  const mi = date.getUTCMinutes()
  const s = Math.floor(date.getUTCSeconds() / 2)
  return ((dt & 0x1F) | ((mo & 0x0F) << 5) | (((yr - 1980) & 0x7F) << 9) | ((h & 0x1F) << 16) | ((mi & 0x3F) << 21) | ((s & 0x1F) << 27)) >>> 0
}

export async function createZip(
  files: Array<{ name: string; content: string | Buffer }>
): Promise<Buffer> {
  const dosTime = dosDateTime()

  const entries: Array<{
    nameBuf: Buffer
    raw: Buffer
    compressed: Buffer
    offset: number
  }> = []

  let cdOffset = 0

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf-8')
    const raw = Buffer.isBuffer(file.content) ? file.content : Buffer.from(file.content, 'utf-8')
    const compressed = await deflate(raw)

    const offset = cdOffset

    // Local file header
    const localHeader = Buffer.alloc(30 + nameBuf.length)
    let pos = 0
    localHeader.writeUInt32LE(0x04034b50, pos); pos += 4  // signature
    localHeader.writeUInt16LE(20, pos); pos += 2            // version needed
    localHeader.writeUInt16LE(0, pos); pos += 2             // flags
    localHeader.writeUInt16LE(8, pos); pos += 2             // compression: deflate
    localHeader.writeUInt32LE(dosTime, pos); pos += 4       // mod time + mod date
    localHeader.writeUInt32LE(crc32(raw), pos); pos += 4    // crc32
    localHeader.writeUInt32LE(compressed.length, pos); pos += 4
    localHeader.writeUInt32LE(raw.length, pos); pos += 4
    localHeader.writeUInt16LE(nameBuf.length, pos); pos += 2
    localHeader.writeUInt16LE(0, pos); pos += 2             // extra field length

    nameBuf.copy(localHeader, pos)

    const entrySize = localHeader.length + compressed.length
    cdOffset += entrySize

    entries.push({ nameBuf, raw, compressed, offset })
  }

  // Central directory
  const cdParts: Buffer[] = []
  let cdSize = 0

  for (const entry of entries) {
    const cdEntry = Buffer.alloc(46 + entry.nameBuf.length)
    let p = 0
    cdEntry.writeUInt32LE(0x02014b50, p); p += 4  // signature
    cdEntry.writeUInt16LE(20, p); p += 2           // version made by
    cdEntry.writeUInt16LE(20, p); p += 2           // version needed
    cdEntry.writeUInt16LE(0, p); p += 2            // flags
    cdEntry.writeUInt16LE(8, p); p += 2            // compression: deflate
    cdEntry.writeUInt32LE(dosTime, p); p += 4      // mod time + date
    cdEntry.writeUInt32LE(crc32(entry.raw), p); p += 4
    cdEntry.writeUInt32LE(entry.compressed.length, p); p += 4
    cdEntry.writeUInt32LE(entry.raw.length, p); p += 4
    cdEntry.writeUInt16LE(entry.nameBuf.length, p); p += 2
    cdEntry.writeUInt16LE(0, p); p += 2            // extra field length
    cdEntry.writeUInt16LE(0, p); p += 2            // file comment length
    cdEntry.writeUInt16LE(0, p); p += 2            // disk number start
    cdEntry.writeUInt16LE(0, p); p += 2            // internal attributes
    cdEntry.writeUInt32LE(0, p); p += 4            // external attributes
    cdEntry.writeUInt32LE(entry.offset, p); p += 4 // local header offset

    entry.nameBuf.copy(cdEntry, p)

    cdParts.push(cdEntry)
    cdSize += cdEntry.length
  }

  // EOCD record
  const eocd = Buffer.alloc(22)
  let ep = 0
  eocd.writeUInt32LE(0x06054b50, ep); ep += 4     // signature
  eocd.writeUInt16LE(0, ep); ep += 2               // disk number
  eocd.writeUInt16LE(0, ep); ep += 2               // disk with CD
  eocd.writeUInt16LE(entries.length, ep); ep += 2  // entries on this disk
  eocd.writeUInt16LE(entries.length, ep); ep += 2  // total entries
  eocd.writeUInt32LE(cdSize, ep); ep += 4          // CD size
  eocd.writeUInt32LE(cdOffset, ep); ep += 4        // CD offset
  eocd.writeUInt16LE(0, ep)                        // comment length

  // Assemble: local headers + compressed data + CD + EOCD
  const parts: Buffer[] = []

  for (const entry of entries) {
    const localHeader = Buffer.alloc(30 + entry.nameBuf.length)
    let pos = 0
    localHeader.writeUInt32LE(0x04034b50, pos); pos += 4
    localHeader.writeUInt16LE(20, pos); pos += 2
    localHeader.writeUInt16LE(0, pos); pos += 2
    localHeader.writeUInt16LE(8, pos); pos += 2
    localHeader.writeUInt32LE(dosTime, pos); pos += 4
    localHeader.writeUInt32LE(crc32(entry.raw), pos); pos += 4
    localHeader.writeUInt32LE(entry.compressed.length, pos); pos += 4
    localHeader.writeUInt32LE(entry.raw.length, pos); pos += 4
    localHeader.writeUInt16LE(entry.nameBuf.length, pos); pos += 2
    localHeader.writeUInt16LE(0, pos); pos += 2
    entry.nameBuf.copy(localHeader, pos)

    parts.push(localHeader)
    parts.push(entry.compressed)
  }

  parts.push(...cdParts)
  parts.push(eocd)

  return Buffer.concat(parts)
}
