import prisma from '@/lib/prisma'
import { formatVerdictExportColumns } from '@/app/dashboard/verdict'
import { computeUserScore, type UserScore } from '@/lib/scoring'
import { hashSeed, seededShuffle } from '@/lib/shuffle'
import { buildFullExperimentCsv, buildFullExperimentXlsx, type DossierExport } from '@/app/end-questionnaire/export-normalized'
import { toVersion, type Version } from '@/lib/experiment-factors'
import { loadEventsForExport } from '@/lib/participant-events'
import { caseItemProperties } from '@/lib/item-properties'
import { exportFileNames, exportFolderName, writeExportFolder, type ExportFile } from '@/lib/export-folder'
import path from 'node:path'

/**
 * Per-dossier data of one participant, as the export writes it: sessions, verdicts,
 * ratings, laps, rule marks and NASA-TLX of each dossier and case. The export and the
 * experimenter panel both read it from here, so the completeness the panel shows is
 * the completeness of the data that gets exported.
 */

/** A dossier with its cases, as `prisma.dossier.findMany({ include: { cases } })` returns it. */
export type DossierWithCases = {
  id: string
  name: string
  displayName: string | null
  orderIndex: number
  rules: string
  cases: {
    id: string
    caseNumber: string
    visibleData: string
    correctDecision: string | null
    failedRule: string | null
    /** Null in a database seeded before #49: the export then leaves Breach_Type empty. */
    breachTypes: string | null
  }[]
}

type CaseLapRecord = {
  caseId: string
  lapNumber: number
  sessionTimeMs: number
  startedAt: Date | null
  endedAt: Date | null
}

function mapCaseLaps(allLaps: CaseLapRecord[], caseId: string) {
  const caseLaps = allLaps.filter(l => l.caseId === caseId)
  return {
    lapsCount: caseLaps.length,
    // Milliseconds are what the laps actually store. Cases run 2-40s, so rounding to
    // whole seconds throws away a fifth of the signal in the fast ones; both are
    // exported and analyses should prefer the ms figure.
    timeSpentMs: caseLaps.reduce((sum, l) => sum + l.sessionTimeMs, 0),
    laps: caseLaps.map(l => ({
      lapNumber: l.lapNumber,
      sessionTimeMs: l.sessionTimeMs,
      sessionTimeSecs: Math.floor(l.sessionTimeMs / 1000),
      startedAt: l.startedAt?.toISOString() ?? '',
      endedAt: l.endedAt?.toISOString() ?? ''
    }))
  }
}

/**
 * Loads the export data of `userId` for `dossiers` (every dossier but the baseline),
 * with the participant's score, which the export also needs for its global figures.
 */
