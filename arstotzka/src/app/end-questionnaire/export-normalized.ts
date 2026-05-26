import { INTERNAL_CONTROL_ITEMS, INTERNAL_CONTROL_ITEMS_ES, INTERNAL_CONTROL_ITEMS_DE, INTERNAL_CONTROL_ITEMS_IT, INTERNAL_CONTROL_ITEMS_FR } from './schema'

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

type RuleResult = { ruleId: string; userMark: string; correctMark: string; isCorrect: boolean }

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
  ruleResults: RuleResult[]
  visibleData: string
  attachments: string
}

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

type FullExperimentInput = {
  participantId: string
  baselineQuestionnaire: BaselineQuestionnaire
  dossiers: DossierExport[]
  endQuestionnaire?: EndQuestionnaire | null
  globalAccuracy?: number
  globalPerformance?: number
  totalTimeSecs?: number
  experimentFinishedAt?: string
}

const csvCell = (value: unknown): string => {
  const text = String(value ?? '').replace(/\r?\n/g, ' ')
  return `"${text.replace(/"/g, '""')}"`
}

const formatDecimal = (value: number | undefined | null, digits = 4): number | string => {
  if (value === undefined || value === null || Number.isNaN(value)) return ''
  return Number(value.toFixed(digits))
}

const boolStr = (value: boolean): string => (value ? 'TRUE' : 'FALSE')

function buildCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(csvCell).join(',')]
  for (const row of rows) {
    lines.push(row.map(csvCell).join(','))
  }
  return lines.join('\n')
}

export function buildBaselineCsv(input: FullExperimentInput): string {
  const b = input.baselineQuestionnaire
  const headers = [
    'Participant_ID', 'Age', 'Gender', 'Mother_Language', 'Study', 'Current_Work',
    'Computer_Use', 'Dominant_Hand', 'Wear_Glasses', 'Drowsiness', 'Hunger',
    'Time_Since_Smoke', 'Time_Since_Caffeine', 'Time_Since_Alcohol',
    'Time_Since_Activity', 'Time_Since_Stress'
  ]
  const row = [
    input.participantId, b.age, b.gender, b.motherLanguage, b.study, b.work,
    b.computerUse, b.dominantHand, b.wearGlasses, b.drowsiness, b.hunger,
    b.timeSinceSmoke, b.timeSinceCaffeine, b.timeSinceAlcohol,
    b.timeSinceActivity, b.timeSinceStress
  ]
  return buildCsv(headers, [row])
}

export function buildDossiersCsv(input: FullExperimentInput): string {
  const filtered = input.dossiers.filter(d => d.dossierName !== 'B_T_Identities')
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Dossier_Name', 'Session_Status',
    'Total_Elapsed_Time_Secs', 'Session_Started_At', 'Session_Finished_At', 'Remaining_Time_Secs',
    'Dossier_Accuracy', 'Dossier_Performance'
  ]
  const rows = filtered.map(d => [
    input.participantId, d.orderIndex, d.dossierName, d.sessionStatus,
    d.elapsedTimeSecs, d.startedAt, d.finishedAt, d.remainingTime,
    formatDecimal(d.dossierAccuracy), formatDecimal(d.dossierPerformance)
  ])
  return buildCsv(headers, rows)
}

export function buildCasesCsv(input: FullExperimentInput): string {
  const filtered = input.dossiers.filter(d => d.dossierName !== 'B_T_Identities')
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Case_Number',
    'Decision', 'Verdict_Mode', 'Breached_Rule_IDs',
    'TimeSpent_Secs', 'Likert_Case_10', 'Correct_Decision', 'Failed_Rule',
    'Correct_Rules_Count', 'Total_Rules_Count', 'Case_Accuracy', 'Case_Performance',
      'Laps_Count', 'DecisionCorrect', 'RulesCorrect', 'IsCorrect', 'Interrupted',
      'RemainingTime_Secs', 'CreatedAt', 'Attachments'
  ]
  const rows: unknown[][] = []
  for (const d of filtered) {
    for (const c of d.cases) {
      rows.push([
        input.participantId, d.orderIndex, c.caseNumber,
        c.decision, c.verdictMode, c.breachedRuleIds.join(';'),
        c.timeSpentSecs, String(c.likertScaleCase10 ?? ''), c.correctDecision, c.failedRule,
        c.correctRulesCount?.toString() ?? '', c.totalRulesCount?.toString() ?? '',
        formatDecimal(c.caseAccuracy), formatDecimal(c.casePerformance),
        c.lapsCount, boolStr(c.decisionCorrect), boolStr(c.rulesCorrect),
        boolStr(c.isCorrect), boolStr(c.interruptionFlag),
        c.remainingTime, c.createdAt, csvCell(c.attachments)
      ])
    }
  }
  return buildCsv(headers, rows)
}

export function buildCaseRulesCsv(input: FullExperimentInput): string {
  const filtered = input.dossiers.filter(d => d.dossierName !== 'B_T_Identities')
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Case_Number',
    'Rule_ID', 'UserMark', 'CorrectMark', 'IsCorrect'
  ]
  const rows: unknown[][] = []
  for (const d of filtered) {
    for (const c of d.cases) {
      for (const rr of c.ruleResults) {
        rows.push([
          input.participantId, d.orderIndex, c.caseNumber,
          rr.ruleId, rr.userMark, rr.correctMark, boolStr(rr.isCorrect)
        ])
      }
    }
  }
  return buildCsv(headers, rows)
}

