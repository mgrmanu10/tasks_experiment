/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  FAILURE_PENALTY_SECONDS,
  computeFinalScore,
  rankUserScores,
  isUserEligibleForLeaderboard
} = require('./scoring')

test('FAILURE_PENALTY_SECONDS is 60', () => {
  assert.equal(FAILURE_PENALTY_SECONDS, 60)
})

test('computeFinalScore: zero failures = base time', () => {
  const result = computeFinalScore({ baseTimeSeconds: 600, failedCases: 0 })
  assert.deepEqual(result, { baseTimeSeconds: 600, failedCases: 0, penaltySeconds: 0, finalScoreSeconds: 600 })
})

test('computeFinalScore: 3 failures adds 180s penalty', () => {
  const result = computeFinalScore({ baseTimeSeconds: 600, failedCases: 3 })
  assert.deepEqual(result, { baseTimeSeconds: 600, failedCases: 3, penaltySeconds: 180, finalScoreSeconds: 780 })
})

test('rankUserScores: orders ascending by finalScoreSeconds', () => {
  const a = { userId: 'a', finalScoreSeconds: 800, experimentFinishedAt: new Date('2026-01-01T10:00:00Z') }
  const b = { userId: 'b', finalScoreSeconds: 600, experimentFinishedAt: new Date('2026-01-01T11:00:00Z') }
  const c = { userId: 'c', finalScoreSeconds: 700, experimentFinishedAt: new Date('2026-01-01T09:00:00Z') }
  const ranked = rankUserScores([a, b, c])
  assert.deepEqual(ranked.map(r => r.userId), ['b', 'c', 'a'])
})

test('rankUserScores: ties broken by earlier experimentFinishedAt', () => {
  const a = { userId: 'a', finalScoreSeconds: 600, experimentFinishedAt: new Date('2026-01-01T11:00:00Z') }
  const b = { userId: 'b', finalScoreSeconds: 600, experimentFinishedAt: new Date('2026-01-01T10:00:00Z') }
  const ranked = rankUserScores([a, b])
  assert.deepEqual(ranked.map(r => r.userId), ['b', 'a'])
})

test('isUserEligibleForLeaderboard: requires finishedAt and all dossiers completed', () => {
  const eligible = isUserEligibleForLeaderboard({
    experimentFinishedAt: new Date(),
    completedDossierIds: new Set(['d1', 'd2']),
    allDossierIds: new Set(['d1', 'd2'])
  })
  assert.equal(eligible, true)
})

test('isUserEligibleForLeaderboard: false when finishedAt is null', () => {
  const eligible = isUserEligibleForLeaderboard({
    experimentFinishedAt: null,
    completedDossierIds: new Set(['d1', 'd2']),
    allDossierIds: new Set(['d1', 'd2'])
  })
  assert.equal(eligible, false)
})

test('isUserEligibleForLeaderboard: false when a dossier is missing a COMPLETED session', () => {
  const eligible = isUserEligibleForLeaderboard({
    experimentFinishedAt: new Date(),
    completedDossierIds: new Set(['d1']),
    allDossierIds: new Set(['d1', 'd2'])
  })
  assert.equal(eligible, false)
})

test('isUserEligibleForLeaderboard: extra completed dossier ids are tolerated', () => {
  const eligible = isUserEligibleForLeaderboard({
    experimentFinishedAt: new Date(),
    completedDossierIds: new Set(['d1', 'd2', 'd3']),
    allDossierIds: new Set(['d1', 'd2'])
  })
  assert.equal(eligible, true)
})
