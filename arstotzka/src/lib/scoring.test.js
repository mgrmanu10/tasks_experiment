/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert')
const { rankUserScores, isUserEligibleForLeaderboard, computeDossierPerformance, computeGlobalPerformance, scoreUserResponses } = require('./scoring')

test('rank ranks higher performance first', () => {
  const scores = [
    { userId: 'a', globalPerformance: 0.01, experimentFinishedAt: new Date('2025-01-01') },
    { userId: 'b', globalPerformance: 0.02, experimentFinishedAt: new Date('2025-01-02') }
  ]
  const ranked = rankUserScores(scores)
  assert.equal(ranked[0].userId, 'b')
  assert.equal(ranked[1].userId, 'a')
})

test('rank tiebreak by earlier finish', () => {
  const scores = [
    { userId: 'a', globalPerformance: 0.05, experimentFinishedAt: new Date('2025-01-02') },
    { userId: 'b', globalPerformance: 0.05, experimentFinishedAt: new Date('2025-01-01') }
  ]
  const ranked = rankUserScores(scores)
  assert.equal(ranked[0].userId, 'b')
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

test('dossier performance is the mean', () => {
  assert.equal(computeDossierPerformance([0.02, 0.04, 0.06]), 0.04)
  assert.equal(computeDossierPerformance([]), 0)
})

test('global performance is mean of all cases', () => {
  assert.equal(computeGlobalPerformance([0.01, 0.02, 0.03, 0.04]), 0.025)
  assert.equal(computeGlobalPerformance([]), 0)
})

test('global performance treats missing responses as zero', () => {
  // 3 cases, one with missing response represented as 0
  assert.equal(computeGlobalPerformance([0.04, 0, 0.02]), 0.02)
})

// The warm-up is practice: it keeps its row per dossier, but the global figures (the
// leaderboard score, global accuracy, total time) cover the 12 experimental dossiers only.
test('the global figures leave the warm-up out; its dossiers keep their own row', () => {
  const dossiers = [
    { id: 'w', name: 'W_T_1', displayName: 'Exp 10-001 LibExt', orderIndex: 0, cases: [{ id: 'w1' }] },
    { id: 'e', name: '1_E_NI_International Mobility (Ph.D.)', displayName: null, orderIndex: 3, cases: [{ id: 'e1' }, { id: 'e2' }] }
  ]
  const responses = [
    { caseId: 'w1', isCorrect: true, timeSpent: 50, casePerformance: 0.75, correctRulesCount: 1, totalRulesCount: 1 },
    { caseId: 'e1', isCorrect: true, timeSpent: 30, casePerformance: 0.5, correctRulesCount: 3, totalRulesCount: 3 },
    { caseId: 'e2', isCorrect: false, timeSpent: 20, casePerformance: 0.25, correctRulesCount: 1, totalRulesCount: 3 }
  ]

  const score = scoreUserResponses(dossiers, responses)

  assert.ok(Math.abs(score.globalPerformance - 0.375) < 1e-9)
  assert.strictEqual(score.totalTimeSeconds, 50)
  assert.strictEqual(score.totalCorrectRules, 4)
  assert.strictEqual(score.totalRules, 6)
  assert.ok(Math.abs(score.globalAccuracy - 4 / 6) < 1e-9)
  assert.deepStrictEqual(score.perDossier.map(d => [d.dossierName, d.timeSeconds, d.dossierPerformance]),
    [['Exp 10-001 LibExt', 50, 0.75], ['1_E_NI_International Mobility (Ph.D.)', 50, 0.375]])
})
