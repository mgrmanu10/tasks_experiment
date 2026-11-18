'use server'

import prisma from '@/lib/prisma'
import { toVersion } from '@/lib/experiment-factors'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { evaluateCaseScore, formatVerdictExportColumns } from './verdict'
import { computeUserScore } from '@/lib/scoring'
import { buildFullExperimentCsvData, buildFullExperimentExportPaths } from '@/app/end-questionnaire/export'
import { hashSeed, seededShuffle } from '@/lib/shuffle'
import { loadCaseMarkEvents, replaceCaseMarkEvents, toTimestamp, type RuleMarkEventInput } from '@/lib/rule-mark-events'
import { recordInterruption, type InterruptionInput } from '@/lib/interruption'
import { loadEventsForExport, recordParticipantEvents, type OutgoingParticipantEvent } from '@/lib/participant-events'

/**
 * What a participant had already done on a case before leaving it: the time of its
 * previous laps and the marks they made. Both are needed to resume the case where it
 * was left, rather than restarting its clock and its rule panel from zero.
 */
async function loadCaseProgress(userId: string, caseId: string) {
  const laps = await prisma.caseTimeLap.findMany({
    where: { userId, caseId },
    select: { sessionTimeMs: true }
  })
  return {
    lapsTotalMs: laps.reduce((sum, lap) => sum + lap.sessionTimeMs, 0),
    lapCount: laps.length,
    markEvents: await loadCaseMarkEvents(prisma, userId, caseId)
  }
}

const NO_CASE_PROGRESS = { lapsTotalMs: 0, lapCount: 0, markEvents: [] as RuleMarkEventInput[] }

/** The dossier the participant is in the middle of, if any, and how far its current case got. */
async function loadActiveDossierProgress(userId: string) {
  const session = await prisma.taskSession.findFirst({
    where: {
      userId,
      status: { in: ['IN_PROGRESS', 'INTERRUPTED'] }
    },
    orderBy: { lastUpdatedAt: 'desc' },
    include: { dossier: { include: { cases: { orderBy: { orderIndex: 'asc' } } } } }
  })
  const currentCase = session?.dossier?.cases[session.currentCaseIndex]
  const progress = currentCase ? await loadCaseProgress(userId, currentCase.id) : NO_CASE_PROGRESS
  return { session, progress }
}

/**
 * Dossiers whose cases the participant has all answered but whose NASA-TLX is not
 * stored, most recently finished first. Normally empty, or just the dossier finished a
 * moment ago. A finished dossier is never left without its questionnaire: the
 * dashboard asks for every one of these before the experiment can end, so a missing
 * NASA-TLX cannot reach the export disguised as a row of zeros.
 */
async function findDossiersAwaitingNasaTlx(userId: string): Promise<string[]> {
  const [dossiers, responses, submissions] = await Promise.all([
    prisma.dossier.findMany({
      where: { name: { not: 'B_T_Identities' } },
      select: { id: true, cases: { select: { id: true } } }
    }),
    prisma.dossierCaseResponse.findMany({
      where: { userId },
      select: { caseId: true, createdAt: true }
    }),
    prisma.nasaTlxSubmission.findMany({
      where: { userId, taskType: 'DOSSIER' },
      select: { dossierId: true, taskId: true }
    })
  ])
  const answeredAt = new Map(responses.map(r => [r.caseId, r.createdAt.getTime()]))
  const submitted = new Set(submissions.map(s => s.dossierId ?? s.taskId))

  return dossiers
    .filter(d => d.cases.length > 0 && !submitted.has(d.id) && d.cases.every(c => answeredAt.has(c.id)))
    .map(d => ({ id: d.id, finishedAt: Math.max(...d.cases.map(c => answeredAt.get(c.id) ?? 0)) }))
    .sort((a, b) => b.finishedAt - a.finishedAt)
    .map(d => d.id)
}

/** Every dossier of the experiment is closed: all cases answered and NASA-TLX stored. */
async function areAllDossiersCompleted(userId: string): Promise<boolean> {
  const [dossierCount, completedCount] = await Promise.all([
    prisma.dossier.count({ where: { name: { not: 'B_T_Identities' } } }),
    prisma.taskSession.count({
      where: { userId, taskType: 'DOSSIER', status: 'COMPLETED', dossier: { name: { not: 'B_T_Identities' } } }
    })
  ])
  return dossierCount > 0 && completedCount >= dossierCount
}

/**
 * Current state of the dossier in progress. Read by the dashboard after a reload, once
 * it has re-sent the interruption it stored before unloading: the server-rendered page
 * may predate the unload beacon and show the dossier as it was before the reload.
 */
export async function getActiveCaseProgress() {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  const { session, progress } = await loadActiveDossierProgress(authUserId)
  if (!session) return null
  return {
    sessionId: session.id,
    remainingTime: session.remainingTime,
    elapsedTime: session.elapsedTime,
    currentCaseIndex: session.currentCaseIndex,
    ...progress
  }
}

