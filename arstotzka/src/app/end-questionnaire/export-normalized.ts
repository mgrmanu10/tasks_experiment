import {
  classifyRuleOutcome,
  parseCaseIndex,
  parseExperimentFactors,
  type ExperimentFactors,
  type Version
} from '../../lib/experiment-factors'
import { inTimeOrder } from '../../lib/participant-events'
import { lapsOf, type Laps } from '../../lib/lap-ends'
import type { AkinLure, BreachType, InheritedValueType, LogicalForm } from '../../lib/item-properties'
import type { XlsxValue } from '../../lib/xlsx'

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

type RuleResult = {
  ruleId: string
  userMark: string
  correctMark: string
  isCorrect: boolean
  /** 1-based slot the rule occupied in the panel for this participant and case. */
  panelPosition?: number
  logicalForm?: LogicalForm
  /** Only when the case breaches the rule. */
  breachType?: BreachType
  /** Only when an akin noise sentence of the note points to the rule: the sense it lures in. */
  akinLure?: AkinLure
  /** Only for material with a chain (#94): the link of the rule in the chain of its call. */
  chainPosition?: number
  /** The rules that produce the inherited values this rule uses. */
  inheritsFrom?: string[]
  /** The case's solution of the inherited value this rule produces, and its type. */
  producedValue?: string
  producedValueType?: InheritedValueType
}

type RuleMarkEvent = {
  ruleId: string
  mark: string
  sequence: number
  /** Total time on the case when the mark was made, across every lap. */
  elapsedMs: number
  /** Time since the current lap began. On the first mark of a resumed lap this IS
   *  the resumption lag. */
  sinceResumeMs: number
  lapNumber: number
  isRevision: boolean
  /** Wall-clock time of the click (ISO 8601 UTC); empty for data recorded before it existed. */
  occurredAt?: string
}

type DossierCase = {
  caseNumber: string
  decision: string
  verdictMode: string
  breachedRuleIds: string[]
  timeSpentSecs: number
  /** Millisecond time, reconstructed from the laps. Preferred over the seconds field. */
  timeSpentMs?: number
  mentalEffort: number | string
  correctDecision: string
  failedRule: string
  /** The rules the two akin noise sentences of the note point to, and their logical forms:
   *  the one that suggests a breach and the one that suggests compliance. */
  akinBreachRuleId?: string
  akinBreachRuleLogicalForm?: LogicalForm
  akinComplianceRuleId?: string
  akinComplianceRuleLogicalForm?: LogicalForm
  correctRulesCount?: number
  totalRulesCount?: number
  caseAccuracy?: number
  lapsCount: number
  /** startedAt / endedAt: wall-clock bounds of the lap (ISO 8601 UTC), when recorded. */
  laps: { lapNumber: number; sessionTimeSecs: number; sessionTimeMs?: number; startedAt?: string; endedAt?: string }[]
  decisionCorrect: boolean
  rulesCorrect: boolean
  isCorrect: boolean
  interruptionFlag: boolean
  remainingTime: number
  createdAt: string
  ruleResults: RuleResult[]
  markEvents?: RuleMarkEvent[]
  visibleData: string
  attachments: string
}

type DossierExport = {
  orderIndex: number
  /** Internal name ("1_E_NI_International Mobility (Ph.D.)"): carries the call, the
   *  difficulty and the case set. The interruption also needs the participant's version. */
  dossierKey?: string
  /** Code name shown to the participant ("Exp 24-Otter IntPhD"). */
  dossierName: string
  sessionStatus: string
  elapsedTimeSecs: number
  startedAt: string
  finishedAt: string
  remainingTime: number
  /** The 180s dossier clock reached zero. Such dossiers are not comparable. */
  timedOut?: boolean
  dossierAccuracy?: number
  /** The two figures of the dossier (ADR 0005), as scoring gives them: the rules judged
   *  correctly, the rules, and the time on its cases, the sum of their laps in ms. */
  correctRules?: number
  totalRules?: number
  timeMs?: number
  cases: DossierCase[]
  /** Null when no NASA-TLX was stored for the dossier: exported as empty, never as zeros. */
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

/** An entry of the event log, with its dossier and case already resolved. */
type EventExport = {
  type: string
  /** ISO 8601 UTC, browser clock. */
  occurredAt: string
  /** orderIndex of the dossier in progress, as in DossierExport; null when there was none. */
  dossierOrderIndex: number | null
  caseNumber: string | null
  lapNumber: number | null
  detail: string | null
}

type FullExperimentInput = {
  participantId: string
  /** Counterbalancing version of the participant: with the case set, it gives the interruption. */
  version: Version
  baselineQuestionnaire: BaselineQuestionnaire
  dossiers: DossierExport[]
  /** Event log of the participant session. */
  events?: EventExport[]
  globalAccuracy?: number
  /** The two figures of the experiment (ADR 0005), over its experimental cases only:
   *  the rules judged correctly, the rules, and the time on the cases in ms. */
  totalCorrectRules?: number
  totalRules?: number
  totalTimeMs?: number
  experimentFinishedAt?: string
  /** Commit / content version, so a dataset can be traced to the material it used. */
  appVersion?: string
  dossiersVersion?: string
}

const boolStr = (value: boolean): string => (value ? 'TRUE' : 'FALSE')

/** The text of a cell as the CSV writes it: on one line, a boolean as TRUE or FALSE. */
const cellText = (value: unknown): string =>
  typeof value === 'boolean' ? boolStr(value) : String(value ?? '').replace(/\r?\n/g, ' ')

const csvCell = (value: unknown): string => `"${cellText(value).replace(/"/g, '""')}"`

/** A cell of an export table, with its type; '' is an empty cell. */
type ExportCell = string | number | boolean

type ExportTable = { headers: string[]; rows: ExportCell[][] }

const formatDecimal = (value: number | undefined | null, digits = 4): number | '' => {
  if (value === undefined || value === null || Number.isNaN(value)) return ''
  return Number(value.toFixed(digits))
}

/**
 * UTF-8 BOM. Without it Excel on Windows reads the file as the ANSI codepage and
 * renders every accent as mojibake ("está" -> "estÃ¡").
 */
const BOM = '﻿'

function buildCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(csvCell).join(',')]
  for (const row of rows) {
    lines.push(row.map(csvCell).join(','))
  }
  return BOM + lines.join('\n')
}

