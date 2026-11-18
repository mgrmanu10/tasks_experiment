/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Code names of the experimental dossiers (ADR 0002): a mammal for IntPhD, a plant
 * for Prof and a colour for SpinOff, in English, assigned with no rule that gives
 * away the case set (and so, for a given version, the interruption) or the
 * difficulty. The dropdown lists them by call and, inside each call, alphabetically.
 *
 * The assignment was drawn at random among those that pass every check below.
 */
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const dossiers = require(path.join(__dirname, '../../prisma/seed/seed_data/dossiers.json'))

const CALLS = {
  1: { number: 24, label: 'IntPhD', category: 'mammal' },
  2: { number: 34, label: 'Prof', category: 'plant' },
  3: { number: 44, label: 'SpinOff', category: 'colour' }
}

/**
 * Category of each name, and the features a participant could sort the names of a
 * call by. A feature that splits the four names of a call two against two must not
 * split them by case set nor by difficulty.
 */
const NAMES = {
  Badger: { category: 'mammal', habitat: 'land' },
  Lynx: { category: 'mammal', habitat: 'land' },
  Marten: { category: 'mammal', habitat: 'land' },
  Otter: { category: 'mammal', habitat: 'water' },
  Birch: { category: 'plant', foliage: 'deciduous' },
  Cedar: { category: 'plant', foliage: 'evergreen' },
  Maple: { category: 'plant', foliage: 'deciduous' },
  Willow: { category: 'plant', foliage: 'deciduous' },
  Amber: { category: 'colour', tone: 'warm' },
  Coral: { category: 'colour', tone: 'warm' },
  Indigo: { category: 'colour', tone: 'cool' },
  Teal: { category: 'colour', tone: 'cool' }
}

const experimental = dossiers
  .map(d => {
    const key = /^([123])_([ED])_(NI|I)_/.exec(d.name)
    if (!key) return null
    const code = /^Exp (\d\d)-([A-Z][a-z]+) (\w+)$/.exec(d.displayName ?? '')
    return {
      orderIndex: d.orderIndex,
      displayName: d.displayName,
      call: Number(key[1]),
      difficulty: key[2],
      caseSet: key[3] === 'NI' ? 1 : 2,
      code: code ? { number: Number(code[1]), word: code[2], label: code[3] } : null
    }
  })
  .filter(Boolean)

const byCall = call => experimental.filter(d => d.call === call).sort((a, b) => a.orderIndex - b.orderIndex)

/** The two halves of a two-against-two split of the four dossiers of a call, as sorted word lists. */
const halves = (group, featureOf) => {
  const values = new Map()
  for (const d of group) {
    const value = featureOf(d)
    values.set(value, [...(values.get(value) ?? []), d.code.word].sort())
  }
  return [...values.values()]
}

const isTwoAgainstTwo = parts => parts.length === 2 && parts.every(p => p.length === 2)

test('the 12 experimental dossiers have 12 different code names, written "Exp <number>-<Name> <call>"', () => {
  assert.equal(experimental.length, 12)
  for (const d of experimental) {
    assert.ok(d.code, `${d.displayName} is not a code name`)
    assert.equal(d.code.number, CALLS[d.call].number, d.displayName)
    assert.equal(d.code.label, CALLS[d.call].label, d.displayName)
  }
  assert.equal(new Set(experimental.map(d => d.code.word)).size, 12)
})

test('each code name is of the category of its call: mammals for IntPhD, plants for Prof, colours for SpinOff', () => {
  for (const d of experimental) {
    assert.ok(NAMES[d.code.word], `${d.code.word} has no category`)
    assert.equal(NAMES[d.code.word].category, CALLS[d.call].category, d.displayName)
  }
})

test('the dropdown lists the experimental dossiers by call and, inside each call, alphabetically', () => {
  const listed = [...experimental].sort((a, b) => a.orderIndex - b.orderIndex)
  assert.deepEqual(listed.map(d => d.orderIndex), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])
  const expected = [...experimental].sort((a, b) => a.call - b.call || a.code.word.localeCompare(b.code.word))
  assert.deepEqual(listed.map(d => d.displayName), expected.map(d => d.displayName))
})

test('the warmup and the baseline keep their codes and come first', () => {
  const others = dossiers
    .filter(d => !/^[123]_[ED]_(NI|I)_/.test(d.name))
    .map(d => [d.orderIndex, d.name, d.displayName])
    .sort((a, b) => a[0] - b[0])
  assert.deepEqual(others, [
    [0, 'W_T_1', 'Exp 10-001 LibExt'],
    [1, 'W_T_2', 'Exp 10-002 ConfFund'],
    [2, 'B_T_Identities', 'Exp 20-001 Identities']
  ])
})

test('inside a call, every split of the names (initial, length, meaning) cuts across the case sets and the difficulties', () => {
  for (const call of [1, 2, 3]) {
    const group = byCall(call)
    // The two shortest names against the two longest, when their lengths tell them apart.
    const lengths = group.map(d => d.code.word.length).sort((a, b) => a - b)
    const features = {
      'initial A-M or N-Z': d => d.code.word[0] <= 'M',
      'length': d => (lengths[1] < lengths[2] ? d.code.word.length <= lengths[1] : 'all'),
      'meaning': d => {
        const { category: _category, ...rest } = NAMES[d.code.word]
        return JSON.stringify(rest)
      }
    }
    const bySet = JSON.stringify(halves(group, d => d.caseSet).sort())
    const byDifficulty = JSON.stringify(halves(group, d => d.difficulty).sort())
    for (const [feature, featureOf] of Object.entries(features)) {
      const parts = halves(group, featureOf)
      if (!isTwoAgainstTwo(parts)) continue
      const split = JSON.stringify(parts.sort())
      assert.notEqual(split, bySet, `call ${call}: the ${feature} of the names gives away the case set`)
      assert.notEqual(split, byDifficulty, `call ${call}: the ${feature} of the names gives away the difficulty`)
    }
    // Two names of a call sharing an initial would pair them.
    assert.equal(new Set(group.map(d => d.code.word[0])).size, 4, `call ${call}: two names share an initial`)
  }
})

test('the place in the dropdown gives away neither the case set nor the difficulty', () => {
  const places = predicate => [1, 2, 3].map(call => byCall(call).flatMap((d, i) => (predicate(d) ? [i] : [])).join(','))
  for (const [factor, predicate] of [['case set', d => d.caseSet === 1], ['difficulty', d => d.difficulty === 'E']]) {
    const perCall = places(predicate)
    assert.equal(new Set(perCall).size, 3, `the ${factor} sits in the same places in two calls: ${perCall}`)
    for (const end of [0, 3]) {
      const atEnd = perCall.map(p => p.split(',').includes(String(end)))
      assert.equal(new Set(atEnd).size, 2, `the ${factor} of the ${end === 0 ? 'first' : 'last'} dossier of each call is always the same`)
    }
  }
})