export async function getExperimentData(language: 'en' | 'es' | 'de' | 'it' | 'fr' = 'en') {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  const allDossiers = await prisma.dossier.findMany({
    orderBy: { orderIndex: 'asc' },
    select: {
      id: true,
      name: true,
      displayName: true,
      description: true,
      rules: true,
      orderIndex: true,
      timeLimit: true,
      cases: {
        orderBy: { orderIndex: 'asc' },
        select: {
          id: true,
          orderIndex: true,
          caseNumber: true,
          visibleData: true,
          attachments: {
            orderBy: { label: 'asc' },
            select: {
              id: true,
              label: true,
              fileName: true,
              filePath: true,
              fileType: true
            }
          }
        }
      }
    }
  })

  const dossiers = allDossiers.filter(d => d.name !== 'B_T_Identities')

  const normalizedDossiers = dossiers.map(dossier => ({
    ...dossier,
    rules: JSON.parse(dossier.rules as string),
    cases: dossier.cases.map(c => ({
      ...c,
      visibleData: JSON.parse(c.visibleData as string),
      attachments: c.attachments
    }))
  }))

  const { localizeRules, localizeVisibleData } = await import('@/lib/dossier-localization')

  const localizedDossiers = normalizedDossiers.map(dossier => ({
    ...dossier,
    rules: localizeRules(dossier.rules, language),
    cases: dossier.cases.map(c => ({
      ...c,
      visibleData: localizeVisibleData(c.visibleData, language),
      attachments: c.attachments.map(att => ({
        ...att,
        filePath: att.filePath.replace(
          '/attachments/cases/',
          `/attachments/cases/${language}/`
        )
      }))
    }))
  }))

  const allSessions = await prisma.taskSession.findMany({
    where: { userId: authUserId }
  })

  const { session, progress } = await loadActiveDossierProgress(authUserId)
  const currentCaseLapsTotalMs = progress.lapsTotalMs
  const currentCaseLapCount = progress.lapCount
  const currentCaseMarkEvents = progress.markEvents

  // A reload can land while a finished dossier still owes its NASA-TLX; the dashboard
  // asks for it (and for any other one missing) before anything else.
  const awaitingNasaTlxDossierIds = await findDossiersAwaitingNasaTlx(authUserId)

  return { dossiers: localizedDossiers, session, allSessions, awaitingNasaTlxDossierIds, currentCaseLapsTotalMs, currentCaseLapCount, currentCaseMarkEvents }
}

export async function startDossier(dossierId: string) {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  const dossier = await prisma.dossier.findUnique({
    where: { id: dossierId }
  })
  if (!dossier) throw new Error('Dossier not found')

  // A session already there means the dossier was started before and left unfinished:
  // opening it again is a resumption.
  const previous = await prisma.taskSession.findUnique({
    where: { userId_taskType_taskId: { userId: authUserId, taskType: 'DOSSIER', taskId: dossierId } },
    select: { id: true }
  })

  // Mark any other IN_PROGRESS sessions as INTERRUPTED
  await prisma.taskSession.updateMany({
    where: {
      userId: authUserId,
      status: 'IN_PROGRESS',
      dossierId: { not: dossierId }
    },
    data: { status: 'INTERRUPTED' }
  })

  const session = await prisma.taskSession.upsert({
    where: {
      userId_taskType_taskId: { userId: authUserId, taskType: 'DOSSIER', taskId: dossierId }
    },
    update: { status: 'IN_PROGRESS', taskType: 'DOSSIER', taskId: dossierId, dossierId },
    create: {
      userId: authUserId,
      taskType: 'DOSSIER',
      taskId: dossierId,
      dossierId,
      remainingTime: dossier.timeLimit,
      elapsedTime: 0,
      currentCaseIndex: 0,
      status: 'IN_PROGRESS'
    }
  })

  const cases = await prisma.dossierCase.findMany({
    where: { dossierId },
    orderBy: { orderIndex: 'asc' }
  })
  const currentCase = cases[session.currentCaseIndex]
  // Returning to an interrupted dossier resumes the case in progress: its clock and
  // its rule marks pick up where they were left.
  const progress = currentCase ? await loadCaseProgress(authUserId, currentCase.id) : NO_CASE_PROGRESS

  return {
    session,
    resumed: previous !== null,
    currentCaseLapCount: progress.lapCount,
    currentCaseLapsTotalMs: progress.lapsTotalMs,
    currentCaseMarkEvents: progress.markEvents
  }
}

type SubmitCaseDecisionInput = {
  sessionId: string
  caseId: string
  ruleMarks: { ruleId: string; mark: 'PASS' | 'DENIED' }[]
  /** Every mark the participant made on the case, across all its laps. Drives the resumption lag. */
  ruleMarkEvents?: RuleMarkEventInput[]
  timeSpent: number
  currentSessionTimeMs?: number
  /** Wall-clock bounds (epoch ms) of the final lap; it ends with the verdict click. */
  lapStartedAt?: number | null
  lapEndedAt?: number | null
  likertScaleCase10: number
  remainingTime: number
  elapsedTime: number
  nextCaseIndex: number
  isDossierComplete: boolean
  /** Events still queued in the browser, the verdict among them. */
  events?: OutgoingParticipantEvent[]
}

