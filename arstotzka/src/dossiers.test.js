// src/dossiers.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')

const dossiersPath = path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json')

function loadDossiers () {
  return JSON.parse(fs.readFileSync(dossiersPath, 'utf8'))
}

test('there are exactly 12 dossiers', () => {
  const dossiers = loadDossiers()
  assert.equal(dossiers.length, 12)
})

test('each dossier has 3 cases', () => {
  const dossiers = loadDossiers()
  for (const d of dossiers) {
    assert.equal(d.cases.length, 3, `dossier ${d.name} should have 3 cases`)
  }
})

test('total case count is 36', () => {
  const dossiers = loadDossiers()
  const total = dossiers.reduce((acc, d) => acc + d.cases.length, 0)
  assert.equal(total, 36)
})

test('orderIndex is unique and contiguous from 1 to 12', () => {
  const dossiers = loadDossiers()
  const indexes = dossiers.map((d) => d.orderIndex).sort((a, b) => a - b)
  assert.deepEqual(indexes, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
})

test('Easy dossiers have 3 rules and Difficult dossiers have 6 rules', () => {
  const dossiers = loadDossiers()
  for (const d of dossiers) {
    const isEasy = /_E_(NI|I)_/.test(d.name)
    const expected = isEasy ? 3 : 6
    assert.equal(d.rules.length, expected, `${d.name} expected ${expected} rules, got ${d.rules.length}`)
  }
})

test('every case failedRules entry references a rule that exists in the dossier', () => {
  const dossiers = loadDossiers()
  for (const d of dossiers) {
    const ruleIds = new Set(d.rules.map((r) => r.id))
    for (const c of d.cases) {
      const failed = Array.isArray(c.failedRules) ? c.failedRules : []
      for (const ruleId of failed) {
        assert.ok(ruleIds.has(ruleId), `${d.name} ${c.caseNumber} references unknown ${ruleId}`)
      }
    }
  }
})

test('correctDecision matches failedRules: empty -> APPROVE, non-empty -> REJECT', () => {
  const dossiers = loadDossiers()
  for (const d of dossiers) {
    for (const c of d.cases) {
      const failed = Array.isArray(c.failedRules) ? c.failedRules : []
      const expected = failed.length === 0 ? 'APPROVE' : 'REJECT'
      assert.equal(c.correctDecision, expected, `${d.name} ${c.caseNumber} mismatch`)
    }
  }
})

test('each dossier has exactly 1 APPROVE and 2 REJECT cases', () => {
  const dossiers = loadDossiers()
  for (const d of dossiers) {
    const approves = d.cases.filter((c) => c.correctDecision === 'APPROVE').length
    const rejects = d.cases.filter((c) => c.correctDecision === 'REJECT').length
    assert.equal(approves, 1, `${d.name} should have 1 APPROVE`)
    assert.equal(rejects, 2, `${d.name} should have 2 REJECT`)
  }
})

test('every rule across the full dataset is breached at least once', () => {
  const dossiers = loadDossiers()
  for (const d of dossiers) {
    const ruleIds = d.rules.map((r) => r.id)
    for (const rid of ruleIds) {
      const anyBreach = dossiers.some((dd) =>
        dd.cases.some((cc) => Array.isArray(cc.failedRules) && cc.failedRules.includes(rid))
      )
      assert.ok(anyBreach, `${rid} (used by ${d.name}) is never breached anywhere in the dataset`)
    }
  }
})
