type BaselineQuestionnaire = {
  age: number
  gender: string
  study: string
  work: string
  computerUse: string
  dominantHand: string
  wearGlasses: string
  drowsiness: string
  hunger: string
  timeSinceSmoke: string
  timeSinceCaffeine: string
  timeSinceAlcohol: string
  timeSinceActivity: string
  timeSinceStress: string
  heartDisease: string
  heartMedicine: string
}

type DossierCase = {
  caseNumber: string
  decision: string
  verdictMode: string
  breachedRuleIds: string[]
  timeSpentSecs: number
  likertScaleCase10: number | string
  correctDecision: string
  failedRule: string
  correctRulesCount?: number
  totalRulesCount?: number
  caseAccuracy?: number
  casePerformance?: number
  lapsCount: number
  laps: { lapNumber: number; sessionTimeSecs: number }[]
  decisionCorrect: boolean
  rulesCorrect: boolean
  isCorrect: boolean
  interruptionFlag: boolean
  remainingTime: number
  createdAt: string
  ruleResults: { ruleId: string; userMark: string; correctMark: string; isCorrect: boolean }[]
  visibleData: string
  attachments: string
}

type RuleResult = { ruleId: string; userMark: string; correctMark: string; isCorrect: boolean }

type DossierExport = {
  orderIndex: number
  dossierName: string
  sessionStatus: string
  elapsedTimeSecs: number
  startedAt: string
  dossierAccuracy?: number
  dossierPerformance?: number
  cases: DossierCase[]
  nasaTlx: {
    mentalDemand: number
    physicalDemand: number
    temporalDemand: number
    performance: number
    effort: number
    frustration: number
    mentalWeight: number
    physicalWeight: number
    temporalWeight: number
    performanceWeight: number
    effortWeight: number
    frustrationWeight: number
    overallScore: number
  }
}

type EndQuestionnaire = {
  date: string
  time: string
  participantNumber: string
  expertiseFrequency: string
  willingnessRepetitiveTasks: number | string
  willingnessDifferentTasks: number | string
  learningImprovement: string
  stressSelfFeeling: number | string
  taskDelegatedPreference: string
  stressfulFeature: string
  internalLocusResponses: string[]
  internalControlScore: number
  comments: string
  email?: string | null
}

type CsvCellValue = string | number | null | undefined

const csvCell = (value: CsvCellValue) => {
  const text = String(value ?? '').replace(/\r?\n/g, ' ')
  return `"${text.replace(/"/g, '""')}"`
}

const formatTimestamp = (date: Date) => {
  const pad = (value: number) => String(value).padStart(2, '0')
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate())
  ].join('') + `_${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`
}

const normalizeHeaderToken = (value: string) => value.replace(/[^a-zA-Z0-9]+/g, '_')

export function buildFullExperimentExportPaths(participantId: string, createdAt: Date) {
  const timestamp = formatTimestamp(createdAt)
  const folderName = `${participantId}_${timestamp}`

  return {
    folderName,
    csvFileName: `${folderName}_full_experiment.csv`,
    pdfFileName: `${folderName}_full_experiment.pdf`
  }
}

const formatDecimal = (value: number | undefined | null, digits = 4): number | string => {
  if (value === undefined || value === null || Number.isNaN(value)) return ''
  return Number(value.toFixed(digits))
}