export async function submitCaseDecision(data: SubmitCaseDecisionInput) {
  const userId = cookies().get('auth_user_id')?.value
  if (!userId) throw new Error('Not authenticated')

  // Verify the session belongs to the user
  const session = await prisma.taskSession.findFirst({
    where: { id: data.sessionId, userId },
    select: { id: true, dossierId: true }
  })
  if (!session) throw new Error('Session not found or does not belong to user')

  const caseRecord = await prisma.dossierCase.findUnique({
    where: { id: data.caseId },
    select: {
      correctDecision: true,
      failedRule: true,
      dossierId: true,
      dossier: { select: { rules: true } }
    }
  })
  if (!caseRecord) throw new Error('Case not found')
  if (caseRecord.dossierId !== session.dossierId) {
    throw new Error('Case does not belong to active session dossier')
  }

  // Parse rules JSON to get rule IDs
  let rulesArray: { id: string; text: string }[]
  try {
    rulesArray = JSON.parse(caseRecord.dossier.rules) as { id: string; text: string }[]
  } catch {
    throw new Error(`Dossier rules malformed for case ${data.caseId}`)
  }
  const availableRuleIds = rulesArray.map(r => r.id)

  // Validate correctDecision narrows to a known literal
  if (caseRecord.correctDecision !== 'APPROVE' && caseRecord.correctDecision !== 'REJECT') {
    throw new Error(`Invalid correctDecision for case ${data.caseId}`)
  }

  // Evaluate
  const evaluation = evaluateCaseScore({
    userMarks: data.ruleMarks,
    availableRuleIds,
    correctDecision: caseRecord.correctDecision,
    failedRule: caseRecord.failedRule,
    timeSpentSeconds: data.timeSpent
  })

  const responsePayload = {
    decision: evaluation.decision,
    verdictMode: evaluation.decision === 'APPROVE' ? 'NO_RULES_BREACHED' : 'ONE_OR_MORE_RULES_WERE_BREACHED',
    timeSpent: data.timeSpent,
    likert_scale_case_10: data.likertScaleCase10,
    decisionCorrect: evaluation.decisionCorrect,
    rulesCorrect: evaluation.rulesCorrect,
    isCorrect: evaluation.isCorrect,
    correctRulesCount: evaluation.correctRulesCount,
    totalRulesCount: evaluation.totalRulesCount,
    caseAccuracy: evaluation.caseAccuracy,
    casePerformance: evaluation.casePerformance
  }

  await prisma.$transaction(async (tx) => {
    const existingLapCount = await tx.caseTimeLap.count({
      where: { userId, caseId: data.caseId }
    })

    const upsert = await tx.dossierCaseResponse.upsert({
      where: { userId_caseId: { userId, caseId: data.caseId } },
      create: { userId, caseId: data.caseId, ...responsePayload, interruptionFlag: existingLapCount > 0 },
      update: { ...responsePayload, interruptionFlag: existingLapCount > 0 }
    })

    // Replace per-rule responses
    await tx.dossierCaseRuleResponse.deleteMany({ where: { responseId: upsert.id } })
    if (evaluation.ruleEvaluations.length > 0) {
      await tx.dossierCaseRuleResponse.createMany({
        data: evaluation.ruleEvaluations.map(r => ({
          responseId: upsert.id,
          ruleId: r.ruleId,
          userMark: r.userMark,
          correctMark: r.correctMark,
          isCorrect: r.isCorrect
        }))
      })
    }

    // Timing of every individual mark. Replaced wholesale so a resubmitted case does
    // not accumulate duplicate events. The buffer already holds the events saved at
    // any earlier interruption, because they are restored when the case is resumed.
    await replaceCaseMarkEvents(tx, userId, data.caseId, data.ruleMarkEvents ?? [])

    // The verdict and the events that go with it are stored together: a verdict that
    // fails is offered again, and resubmitting must not find half of it stored.
    await recordParticipantEvents(tx, userId, data.events)

    // Keep legacy breachedRules for backwards compat (only DENIED rules)
    await tx.dossierCaseResponseBreachedRule.deleteMany({ where: { responseId: upsert.id } })
    const deniedRules = evaluation.ruleEvaluations.filter(r => r.userMark === 'DENIED')
    if (deniedRules.length > 0) {
      await tx.dossierCaseResponseBreachedRule.createMany({
        data: deniedRules.map(r => ({ responseId: upsert.id, ruleId: r.ruleId }))
      })
    }

    // Atomic session update inside the same transaction
    await tx.taskSession.update({
      where: { id: data.sessionId },
      data: {
        remainingTime: data.remainingTime,
        elapsedTime: data.elapsedTime,
        currentCaseIndex: data.nextCaseIndex,
        status: 'IN_PROGRESS'
      }
    })

    // Create final lap for this case session
    if (data.currentSessionTimeMs && data.currentSessionTimeMs > 0) {
      const lapCount = await tx.caseTimeLap.count({
        where: { userId, caseId: data.caseId }
      })
      await tx.caseTimeLap.create({
        data: {
          userId,
          caseId: data.caseId,
          sessionId: data.sessionId,
          lapNumber: lapCount + 1,
          sessionTimeMs: data.currentSessionTimeMs,
          startedAt: toTimestamp(data.lapStartedAt),
          endedAt: toTimestamp(data.lapEndedAt)
        }
      })
    }
  })
}