export function buildCaseLapsCsv(input: FullExperimentInput): string {
  const filtered = input.dossiers.filter(d => d.dossierName !== 'B_T_Identities')
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Case_Number',
    'Lap_Number', 'Session_Time_Secs'
  ]
  const rows: unknown[][] = []
  for (const d of filtered) {
    for (const c of d.cases) {
      for (const lap of c.laps) {
        rows.push([
          input.participantId, d.orderIndex, c.caseNumber,
          lap.lapNumber, lap.sessionTimeSecs
        ])
      }
    }
  }
  return buildCsv(headers, rows)
}

export function buildNasaTlxCsv(input: FullExperimentInput): string {
  const filtered = input.dossiers.filter(d => d.dossierName !== 'B_T_Identities')
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex',
    'MentalDemand', 'PhysicalDemand', 'TemporalDemand', 'Performance', 'Effort', 'Frustration',
    'MentalWeight', 'PhysicalWeight', 'TemporalWeight',
    'PerformanceWeight', 'EffortWeight', 'FrustrationWeight',
    'OverallScore'
  ]
  const rows = filtered.map(d => {
    const t = d.nasaTlx
    return [
      input.participantId, d.orderIndex,
      t.mentalDemand, t.physicalDemand, t.temporalDemand, t.performance, t.effort, t.frustration,
      t.mentalWeight, t.physicalWeight, t.temporalWeight,
      t.performanceWeight, t.effortWeight, t.frustrationWeight,
      t.overallScore
    ]
  })
  return buildCsv(headers, rows)
}

export function buildEndQuestionnaireCsv(input: FullExperimentInput): string {
  if (!input.endQuestionnaire) return ''
  const eq = input.endQuestionnaire
  const iciHeaders = Array.from({ length: 28 }, (_, i) => `ICI_Item_${i + 1}`)
  const headers = [
    'Participant_ID', 'Date', 'Time', 'ParticipantNumber',
    'ExpertiseFrequency', 'WillingnessRepetitiveTasks', 'WillingnessDifferentTasks',
    'LearningImprovement', 'StressSelfFeeling', 'TaskDelegatedPreference',
    'StressfulFeature', ...iciHeaders, 'ICI_Score', 'Comments', 'Email'
  ]
  const row = [
    input.participantId, eq.date, eq.time, eq.participantNumber,
    eq.expertiseFrequency, String(eq.willingnessRepetitiveTasks), String(eq.willingnessDifferentTasks),
    eq.learningImprovement, String(eq.stressSelfFeeling), eq.taskDelegatedPreference,
    eq.stressfulFeature,
    ...Array.from({ length: 28 }, (_, i) => eq.internalLocusResponses[i] ?? ''),
    eq.internalControlScore, eq.comments, eq.email ?? ''
  ]
  return buildCsv(headers, [row])
}

export function buildIciCsv(input: FullExperimentInput, language: 'en' | 'es' | 'de' | 'it' | 'fr' = 'en'): string {
  if (!input.endQuestionnaire) return ''
  const items = language === 'es' ? INTERNAL_CONTROL_ITEMS_ES : language === 'de' ? INTERNAL_CONTROL_ITEMS_DE : language === 'it' ? INTERNAL_CONTROL_ITEMS_IT : language === 'fr' ? INTERNAL_CONTROL_ITEMS_FR : INTERNAL_CONTROL_ITEMS
  const headers = ['Participant_ID', 'Item_ID', 'Item_Text', 'Response']
  const rows = items.map((item, index) => [
    input.participantId, item.id, item.text,
    input.endQuestionnaire!.internalLocusResponses[index] ?? ''
  ])
  return buildCsv(headers, rows)
}

export function buildGlobalCsv(input: FullExperimentInput): string {
  const headers = [
    'Participant_ID', 'Global_Accuracy', 'Global_Performance',
    'Total_Time_Secs', 'Experiment_Finished_At'
  ]
  const row = [
    input.participantId,
    formatDecimal(input.globalAccuracy),
    formatDecimal(input.globalPerformance),
    input.totalTimeSecs ?? '',
    input.experimentFinishedAt ?? ''
  ]
  return buildCsv(headers, [row])
}

export interface NormalizedCsvFiles {
  baseline: { name: string; content: string }
  dossiers: { name: string; content: string }
  cases: { name: string; content: string }
  caseRules: { name: string; content: string }
  caseLaps: { name: string; content: string }
  nasaTlx: { name: string; content: string }
  endQuestionnaire: { name: string; content: string }
  ici: { name: string; content: string }
  global: { name: string; content: string }
}

export function buildAllNormalizedCsvs(
  input: FullExperimentInput,
  prefix: string,
  language: 'en' | 'es' | 'de' | 'it' | 'fr' = 'en'
): NormalizedCsvFiles {
  return {
    baseline: { name: `${prefix}_baseline.csv`, content: buildBaselineCsv(input) },
    dossiers: { name: `${prefix}_dossiers.csv`, content: buildDossiersCsv(input) },
    cases: { name: `${prefix}_cases.csv`, content: buildCasesCsv(input) },
    caseRules: { name: `${prefix}_case_rules.csv`, content: buildCaseRulesCsv(input) },
    caseLaps: { name: `${prefix}_case_laps.csv`, content: buildCaseLapsCsv(input) },
    nasaTlx: { name: `${prefix}_nasa_tlx.csv`, content: buildNasaTlxCsv(input) },
    endQuestionnaire: { name: `${prefix}_end_questionnaire.csv`, content: buildEndQuestionnaireCsv(input) },
    ici: { name: `${prefix}_ici.csv`, content: buildIciCsv(input, language) },
    global: { name: `${prefix}_global.csv`, content: buildGlobalCsv(input) }
  }
}

export { type FullExperimentInput as NormalizedCsvInput, type BaselineQuestionnaire, type DossierExport, type DossierCase }