export async function loadDossierExports(
  userId: string,
  dossiers: DossierWithCases[]
): Promise<{ dossiers: DossierExport[]; userScore: UserScore | null }> {
  const sessions = await prisma.taskSession.findMany({
    where: { userId: userId, taskType: 'DOSSIER' }
  })
  const decisions = await prisma.dossierCaseResponse.findMany({
    where: { userId: userId },
    include: { breachedRules: true }
  })
  const nasaTlxSubmissions = await prisma.nasaTlxSubmission.findMany({
    where: { userId: userId, taskType: 'DOSSIER' }
  })
  const allLaps = await prisma.caseTimeLap.findMany({
    where: { userId: userId },
    orderBy: { lapNumber: 'asc' }
  })
  const allRuleResponses = await prisma.dossierCaseRuleResponse.findMany({
    where: { response: { userId: userId } }
  })
  const allMarkEvents = await prisma.caseRuleMarkEvent.findMany({
    where: { userId: userId },
    orderBy: [{ caseId: 'asc' }, { sequence: 'asc' }]
  })

  const userScore = await computeUserScore(userId)
  const perDossierScore = new Map(
    (userScore?.perDossier ?? []).map(d => [d.dossierId, d])
  )

  const dossierData = dossiers.map(dossier => {
    const session = sessions.find(s => s.dossierId === dossier.id)
    const tlx = nasaTlxSubmissions.find(t => t.dossierId === dossier.id)
    const dScore = perDossierScore.get(dossier.id)

    // Panel order is reshuffled per (participant, case), so the slot a rule occupied
    // is not stored anywhere: recompute it from the same deterministic seed the UI
    // uses, otherwise position effects are unanalysable after the fact.
    const dossierRuleIds: string[] = (() => {
      try {
        return (JSON.parse(dossier.rules) as { id: string }[]).map(r => r.id)
      } catch {
        return []
      }
    })()
    const panelPositionFor = (caseId: string) => {
      const shuffled = seededShuffle(dossierRuleIds, hashSeed(`${userId}:${caseId}`))
      return new Map(shuffled.map((ruleId, index) => [ruleId, index + 1]))
    }

    return {
      orderIndex: dossier.orderIndex,
      dossierKey: dossier.name,
      dossierName: dossier.displayName || dossier.name,
      sessionStatus: session?.status || 'NOT_STARTED',
      elapsedTimeSecs: session?.elapsedTime || 0,
      startedAt: session?.startedAt?.toISOString() ?? '',
      finishedAt: session?.finishedAt?.toISOString() ?? '',
      remainingTime: session?.remainingTime ?? 0,
      timedOut: session?.timedOut ?? false,
      dossierAccuracy: dScore?.dossierAccuracy,
      correctRules: dScore?.correctRules,
      totalRules: dScore?.totalRules,
      timeMs: dScore?.timeMs,
      cases: dossier.cases.map(c => {
        const decision = decisions.find(d => d.caseId === c.id)
        const verdictColumns = formatVerdictExportColumns({
          decision: decision?.decision === 'APPROVE' || decision?.decision === 'REJECT' ? decision.decision : null,
          verdictMode: (decision?.verdictMode === 'NO_RULES_BREACHED' || decision?.verdictMode === 'ONE_OR_MORE_RULES_WERE_BREACHED') ? decision.verdictMode : null,
          breachedRuleIds: decision?.breachedRules?.map(rule => rule.ruleId) ?? []
        })
        const { lapsCount, laps, timeSpentMs } = mapCaseLaps(allLaps, c.id)
        const caseRuleResponses = allRuleResponses.filter(r => r.responseId === decision?.id)
        const panelPositions = panelPositionFor(c.id)
        const markEvents = allMarkEvents.filter(e => e.caseId === c.id)
        const items = caseItemProperties({ rules: dossier.rules, visibleData: c.visibleData, breachTypes: c.breachTypes })
        const parsedVisibleData = (() => { try { return JSON.stringify(JSON.parse(c.visibleData)) } catch { return c.visibleData } })()
        const attachmentList = (c as { attachments?: { label: string; fileName: string }[] }).attachments
          ?.map(a => `${a.label}: ${a.fileName}`).join('; ') ?? ''
        return {
          caseNumber: c.caseNumber,
          decision: verdictColumns[0],
          verdictMode: verdictColumns[1],
          breachedRuleIds: verdictColumns[2] ? verdictColumns[2].split(';') : [],
          timeSpentSecs: decision?.timeSpent || 0,
          timeSpentMs,
          markEvents: markEvents.map(e => ({
            ruleId: e.ruleId,
            mark: e.mark,
            sequence: e.sequence,
            elapsedMs: e.elapsedMs,
            sinceResumeMs: e.sinceResumeMs,
            lapNumber: e.lapNumber,
            isRevision: e.isRevision,
            occurredAt: e.occurredAt?.toISOString() ?? ''
          })),
          mentalEffort: decision?.likert_scale_case_10 ?? '',
          correctDecision: c.correctDecision || '',
          failedRule: c.failedRule || '',
          akinBreachRuleId: items.akinBreachRuleId,
          akinBreachRuleLogicalForm: items.akinBreachRuleLogicalForm,
          akinComplianceRuleId: items.akinComplianceRuleId,
          akinComplianceRuleLogicalForm: items.akinComplianceRuleLogicalForm,
          correctRulesCount: decision?.correctRulesCount,
          totalRulesCount: decision?.totalRulesCount,
          caseAccuracy: decision?.caseAccuracy,
          lapsCount,
          laps,
          decisionCorrect: decision?.decisionCorrect ?? false,
          rulesCorrect: decision?.rulesCorrect ?? false,
          isCorrect: decision?.isCorrect ?? false,
          interruptionFlag: decision?.interruptionFlag ?? false,
          remainingTime: session?.remainingTime ?? 0,
          createdAt: decision?.createdAt?.toISOString() ?? '',
          ruleResults: caseRuleResponses.map(rr => ({
            ruleId: rr.ruleId,
            userMark: rr.userMark,
            correctMark: rr.correctMark,
            isCorrect: rr.isCorrect,
            panelPosition: panelPositions.get(rr.ruleId),
            logicalForm: items.logicalForms[rr.ruleId],
            breachType: items.breachTypes[rr.ruleId],
            akinLure: items.akinLures[rr.ruleId]
          })),
          visibleData: parsedVisibleData,
          attachments: attachmentList
        }
      }),
      // A missing questionnaire stays missing. Filling it with zeros made it look like a
      // real answer (0 = lowest workload) and hid lost NASA-TLX for months.
      nasaTlx: (() => {
        if (!tlx) {
          console.warn(`[loadDossierExports] Missing NASA-TLX submission for dossier "${dossier.name}" (id: ${dossier.id}), user: ${userId}`)
          return null
        }
        return {
          mentalDemand: tlx.mentalDemand,
          physicalDemand: tlx.physicalDemand,
          temporalDemand: tlx.temporalDemand,
          performance: tlx.performance,
          effort: tlx.effort,
          frustration: tlx.frustration,
          mentalWeight: tlx.mentalWeight,
          physicalWeight: tlx.physicalWeight,
          temporalWeight: tlx.temporalWeight,
          performanceWeight: tlx.performanceWeight,
          effortWeight: tlx.effortWeight,
          frustrationWeight: tlx.frustrationWeight,
          overallScore: tlx.overallWorkloadScore
        }
      })()
    }
  })

  return { dossiers: dossierData, userScore }
}