/** Events with no other call to go with: a dossier chosen, a change cancelled, a dossier resumed. */
export async function recordEvents(events: OutgoingParticipantEvent[]) {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  await recordParticipantEvents(prisma, authUserId, events)
}

export async function saveInterruption(input: InterruptionInput) {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  await recordInterruption(authUserId, input)
}

export async function saveExperimentSummary(totalTimeMs: number, events?: OutgoingParticipantEvent[]) {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  await prisma.$transaction(async tx => {
    await tx.user.update({
      where: { id: authUserId },
      data: {
        experimentTotalTimeMs: totalTimeMs,
        experimentFinishedAt: new Date()
      }
    })
    await recordParticipantEvents(tx, authUserId, events)
  })

  revalidatePath('/dashboard')
}

export async function resetUserProgress() {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  await prisma.taskSession.deleteMany({ where: { userId: authUserId } })
  await prisma.dossierCaseResponse.deleteMany({ where: { userId: authUserId } })
  await prisma.nasaTlxSubmission.deleteMany({ where: { userId: authUserId } })
  await prisma.caseTimeLap.deleteMany({ where: { userId: authUserId } })
  // Marks are restored on resumption, so stale ones would reappear in a fresh run.
  await prisma.caseRuleMarkEvent.deleteMany({ where: { userId: authUserId } })

  revalidatePath('/dashboard')
}