export function buildFullExperimentCsvData(input: {
  participantId: string
  baselineQuestionnaire: BaselineQuestionnaire
  dossiers: DossierExport[]
  endQuestionnaire: EndQuestionnaire
  globalAccuracy?: number
  globalPerformance?: number
  totalTimeSecs?: number
  experimentFinishedAt?: string
}) {
  const headers = [
    'Participant_ID', 'Age', 'Gender', 'Study', 'Current_Work', 'Computer_Use',
    'Dominant_Hand', 'Wear_Glasses', 'Drowsiness', 'Hunger',
    'Time_Since_Smoke', 'Time_Since_Caffeine', 'Time_Since_Alcohol', 'Time_Since_Activity', 'Time_Since_Stress',
    'Heart_Disease', 'Heart_Medicine'
  ]

  const row = [
    input.participantId,
    input.baselineQuestionnaire.age,
    input.baselineQuestionnaire.gender,
    input.baselineQuestionnaire.study,
    input.baselineQuestionnaire.work,
    input.baselineQuestionnaire.computerUse,
    input.baselineQuestionnaire.dominantHand,
    input.baselineQuestionnaire.wearGlasses,
    input.baselineQuestionnaire.drowsiness,
    input.baselineQuestionnaire.hunger,
    input.baselineQuestionnaire.timeSinceSmoke,
    input.baselineQuestionnaire.timeSinceCaffeine,
    input.baselineQuestionnaire.timeSinceAlcohol,
    input.baselineQuestionnaire.timeSinceActivity,
    input.baselineQuestionnaire.timeSinceStress,
    input.baselineQuestionnaire.heartDisease,
    input.baselineQuestionnaire.heartMedicine
  ]

  const globalMaxLaps = Math.max(
    ...input.dossiers.flatMap(d => d.cases.map(c => c.laps.length)),
    0
  )

  const globalMaxRules = Math.max(
    ...input.dossiers.flatMap(d => d.cases.map(c => c.ruleResults.length)),
    0
  )

  input.dossiers.forEach((dossier) => {
    headers.push(
      `Dossier_${dossier.orderIndex}_Name`,
      `Dossier_${dossier.orderIndex}_Session_Status`,
      `Dossier_${dossier.orderIndex}_Total_Elapsed_Time_Secs`,
      `Dossier_${dossier.orderIndex}_Session_Started_At`
    )
    row.push(dossier.dossierName, dossier.sessionStatus, dossier.elapsedTimeSecs, dossier.startedAt)

    dossier.cases.forEach((caseItem) => {
      const caseToken = normalizeHeaderToken(caseItem.caseNumber)
      headers.push(
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Decision`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Verdict_Mode`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Breached_Rule_IDs`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_TimeSpent_Secs`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Likert_Case_10`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Correct_Decision`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Failed_Rule`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Correct_Rules_Count`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Total_Rules_Count`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Case_Accuracy`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Case_Performance`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Laps_Count`,
        ...Array.from({ length: globalMaxLaps }, (_, i) =>
          `Dossier_${dossier.orderIndex}_Case_${caseToken}_Lap_${i + 1}_Secs`
        ),
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_DecisionCorrect`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_RulesCorrect`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_IsCorrect`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Interrupted`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_RemainingTime_Secs`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_CreatedAt`,
        ...Array.from({ length: globalMaxRules }, (_, i) =>
          `Dossier_${dossier.orderIndex}_Case_${caseToken}_Rule_${i + 1}_UserMark`
        ),
        ...Array.from({ length: globalMaxRules }, (_, i) =>
          `Dossier_${dossier.orderIndex}_Case_${caseToken}_Rule_${i + 1}_CorrectMark`
        ),
        ...Array.from({ length: globalMaxRules }, (_, i) =>
          `Dossier_${dossier.orderIndex}_Case_${caseToken}_Rule_${i + 1}_IsCorrect`
        ),
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_VisibleData`,
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_Attachments`
      )
      row.push(
        caseItem.decision,
        caseItem.verdictMode,
        caseItem.breachedRuleIds.join(';'),
        caseItem.timeSpentSecs,
        caseItem.likertScaleCase10,
        caseItem.correctDecision,
        caseItem.failedRule,
        caseItem.correctRulesCount ?? '',
        caseItem.totalRulesCount ?? '',
        formatDecimal(caseItem.caseAccuracy),
        formatDecimal(caseItem.casePerformance),
        caseItem.lapsCount,
        ...Array.from({ length: globalMaxLaps }, (_, i) => {
          const lap = caseItem.laps[i]
          return lap ? lap.sessionTimeSecs : ''
        }),
        caseItem.decisionCorrect ? 'TRUE' : 'FALSE',
        caseItem.rulesCorrect ? 'TRUE' : 'FALSE',
        caseItem.isCorrect ? 'TRUE' : 'FALSE',
        caseItem.interruptionFlag ? 'TRUE' : 'FALSE',
        caseItem.remainingTime,
        caseItem.createdAt,
        ...Array.from({ length: globalMaxRules }, (_, i) => caseItem.ruleResults[i]?.userMark ?? ''),
        ...Array.from({ length: globalMaxRules }, (_, i) => caseItem.ruleResults[i]?.correctMark ?? ''),
        ...Array.from({ length: globalMaxRules }, (_, i) => caseItem.ruleResults[i]?.isCorrect === undefined ? '' : (caseItem.ruleResults[i].isCorrect ? 'TRUE' : 'FALSE')),
        csvCell(caseItem.visibleData),
        csvCell(caseItem.attachments)
      )
    })

    headers.push(
      `Dossier_${dossier.orderIndex}_NASA_MentalDemand`,
      `Dossier_${dossier.orderIndex}_NASA_PhysicalDemand`,
      `Dossier_${dossier.orderIndex}_NASA_TemporalDemand`,
      `Dossier_${dossier.orderIndex}_NASA_Performance`,
      `Dossier_${dossier.orderIndex}_NASA_Effort`,
      `Dossier_${dossier.orderIndex}_NASA_Frustration`,
      `Dossier_${dossier.orderIndex}_NASA_MentalWeight`,
      `Dossier_${dossier.orderIndex}_NASA_PhysicalWeight`,
      `Dossier_${dossier.orderIndex}_NASA_TemporalWeight`,
      `Dossier_${dossier.orderIndex}_NASA_PerformanceWeight`,
      `Dossier_${dossier.orderIndex}_NASA_EffortWeight`,
      `Dossier_${dossier.orderIndex}_NASA_FrustrationWeight`,
      `Dossier_${dossier.orderIndex}_NASA_OverallScore`
    )
    row.push(
      dossier.nasaTlx.mentalDemand,
      dossier.nasaTlx.physicalDemand,
      dossier.nasaTlx.temporalDemand,
      dossier.nasaTlx.performance,
      dossier.nasaTlx.effort,
      dossier.nasaTlx.frustration,
      dossier.nasaTlx.mentalWeight,
      dossier.nasaTlx.physicalWeight,
      dossier.nasaTlx.temporalWeight,
      dossier.nasaTlx.performanceWeight,
      dossier.nasaTlx.effortWeight,
      dossier.nasaTlx.frustrationWeight,
      dossier.nasaTlx.overallScore
    )

    headers.push(
      `Dossier_${dossier.orderIndex}_Dossier_Accuracy`,
      `Dossier_${dossier.orderIndex}_Dossier_Performance`
    )
    row.push(
      formatDecimal(dossier.dossierAccuracy),
      formatDecimal(dossier.dossierPerformance)
    )
  })

  headers.push(
    'End_Date',
    'End_Time',
    'End_ParticipantNumber',
    'End_ExpertiseFrequency',
    'End_WillingnessRepetitiveTasks',
    'End_WillingnessDifferentTasks',
    'End_LearningImprovement',
    'End_StressSelfFeeling',
    'End_TaskDelegatedPreference',
    'End_StressfulFeature',
    ...Array.from({ length: 28 }, (_, index) => `End_InternalControl_${index + 1}`),
    'End_InternalControl_Score',
    'End_Comments',
    'Participant_Email'
  )

  row.push(
    input.endQuestionnaire.date,
    input.endQuestionnaire.time,
    input.endQuestionnaire.participantNumber,
    input.endQuestionnaire.expertiseFrequency,
    input.endQuestionnaire.willingnessRepetitiveTasks,
    input.endQuestionnaire.willingnessDifferentTasks,
    input.endQuestionnaire.learningImprovement,
    input.endQuestionnaire.stressSelfFeeling,
    input.endQuestionnaire.taskDelegatedPreference,
    input.endQuestionnaire.stressfulFeature,
    ...input.endQuestionnaire.internalLocusResponses,
    input.endQuestionnaire.internalControlScore,
    input.endQuestionnaire.comments,
    input.endQuestionnaire.email ?? ''
  )

  headers.push('Global_Accuracy', 'Global_Performance', 'Total_Time_Secs', 'Experiment_Finished_At')
  row.push(
    formatDecimal(input.globalAccuracy),
    formatDecimal(input.globalPerformance),
    input.totalTimeSecs ?? '',
    input.experimentFinishedAt ?? ''
  )

  return {
    headers,
    row,
    csvContent: `${headers.map(csvCell).join(',')}\n${row.map(csvCell).join(',')}`
  }
}