/** Rule id lists are always ";"-separated, in every column that carries them. */
function ruleIdList(value: string | string[] | null | undefined): string {
  const parts = Array.isArray(value)
    ? value
    : String(value ?? '').split(/[;,]/)
  return parts.map(p => p.trim()).filter(Boolean).join(';')
}

function factorsOf(d: DossierExport, version: Version): ExperimentFactors {
  return parseExperimentFactors(d.dossierKey || d.dossierName, version)
}

/**
 * The order the participant actually worked through the dossiers, which is NOT
 * `orderIndex` (that is the seed order): the supervisor hands the tasks out in a
 * shuffled sequence. Needed for any learning or fatigue covariate.
 */
function presentationOrder(dossiers: DossierExport[]): Map<number, number | ''> {
  const started = dossiers
    .filter(d => d.startedAt)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  const ranks = new Map<number, number | ''>()
  started.forEach((d, i) => ranks.set(d.orderIndex, i + 1))
  for (const d of dossiers) {
    if (!ranks.has(d.orderIndex)) ranks.set(d.orderIndex, '')
  }
  return ranks
}

const FACTOR_HEADERS = [
  'Phase', 'Call', 'Call_Label', 'Difficulty', 'Version', 'Case_Set', 'Interruption', 'Condition',
  'Rules_Count', 'Presentation_Order'
]

/** Start of the first lap of the case (ISO 8601 UTC, browser clock): Case_Started_At. */
function firstLapStartedAt(c: Pick<DossierCase, 'laps'>): string {
  const first = [...c.laps].sort((a, b) => a.lapNumber - b.lapNumber)[0]
  return first?.startedAt ?? ''
}

/** Milliseconds of an ISO time, or undefined when it is missing or unreadable. */
function msOf(iso: string | undefined): number | undefined {
  const ms = iso ? Date.parse(iso) : NaN
  return Number.isFinite(ms) ? ms : undefined
}

/**
 * Running 1..n index of the cases in the order the participant met them, across the
 * whole session: by the start of the first lap of each case. In a block with
 * interruptions that is not the order of the dossiers, since a case left at the change
 * of dossier is met before the cases of the dossier that interrupted it are finished.
 * What happens to the case afterwards is not its order: Interrupted,
 * Resumption_Lag_Ms, Suspensions and Time_Ms measure that.
 *
 * A case without a lap time (never opened, or recorded before lap times existed) goes
 * right after the case before it in its dossier, or right before the next one if it
 * has none before it. A dossier with no lap time at all goes by its own start, as
 * Presentation_Order: data without lap times keeps the order of the dossiers. The cases
 * of the dossiers never started come last, dossier by dossier.
 */
function trialNumbers(dossiers: DossierExport[], order: Map<number, number | ''>): Map<string, number> {
  type Entry = { caseNumber: string; metAt: number; rank: number; position: number }
  const met: Entry[] = []
  const neverStarted: string[] = []
  for (const d of dossiers) {
    const rank = order.get(d.orderIndex)
    if (typeof rank !== 'number') {
      neverStarted.push(...d.cases.map(c => c.caseNumber))
      continue
    }
    const lapStarts = d.cases.map(c => msOf(firstLapStartedAt(c)))
    // Before the first case with a lap time: that case's time, or, with none in the
    // dossier, the dossier start. Never the dossier start against lap times, which are
    // read from another clock.
    let metAt = lapStarts.find(t => t !== undefined) ?? msOf(d.startedAt) ?? Number.MAX_SAFE_INTEGER
    d.cases.forEach((c, position) => {
      metAt = lapStarts[position] ?? metAt
      met.push({ caseNumber: c.caseNumber, metAt, rank, position })
    })
  }
  met.sort((a, b) => (a.metAt - b.metAt) || (a.rank - b.rank) || (a.position - b.position))
  return new Map([...met.map(e => e.caseNumber), ...neverStarted].map((caseNumber, i) => [caseNumber, i + 1]))
}

