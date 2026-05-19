/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  buildFullExperimentCsvData,
  buildFullExperimentExportPaths,
} = require('./export')

test('buildFullExperimentExportPaths uses participant and UTC timestamp', () => {
  const result = buildFullExperimentExportPaths('participant001', new Date('2026-04-28T15:30:45Z'))

  assert.deepEqual(result, {
    folderName: 'participant001_20260428_153045',
    csvFileName: 'participant001_20260428_153045_full_experiment.csv',
    pdfFileName: 'participant001_20260428_153045_full_experiment.pdf'
  })
})

test('buildFullExperimentCsvData combines baseline dossier and end questionnaire columns', () => {
  const result = buildFullExperimentCsvData({
    participantId: 'participant001',
    baselineQuestionnaire: {
      age: 30,
      gender: 'F',
      study: 'Computer Science',
      work: 'Office work',
      computerUse: 'Usually',
      dominantHand: 'Right',
      wearGlasses: 'Yes',
      drowsiness: 'Not Drowsy',
      hunger: 'Not Hungry',
      timeSinceSmoke: '< 15 min',
      timeSinceCaffeine: '< 15 min',
      timeSinceAlcohol: '< 15 min',
      timeSinceActivity: '< 15 min',
      timeSinceStress: '< 15 min',
      heartDisease: 'No',
      heartMedicine: 'No'
    },
    dossiers: [{
      orderIndex: 1,
      dossierName: 'Dossier A',
      sessionStatus: 'COMPLETED',
      elapsedTimeSecs: 120,
      startedAt: '',
      remainingTime: 0,
      cases: [{
        caseNumber: '1.1',
        decision: 'APPROVE',
        verdictMode: 'NO_RULES_BREACHED',
        breachedRuleIds: [],
        timeSpentSecs: 10,
        likertScaleCase10: 7,
        correctDecision: 'APPROVE',
        failedRule: '',
        lapsCount: 0,
        laps: [],
        decisionCorrect: false,
        rulesCorrect: false,
        isCorrect: false,
        interruptionFlag: false,
        remainingTime: 0,
        createdAt: '',
        ruleResults: [],
        visibleData: '',
        attachments: ''
      }],
      nasaTlx: {
        mentalDemand: 10,
        physicalDemand: 20,
        temporalDemand: 30,
        performance: 40,
        effort: 50,
        frustration: 60,
        mentalWeight: 1,
        physicalWeight: 2,
        temporalWeight: 3,
        performanceWeight: 4,
        effortWeight: 5,
        frustrationWeight: 0,
        overallScore: 25
      }
    }],
    endQuestionnaire: {
      date: '2026-04-28',
      time: '15:30',
      participantNumber: 'participant001',
      expertiseFrequency: 'Usually',
      willingnessRepetitiveTasks: 5,
      willingnessDifferentTasks: 4,
      learningImprovement: 'Totally Sure',
      stressSelfFeeling: 2,
      taskDelegatedPreference: 'Support',
      stressfulFeature: 'Interruptions',
      internalLocusResponses: Array.from({ length: 28 }, (_, index) => ['A', 'B', 'C', 'D', 'E'][index % 5]),
      comments: 'All good',
      email: 'participant@example.com'
    }
  })

  assert.equal(result.headers[0], 'Participant_ID')
  assert.equal(result.headers.includes('Dossier_1_Name'), true)
  assert.equal(result.headers.includes('Dossier_1_Case_1_1_Decision'), true)
  assert.equal(result.headers.includes('Dossier_1_Case_1_1_Correct_Rules_Count'), true)
  assert.equal(result.headers.includes('Dossier_1_Case_1_1_Total_Rules_Count'), true)
  assert.equal(result.headers.includes('Dossier_1_Case_1_1_Case_Accuracy'), true)
  assert.equal(result.headers.includes('Dossier_1_Case_1_1_Case_Performance'), true)
  assert.equal(result.headers.includes('Dossier_1_NASA_OverallScore'), true)
  assert.equal(result.headers.includes('Dossier_1_Dossier_Accuracy'), true)
  assert.equal(result.headers.includes('Dossier_1_Dossier_Performance'), true)
  assert.equal(result.headers.includes('End_ParticipantNumber'), true)
  assert.equal(result.headers.includes('End_Comments'), true)
  assert.equal(result.headers.includes('Participant_Email'), true)
  assert.equal(result.headers.at(-4), 'Global_Accuracy')
  assert.equal(result.headers.at(-3), 'Global_Performance')
  assert.equal(result.headers.at(-2), 'Total_Time_Secs')
  assert.equal(result.headers.at(-1), 'Experiment_Finished_At')
  assert.equal(result.row[0], 'participant001')
  assert.equal(result.headers.length, result.row.length)
})
