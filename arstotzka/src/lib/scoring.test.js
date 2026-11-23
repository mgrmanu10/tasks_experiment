/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert')
const { rankUserScores, isUserEligibleForLeaderboard, scoreUserResponses } = require('./scoring')

// ADR 0005: correct rules and time apart. The leaderboard orders by the first, and the
// second only breaks ties.
test('the leaderboard puts whoever got more rules right first, however long they took', () => {
  const scores = [
    { userId: 'fast', totalCorrectRules: 120, totalTimeMs: 600000, experimentFinishedAt: new Date('2026-01-01') },
    { userId: 'careful', totalCorrectRules: 150, totalTimeMs: 1500000, experimentFinishedAt: new Date('2026-01-02') }
  ]
  assert.deepEqual(rankUserScores(scores).map(s => s.userId), ['careful', 'fast'])
})

test('with as many rules right, whoever took less time on the cases goes first', () => {
  const scores = [
    { userId: 'slow', totalCorrectRules: 150, totalTimeMs: 1200000, experimentFinishedAt: new Date('2026-01-01') },
    { userId: 'quick', totalCorrectRules: 150, totalTimeMs: 900000, experimentFinishedAt: new Date('2026-01-02') }
  ]
  assert.deepEqual(rankUserScores(scores).map(s => s.userId), ['quick', 'slow'])
})

test('with as many rules right and the same time, whoever finished first goes first', () => {
  const scores = [
    { userId: 'later', totalCorrectRules: 150, totalTimeMs: 900000, experimentFinishedAt: new Date('2026-01-02') },
    { userId: 'earlier', totalCorrectRules: 150, totalTimeMs: 900000, experimentFinishedAt: new Date('2026-01-01') }
  ]
  assert.deepEqual(rankUserScores(scores).map(s => s.userId), ['earlier', 'later'])
})

test('eligible requires finished and all completed', () => {
  const all = new Set(['d1', 'd2'])
  assert.equal(isUserEligibleForLeaderboard({
    experimentFinishedAt: new Date(),
    completedDossierIds: new Set(['d1', 'd2']),
    allDossierIds: all
  }), true)
  assert.equal(isUserEligibleForLeaderboard({
    experimentFinishedAt: new Date(),
    completedDossierIds: new Set(['d1']),
    allDossierIds: all
  }), false)
  assert.equal(isUserEligibleForLeaderboard({
    experimentFinishedAt: null,
    completedDossierIds: new Set(['d1', 'd2']),
    allDossierIds: all
  }), false)
})

// ADR 0005: what the participant sees, the PDF and the CSV files give the same two
// figures, rules judged correctly and time on the cases. The time is the sum of the
// laps in milliseconds, as TimeSpent_Ms of cases.csv. The warm-up is practice: its
// dossiers keep their own row, but the totals cover the experimental dossiers only.
test('each dossier gives its correct rules, its rules and the time of its laps; the totals leave the warm-up out', () => {
  const dossiers = [
    { id: 'w', name: 'W_T_1', displayName: 'Exp 10-001 LibExt', orderIndex: 0, cases: [{ id: 'w1' }] },
    { id: 'e', name: '1_E_NI_International Mobility (Ph.D.)', displayName: 'Exp 24-Marten IntPhD', orderIndex: 5, cases: [{ id: 'e1' }, { id: 'e2' }] },
    { id: 'd', name: '1_D_NI_International Mobility (Ph.D.)', displayName: null, orderIndex: 4, cases: [{ id: 'd1' }] }
  ]
  const responses = [
    { caseId: 'w1', isCorrect: true, correctRulesCount: 1, totalRulesCount: 1 },
    { caseId: 'e1', isCorrect: true, correctRulesCount: 3, totalRulesCount: 3 },
    { caseId: 'e2', isCorrect: false, correctRulesCount: 1, totalRulesCount: 3 },
    { caseId: 'd1', isCorrect: false, correctRulesCount: 5, totalRulesCount: 6 }
  ]
  const laps = [
    { caseId: 'w1', sessionTimeMs: 50000 },
    // e1 was interrupted once: two laps.
    { caseId: 'e1', sessionTimeMs: 5200 },
    { caseId: 'e1', sessionTimeMs: 7280 },
    { caseId: 'e2', sessionTimeMs: 20640 },
    { caseId: 'd1', sessionTimeMs: 31005 }
  ]

  const score = scoreUserResponses(dossiers, responses, laps)

  assert.deepEqual(score.perDossier.map(d => [d.dossierName, d.correctRules, d.totalRules, d.timeMs]), [
    ['Exp 10-001 LibExt', 1, 1, 50000],
    ['Exp 24-Marten IntPhD', 4, 6, 33120],
    ['1_D_NI_International Mobility (Ph.D.)', 5, 6, 31005]
  ])
  assert.deepEqual([score.totalCorrectRules, score.totalRules, score.totalTimeMs, score.globalAccuracy], [9, 12, 64125, 0.75])
})