function factorCells(d: DossierExport, order: Map<number, number | ''>, version: Version): unknown[] {
  const f = factorsOf(d, version)
  return [
    f.phase, f.call, f.callLabel, f.difficulty, f.version, f.caseSet, f.interruption, f.condition,
    f.rulesCount, order.get(d.orderIndex) ?? ''
  ]
}

/** What the time of a case is read from. */
type TimedCase = Pick<DossierCase, 'timeSpentMs' | 'timeSpentSecs'> & { laps: { sessionTimeMs?: number }[] }

/**
 * Time on a case, as cases.csv and the PDF give it: the sum of its laps in milliseconds
 * (ADR 0005). Data recorded before the laps existed falls back to the whole seconds
 * stored with the verdict; '' when there is no time at all.
 */
export function caseTimeMs(c: TimedCase): number | '' {
  if (typeof c.timeSpentMs === 'number' && c.timeSpentMs > 0) return c.timeSpentMs
  const fromLaps = c.laps.reduce((sum, l) => sum + (l.sessionTimeMs ?? 0), 0)
  if (fromLaps > 0) return fromLaps
  return c.timeSpentSecs > 0 ? c.timeSpentSecs * 1000 : ''
}

const hasVerdict = (c: DossierCase) => c.decision === 'APPROVE' || c.decision === 'REJECT'

/**
 * Time to the first action after resuming, and the equivalent figure for the opening
 * stretch. The pair is the comparison the interruption literature is built on.
 *
 * The opening latency is the time to the first mark of lap 1. For a resumed lap the
 * first action is normally a mark too, but marks survive interruptions: a participant
 * who had marked every rule before being interrupted can come back and just give the
 * verdict. The verdict closes the case's last lap, so that lap's duration is then its
 * time to first action. Leaving such laps out would bias the lag towards the cases in
 * which there was still marking left to do.
 */
function resumptionTiming(c: DossierCase, laps: Laps) {
  const events = c.markEvents ?? []
  if (events.length === 0) return { firstActionMs: '' as number | '', resumptionLagMs: '' as number | '', revisions: '' as number | '' }
  const byLap = new Map<number, RuleMarkEvent[]>()
  for (const e of events) byLap.set(e.lapNumber, [...(byLap.get(e.lapNumber) ?? []), e])

  const firstOfLap = (lap: number) => {
    const list = byLap.get(lap)
    if (!list || list.length === 0) return undefined
    return list.reduce((min, e) => (e.sequence < min.sequence ? e : min), list[0])
  }

  const lapNumbers = new Set([...c.laps.map(l => l.lapNumber), ...byLap.keys()])
  const lastLap = Math.max(...lapNumbers)

  const resumedFirstActionMs = (lap: number): number | undefined => {
    const first = firstOfLap(lap)
    if (first) return first.sinceResumeMs
    if (lap !== lastLap || !hasVerdict(c)) return undefined
    const duration = c.laps.find(l => l.lapNumber === lap)?.sessionTimeMs
    return typeof duration === 'number' && duration > 0 ? duration : undefined
  }

  const opening = firstOfLap(1)
  // Only the laps that resume the case after a change of dossier: the lap after a
  // reload or a logout has no interruption behind it.
  const lags = [...lapNumbers]
    .filter(l => laps.isResumption(c.caseNumber, l))
    .sort((a, b) => a - b)
    .map(resumedFirstActionMs)
    .filter((v): v is number => typeof v === 'number')

  return {
    firstActionMs: opening ? opening.sinceResumeMs : ('' as number | ''),
    resumptionLagMs: lags.length ? Math.round(lags.reduce((s, v) => s + v, 0) / lags.length) : ('' as number | ''),
    revisions: events.filter(e => e.isRevision).length
  }
}

/**
 * Clock times of a case, from its laps (browser clock, the clock of events.csv): when
 * it was started, when the verdict closed it, and, if it was interrupted, when it was
 * first suspended and resumed. A suspension counts as for Interrupted: the change of
 * dossier the case came back from, not a reload or a logout. The wall-clock duration
 * includes the time away from the case; Time_Ms does not.
 */
function caseClock(c: DossierCase, laps: Laps) {
  const ordered = [...c.laps].sort((a, b) => a.lapNumber - b.lapNumber)
  const startedAt = firstLapStartedAt(c)
  const finishedAt = hasVerdict(c) ? (ordered[ordered.length - 1]?.endedAt ?? '') : ''
  const durationMs = startedAt && finishedAt ? Date.parse(finishedAt) - Date.parse(startedAt) : NaN
  const resumptions = laps.interrupted(c) ? ordered.filter(l => laps.isResumption(c.caseNumber, l.lapNumber)) : []
  const firstResumption = resumptions[0]
  const suspendedLap = firstResumption && ordered.find(l => l.lapNumber === firstResumption.lapNumber - 1)
  return {
    startedAt,
    finishedAt,
    durationMs: Number.isFinite(durationMs) ? durationMs : ('' as number | ''),
    suspendedAt: suspendedLap?.endedAt ?? '',
    resumedAt: firstResumption?.startedAt ?? '',
    suspensions: laps.suspensions(c)
  }
}

