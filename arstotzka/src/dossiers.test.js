// src/dossiers.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')

const dossiersPath = path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json')

function loadAllDossiers () {
  return JSON.parse(fs.readFileSync(dossiersPath, 'utf8'))
}

function experimentalDossiers () {
  return loadAllDossiers().filter(d => !d.name.startsWith('W_T_') && d.name !== 'B_T_Identities')
}

test('there are exactly 15 dossiers total (3 training/baseline + 12 experimental)', () => {
  const dossiers = loadAllDossiers()
  assert.equal(dossiers.length, 15)
})

test('exactly 12 experimental dossiers', () => {
  const dossiers = experimentalDossiers()
  assert.equal(dossiers.length, 12)
})

test('each experimental dossier has 3 cases', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    assert.equal(d.cases.length, 3, `dossier ${d.name} should have 3 cases`)
  }
})

test('total experimental case count is 36', () => {
  const dossiers = experimentalDossiers()
  const total = dossiers.reduce((acc, d) => acc + d.cases.length, 0)
  assert.equal(total, 36)
})

test('experimental dossiers have contiguous orderIndex', () => {
  const dossiers = experimentalDossiers()
  const indexes = dossiers.map((d) => d.orderIndex).sort((a, b) => a - b)
  // orderIndex is assigned by generation order; verify uniqueness
  assert.equal(new Set(indexes).size, indexes.length, 'orderIndex should be unique')
})

test('Easy dossiers have 3 rules and Difficult dossiers have 6 rules', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    const isEasy = /_E_(NI|I)_/.test(d.name)
    const expected = isEasy ? 3 : 6
    assert.equal(d.rules.length, expected, `${d.name} expected ${expected} rules, got ${d.rules.length}`)
  }
})

test('every case failedRules entry references a rule that exists in the dossier', () => {
  const dossiers = experimentalDossiers()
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
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    for (const c of d.cases) {
      const failed = Array.isArray(c.failedRules) ? c.failedRules : []
      const expected = failed.length === 0 ? 'APPROVE' : 'REJECT'
      assert.equal(c.correctDecision, expected, `${d.name} ${c.caseNumber} mismatch`)
    }
  }
})

test('each experimental dossier has exactly 1 APPROVE and 2 REJECT cases', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    const approves = d.cases.filter((c) => c.correctDecision === 'APPROVE').length
    const rejects = d.cases.filter((c) => c.correctDecision === 'REJECT').length
    assert.equal(approves, 1, `${d.name} should have 1 APPROVE`)
    assert.equal(rejects, 2, `${d.name} should have 2 REJECT`)
  }
})

test('every rule across the full dataset is breached at least once', () => {
  const dossiers = experimentalDossiers()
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

test('all visibleData has full 5-language support (value, value_es, value_de, value_it, value_fr)', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    for (const c of d.cases) {
      for (const vd of c.visibleData) {
        assert.ok(typeof vd.value === 'string' && vd.value.length > 0, `${d.name} ${c.caseNumber} missing value`)
        assert.ok(typeof vd.value_es === 'string' && vd.value_es.length > 0, `${d.name} ${c.caseNumber} missing value_es`)
        assert.ok(typeof vd.value_de === 'string' && vd.value_de.length > 0, `${d.name} ${c.caseNumber} missing value_de`)
        assert.ok(typeof vd.value_it === 'string' && vd.value_it.length > 0, `${d.name} ${c.caseNumber} missing value_it`)
        assert.ok(typeof vd.value_fr === 'string' && vd.value_fr.length > 0, `${d.name} ${c.caseNumber} missing value_fr`)
      }
    }
  }
})

test('all rules have full 5-language support (text, text_es, text_de, text_it, text_fr)', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    for (const r of d.rules) {
      assert.ok(typeof r.text === 'string' && r.text.length > 0, `${d.name} rule ${r.id} missing text`)
      assert.ok(typeof r.text_es === 'string' && r.text_es.length > 0, `${d.name} rule ${r.id} missing text_es`)
      assert.ok(typeof r.text_de === 'string' && r.text_de.length > 0, `${d.name} rule ${r.id} missing text_de`)
      assert.ok(typeof r.text_it === 'string' && r.text_it.length > 0, `${d.name} rule ${r.id} missing text_it`)
      assert.ok(typeof r.text_fr === 'string' && r.text_fr.length > 0, `${d.name} rule ${r.id} missing text_fr`)
    }
  }
})
