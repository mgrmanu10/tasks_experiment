/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  buildFullExperimentCsvData,
  buildFullExperimentExportPaths,
  parseFullExperimentCsv,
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
        mentalEffort: 7,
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

function minimalExportInput (nasaTlx) {
  return {
    participantId: 'participant001',
    baselineQuestionnaire: {
      age: 30, gender: 'F', study: 'CS', work: 'w', computerUse: 'Usually', dominantHand: 'Right',
      wearGlasses: 'No', drowsiness: 'Not Drowsy', hunger: 'Not Hungry', timeSinceSmoke: '', timeSinceCaffeine: '',
      timeSinceAlcohol: '', timeSinceActivity: '', timeSinceStress: ''
    },
    dossiers: [{
      orderIndex: 1, dossierName: 'Dossier A', sessionStatus: 'COMPLETED', elapsedTimeSecs: 120,
      startedAt: '', finishedAt: '', remainingTime: 0,
      cases: [],
      nasaTlx
    }]
  }
}

const ZERO_TLX = {
  mentalDemand: 0, physicalDemand: 0, temporalDemand: 0, performance: 0, effort: 0, frustration: 0,
  mentalWeight: 0, physicalWeight: 0, temporalWeight: 0, performanceWeight: 0, effortWeight: 0, frustrationWeight: 0,
  overallScore: 0
}

// #63: the writer and the reader of the wide CSV have to name the rating the same way.
test('the wide CSV carries the mental-effort rating of a case, and reads it back', () => {
  const input = minimalExportInput(null)
  input.dossiers[0].cases = [{
    caseNumber: '1.1', decision: 'APPROVE', verdictMode: 'NO_RULES_BREACHED', breachedRuleIds: [], timeSpentSecs: 10,
    mentalEffort: 7, correctDecision: 'APPROVE', failedRule: '', lapsCount: 0, laps: [], decisionCorrect: true,
    rulesCorrect: true, isCorrect: true, interruptionFlag: false, remainingTime: 0, createdAt: '', ruleResults: [],
    visibleData: '', attachments: ''
  }]
  const { headers, row, csvContent } = buildFullExperimentCsvData(input)

  assert.deepEqual(headers.filter(h => /mental_effort/i.test(h)), ['Dossier_1_Case_1_1_Mental_Effort'])
  assert.equal(String(row[headers.indexOf('Dossier_1_Case_1_1_Mental_Effort')]), '7')
  assert.deepEqual(headers.filter(h => /likert/i.test(h)), [])
  assert.equal(String(parseFullExperimentCsv(csvContent).dossiers[0].cases[0].mentalEffort), '7')
})

test('a missing NASA-TLX is written as empty cells, not zeros', () => {
  const { headers, row } = buildFullExperimentCsvData(minimalExportInput(null))
  const cell = name => row[headers.indexOf(name)]
  assert.equal(cell('Dossier_1_NASA_MentalDemand'), '')
  assert.equal(cell('Dossier_1_NASA_OverallScore'), '')
  assert.equal(headers.length, row.length)
})

test('reading the wide CSV back treats empty and all-zero NASA-TLX blocks as missing', () => {
  const missing = parseFullExperimentCsv(buildFullExperimentCsvData(minimalExportInput(null)).csvContent)
  assert.equal(missing.dossiers[0].nasaTlx, null)

  // Exports written before this fix filled missing questionnaires with zeros.
  const legacyZeros = parseFullExperimentCsv(buildFullExperimentCsvData(minimalExportInput(ZERO_TLX)).csvContent)
  assert.equal(legacyZeros.dossiers[0].nasaTlx, null)

  const real = { ...ZERO_TLX, mentalDemand: 70, mentalWeight: 5, temporalWeight: 10, overallScore: 23.33 }
  const stored = parseFullExperimentCsv(buildFullExperimentCsvData(minimalExportInput(real)).csvContent)
  assert.equal(stored.dossiers[0].nasaTlx.mentalDemand, 70)
  assert.equal(stored.dossiers[0].nasaTlx.temporalWeight, 10)
})