function outcomeCounts(c: DossierCase) {
  let hits = 0
  let misses = 0
  let falseAlarms = 0
  let correctRejections = 0
  for (const rr of c.ruleResults) {
    switch (classifyRuleOutcome(rr.userMark, rr.correctMark)) {
      case 'HIT': hits++; break
      case 'MISS': misses++; break
      case 'FALSE_ALARM': falseAlarms++; break
      case 'CORRECT_REJECTION': correctRejections++; break
    }
  }
  return { hits, misses, falseAlarms, correctRejections }
}

type NasaTlx = NonNullable<DossierExport['nasaTlx']>

/**
 * Performance is asked as success, from low to high, the other way round from the
 * other five subscales: the scores reverse-code it, as the weighted score stored by
 * the questionnaire already does (NasaTlxModal), so that higher always means more
 * workload. The raw rating stays as the participant gave it.
 */
const performanceAsWorkload = (t: NasaTlx): number => 100 - t.performance

/**
 * Raw TLX: plain mean of the six subscales, no weights, Performance reverse-coded.
 * Reported in a large part of the workload literature, so having it makes the study
 * directly comparable.
 */
function rawTlx(t: NasaTlx): number {
  return (t.mentalDemand + t.physicalDemand + t.temporalDemand
    + performanceAsWorkload(t) + t.effort + t.frustration) / 6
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
  const laps = lapsOf(input.events)
  const filtered = input.dossiers
  const order = presentationOrder(filtered)
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Dossier_Key', 'Dossier_Name',
    ...FACTOR_HEADERS,
    'Session_Status', 'Total_Elapsed_Time_Secs', 'Session_Started_At', 'Session_Finished_At',
    'Remaining_Time_Secs',
    'Dossier_Case_Accuracy', 'Dossier_Rule_Accuracy', 'Correct_Rules', 'Total_Rules', 'Time_Ms',
    'Cases_Interrupted', 'Total_Laps', 'Timed_Out'
  ]
  const rows = filtered.map(d => {
    const ruleAccuracies = d.cases
      .map(c => c.caseAccuracy)
      .filter((v): v is number => typeof v === 'number')
    const ruleAccuracy = ruleAccuracies.length
      ? ruleAccuracies.reduce((s, v) => s + v, 0) / ruleAccuracies.length
      : undefined
    return [
      input.participantId, d.orderIndex, d.dossierKey ?? '', d.dossierName,
      ...factorCells(d, order, input.version),
      d.sessionStatus, d.elapsedTimeSecs, d.startedAt, d.finishedAt, d.remainingTime,
      formatDecimal(d.dossierAccuracy), formatDecimal(ruleAccuracy),
      d.correctRules ?? '', d.totalRules ?? '', d.timeMs ?? '',
      d.cases.filter(c => laps.interrupted(c)).length,
      d.cases.reduce((s, c) => s + c.lapsCount, 0),
      boolStr(d.timedOut ?? false)
    ]
  })
  return buildCsv(headers, rows)
}

export function buildCasesCsv(input: FullExperimentInput): string {
  const laps = lapsOf(input.events)
  const filtered = input.dossiers
  const order = presentationOrder(filtered)
  const trials = trialNumbers(filtered, order)
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Dossier_Key', 'Case_Number',
    ...FACTOR_HEADERS, 'Case_Index', 'Trial_Number',
    'Decision', 'Verdict_Mode', 'Breached_Rule_IDs', 'Correct_Decision', 'Failed_Rule_IDs',
    'Akin_Breach_Rule_ID', 'Akin_Breach_Rule_Logical_Form', 'Akin_Compliance_Rule_ID', 'Akin_Compliance_Rule_Logical_Form',
    'TimeSpent_Ms', 'TimeSpent_Secs', 'Mental_Effort',
    'Correct_Rules_Count', 'Total_Rules_Count', 'Case_Accuracy',
    'Hits', 'Misses', 'False_Alarms', 'Correct_Rejections',
    'First_Action_Ms', 'Resumption_Lag_Ms', 'Mark_Revisions',
    'Laps_Count', 'DecisionCorrect', 'RulesCorrect', 'IsCorrect', 'Interrupted',
    'RemainingTime_Secs', 'CreatedAt', 'Attachments'
  ]
  const rows: unknown[][] = []
  for (const d of filtered) {
    for (const c of d.cases) {
      const { hits, misses, falseAlarms, correctRejections } = outcomeCounts(c)
      const timing = resumptionTiming(c, laps)
      rows.push([
        input.participantId, d.orderIndex, d.dossierKey ?? '', c.caseNumber,
        ...factorCells(d, order, input.version), parseCaseIndex(c.caseNumber), trials.get(c.caseNumber) ?? '',
        c.decision, c.verdictMode, ruleIdList(c.breachedRuleIds),
        c.correctDecision, ruleIdList(c.failedRule),
        c.akinBreachRuleId ?? '', c.akinBreachRuleLogicalForm ?? '',
        c.akinComplianceRuleId ?? '', c.akinComplianceRuleLogicalForm ?? '',
        caseTimeMs(c), c.timeSpentSecs, String(c.mentalEffort ?? ''),
        c.correctRulesCount?.toString() ?? '', c.totalRulesCount?.toString() ?? '',
        formatDecimal(c.caseAccuracy),
        hits, misses, falseAlarms, correctRejections,
        timing.firstActionMs, timing.resumptionLagMs, timing.revisions,
        c.lapsCount, boolStr(c.decisionCorrect), boolStr(c.rulesCorrect),
        boolStr(c.isCorrect), boolStr(laps.interrupted(c)),
        c.remainingTime, c.createdAt, c.attachments
      ])
    }
  }
  return buildCsv(headers, rows)
}

