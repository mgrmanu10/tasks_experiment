/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const { buildCodeNameTable } = require('./code-names')

const seed = require(path.join(__dirname, '../../../prisma/seed/seed_data/dossiers.json'))

test('the table has one row per experimental dossier, in the order of the dropdown', () => {
  const table = buildCodeNameTable(seed)
  assert.equal(table.length, 12)
  const expected = seed
    .filter(d => /^[123]_[ED]_(NI|I)_/.test(d.name))
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(d => d.displayName)
  assert.deepEqual(table.map(r => r.codeName), expected)
})

test('each row comes from the internal key: call, difficulty, case set and the version that interrupts it', () => {
  const row = buildCodeNameTable(seed).find(r => r.codeName === 'Exp 24-Otter IntPhD')
  assert.deepEqual(row, {
    codeName: 'Exp 24-Otter IntPhD',
    dossierKey: '1_E_I_International Mobility (Ph.D.)',
    callLabel: 'IntPhD',
    difficultyLabel: 'Easy',
    rulesCount: 3,
    caseSet: 2,
    interruptedIn: 'A'
  })
})

test('set 1 is interrupted in version B and set 2 in version A, three of each per difficulty', () => {
  const table = buildCodeNameTable(seed)
  for (const r of table) assert.equal(r.interruptedIn, r.caseSet === 1 ? 'B' : 'A', r.codeName)
  for (const difficulty of ['Easy', 'Difficult']) {
    for (const version of ['A', 'B']) {
      assert.equal(table.filter(r => r.difficultyLabel === difficulty && r.interruptedIn === version).length, 3)
    }
  }
})

test('the table follows the data: renaming a dossier or changing its key changes its row', () => {
  const changed = seed.map(d => (d.name === '3_D_I_Technology Transfer (Spin-off)'
    ? { ...d, name: '3_D_NI_Technology Transfer (Spin-off)', displayName: 'Exp 44-Ochre SpinOff' }
    : d))
  const row = buildCodeNameTable(changed).find(r => r.codeName === 'Exp 44-Ochre SpinOff')
  assert.deepEqual([row.caseSet, row.interruptedIn], [1, 'B'])
})

test('the warmup and the baseline are not in the table', () => {
  const keys = buildCodeNameTable(seed).map(r => r.dossierKey)
  assert.ok(!keys.some(k => k.startsWith('W_T_') || k === 'B_T_Identities'))
})
