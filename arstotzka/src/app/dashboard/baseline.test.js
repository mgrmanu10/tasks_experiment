/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { isBaselineDue } = require('./baseline')

const dossiers = [
  { id: 'w1', name: 'W_T_1' },
  { id: 'w2', name: 'W_T_2' },
  { id: 'e1', name: '1_E_NI_International Mobility (Ph.D.)' },
  { id: 'e2', name: '2_D_I_Assistant Professor' }
]

test('the baseline follows the NASA-TLX of the second warmup dossier', () => {
  assert.equal(isBaselineDue(dossiers, ['w1'], 'w2'), true)
})

test('the warmup dossiers can be done in either order', () => {
  assert.equal(isBaselineDue(dossiers, ['w2'], 'w1'), true)
})

test('not after the first warmup dossier', () => {
  assert.equal(isBaselineDue(dossiers, [], 'w1'), false)
  assert.equal(isBaselineDue(dossiers, [null], 'w2'), false)
})

test('never after an experimental dossier', () => {
  assert.equal(isBaselineDue(dossiers, ['w1', 'w2'], 'e1'), false)
  assert.equal(isBaselineDue(dossiers, ['w1', 'w2', 'e1'], 'e2'), false)
})

test('a dossier the list does not know does not start it', () => {
  assert.equal(isBaselineDue(dossiers, ['w1', 'w2'], 'unknown'), false)
})
