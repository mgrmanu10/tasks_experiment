/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const { exportFileNames, exportFolderName, withArchive, writeExportFolder } = require('./export-folder')
const { unzip } = require('./unzip-fixture')

const FINISHED_AT = new Date(Date.UTC(2026, 10, 18, 11, 30, 5))
const FINISHED_FOLDER = 'participant-007_20261118_113005'

const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'export-folder-'))
const list = dir => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : null)
const filesOf = folder => {
  const names = exportFileNames(folder)
  return [{ name: names.csv, content: 'csv' }, { name: names.pdf, content: Buffer.from('%PDF') }]
}

test('a finished participant gets a folder named after the finish time; an unfinished one, a partial folder', () => {
  assert.equal(exportFolderName('participant-007', FINISHED_AT), FINISHED_FOLDER)
  assert.equal(exportFolderName('participant-007', null), 'participant-007_partial')
  assert.deepEqual(exportFileNames('participant-007_partial'), {
    csv: 'participant-007_partial_full_experiment.csv',
    xlsx: 'participant-007_partial_full_experiment.xlsx',
    pdf: 'participant-007_partial_full_experiment.pdf',
    zip: 'participant-007_partial_full_experiment.zip',
    codebook: 'participant-007_partial_codebook.csv'
  })
})

test('exporting again rewrites the folder: nothing of the earlier export survives', async () => {
  const base = tempDir()
  await writeExportFolder(base, 'participant-007', FINISHED_AT, [
    ...filesOf(FINISHED_FOLDER), { name: 'stale.txt', content: 'from an earlier export' }
  ])
  await writeExportFolder(base, 'participant-007', FINISHED_AT, filesOf(FINISHED_FOLDER))
  assert.deepEqual(list(path.join(base, FINISHED_FOLDER)), [
    `${FINISHED_FOLDER}_full_experiment.csv`, `${FINISHED_FOLDER}_full_experiment.pdf`
  ])
  assert.deepEqual(list(base), [FINISHED_FOLDER])
})

test('a partial export goes to its own folder and leaves a finished folder alone', async () => {
  const base = tempDir()
  await writeExportFolder(base, 'participant-007', FINISHED_AT, filesOf(FINISHED_FOLDER))
  await writeExportFolder(base, 'participant-007', null, filesOf('participant-007_partial'))
  assert.deepEqual(list(base), [FINISHED_FOLDER, 'participant-007_partial'].sort())
  assert.equal(fs.readFileSync(path.join(base, FINISHED_FOLDER, `${FINISHED_FOLDER}_full_experiment.csv`), 'utf8'), 'csv')
})

test('once the participant finishes, the finished export replaces the partial folder', async () => {
  const base = tempDir()
  await writeExportFolder(base, 'participant-007', null, filesOf('participant-007_partial'))
  await writeExportFolder(base, 'participant-007', FINISHED_AT, filesOf(FINISHED_FOLDER))
  assert.deepEqual(list(base), [FINISHED_FOLDER])
})

test('other participants keep their folders, even when one name starts like another', async () => {
  const base = tempDir()
  await writeExportFolder(base, 'participant-0070', null, filesOf('participant-0070_partial'))
  await writeExportFolder(base, 'participant-007', null, filesOf('participant-007_partial'))
  await writeExportFolder(base, 'participant-007', FINISHED_AT, filesOf(FINISHED_FOLDER))
  assert.deepEqual(list(base), [FINISHED_FOLDER, 'participant-0070_partial'].sort())
})

test('a username that would leave the export folder is refused before anything is written or deleted', async () => {
  const base = tempDir()
  const outside = path.join(base, 'outside')
  fs.mkdirSync(outside)
  fs.writeFileSync(path.join(outside, 'keep.txt'), 'keep')
  const exports = path.join(base, 'exports')
  for (const username of ['../outside', '../../outside', 'a/b', 'a\\b', 'a\0b']) {
    await assert.rejects(writeExportFolder(exports, username, null, []), /Unsafe export name/, username)
  }
  await assert.rejects(writeExportFolder(exports, 'participant-007', null, [{ name: '../x', content: '' }]), /Unsafe export name/)
  assert.deepEqual(list(outside), ['keep.txt'])
  assert.equal(list(exports), null)
})

test('the ZIP holds every other file of the folder, the PDF and the .xlsx included', async () => {
  const names = exportFileNames(FINISHED_FOLDER)
  const pdf = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x00, 0xff, 0x0a, 0x80])
  const xlsx = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0xfe])
  const folder = [
    { name: names.csv, content: '"Participant_ID"' },
    { name: names.xlsx, content: xlsx },
    { name: `${FINISHED_FOLDER}_cases.csv`, content: 'cases' },
    { name: names.codebook, content: 'codebook' },
    { name: 'README.txt', content: 'readme' },
    { name: names.pdf, content: pdf }
  ]

  const { zip, files } = await withArchive(folder, names.zip)

  assert.equal(zip.name, names.zip)
  assert.deepEqual(files.map(f => f.name), [...folder.map(f => f.name), names.zip])
  const inside = unzip(zip.content)
  assert.deepEqual(Object.keys(inside).sort(), folder.map(f => f.name).sort())
  assert.deepEqual(inside[names.pdf], pdf)
  assert.deepEqual(inside[names.xlsx], xlsx)
  assert.equal(inside['README.txt'].toString('utf8'), 'readme')
})