/**
 * full_experiment.csv: one row per experimental case, with the data of its dossier
 * repeated on its three cases, so it can be analysed as it is, without reshaping
 * (`df.groupby("Condition")["Mental_Effort"].mean()`). The warmup is left out, and the
 * orders count the experimental dossiers only: Dossier_Order runs 1-12 and
 * Trial_Number 1-36. Everything else stays in the normalised files, joined on
 * Participant_ID and Case_Number.
 */
export function buildFullExperimentCsv(input: FullExperimentInput): string {
  const { headers, rows } = fullExperimentTable(input)
  return buildCsv(headers, rows)
}

/** A cell of the table as the .xlsx stores it: a number or a boolean as such, '' empty, text as in the CSV. */
function spreadsheetCell(value: ExportCell): XlsxValue {
  if (value === '') return null
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'boolean') return value
  return cellText(value)
}

/**
 * full_experiment.xlsx: the rows and columns of full_experiment.csv, from the same
 * table, for looking at them in Excel with a double click. An Excel set to Spanish
 * reads ";" as the list separator and does not split a comma-separated CSV opened that
 * way. The CSVs are the files to analyse.
 */
export async function buildFullExperimentXlsx(input: FullExperimentInput): Promise<Buffer> {
  const { createXlsx } = await import('../../lib/xlsx')
  const { headers, rows } = fullExperimentTable(input)
  return createXlsx('full_experiment', headers, rows.map(row => row.map(spreadsheetCell)))
}

/** The rows and columns of full_experiment.csv and full_experiment.xlsx, every cell with its type. */
function fullExperimentTable(input: FullExperimentInput): ExportTable {
  const laps = lapsOf(input.events)
  const experimental = input.dossiers.filter(d => factorsOf(d, input.version).phase === 'EXPERIMENTAL')
  const order = presentationOrder(experimental)
  const trials = trialNumbers(experimental, order)
  const headers = [
    'Participant_ID', 'Version', 'Call', 'Difficulty', 'Interruption', 'Condition', 'Case_Set',
    'Dossier_Name', 'Case_Number', 'Case_Index', 'Dossier_Order', 'Trial_Number',
    'Decision', 'Correct_Decision', 'Decision_Correct', 'Case_Accuracy', 'Correct_Rules', 'Wrong_Rules', 'Total_Rules',
    'Failed_Rule_IDs', 'Marked_Failed_Rule_IDs', 'Wrong_Rule_IDs',
    'Time_Ms', 'First_Action_Ms', 'Laps', 'Mark_Revisions',
    'Interrupted', 'Resumption_Lag_Ms',
    'Case_Started_At', 'Case_Finished_At', 'Case_Duration_Ms', 'Suspended_At', 'Resumed_At', 'Suspensions',
    'Mental_Effort',
    'NASA_MentalDemand', 'NASA_PhysicalDemand', 'NASA_TemporalDemand', 'NASA_Performance', 'NASA_Effort',
    'NASA_Frustration', 'RTLX', 'TLX_Weighted',
    'Timed_Out'
  ]
  const rows: { sortKey: number; cells: ExportCell[] }[] = []
  for (const d of experimental) {
    const f = factorsOf(d, input.version)
    const t = d.nasaTlx
    // A missing questionnaire stays empty on every case of the dossier, never 0.
    const nasaCells: ExportCell[] = t
      ? [
          t.mentalDemand, t.physicalDemand, t.temporalDemand,
          // As the participant answered it: perceived success. RTLX and TLX_Weighted reverse it.
          t.performance, t.effort, t.frustration,
          formatDecimal(rawTlx(t), 2), formatDecimal(t.overallScore, 2)
        ]
      : Array(8).fill('')
    for (const c of d.cases) {
      const timing = resumptionTiming(c, laps)
      const clock = caseClock(c, laps)
      const wrongRules = typeof c.correctRulesCount === 'number' && typeof c.totalRulesCount === 'number'
        ? c.totalRulesCount - c.correctRulesCount
        : ''
      // trialNumbers also numbers the cases of a dossier never started, last: they keep
      // that place in the rows, but the participant never met them, so they get no order.
      const sortKey = trials.get(c.caseNumber) ?? Number.MAX_SAFE_INTEGER
      const dossierOrder = order.get(d.orderIndex) ?? ''
      rows.push({
        sortKey,
        cells: [
          input.participantId, f.version, f.call, f.difficulty, f.interruption, f.condition, f.caseSet,
          d.dossierName, c.caseNumber, parseCaseIndex(c.caseNumber), dossierOrder, dossierOrder === '' ? '' : sortKey,
          c.decision, c.correctDecision, c.decisionCorrect, formatDecimal(c.caseAccuracy),
          c.correctRulesCount ?? '', wrongRules, c.totalRulesCount ?? '',
          ruleIdList(c.failedRule), ruleIdList(c.breachedRuleIds),
          ruleIdList(c.ruleResults.filter(rr => !rr.isCorrect).map(rr => rr.ruleId)),
          caseTimeMs(c), timing.firstActionMs, c.lapsCount, timing.revisions,
          laps.interrupted(c), timing.resumptionLagMs,
          clock.startedAt, clock.finishedAt, clock.durationMs, clock.suspendedAt, clock.resumedAt, clock.suspensions,
          c.mentalEffort ?? '',
          ...nasaCells,
          d.timedOut ?? false
        ]
      })
    }
  }
  rows.sort((a, b) => a.sortKey - b.sortKey)
  return { headers, rows: rows.map(r => r.cells) }
}