/**
 * Short, stable fingerprint of the dossier material a participant was served.
 * Rule wording and case texts get revised between pilot rounds; recording this
 * lets a dataset be matched to the exact content it was collected with.
 */
function fingerprintDossiers(dossiers: { name: string; rules: string }[]): string {
  const payload = dossiers
    .map(d => `${d.name}|${d.rules}`)
    .sort()
    .join('\n')
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0
    h2 = Math.imul(h2 + c, 2246822519) >>> 0
  }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).slice(0, 12)
}

/** Where every participant's export folder lives. */
export const EXPORTS_DIR = path.join(process.cwd(), 'media', 'FullExperiment')

export type ParticipantExport = {
  username: string
  /** When the participant finished; null for a partial export. */
  finishedAt: Date | null
  partial: boolean
  version: Version
  scores: UserScore | null
  /** The wide CSV (full_experiment.csv). */
  csv: ExportFile
  /** Null when the PDF could not be built. */
  pdf: ExportFile | null
  /** Every CSV, the .xlsx, the codebook and the README; null when the archive could not be built. */
  zip: ExportFile | null
  /** Everything the participant's folder holds. */
  files: ExportFile[]
}

/**
 * Builds the whole export of a participant from the database: the wide CSV and its
 * .xlsx, the normalised CSVs, the codebook, the README, the ZIP and the PDF. A participant who
 * has not finished is exported all the same, marked as partial. Null when there is
 * nothing to export yet: an unknown participant, or one without a baseline
 * questionnaire, which comes before any dossier.
 */
