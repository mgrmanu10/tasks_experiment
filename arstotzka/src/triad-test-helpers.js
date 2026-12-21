/* eslint-disable @typescript-eslint/no-require-imports */
// Test-only reader primitives. The solvers receive the text in display order,
// including both distractors. No rule IDs, annotations or answer key are inputs.
const assert = require('node:assert/strict')
const test = require('node:test')
const dossiers = require('../prisma/seed/seed_data/dossiers.json')

const MONTHS = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')
const NUMBERS = 'cero un dos tres cuatro cinco seis siete ocho nueve diez once doce'.split(' ')
const NUMBER = new RegExp('\\b(' + NUMBERS.slice(1).join('|') + '|una)\\b', 'g')
const DATE = new RegExp('\\b(\\d{1,2}) de (' + MONTHS.join('|') + ')(?: de (\\d{4}))?', 'g')

function only (items, where) {
  assert.equal(items.length, 1, where + ' — found ' + items.length)
  return items[0]
}

const line = (texts, pattern) => only(texts.filter(text => pattern.test(text)), pattern.toString())
const numbers = text => (text.match(NUMBER) ?? []).map(word => word === 'una' ? 1 : NUMBERS.indexOf(word))
const people = text => text.match(/\b(?:profesora?|doctora?) \p{Lu}\p{L}+/gu) ?? []
const person = text => only(people(text), text)
const titled = name => (/^(profesora|doctora) /.test(name) ? 'la ' : 'el ') + name

function dates (text) {
  const found = [...text.matchAll(DATE)]
  const year = found.find(m => m[3])?.[3]
  return found.map(m => {
    const d = new Date(Date.UTC(Number(m[3] ?? year), MONTHS.indexOf(m[2]), Number(m[1])))
    assert.equal(d.getUTCDate(), Number(m[1]), text)
    return d
  })
}

function maximum (names, amounts, text) {
  assert.ok(names.length >= 2 && names.length === amounts.length, text)
  assert.equal(new Set(names).size, names.length, text)
  return only(names.filter((_, i) => amounts[i] === Math.max(...amounts)), text)
}

// A triad records the two operands of AND, the two operands of OR and
// the prohibited condition of NOT. A missing proof differs from a contradiction.
function marks ({ operands }) {
  return operands.map((term, i) => {
    if (i % 3 === 2) {
      assert.equal(typeof term, 'boolean')
      return !term
    }
    assert.equal(term.length, 2)
    assert.ok(term.every(v => typeof v === 'boolean'))
    return i % 3 === 0 ? term.every(Boolean) : term.some(Boolean)
  })
}

function checkCall (call, solve) {
  const group = dossiers.filter(d => d.name.startsWith(call + '_'))
  const cases = group.flatMap(d => d.cases.map(c => {
    const sentences = c.visibleData[0].sentences_es
    const read = lines => solve(lines.map(s => s.text), d.rules.length === 6)
    return { id: c.caseNumber, dossier: d, key: c, sentences, read }
  }))
  const difficult = cases.filter(x => x.dossier.rules.length === 6)
  const read = x => x.read(x.sentences)

  test('12 visible notes, six per level, give the stored inherited values', () => {
    assert.equal(cases.length, 12)
    assert.equal(difficult.length, 6)
    for (const x of cases) {
      const expected = Object.fromEntries(read(x).values.map((v, i) => ['V' + (i + 1), v]))
      const stored = Object.fromEntries(Object.entries(x.key.chainSolutions).map(([k, v]) => [k, v.value]))
      assert.deepEqual(stored, expected, x.id)
    }
  })

  test('the logical operands in the note determine all marks, breach types and verdicts', () => {
    for (const x of cases) {
      const result = read(x)
      const holds = marks(result)
      assert.equal(holds.length, x.dossier.rules.length, x.id)
      const breaches = {}
      holds.forEach((pass, i) => {
        if (!pass) breaches['rule_' + (i + 1)] = result.omissions.includes(i + 1) ? 'OMISSION' : 'CONTRADICTION'
      })
      assert.deepEqual(x.key.breachTypes, breaches, x.id)
      assert.deepEqual([...x.key.failedRules].sort(), Object.keys(breaches), x.id)
      assert.equal(x.key.correctDecision, holds.every(Boolean) ? 'APPROVE' : 'REJECT', x.id)
    }
  })

  test('neither akin sentence, alone or in combination, changes any operand or value', () => {
    for (const x of cases) {
      const noise = x.sentences.filter(s => s.role === 'NOISE')
      assert.equal(noise.length, 2, x.id)
      const full = read(x)
      for (const skip of [[noise[0]], [noise[1]], noise]) {
        const reduced = x.read(x.sentences.filter(s => !skip.includes(s)))
        assert.deepEqual(reduced.values, full.values, x.id)
        assert.deepEqual(reduced.operands, full.operands, x.id)
        assert.deepEqual(reduced.omissions, full.omissions, x.id)
      }
    }
  })

  for (const start of [0, 3]) {
    const active = cases.filter(x => x.dossier.rules.length > start)
    test('each conjunct of R' + (start + 1) + ' can fail independently without breaking the chain', () => {
      const pairs = active.map(x => read(x).operands[start])
      for (const [a, b] of [[true, true], [true, false], [false, true]]) {
        assert.ok(pairs.some(([x, y]) => x === a && y === b), 'missing AND example ' + [a, b])
      }
    })

    test('each option alone passes R' + (start + 2) + ' in every dossier, and neither passes in another case', () => {
      for (const d of new Set(active.map(x => x.dossier))) {
        const pairs = active.filter(x => x.dossier === d).map(x => read(x).operands[start + 1])
        for (const [a, b] of [[true, false], [false, true], [false, false]]) {
          assert.ok(pairs.some(([x, y]) => x === a && y === b), d.name + ' missing OR example ' + [a, b])
        }
      }
    })
  }

  test('both outcomes of R3 occur, and R6 distinguishes below, equal and above the limit', () => {
    assert.equal(new Set(cases.map(x => read(x).operands[2])).size, 2)
    assert.deepEqual(new Set(difficult.map(x => Math.sign(read(x).margin))), new Set([-1, 0, 1]))
  })
  return { cases, difficult, group, read }
}

module.exports = { checkCall, only, line, numbers, dates, people, person, titled, maximum, MONTHS }
