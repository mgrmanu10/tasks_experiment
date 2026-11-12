type BaselineQuestionnaire = {
  age: number
  gender: string
  motherLanguage: string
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
  finishedAt: string
  remainingTime: number
  dossierAccuracy?: number
  dossierPerformance?: number
  cases: DossierCase[]
  /** Null when no NASA-TLX was stored for the dossier: written as empty cells, never zeros. */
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
  } | null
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
  endQuestionnaire?: EndQuestionnaire | null
  globalAccuracy?: number
  globalPerformance?: number
  totalTimeSecs?: number
  experimentFinishedAt?: string
}) {
  const headers = [
    'Participant_ID', 'Age', 'Gender', 'Mother_Language', 'Study', 'Current_Work', 'Computer_Use',
    'Dominant_Hand', 'Wear_Glasses', 'Drowsiness', 'Hunger',
    'Time_Since_Smoke', 'Time_Since_Caffeine', 'Time_Since_Alcohol', 'Time_Since_Activity', 'Time_Since_Stress'
  ]

  const row = [
    input.participantId,
    input.baselineQuestionnaire.age,
    input.baselineQuestionnaire.gender,
    input.baselineQuestionnaire.motherLanguage,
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
    input.baselineQuestionnaire.timeSinceStress
  ]

  const filteredDossiers = input.dossiers.filter(d => d.dossierName !== 'B_T_Identities')

  const globalMaxLaps = Math.max(
    ...filteredDossiers.flatMap(d => d.cases.map(c => c.laps.length)),
    0
  )

  const globalMaxRules = Math.max(
    ...filteredDossiers.flatMap(d => d.cases.map(c => c.ruleResults.length)),
    0
  )

  filteredDossiers.forEach((dossier) => {
    headers.push(
      `Dossier_${dossier.orderIndex}_Name`,
      `Dossier_${dossier.orderIndex}_Session_Status`,
      `Dossier_${dossier.orderIndex}_Total_Elapsed_Time_Secs`,
      `Dossier_${dossier.orderIndex}_Session_Started_At`,
      `Dossier_${dossier.orderIndex}_Session_Finished_At`,
      `Dossier_${dossier.orderIndex}_Remaining_Time_Secs`
    )
    row.push(dossier.dossierName, dossier.sessionStatus, dossier.elapsedTimeSecs, dossier.startedAt, dossier.finishedAt, dossier.remainingTime)

    dossier.cases.forEach((caseItem) => {
      const caseToken = normalizeHeaderToken(caseItem.caseNumber)
      headers.push(
        `Dossier_${dossier.orderIndex}_Case_${caseToken}_CaseNumber`,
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
        caseItem.caseNumber,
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
    const tlx = dossier.nasaTlx
    row.push(
      ...(tlx
        ? [
            tlx.mentalDemand, tlx.physicalDemand, tlx.temporalDemand,
            tlx.performance, tlx.effort, tlx.frustration,
            tlx.mentalWeight, tlx.physicalWeight, tlx.temporalWeight,
            tlx.performanceWeight, tlx.effortWeight, tlx.frustrationWeight,
            tlx.overallScore
          ]
        : Array(13).fill(''))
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

  if (input.endQuestionnaire) {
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
  }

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

function splitCsvLine(line: string): string[] {
  const cells: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        current += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === ',') {
        cells.push(current)
        current = ''
      } else {
        current += ch
      }
    }
  }
  cells.push(current)
  return cells
}

function numVal(v: string): number {
  const n = Number(v)
  return Number.isNaN(n) ? 0 : n
}

function optNum(v: string): number | undefined {
  if (v === '' || v === undefined) return undefined
  const n = Number(v)
  return Number.isNaN(n) ? undefined : n
}

function boolVal(v: string): boolean {
  return v.toUpperCase() === 'TRUE'
}

export function parseFullExperimentCsv(csvContent: string): {
  participantNumber: string
  participantId: string
  baselineQuestionnaire: BaselineQuestionnaire
  dossiers: DossierExport[]
  endQuestionnaire: EndQuestionnaire
  globalAccuracy?: number
  globalPerformance?: number
  totalTimeSecs?: number
  experimentFinishedAt?: string
} | null {
  try {
    const lines = csvContent.trim().split('\n')
    if (lines.length < 2) return null

    const headers = splitCsvLine(lines[0])
    const row = splitCsvLine(lines[1])

    const cellMap = new Map<string, string>()
    headers.forEach((h, i) => cellMap.set(h, row[i] ?? ''))

    const get = (name: string) => cellMap.get(name) ?? ''

    const participantId = get('Participant_ID')

    const baselineQuestionnaire: BaselineQuestionnaire = {
      age: numVal(get('Age')),
      gender: get('Gender'),
      motherLanguage: get('Mother_Language'),
      study: get('Study'),
      work: get('Current_Work'),
      computerUse: get('Computer_Use'),
      dominantHand: get('Dominant_Hand'),
      wearGlasses: get('Wear_Glasses'),
      drowsiness: get('Drowsiness'),
      hunger: get('Hunger'),
      timeSinceSmoke: get('Time_Since_Smoke'),
      timeSinceCaffeine: get('Time_Since_Caffeine'),
      timeSinceAlcohol: get('Time_Since_Alcohol'),
      timeSinceActivity: get('Time_Since_Activity'),
      timeSinceStress: get('Time_Since_Stress')
    }

    let dossierCount = 0
    while (cellMap.has(`Dossier_${dossierCount + 1}_Name`)) dossierCount++

    const dossiers: DossierExport[] = []

    for (let di = 1; di <= dossierCount; di++) {
      const dPrefix = `Dossier_${di}`

      const caseTokens: string[] = []
      const casePattern = new RegExp(`^${dPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_Case_(.+)_CaseNumber$`)
      for (const h of headers) {
        const m = h.match(casePattern)
        if (m && !caseTokens.includes(m[1])) caseTokens.push(m[1])
      }

      const cases: DossierCase[] = caseTokens.map(caseToken => {
        const cPrefix = `${dPrefix}_Case_${caseToken}`

        let lc = 0
        while (cellMap.has(`${cPrefix}_Lap_${lc + 1}_Secs`)) lc++

        let rc = 0
        while (cellMap.has(`${cPrefix}_Rule_${rc + 1}_UserMark`)) rc++

        const laps: { lapNumber: number; sessionTimeSecs: number }[] = []
        for (let li = 1; li <= lc; li++) {
          const v = get(`${cPrefix}_Lap_${li}_Secs`)
          if (v !== '') laps.push({ lapNumber: li, sessionTimeSecs: numVal(v) })
        }

        const ruleResults: RuleResult[] = []
        for (let ri = 1; ri <= rc; ri++) {
          const um = get(`${cPrefix}_Rule_${ri}_UserMark`)
          const cm = get(`${cPrefix}_Rule_${ri}_CorrectMark`)
          const icStr = get(`${cPrefix}_Rule_${ri}_IsCorrect`)
          if (um || cm || icStr) {
            ruleResults.push({ ruleId: `Rule_${ri}`, userMark: um, correctMark: cm, isCorrect: boolVal(icStr) })
          }
        }

        const breachedRaw = get(`${cPrefix}_Breached_Rule_IDs`)
        const breachedRuleIds = breachedRaw ? breachedRaw.split(';').filter(Boolean) : []

        return {
          caseNumber: get(`${cPrefix}_CaseNumber`),
          decision: get(`${cPrefix}_Decision`),
          verdictMode: get(`${cPrefix}_Verdict_Mode`),
          breachedRuleIds,
          timeSpentSecs: numVal(get(`${cPrefix}_TimeSpent_Secs`)),
          likertScaleCase10: get(`${cPrefix}_Likert_Case_10`),
          correctDecision: get(`${cPrefix}_Correct_Decision`),
          failedRule: get(`${cPrefix}_Failed_Rule`),
          correctRulesCount: optNum(get(`${cPrefix}_Correct_Rules_Count`)),
          totalRulesCount: optNum(get(`${cPrefix}_Total_Rules_Count`)),
          caseAccuracy: optNum(get(`${cPrefix}_Case_Accuracy`)),
          casePerformance: optNum(get(`${cPrefix}_Case_Performance`)),
          lapsCount: numVal(get(`${cPrefix}_Laps_Count`)),
          laps,
          decisionCorrect: boolVal(get(`${cPrefix}_DecisionCorrect`)),
          rulesCorrect: boolVal(get(`${cPrefix}_RulesCorrect`)),
          isCorrect: boolVal(get(`${cPrefix}_IsCorrect`)),
          interruptionFlag: boolVal(get(`${cPrefix}_Interrupted`)),
          remainingTime: numVal(get(`${cPrefix}_RemainingTime_Secs`)),
          createdAt: get(`${cPrefix}_CreatedAt`),
          ruleResults,
          visibleData: get(`${cPrefix}_VisibleData`),
          attachments: get(`${cPrefix}_Attachments`)
        }
      })

      dossiers.push({
        orderIndex: di,
        dossierName: get(`${dPrefix}_Name`),
        sessionStatus: get(`${dPrefix}_Session_Status`),
        elapsedTimeSecs: numVal(get(`${dPrefix}_Total_Elapsed_Time_Secs`)),
        startedAt: get(`${dPrefix}_Session_Started_At`),
        finishedAt: get(`${dPrefix}_Session_Finished_At`),
        remainingTime: numVal(get(`${dPrefix}_Remaining_Time_Secs`)),
        dossierAccuracy: optNum(get(`${dPrefix}_Dossier_Accuracy`)),
        dossierPerformance: optNum(get(`${dPrefix}_Dossier_Performance`)),
        cases,
        nasaTlx: (() => {
          const tlx = {
            mentalDemand: numVal(get(`${dPrefix}_NASA_MentalDemand`)),
            physicalDemand: numVal(get(`${dPrefix}_NASA_PhysicalDemand`)),
            temporalDemand: numVal(get(`${dPrefix}_NASA_TemporalDemand`)),
            performance: numVal(get(`${dPrefix}_NASA_Performance`)),
            effort: numVal(get(`${dPrefix}_NASA_Effort`)),
            frustration: numVal(get(`${dPrefix}_NASA_Frustration`)),
            mentalWeight: numVal(get(`${dPrefix}_NASA_MentalWeight`)),
            physicalWeight: numVal(get(`${dPrefix}_NASA_PhysicalWeight`)),
            temporalWeight: numVal(get(`${dPrefix}_NASA_TemporalWeight`)),
            performanceWeight: numVal(get(`${dPrefix}_NASA_PerformanceWeight`)),
            effortWeight: numVal(get(`${dPrefix}_NASA_EffortWeight`)),
            frustrationWeight: numVal(get(`${dPrefix}_NASA_FrustrationWeight`)),
            overallScore: numVal(get(`${dPrefix}_NASA_OverallScore`))
          }
          // Real questionnaires have weights summing to 15. Empty cells, or the all-zero
          // rows older exports wrote for missing ones, are a missing NASA-TLX.
          const weightSum = tlx.mentalWeight + tlx.physicalWeight + tlx.temporalWeight
            + tlx.performanceWeight + tlx.effortWeight + tlx.frustrationWeight
          return weightSum > 0 ? tlx : null
        })()
      })
    }

    const internalLocusResponses: string[] = []
    for (let i = 1; i <= 28; i++) {
      internalLocusResponses.push(get(`End_InternalControl_${i}`))
    }

    const endQuestionnaire: EndQuestionnaire = {
      date: get('End_Date'),
      time: get('End_Time'),
      participantNumber: get('End_ParticipantNumber'),
      expertiseFrequency: get('End_ExpertiseFrequency'),
      willingnessRepetitiveTasks: get('End_WillingnessRepetitiveTasks'),
      willingnessDifferentTasks: get('End_WillingnessDifferentTasks'),
      learningImprovement: get('End_LearningImprovement'),
      stressSelfFeeling: get('End_StressSelfFeeling'),
      taskDelegatedPreference: get('End_TaskDelegatedPreference'),
      stressfulFeature: get('End_StressfulFeature'),
      internalLocusResponses,
      internalControlScore: numVal(get('End_InternalControl_Score')),
      comments: get('End_Comments'),
      email: get('Participant_Email') || null
    }

    return {
      participantNumber: endQuestionnaire.participantNumber || participantId,
      participantId,
      baselineQuestionnaire,
      dossiers,
      endQuestionnaire,
      globalAccuracy: optNum(get('Global_Accuracy')),
      globalPerformance: optNum(get('Global_Performance')),
      totalTimeSecs: optNum(get('Total_Time_Secs')),
      experimentFinishedAt: get('Experiment_Finished_At') || undefined
    }
  } catch (err) {
    console.error('Error parsing full experiment CSV:', err)
    return null
  }
}
