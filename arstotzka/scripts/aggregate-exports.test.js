/* eslint-disable @typescript-eslint/no-require-imports */
const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const SCRIPT = path.join(__dirname, 'aggregate-exports.js')
const BOM = '﻿'
const FULL_HEADER = '"Participant_ID","Case_ID","Mental_Effort"'
const STACK = 'analysis_full_paper_experiment.csv'

const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'aggregate-'))

const fullExperimentCsv = (participant, cases, header = FULL_HEADER) =>
  BOM + [header, ...Array.from({ length: cases }, (_, i) => `"${participant}","case-${i + 1}","${(i % 9) + 1}"`)].join('\n')

/**
 * An export folder with the full_experiment .xlsx, .pdf and .zip, and its .csv unless
 * `csv` is false. The other three hold CSV text too, so that taking one of them for the
 * .csv would add rows.
 */
function writeParticipant (src, participant, stamp, { cases = 36, header = FULL_HEADER, csv = true } = {}) {
  const folder = `${participant}_${stamp}`
  const dir = path.join(src, folder)
  fs.mkdirSync(dir, { recursive: true })
  const content = fullExperimentCsv(participant, cases, header)
  if (csv) fs.writeFileSync(path.join(dir, `${folder}_full_experiment.csv`), content, 'utf8')
  for (const ext of ['xlsx', 'pdf', 'zip']) fs.writeFileSync(path.join(dir, `${folder}_full_experiment.${ext}`), content, 'utf8')
}

function aggregate (src) {
  const out = tempDir()
  const stdout = execFileSync(process.execPath, [SCRIPT, '--src', src, '--out', out], { encoding: 'utf8' })
  const text = fs.readFileSync(path.join(out, STACK), 'utf8')
  return { text, lines: text.replace(BOM, '').split('\n'), stdout }
}

const rowsOf = (lines, participant) => lines.filter(l => l.startsWith(`"${participant}"`)).length

test('the full_experiment.csv of every participant is stacked in analysis_full_paper_experiment.csv, with BOM', () => {
  const src = tempDir()
  writeParticipant(src, 'participant-001', '20261201_100000')
  writeParticipant(src, 'participant-002', '20261201_110000')

  const { text, lines, stdout } = aggregate(src)

  assert.ok(text.startsWith(BOM))
  assert.equal(lines[0], FULL_HEADER)
  assert.equal(lines.length, 1 + 72)
  assert.equal(rowsOf(lines, 'participant-001'), 36)
  assert.equal(rowsOf(lines, 'participant-002'), 36)
  assert.match(stdout, /analysis_full_paper_experiment\.csv\s+72 rows/)
})

test('the .xlsx, .pdf and .zip of full_experiment are not taken for the .csv', () => {
  const src = tempDir()
  writeParticipant(src, 'participant-001', '20261201_100000')
  writeParticipant(src, 'participant-002', '20261201_110000', { csv: false })

  const { lines, stdout } = aggregate(src)

  assert.equal(lines.length, 1 + 36)
  assert.equal(rowsOf(lines, 'participant-002'), 0)
  assert.match(stdout, /analysis_full_paper_experiment\.csv\s+36 rows\s+skipped: participant-002 \(missing\)/)
})

test('only the newest folder of a participant counts, and a participant with other columns is left out and named', () => {
  const src = tempDir()
  writeParticipant(src, 'participant-001', '20261201_100000')
  writeParticipant(src, 'participant-002', '20261201_090000', { cases: 12 })
  writeParticipant(src, 'participant-002', '20261201_110000')
  writeParticipant(src, 'participant-003', '20261201_120000', { header: '"Participant_ID","Case_ID","Likert_Case_10"' })

  const { lines, stdout } = aggregate(src)

  assert.equal(lines.length, 1 + 72)
  assert.equal(rowsOf(lines, 'participant-002'), 36)
  assert.equal(rowsOf(lines, 'participant-003'), 0)
  assert.match(stdout, /analysis_full_paper_experiment\.csv\s+72 rows\s+skipped: participant-003 \(different columns\)/)
})