export function buildCaseRulesCsv(input: FullExperimentInput): string {
  const filtered = input.dossiers
  const order = presentationOrder(filtered)
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Dossier_Key', 'Case_Number',
    ...FACTOR_HEADERS, 'Case_Index',
    'Rule_ID', 'Logical_Form', 'Panel_Position', 'UserMark', 'CorrectMark', 'Breach_Type', 'Akin_Lure', 'IsCorrect', 'Outcome',
    'Chain_Position', 'Inherits_From', 'Produced_Value', 'Produced_Value_Type'
  ]
  const rows: unknown[][] = []
  for (const d of filtered) {
    for (const c of d.cases) {
      for (const rr of c.ruleResults) {
        rows.push([
          input.participantId, d.orderIndex, d.dossierKey ?? '', c.caseNumber,
          ...factorCells(d, order, input.version), parseCaseIndex(c.caseNumber),
          rr.ruleId, rr.logicalForm ?? '', rr.panelPosition ?? '', rr.userMark, rr.correctMark,
          rr.breachType ?? '', rr.akinLure ?? '', boolStr(rr.isCorrect), classifyRuleOutcome(rr.userMark, rr.correctMark),
          rr.chainPosition ?? '', (rr.inheritsFrom ?? []).join(';'), rr.producedValue ?? '', rr.producedValueType ?? ''
        ])
      }
    }
  }
  return buildCsv(headers, rows)
}

export function buildCaseLapsCsv(input: FullExperimentInput): string {
  const laps = lapsOf(input.events)
  const filtered = input.dossiers
  const order = presentationOrder(filtered)
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Dossier_Key', 'Case_Number',
    ...FACTOR_HEADERS, 'Case_Index',
    'Lap_Number', 'Session_Time_Ms', 'Session_Time_Secs', 'Is_Resumption',
    'Lap_Started_At', 'Lap_Ended_At', 'Lap_End_Reason'
  ]
  const rows: unknown[][] = []
  for (const d of filtered) {
    for (const c of d.cases) {
      for (const lap of c.laps) {
        rows.push([
          input.participantId, d.orderIndex, d.dossierKey ?? '', c.caseNumber,
          ...factorCells(d, order, input.version), parseCaseIndex(c.caseNumber),
          lap.lapNumber, lap.sessionTimeMs ?? '', lap.sessionTimeSecs,
          // A lap that follows a change of dossier resumes the case after an
          // interruption: this is the resumption-lag measure. A reload or a logout
          // also opens a new lap, with no interruption behind it.
          boolStr(laps.isResumption(c.caseNumber, lap.lapNumber)),
          lap.startedAt ?? '', lap.endedAt ?? '',
          laps.endReason(c.caseNumber, lap.lapNumber) ?? ''
        ])
      }
    }
  }
  return buildCsv(headers, rows)
}

/**
 * One row per individual rule mark, with when it happened.
 *
 * This is the table that makes resumption lag analysable: for any lap after the
 * first, the row with the lowest Sequence carries Since_Resume_Ms, i.e. how long the
 * participant took to act again after coming back to the case.
 */
export function buildRuleEventsCsv(input: FullExperimentInput): string {
  const filtered = input.dossiers
  const order = presentationOrder(filtered)
  const trials = trialNumbers(filtered, order)
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Dossier_Key', 'Case_Number',
    ...FACTOR_HEADERS, 'Case_Index', 'Trial_Number',
    'Sequence', 'Rule_ID', 'Mark', 'Lap_Number',
    'Elapsed_Ms', 'Since_Resume_Ms', 'Is_First_Of_Lap', 'Is_Revision', 'Occurred_At'
  ]
  const rows: unknown[][] = []
  for (const d of filtered) {
    for (const c of d.cases) {
      const events = c.markEvents ?? []
      const firstSequenceOfLap = new Map<number, number>()
      for (const e of events) {
        const current = firstSequenceOfLap.get(e.lapNumber)
        if (current === undefined || e.sequence < current) firstSequenceOfLap.set(e.lapNumber, e.sequence)
      }
      for (const e of events) {
        rows.push([
          input.participantId, d.orderIndex, d.dossierKey ?? '', c.caseNumber,
          ...factorCells(d, order, input.version), parseCaseIndex(c.caseNumber), trials.get(c.caseNumber) ?? '',
          e.sequence, e.ruleId, e.mark, e.lapNumber,
          e.elapsedMs, e.sinceResumeMs,
          boolStr(firstSequenceOfLap.get(e.lapNumber) === e.sequence),
          boolStr(e.isRevision),
          e.occurredAt ?? ''
        ])
      }
    }
  }
  return buildCsv(headers, rows)
}

