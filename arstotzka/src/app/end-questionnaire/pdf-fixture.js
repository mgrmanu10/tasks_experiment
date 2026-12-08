/** A complete participant, as `buildFullExperimentPdf` receives it, for the PDF tests. */
const tlx = { mentalDemand: 60, physicalDemand: 20, temporalDemand: 55, performance: 40, effort: 65, frustration: 35,
  mentalWeight: 4, physicalWeight: 0, temporalWeight: 3, performanceWeight: 2, effortWeight: 4, frustrationWeight: 2, overallScore: 52.33 }

const KEYS = ['E_NI', 'E_I', 'D_NI', 'D_I']
const CALLS = ['International Mobility (Ph.D.)', 'Research Grant', 'Teaching Award']

const caseOf = (key, n, minute) => ({
  caseNumber: `${key}_1.${n}`, decision: 'DENIED', verdictMode: 'RULES', breachedRuleIds: ['R2'],
  // 41.48 s, 42.48 s and 43.48 s, which whole seconds would cut to 41, 42 and 43.
  timeSpentSecs: 40 + n, timeSpentMs: 40480 + n * 1000, mentalEffort: 6, correctDecision: 'DENIED', failedRule: 'R2',
  correctRulesCount: 2, totalRulesCount: 3, caseAccuracy: 2 / 3,
  lapsCount: 1, laps: [{ lapNumber: 1, sessionTimeSecs: 40 + n, sessionTimeMs: 40480 + n * 1000 }], decisionCorrect: true, rulesCorrect: false,
  isCorrect: false, interruptionFlag: key.endsWith('_I'), remainingTime: 100,
  createdAt: `2026-01-01T10:${String(minute).padStart(2, '0')}:00.000Z`,
  ruleResults: [{ ruleId: 'R1', userMark: 'PASS', correctMark: 'PASS', isCorrect: true }],
  visibleData: '', attachments: ''
})

const dossiers = Array.from({ length: 12 }, (_, i) => {
  const key = `${Math.floor(i / 4) + 1}_${KEYS[i % 4]}_${CALLS[Math.floor(i / 4)]}`
  return {
    orderIndex: i + 1, dossierKey: key, dossierName: `Exp 24-${String(i + 1).padStart(3, '0')}`,
    sessionStatus: 'FINISHED', elapsedTimeSecs: 300, startedAt: '2026-01-01T10:00:00.000Z',
    finishedAt: '2026-01-01T10:05:00.000Z', remainingTime: 60,
    dossierAccuracy: 0.1 * (i % 10),
    // As scoring gives them for its three cases: 2 of 3 rules each, and 41.48 + 42.48 + 43.48 s.
    correctRules: 6, totalRules: 9, timeMs: 127440,
    cases: [1, 2, 3].map(n => caseOf(`${Math.floor(i / 4) + 1}_${KEYS[i % 4]}`, n, i * 4 + n)),
    nasaTlx: tlx
  }
})

const pdfInput = {
  participantNumber: 'P01', participantId: 'test-participant', version: 'A', language: 'en',
  baselineQuestionnaire: { age: 30, gender: 'F', study: 'PhD', work: 'Research', computerUse: 'Daily',
    dominantHand: 'Right', wearGlasses: 'No', drowsiness: 'Low', hunger: 'Low', timeSinceSmoke: 'Never',
    timeSinceCaffeine: '2h', timeSinceAlcohol: '1d', timeSinceActivity: '3h', timeSinceStress: '1d' },
  dossiers,
  endQuestionnaire: null,
  // The 12 dossiers added up: 6 of 9 rules and 127440 ms each.
  globalAccuracy: 2 / 3, totalCorrectRules: 72, totalRules: 108, totalTimeMs: 1529280,
  experimentFinishedAt: '2026-01-01T11:00:00.000Z',
  events: []
}

module.exports = { pdfInput }