export async function submitNasaTlx(data: {
  taskType: 'DOSSIER'
  taskId: string
  taskName: string
  ratings: {
    mental: number
    physical: number
    temporal: number
    performance: number
    effort: number
    frustration: number
  }
  weights: {
    mental: number
    physical: number
    temporal: number
    performance: number
    effort: number
    frustration: number
  }
  overallScore: number
  /** Events still queued in the browser, the submission among them. */
  events?: OutgoingParticipantEvent[]
}) {
  console.log('submitNasaTlx called with:', { taskId: data.taskId, taskType: data.taskType, taskName: data.taskName })
  
  const authUserId = cookies().get('auth_user_id')?.value
  console.log('authUserId:', authUserId)
  
  if (!authUserId) {
    console.error('Not authenticated in submitNasaTlx')
    throw new Error('Not authenticated')
  }

  // ---- INPUT VALIDATION (data integrity guarantee) ---- //
  const RATING_KEYS = ['mental', 'physical', 'temporal', 'performance', 'effort', 'frustration'] as const

  for (const k of RATING_KEYS) {
    const r = data.ratings[k]
    if (!Number.isFinite(r) || r < 0 || r > 10) {
      console.error('[submitNasaTlx] invalid rating', { key: k, value: r, ratings: data.ratings })
      throw new Error(`Invalid NASA-TLX rating for "${k}": ${r}`)
    }
    const w = data.weights[k]
    if (!Number.isInteger(w) || w < 0 || w > 5) {
      console.error('[submitNasaTlx] invalid weight', { key: k, value: w, weights: data.weights })
      throw new Error(`Invalid NASA-TLX weight for "${k}": ${w}`)
    }
  }

  const weightSum = Object.values(data.weights).reduce((a, b) => a + b, 0)
  if (weightSum !== 15) {
    console.error('[submitNasaTlx] weights do not sum to 15', { weights: data.weights, weightSum })
    throw new Error(`NASA-TLX weights must sum to 15, got ${weightSum}`)
  }

  if (!Number.isFinite(data.overallScore) || data.overallScore < 0 || data.overallScore > 100) {
    console.error('[submitNasaTlx] invalid overallScore', { overallScore: data.overallScore })
    throw new Error(`Invalid NASA-TLX overallScore: ${data.overallScore}`)
  }

  // A NASA-TLX belongs to a dossier the participant has just finished. Refusing one
  // for a dossier with unanswered cases stops a questionnaire from being filed under
  // the wrong dossier, which is how finished dossiers used to end up with none.
  const targetDossier = await prisma.dossier.findUnique({
    where: { id: data.taskId },
    select: { name: true, cases: { select: { id: true } } }
  })
  if (!targetDossier) throw new Error(`Dossier not found for NASA-TLX: ${data.taskId}`)
  const answeredCases = await prisma.dossierCaseResponse.count({
    where: { userId: authUserId, caseId: { in: targetDossier.cases.map(c => c.id) } }
  })
  if (answeredCases < targetDossier.cases.length) {
    console.error('[submitNasaTlx] dossier not finished', { taskId: data.taskId, answeredCases, totalCases: targetDossier.cases.length })
    throw new Error(`NASA-TLX refused: dossier ${targetDossier.name} has ${answeredCases}/${targetDossier.cases.length} cases answered`)
  }

  try {
    const submission = await prisma.nasaTlxSubmission.upsert({
      where: {
        userId_taskType_taskId: {
          userId: authUserId,
          taskType: data.taskType,
          taskId: data.taskId
        }
      },
      update: {
        mentalDemand: data.ratings.mental * 10,
        physicalDemand: data.ratings.physical * 10,
        temporalDemand: data.ratings.temporal * 10,
        performance: data.ratings.performance * 10,
        effort: data.ratings.effort * 10,
        frustration: data.ratings.frustration * 10,
        
        mentalWeight: data.weights.mental,
        physicalWeight: data.weights.physical,
        temporalWeight: data.weights.temporal,
        performanceWeight: data.weights.performance,
        effortWeight: data.weights.effort,
        frustrationWeight: data.weights.frustration,
        
        overallWorkloadScore: data.overallScore
      },
      create: {
        userId: authUserId,
        dossierId: data.taskId,
        taskType: data.taskType,
        taskId: data.taskId,
        
        mentalDemand: data.ratings.mental * 10,
        physicalDemand: data.ratings.physical * 10,
        temporalDemand: data.ratings.temporal * 10,
        performance: data.ratings.performance * 10,
        effort: data.ratings.effort * 10,
        frustration: data.ratings.frustration * 10,
        
        mentalWeight: data.weights.mental,
        physicalWeight: data.weights.physical,
        temporalWeight: data.weights.temporal,
        performanceWeight: data.weights.performance,
        effortWeight: data.weights.effort,
        frustrationWeight: data.weights.frustration,
        
        overallWorkloadScore: data.overallScore
      }
    })

    console.log('NASA-TLX submission successful:', submission.id)

    // Closes the dossier whatever state it was left in: a reload with the
    // questionnaire open can leave it INTERRUPTED, and it must not reopen afterwards.
    await prisma.taskSession.updateMany({
      where: {
        userId: authUserId,
        taskType: data.taskType,
        taskId: data.taskId,
        status: { not: 'COMPLETED' }
      },
      data: { status: 'COMPLETED', finishedAt: new Date() }
    })

    // After the dossier is closed: if storing the events fails, the questionnaire and the
    // closed dossier stay, and sending again only rewrites them.
    await recordParticipantEvents(prisma, authUserId, data.events)

    // What the dashboard does next is decided here, from the stored data, rather than
    // from its own view of which dossiers are done.
    const progress = {
      awaitingNasaTlxDossierIds: await findDossiersAwaitingNasaTlx(authUserId),
      allDossiersCompleted: await areAllDossiersCompleted(authUserId)
    }

    // ---- CSV GENERATION & EMAIL SENDING ---- //
    if (targetDossier.name === 'B_T_Identities') {
      revalidatePath('/dashboard')
      return { success: true, csvContent: '', fileName: '', ...progress }
    }

    let generatedCsv = ''
    let generatedFileName = ''

    const csvCell = (value: unknown) => {
      const text = String(value ?? '').replace(/\r?\n/g, ' ')
      return `"${text.replace(/"/g, '""')}"`
    }

    try {
      const fs = await import('fs/promises')
      const path = await import('path')
      // 1. Fetch full data context
      const user = await prisma.user.findUnique({
        where: { id: authUserId },
        include: { baselineQuestionnaire: true }
      })
      
      const session = await prisma.taskSession.findUnique({
        where: { userId_taskType_taskId: { userId: authUserId, taskType: data.taskType, taskId: data.taskId } }
      })

      if (user && session && user.baselineQuestionnaire) {
        const dossier = await prisma.dossier.findUnique({
          where: { id: data.taskId },
          include: { cases: { orderBy: { orderIndex: 'asc' } } }
        })
        if (!dossier) throw new Error('Dossier not found')

        const caseIds = dossier.cases.map(c => c.id)
        const decisions = await prisma.dossierCaseResponse.findMany({
          where: { userId: authUserId, caseId: { in: caseIds } },
          include: { breachedRules: true }
        })

        const allLaps = await prisma.caseTimeLap.findMany({
          where: { userId: authUserId, caseId: { in: caseIds } },
          orderBy: { lapNumber: 'asc' }
        })

        const allRuleResponses = await prisma.dossierCaseRuleResponse.findMany({
          where: { response: { userId: authUserId, caseId: { in: caseIds } } }
        })

        const caseLapsMap = new Map<string, typeof allLaps>()
        for (const c of dossier.cases) {
          caseLapsMap.set(c.id, allLaps.filter(l => l.caseId === c.id))
        }
        const maxLaps = Math.max(...dossier.cases.map(c => (caseLapsMap.get(c.id) || []).length), 0)
        const maxRules = Math.max(...dossier.cases.map(c => {
          const dec = decisions.find(d => d.caseId === c.id)
          return allRuleResponses.filter(r => r.responseId === dec?.id).length
        }), 0)

        const headers = [
          'Participant_ID', 'Age', 'Gender', 'Study', 'Current_Work', 'Computer_Use',
          'Dominant_Hand', 'Wear_Glasses', 'Drowsiness', 'Hunger',
          'Time_Since_Smoke', 'Time_Since_Caffeine', 'Time_Since_Alcohol', 'Time_Since_Activity', 'Time_Since_Stress',
          'Heart_Disease', 'Heart_Medicine',
          'Dossier_Name', 'Session_Status', 'Total_Elapsed_Time_Secs', 'Session_Started_At', 'Session_Finished_At',
          ...dossier.cases.flatMap(c => [
            `${c.caseNumber}_Decision`, `${c.caseNumber}_Verdict_Mode`, `${c.caseNumber}_Breached_Rule_IDs`, `${c.caseNumber}_TimeSpent_Secs`,
            `${c.caseNumber}_Likert_Case_10`, `${c.caseNumber}_Correct_Decision`, `${c.caseNumber}_Failed_Rule`,
            `${c.caseNumber}_Correct_Rules_Count`, `${c.caseNumber}_Total_Rules_Count`, `${c.caseNumber}_Case_Accuracy`, `${c.caseNumber}_Case_Performance`,
            `${c.caseNumber}_Laps_Count`,
            ...Array.from({ length: maxLaps }, (_, i) => `${c.caseNumber}_Lap_${i + 1}_Secs`),
            `${c.caseNumber}_DecisionCorrect`, `${c.caseNumber}_RulesCorrect`, `${c.caseNumber}_IsCorrect`, `${c.caseNumber}_Interrupted`,
            `${c.caseNumber}_RemainingTime_Secs`, `${c.caseNumber}_CreatedAt`,
            ...Array.from({ length: maxRules }, (_, i) => `${c.caseNumber}_Rule_${i + 1}_UserMark`),
            ...Array.from({ length: maxRules }, (_, i) => `${c.caseNumber}_Rule_${i + 1}_CorrectMark`),
            ...Array.from({ length: maxRules }, (_, i) => `${c.caseNumber}_Rule_${i + 1}_IsCorrect`),
            `${c.caseNumber}_VisibleData`, `${c.caseNumber}_Attachments`
          ]),
          'NASA_MentalDemand', 'NASA_PhysicalDemand', 'NASA_TemporalDemand', 'NASA_Performance', 'NASA_Effort', 'NASA_Frustration',
          'NASA_MentalWeight', 'NASA_PhysicalWeight', 'NASA_TemporalWeight', 'NASA_PerformanceWeight', 'NASA_EffortWeight', 'NASA_FrustrationWeight',
          'NASA_OverallScore'
        ]

        const q = user.baselineQuestionnaire
        const row = [
          user.username, q.age, `"${q.gender}"`, `"${q.study}"`, `"${q.work}"`, `"${q.computerUse}"`,
          `"${q.dominantHand}"`, `"${q.wearGlasses}"`, `"${q.drowsiness}"`, `"${q.hunger}"`,
          `"${q.timeSinceSmoke}"`, `"${q.timeSinceCaffeine}"`, `"${q.timeSinceAlcohol}"`, `"${q.timeSinceActivity}"`, `"${q.timeSinceStress}"`,
          `"${q.heartDisease}"`, `"${q.heartMedicine}"`,
          `"${dossier.displayName || dossier.name}"`, session.status, session.elapsedTime, session.startedAt?.toISOString?.() ?? '', session.finishedAt?.toISOString?.() ?? '',
          ...dossier.cases.flatMap(c => {
            const dec = decisions.find(d => d.caseId === c.id)
            const verdictColumns = formatVerdictExportColumns({
              decision: dec?.decision === 'APPROVE' || dec?.decision === 'REJECT' ? dec.decision : null,
              verdictMode: (dec?.verdictMode === 'NO_RULES_BREACHED' || dec?.verdictMode === 'ONE_OR_MORE_RULES_WERE_BREACHED') ? dec.verdictMode : null,
              breachedRuleIds: dec?.breachedRules?.map(rule => rule.ruleId) ?? []
            })
            const fmt = (v: number | undefined | null, digits = 4): number | string =>
              v === undefined || v === null || Number.isNaN(v) ? '' : Number(v.toFixed(digits))
            const caseLaps = caseLapsMap.get(c.id) || []
            const caseRuleResponses = allRuleResponses.filter(r => r.responseId === dec?.id)
            const parsedVisibleData = (() => { try { return JSON.stringify(JSON.parse(c.visibleData)) } catch { return c.visibleData } })()
            const attachmentList = (c as { attachments?: { label: string; fileName: string }[] }).attachments
              ?.map(a => `${a.label}: ${a.fileName}`).join('; ') ?? ''
            return [
              verdictColumns[0], verdictColumns[1], verdictColumns[2],
              dec?.timeSpent || 0,
              dec?.likert_scale_case_10 ?? 'N/A',
              c.correctDecision || 'N/A',
              c.failedRule || '',
              dec?.correctRulesCount ?? '',
              dec?.totalRulesCount ?? '',
              fmt(dec?.caseAccuracy),
              fmt(dec?.casePerformance),
              caseLaps.length,
              ...Array.from({ length: maxLaps }, (_, i) => {
                const lap = caseLaps[i]
                return lap ? Math.floor(lap.sessionTimeMs / 1000) : ''
              }),
              dec?.decisionCorrect ? 'TRUE' : 'FALSE',
              dec?.rulesCorrect ? 'TRUE' : 'FALSE',
              dec?.isCorrect ? 'TRUE' : 'FALSE',
              dec?.interruptionFlag ? 'TRUE' : 'FALSE',
              session.remainingTime,
              dec?.createdAt?.toISOString?.() ?? '',
              ...Array.from({ length: maxRules }, (_, i) => caseRuleResponses[i]?.userMark ?? ''),
              ...Array.from({ length: maxRules }, (_, i) => caseRuleResponses[i]?.correctMark ?? ''),
              ...Array.from({ length: maxRules }, (_, i) => caseRuleResponses[i]?.isCorrect === undefined ? '' : (caseRuleResponses[i].isCorrect ? 'TRUE' : 'FALSE')),
              csvCell(parsedVisibleData),
              csvCell(attachmentList)
            ]
          }),
          submission.mentalDemand, submission.physicalDemand, submission.temporalDemand, submission.performance, submission.effort, submission.frustration,
          submission.mentalWeight, submission.physicalWeight, submission.temporalWeight, submission.performanceWeight, submission.effortWeight, submission.frustrationWeight,
          submission.overallWorkloadScore
        ]

        generatedCsv = `${headers.map(csvCell).join(',')}\n${row.map(csvCell).join(',')}`
        // Named after the internal key, not the label shown to the participant: the
        // labels are meant to become opaque codes, and this file is for the researchers.
        generatedFileName = `${user.username}_${dossier.name.replace(/\s+/g, '_')}_results.csv`

        const resultsDir = path.join(process.cwd(), 'media', 'results', user.username)
        await fs.mkdir(resultsDir, { recursive: true })
        const filePath = path.join(resultsDir, generatedFileName)
        await fs.writeFile(filePath, generatedCsv, 'utf-8')


      }
    } catch (err) {
      console.error('Error generating or sending CSV:', err)
    }

    return {
      success: true,
      csvContent: generatedCsv,
      fileName: generatedFileName,
      ...progress
    }
  } catch (error) {
    console.error('Error in submitNasaTlx:', error)
    throw error
  }
}

