/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert')
const { rankUserScores, isUserEligibleForLeaderboard, computeDossierPerformance, computeGlobalPerformance } = require('./scoring')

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