export async function buildParticipantExport(userId: string): Promise<ParticipantExport | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { baselineQuestionnaire: true }
  })
  if (!user || !user.baselineQuestionnaire) return null
  const baseline = user.baselineQuestionnaire

  const dossiers = await prisma.dossier.findMany({
    orderBy: { orderIndex: 'asc' },
    include: { cases: { orderBy: { orderIndex: 'asc' } } }
  })

  const { dossiers: dossierData, userScore } = await loadDossierExports(userId, dossiers)
  const partial = !user.experimentFinishedAt
  const version = toVersion(user.version)

  const baselineQuestionnaire = {
    age: baseline.age,
    gender: baseline.gender,
    study: baseline.study,
    work: baseline.work,
    computerUse: baseline.computerUse,
    dominantHand: baseline.dominantHand,
    wearGlasses: baseline.wearGlasses,
    drowsiness: baseline.drowsiness,
    hunger: baseline.hunger,
    timeSinceSmoke: baseline.timeSinceSmoke,
    timeSinceCaffeine: baseline.timeSinceCaffeine,
    timeSinceAlcohol: baseline.timeSinceAlcohol,
    timeSinceActivity: baseline.timeSinceActivity,
    timeSinceStress: baseline.timeSinceStress
  }

  const fullInput = {
    participantId: user.username,
    version,
    globalAccuracy: userScore?.globalAccuracy,
    totalCorrectRules: userScore?.totalCorrectRules,
    totalRules: userScore?.totalRules,
    totalTimeMs: userScore?.totalTimeMs,
    experimentFinishedAt: user.experimentFinishedAt?.toISOString() ?? '',
    baselineQuestionnaire: { ...baselineQuestionnaire, motherLanguage: baseline.motherLanguage },
    dossiers: dossierData,
    events: await loadEventsForExport(prisma, userId, dossiers),
    appVersion: process.env.APP_VERSION || process.env.npm_package_version || 'dev',
    // Fingerprint of the material actually served. Rule wording and case texts change
    // between pilot rounds; without this a dataset cannot be traced to its version.
    dossiersVersion: fingerprintDossiers(dossiers)
  }

  // Anchored on when the experiment finished, not on "now": exporting again rewrites
  // the same folder instead of adding a near-identical one per export.
  const folderName = exportFolderName(user.username, user.experimentFinishedAt)
  const names = exportFileNames(folderName)

  const csv: ExportFile = { name: names.csv, content: buildFullExperimentCsv(fullInput) }

  // The rows of the CSV, to open in Excel with a double click; the CSVs are what gets analysed.
  let xlsx: ExportFile | null = null
  try {
    xlsx = { name: names.xlsx, content: await buildFullExperimentXlsx(fullInput) }
  } catch (err) {
    console.error('❌ Could not create the XLSX of', user.username, err)
  }

  const { buildAllNormalizedCsvs } = await import('@/app/end-questionnaire/export-normalized')
  const { buildCodebookCsv, buildReadme } = await import('@/app/end-questionnaire/export-codebook')
  const archived: ExportFile[] = [
    csv,
    ...(xlsx ? [xlsx] : []),
    ...Object.values(buildAllNormalizedCsvs(fullInput, folderName)),
    { name: names.codebook, content: buildCodebookCsv() },
    { name: 'README.txt', content: buildReadme(user.username, new Date().toISOString(), partial) }
  ]

  let zip: ExportFile | null = null
  try {
    const { createZip } = await import('@/lib/zip')
    zip = { name: names.zip, content: await createZip(archived) }
  } catch (err) {
    console.error('❌ Could not create the ZIP of', user.username, err)
  }

  let pdf: ExportFile | null = null
  try {
    const { buildFullExperimentPdf } = await import('@/app/end-questionnaire/pdf')
    const language = user.language === 'es' ? 'es' : user.language === 'de' ? 'de' : user.language === 'it' ? 'it' : user.language === 'fr' ? 'fr' : 'en'
    pdf = {
      name: names.pdf,
      content: await buildFullExperimentPdf({
        participantNumber: user.username,
        participantId: user.username,
        version,
        baselineQuestionnaire,
        dossiers: dossierData,
        language,
        globalAccuracy: userScore?.globalAccuracy,
        totalCorrectRules: userScore?.totalCorrectRules,
        totalRules: userScore?.totalRules,
        totalTimeMs: userScore?.totalTimeMs,
        experimentFinishedAt: user.experimentFinishedAt?.toISOString() ?? '',
        events: fullInput.events,
        partial
      })
    }
  } catch (err) {
    console.error('❌ Could not create the PDF of', user.username, err)
  }

  return {
    username: user.username,
    finishedAt: user.experimentFinishedAt,
    partial,
    version,
    scores: userScore,
    csv,
    pdf,
    zip,
    files: [...archived, ...(zip ? [zip] : []), ...(pdf ? [pdf] : [])]
  }
}

/** Writes the export as the participant's current folder (see export-folder.ts). */
export function writeParticipantExport(result: ParticipantExport, baseDir = EXPORTS_DIR): Promise<string> {
  return writeExportFolder(baseDir, result.username, result.finishedAt, result.files)
}
