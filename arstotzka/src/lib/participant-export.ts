import prisma from '@/lib/prisma'
import { formatVerdictExportColumns } from '@/app/dashboard/verdict'
import { computeUserScore, type UserScore } from '@/lib/scoring'
import { hashSeed, seededShuffle } from '@/lib/shuffle'
import type { DossierExport } from '@/app/end-questionnaire/export-normalized'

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
      dossierPerformance: dScore?.dossierPerformance,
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
          likertScaleCase10: decision?.likert_scale_case_10 ?? '',
          correctDecision: c.correctDecision || '',
          failedRule: c.failedRule || '',
          correctRulesCount: decision?.correctRulesCount,
          totalRulesCount: decision?.totalRulesCount,
          caseAccuracy: decision?.caseAccuracy,
          casePerformance: decision?.casePerformance,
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
            panelPosition: panelPositions.get(rr.ruleId)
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