type CaseLapRecord = {
  caseId: string
  lapNumber: number
  sessionTimeMs: number
  startedAt: Date | null
  endedAt: Date | null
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

export async function getExperimentResults() {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  const user = await prisma.user.findUnique({
    where: { id: authUserId },
    include: { baselineQuestionnaire: true }
  })
  if (!user || !user.baselineQuestionnaire) throw new Error('Missing data')

  const allDossiers = await prisma.dossier.findMany({
    orderBy: { orderIndex: 'asc' },
    include: { cases: { orderBy: { orderIndex: 'asc' } } }
  })
  const dossiers = allDossiers.filter(d => d.name !== 'B_T_Identities')

  const sessions = await prisma.taskSession.findMany({
    where: { userId: authUserId, taskType: 'DOSSIER' }
  })
  const decisions = await prisma.dossierCaseResponse.findMany({
    where: { userId: authUserId },
    include: { breachedRules: true }
  })
  const nasaTlxSubmissions = await prisma.nasaTlxSubmission.findMany({
    where: { userId: authUserId, taskType: 'DOSSIER' }
  })
  const allLaps = await prisma.caseTimeLap.findMany({
    where: { userId: authUserId },
    orderBy: { lapNumber: 'asc' }
  })
  const allRuleResponses = await prisma.dossierCaseRuleResponse.findMany({
    where: { response: { userId: authUserId } }
  })
  const allMarkEvents = await prisma.caseRuleMarkEvent.findMany({
    where: { userId: authUserId },
    orderBy: [{ caseId: 'asc' }, { sequence: 'asc' }]
  })

  const userScore = await computeUserScore(authUserId)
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
      const shuffled = seededShuffle(dossierRuleIds, hashSeed(`${authUserId}:${caseId}`))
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
          console.warn(`[getExperimentResults] Missing NASA-TLX submission for dossier "${dossier.name}" (id: ${dossier.id}), user: ${authUserId}`)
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

  const fullInput = {
    participantId: user.username,
    version: toVersion(user.version),
    globalAccuracy: userScore?.globalAccuracy,
    globalPerformance: userScore?.globalPerformance,
    totalTimeSecs: userScore?.totalTimeSeconds,
    experimentFinishedAt: user.experimentFinishedAt?.toISOString() ?? '',
    baselineQuestionnaire: {
      age: user.baselineQuestionnaire.age,
      gender: user.baselineQuestionnaire.gender,
      motherLanguage: user.baselineQuestionnaire.motherLanguage,
      study: user.baselineQuestionnaire.study,
      work: user.baselineQuestionnaire.work,
      computerUse: user.baselineQuestionnaire.computerUse,
      dominantHand: user.baselineQuestionnaire.dominantHand,
      wearGlasses: user.baselineQuestionnaire.wearGlasses,
      drowsiness: user.baselineQuestionnaire.drowsiness,
      hunger: user.baselineQuestionnaire.hunger,
      timeSinceSmoke: user.baselineQuestionnaire.timeSinceSmoke,
      timeSinceCaffeine: user.baselineQuestionnaire.timeSinceCaffeine,
      timeSinceAlcohol: user.baselineQuestionnaire.timeSinceAlcohol,
      timeSinceActivity: user.baselineQuestionnaire.timeSinceActivity,
      timeSinceStress: user.baselineQuestionnaire.timeSinceStress
    },
    dossiers: dossierData,
    events: await loadEventsForExport(prisma, authUserId, allDossiers),
    appVersion: process.env.APP_VERSION || process.env.npm_package_version || 'dev',
    // Fingerprint of the material actually served. Rule wording and case texts change
    // between pilot rounds; without this a dataset cannot be traced to its version.
    dossiersVersion: fingerprintDossiers(dossiers)
  }

  const csvData = buildFullExperimentCsvData(fullInput)

  const language = user.language === 'es' ? 'es' : user.language === 'de' ? 'de' : user.language === 'it' ? 'it' : user.language === 'fr' ? 'fr' : 'en'
  // Anchored on when the experiment finished, not on "now": this function runs again
  // on every visit to the results view, and a fresh timestamp each time produced a
  // new near-identical folder per visit (participant-006 accumulated six).
  const exportPaths = buildFullExperimentExportPaths(
    user.username,
    user.experimentFinishedAt ?? new Date()
  )

  const { buildAllNormalizedCsvs } = await import('@/app/end-questionnaire/export-normalized')
  const normalizedCsvs = buildAllNormalizedCsvs(fullInput, exportPaths.folderName)

  const { buildCodebookCsv, buildReadme } = await import('@/app/end-questionnaire/export-codebook')
  const companionFiles = [
    { name: `${exportPaths.folderName}_codebook.csv`, content: buildCodebookCsv() },
    { name: 'README.txt', content: buildReadme(user.username, new Date().toISOString()) }
  ]

  // Build in-memory ZIP
  let zipBase64 = ''
  try {
    const { createZip } = await import('@/lib/zip')
    const files = [
      { name: exportPaths.csvFileName, content: csvData.csvContent }
    ]
    for (const csv of Object.values(normalizedCsvs)) {
      files.push({ name: csv.name, content: csv.content })
    }
    for (const companion of companionFiles) {
      files.push({ name: companion.name, content: companion.content })
    }
    const zipBuffer = await createZip(files)
    zipBase64 = zipBuffer.toString('base64')
  } catch (err) {
    console.error('❌ Could not create ZIP for experiment results:', err)
  }

  try {
    const { buildFullExperimentPdf } = await import('@/app/end-questionnaire/pdf')

    const pdfBuffer = await buildFullExperimentPdf({
      participantNumber: user.username,
      participantId: user.username,
      version: fullInput.version,
      baselineQuestionnaire: {
        age: user.baselineQuestionnaire.age,
        gender: user.baselineQuestionnaire.gender,
        study: user.baselineQuestionnaire.study,
        work: user.baselineQuestionnaire.work,
        computerUse: user.baselineQuestionnaire.computerUse,
        dominantHand: user.baselineQuestionnaire.dominantHand,
        wearGlasses: user.baselineQuestionnaire.wearGlasses,
        drowsiness: user.baselineQuestionnaire.drowsiness,
        hunger: user.baselineQuestionnaire.hunger,
        timeSinceSmoke: user.baselineQuestionnaire.timeSinceSmoke,
        timeSinceCaffeine: user.baselineQuestionnaire.timeSinceCaffeine,
        timeSinceAlcohol: user.baselineQuestionnaire.timeSinceAlcohol,
        timeSinceActivity: user.baselineQuestionnaire.timeSinceActivity,
        timeSinceStress: user.baselineQuestionnaire.timeSinceStress
      },
      dossiers: dossierData,
      language,
      globalAccuracy: userScore?.globalAccuracy,
      globalPerformance: userScore?.globalPerformance,
      totalTimeSecs: userScore?.totalTimeSeconds,
      experimentFinishedAt: user.experimentFinishedAt?.toISOString() ?? '',
      events: fullInput.events
    })

    const fs = await import('fs/promises')
    const path = await import('path')
    const exportFolder = path.join(process.cwd(), 'media', 'FullExperiment', exportPaths.folderName)
    await fs.mkdir(exportFolder, { recursive: true })

    const csvFilePath = path.join(exportFolder, exportPaths.csvFileName)
    await fs.writeFile(csvFilePath, csvData.csvContent, 'utf-8')

    // Write normalized CSVs, the codebook and the README to disk
    for (const csv of Object.values(normalizedCsvs)) {
      await fs.writeFile(path.join(exportFolder, csv.name), csv.content, 'utf-8')
    }
    for (const companion of companionFiles) {
      await fs.writeFile(path.join(exportFolder, companion.name), companion.content, 'utf-8')
    }

    // Write ZIP to disk. The name carries the same timestamp as the rest of the
    // folder, otherwise re-exports produce indistinguishable archives.
    if (zipBase64) {
      const zipFilePath = path.join(exportFolder, `${exportPaths.folderName}_full_experiment.zip`)
      await fs.writeFile(zipFilePath, Buffer.from(zipBase64, 'base64'))
    }

    const pdfFilePath = path.join(exportFolder, exportPaths.pdfFileName)
    await fs.writeFile(pdfFilePath, pdfBuffer)

    return {
      scores: userScore,
      csvContent: csvData.csvContent,
      csvFileName: exportPaths.csvFileName,
      pdfBase64: pdfBuffer.toString('base64'),
      pdfFileName: exportPaths.pdfFileName,
      zipBase64,
      zipFileName: `${exportPaths.folderName}_full_experiment.zip`
    }
  } catch (err) {
    console.error('Error generating experiment exports:', err)
    return {
      scores: userScore,
      csvContent: csvData.csvContent,
      csvFileName: '',
      pdfBase64: '',
      pdfFileName: '',
      zipBase64: '',
      zipFileName: ''
    }
  }
}