/**
 * One row per event of the participant session, in the order they happened: the log
 * that reconstructs the session and aligns it with the UI log, the ECG and the gaze.
 * Each event sits in the dossier, case and lap in progress when it happened; one
 * outside any dossier keeps its row with those columns empty.
 */
export function buildEventsCsv(input: FullExperimentInput): string {
  const filtered = input.dossiers
  const order = presentationOrder(filtered)
  const byOrderIndex = new Map(filtered.map(d => [d.orderIndex, d]))
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Dossier_Key', 'Dossier_Name',
    ...FACTOR_HEADERS,
    'Event_Type', 'Occurred_At', 'Case_Number', 'Case_Index', 'Lap_Number', 'Detail'
  ]
  const events = inTimeOrder(input.events ?? [])
  const rows = events.map(e => {
    const d = e.dossierOrderIndex === null ? undefined : byOrderIndex.get(e.dossierOrderIndex)
    const dossierCells = d
      ? [d.orderIndex, d.dossierKey ?? '', d.dossierName, ...factorCells(d, order, input.version)]
      : Array(3 + FACTOR_HEADERS.length).fill('')
    return [
      input.participantId, ...dossierCells,
      e.type, e.occurredAt, e.caseNumber ?? '', e.caseNumber ? parseCaseIndex(e.caseNumber) : '',
      e.lapNumber ?? '', e.detail ?? ''
    ]
  })
  return buildCsv(headers, rows)
}

export function buildNasaTlxCsv(input: FullExperimentInput): string {
  const filtered = input.dossiers
  const order = presentationOrder(filtered)
  const headers = [
    'Participant_ID', 'Dossier_OrderIndex', 'Dossier_Key', 'Dossier_Name',
    ...FACTOR_HEADERS,
    'MentalDemand', 'PhysicalDemand', 'TemporalDemand', 'Performance', 'Effort', 'Frustration',
    'MentalWeight', 'PhysicalWeight', 'TemporalWeight',
    'PerformanceWeight', 'EffortWeight', 'FrustrationWeight',
    'MentalWeighted', 'PhysicalWeighted', 'TemporalWeighted',
    'PerformanceWeighted', 'EffortWeighted', 'FrustrationWeighted',
    'Weights_Sum', 'OverallScore', 'RTLX', 'NASA_Submitted'
  ]
  const rows = filtered.map(d => {
    const t = d.nasaTlx
    const identity = [
      input.participantId, d.orderIndex, d.dossierKey ?? '', d.dossierName,
      ...factorCells(d, order, input.version)
    ]
    // No questionnaire stored: the row stays, with every value empty, so the gap is
    // visible and cannot be averaged in as a real 0.
    if (!t) return [...identity, ...Array(headers.length - identity.length - 1).fill(''), boolStr(false)]

    // Weighted contribution of each subscale to the overall score: rating x weight / 15.
    // Most workload papers report the per-dimension profile, not only the total.
    const weighted = (rating: number, weight: number) => formatDecimal((rating * weight) / 15, 2)
    return [
      ...identity,
      t.mentalDemand, t.physicalDemand, t.temporalDemand, t.performance, t.effort, t.frustration,
      t.mentalWeight, t.physicalWeight, t.temporalWeight,
      t.performanceWeight, t.effortWeight, t.frustrationWeight,
      weighted(t.mentalDemand, t.mentalWeight),
      weighted(t.physicalDemand, t.physicalWeight),
      weighted(t.temporalDemand, t.temporalWeight),
      weighted(performanceAsWorkload(t), t.performanceWeight),
      weighted(t.effort, t.effortWeight),
      weighted(t.frustration, t.frustrationWeight),
      t.mentalWeight + t.physicalWeight + t.temporalWeight
        + t.performanceWeight + t.effortWeight + t.frustrationWeight,
      formatDecimal(t.overallScore, 2),
      formatDecimal(rawTlx(t), 2),
      boolStr(true)
    ]
  })
  return buildCsv(headers, rows)
}

/**
 * One row per 2x2 cell, averaged over the three calls. This is the table the
 * design is actually about, so the export ships it ready-made.
 */
