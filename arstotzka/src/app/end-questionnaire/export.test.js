/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { buildFullExperimentExportPaths } = require('./export')

// The contents of full_experiment.csv are tested in export-normalized.test.js.
test('buildFullExperimentExportPaths uses participant and UTC timestamp', () => {
  const result = buildFullExperimentExportPaths('participant001', new Date('2026-04-28T15:30:45Z'))

  assert.deepEqual(result, {
    folderName: 'participant001_20260428_153045',
    csvFileName: 'participant001_20260428_153045_full_experiment.csv',
    pdfFileName: 'participant001_20260428_153045_full_experiment.pdf'
  })
})
