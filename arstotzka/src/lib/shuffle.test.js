/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert')
const { hashSeed, seededShuffle } = require('./shuffle')

const RULES = ['rule_1', 'rule_2', 'rule_3', 'rule_4', 'rule_5', 'rule_6']

test('seededShuffle is deterministic for the same seed', () => {
  const a = seededShuffle(RULES, 12345)
  const b = seededShuffle(RULES, 12345)
  assert.deepEqual(a, b)
})

test('seededShuffle preserves the multiset of elements', () => {
  const out = seededShuffle(RULES, 999)
  assert.equal(out.length, RULES.length)
  assert.deepEqual([...out].sort(), [...RULES].sort())
})

test('seededShuffle does not mutate its input', () => {
  const input = [...RULES]
  seededShuffle(input, 42)
  assert.deepEqual(input, RULES)
})

test('seededShuffle tolerates negative and zero seeds', () => {
  for (const seed of [0, -1, -2147483647]) {
    const out = seededShuffle(RULES, seed)
    assert.deepEqual([...out].sort(), [...RULES].sort(), `seed ${seed} produced a broken permutation`)
  }
})

test('seededShuffle handles empty and single-element arrays', () => {
  assert.deepEqual(seededShuffle([], 7), [])
  assert.deepEqual(seededShuffle(['rule_1'], 7), ['rule_1'])
})

test('hashSeed is stable and stays in the Lehmer range', () => {
  assert.equal(hashSeed('user-1:case-a'), hashSeed('user-1:case-a'))
  for (const s of ['', 'a', 'user-1:case-a', 'x'.repeat(500)]) {
    const h = hashSeed(s)
    assert.ok(Number.isInteger(h), `${s} -> not an integer`)
    assert.ok(h >= 1 && h <= 2147483646, `${s} -> ${h} out of range`)
  }
})

test('different cases of the same dossier get different rule orders', () => {
  // The three cases of a dossier must not share a panel order, otherwise the
  // participant can learn a fixed panel<->text mapping after the first case.
  const orders = ['case-a', 'case-b', 'case-c'].map(caseId =>
    seededShuffle(RULES, hashSeed(`user-1:${caseId}`)).join(',')
  )
  assert.equal(new Set(orders).size, 3, `orders collided: ${orders.join(' | ')}`)
})

test('different participants get different rule orders for the same case', () => {
  const a = seededShuffle(RULES, hashSeed('user-1:case-a')).join(',')
  const b = seededShuffle(RULES, hashSeed('user-2:case-a')).join(',')
  assert.notEqual(a, b)
})

test('a 3-rule panel is still shuffled across cases', () => {
  const easy = ['rule_4', 'rule_5', 'rule_6']
  const orders = ['c1', 'c2', 'c3'].map(c => seededShuffle(easy, hashSeed(`u:${c}`)).join(','))
  assert.ok(new Set(orders).size >= 2, `easy orders too uniform: ${orders.join(' | ')}`)
})