export function buildConditionsCsv(input: FullExperimentInput): string {
  const laps = lapsOf(input.events)
  const filtered = input.dossiers.filter(d => factorsOf(d, input.version).phase === 'EXPERIMENTAL')
  const headers = [
    'Participant_ID', 'Condition', 'Difficulty', 'Interruption', 'Version', 'Case_Set', 'Rules_Count',
    'N_Dossiers', 'N_Cases',
    'Rule_Accuracy', 'Case_Level_Accuracy', 'Mean_TimeSpent_Ms',
    'Hits', 'Misses', 'False_Alarms', 'Correct_Rejections',
    'Mean_Mental_Effort', 'Mean_NASA_TLX', 'Cases_Interrupted'
  ]
  const cells = new Map<string, DossierExport[]>()
  for (const d of filtered) {
    const key = factorsOf(d, input.version).condition
    if (!key) continue
    cells.set(key, [...(cells.get(key) ?? []), d])
  }

  const mean = (values: number[]) =>
    values.length ? values.reduce((s, v) => s + v, 0) / values.length : undefined

  const rows = [...cells.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([condition, group]) => {
      const f = factorsOf(group[0], input.version)
      const allCases = group.flatMap(d => d.cases)
      const totals = allCases.reduce(
        (acc, c) => {
          const o = outcomeCounts(c)
          acc.hits += o.hits
          acc.misses += o.misses
          acc.falseAlarms += o.falseAlarms
          acc.correctRejections += o.correctRejections
          return acc
        },
        { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0 }
      )
      const times = allCases.map(c => caseTimeMs(c)).filter((v): v is number => typeof v === 'number')
      // Only the rated cases: an empty rating is not a 0, which is not on the 1-9 scale.
      const mentalEfforts = allCases
        .filter(c => String(c.mentalEffort ?? '').trim() !== '')
        .map(c => Number(c.mentalEffort))
        .filter(v => Number.isFinite(v))
      return [
        input.participantId, condition, f.difficulty, f.interruption, f.version, f.caseSet, f.rulesCount,
        group.length, allCases.length,
        formatDecimal(mean(allCases.map(c => c.caseAccuracy ?? 0))),
        formatDecimal(mean(allCases.map(c => (c.isCorrect ? 1 : 0)))),
        formatDecimal(mean(times), 0),
        totals.hits, totals.misses, totals.falseAlarms, totals.correctRejections,
        formatDecimal(mean(mentalEfforts), 2),
        // Mean over the dossiers that have a questionnaire; missing ones are left out.
        formatDecimal(mean(group.flatMap(d => (d.nasaTlx ? [d.nasaTlx.overallScore] : []))), 2),
        allCases.filter(c => laps.interrupted(c)).length
      ]
    })
  return buildCsv(headers, rows)
}

export function buildGlobalCsv(input: FullExperimentInput): string {
  const filtered = input.dossiers.filter(d => factorsOf(d, input.version).phase === 'EXPERIMENTAL')
  const perDossierRuleAccuracy = filtered.map(d => {
    const values = d.cases.map(c => c.caseAccuracy ?? 0)
    return values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0
  })
  // Pooling raw rule counts weights a Difficult dossier (18 rules) twice as heavily
  // as an Easy one (9 rules). The balanced figure averages the per-dossier means, so
  // every cell of the design counts the same.
  const balanced = perDossierRuleAccuracy.length
    ? perDossierRuleAccuracy.reduce((s, v) => s + v, 0) / perDossierRuleAccuracy.length
    : undefined

  const headers = [
    'Participant_ID', 'Version', 'Global_Rule_Accuracy', 'Global_Rule_Accuracy_Balanced',
    'Correct_Rules', 'Total_Rules', 'Total_Time_Ms', 'Experiment_Finished_At',
    'App_Version', 'Dossiers_Version'
  ]
  const row = [
    input.participantId,
    input.version,
    formatDecimal(input.globalAccuracy),
    formatDecimal(balanced),
    input.totalCorrectRules ?? '',
    input.totalRules ?? '',
    input.totalTimeMs ?? '',
    input.experimentFinishedAt ?? '',
    input.appVersion ?? '',
    input.dossiersVersion ?? ''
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
  ruleEvents: { name: string; content: string }
  events: { name: string; content: string }
  conditions: { name: string; content: string }
  global: { name: string; content: string }
}

export function buildAllNormalizedCsvs(
  input: FullExperimentInput,
  prefix: string
): NormalizedCsvFiles {
  return {
    baseline: { name: `${prefix}_baseline.csv`, content: buildBaselineCsv(input) },
    dossiers: { name: `${prefix}_dossiers.csv`, content: buildDossiersCsv(input) },
    cases: { name: `${prefix}_cases.csv`, content: buildCasesCsv(input) },
    caseRules: { name: `${prefix}_case_rules.csv`, content: buildCaseRulesCsv(input) },
    caseLaps: { name: `${prefix}_case_laps.csv`, content: buildCaseLapsCsv(input) },
    nasaTlx: { name: `${prefix}_nasa_tlx.csv`, content: buildNasaTlxCsv(input) },
    ruleEvents: { name: `${prefix}_rule_events.csv`, content: buildRuleEventsCsv(input) },
    events: { name: `${prefix}_events.csv`, content: buildEventsCsv(input) },
    conditions: { name: `${prefix}_conditions.csv`, content: buildConditionsCsv(input) },
    global: { name: `${prefix}_global.csv`, content: buildGlobalCsv(input) }
  }
}

export { type FullExperimentInput as NormalizedCsvInput, type BaselineQuestionnaire, type DossierExport, type DossierCase, type EventExport }
