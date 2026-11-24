'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { toVersion } from '@/lib/experiment-factors'
import {
  EXPERTISE_OPTIONS,
  WILLINGNESS_OPTIONS,
  LEARNING_OPTIONS,
  STRESS_OPTIONS,
  TASK_DELEGATED_OPTIONS,
  STRESSFUL_FEATURE_OPTIONS,
  LOCUS_OPTIONS,
  INTERNAL_CONTROL_ITEMS,
  calculateInternalControlScore
} from './schema'
import { buildFullExperimentExportPaths } from './export'
import { buildAllNormalizedCsvs, buildFullExperimentCsv } from './export-normalized'
import { formatVerdictExportColumns } from '@/app/dashboard/verdict'
import { computeUserScore } from '@/lib/scoring'
import { normalizeLanguage } from '@/lib/i18n'
import { loadEventsForExport } from '@/lib/participant-events'
import { caseItemProperties } from '@/lib/item-properties'

type CaseLapRecord = {
  caseId: string
  lapNumber: number
  sessionTimeMs: number
}

function mapCaseLaps(allLaps: CaseLapRecord[], caseId: string) {
  const caseLaps = allLaps.filter(l => l.caseId === caseId)
  return {
    lapsCount: caseLaps.length,
    // The time of the case is the sum of its laps in milliseconds (ADR 0005).
    timeSpentMs: caseLaps.reduce((sum, l) => sum + l.sessionTimeMs, 0),
    laps: caseLaps.map(l => ({
      lapNumber: l.lapNumber,
      sessionTimeMs: l.sessionTimeMs,
      sessionTimeSecs: Math.floor(l.sessionTimeMs / 1000)
    }))
  }
}

const ensureValue = <T extends readonly (string | number)[]>(
  options: T,
  value: string | null | undefined
): T[number] => {
  const match = options.find(option => String(option) === String(value ?? ''))
  if (match === undefined) {
    throw new Error('endValidationRequired')
  }
  return match
}

export async function submitEndQuestionnaire(formData: FormData) {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) {
    throw new Error('Not authenticated')
  }

  const date = String(formData.get('date') ?? '').trim()
  const time = String(formData.get('time') ?? '').trim()
  const participantNumber = String(formData.get('participantNumber') ?? '').trim()

  if (!date || !time || !participantNumber) {
    throw new Error('endValidationRequired')
  }

  const expertiseFrequency = ensureValue(EXPERTISE_OPTIONS, formData.get('expertiseFrequency') as string)
  const willingnessRepetitiveTasks = ensureValue(WILLINGNESS_OPTIONS, formData.get('willingnessRepetitiveTasks') as string)
  const willingnessDifferentTasks = ensureValue(WILLINGNESS_OPTIONS, formData.get('willingnessDifferentTasks') as string)
  const learningImprovement = ensureValue(LEARNING_OPTIONS, formData.get('learningImprovement') as string)
  const stressSelfFeeling = ensureValue(STRESS_OPTIONS, formData.get('stressSelfFeeling') as string)
  const taskDelegatedPreference = ensureValue(TASK_DELEGATED_OPTIONS, formData.get('taskDelegatedPreference') as string)
  const stressfulFeature = ensureValue(STRESSFUL_FEATURE_OPTIONS, formData.get('stressfulFeature') as string)

  const locusAnswers = INTERNAL_CONTROL_ITEMS.reduce<Record<string, string>>((acc, item) => {
    const value = ensureValue(LOCUS_OPTIONS, formData.get(`internalControl_${item.id}`) as string)
    acc[`internalControl${item.id}`] = value
    return acc
  }, {}) as Record<`internalControl${number}`, string>

  const locusAnswerArray = INTERNAL_CONTROL_ITEMS.map(item =>
    String(formData.get(`internalControl_${item.id}`) ?? '')
  )
  const internalControlScore = calculateInternalControlScore(locusAnswerArray)

  const comments = String(formData.get('comments') ?? '').trim() || null
  const rawEmail = String(formData.get('email') ?? '').trim()
  const email =
    rawEmail.length > 0 &&
    rawEmail.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
      ? rawEmail
      : null

  const baseData = {
    date,
    time,
    participantNumber,
    expertiseFrequency,
    willingnessRepetitiveTasks: Number(willingnessRepetitiveTasks),
    willingnessDifferentTasks: Number(willingnessDifferentTasks),
    learningImprovement,
    stressSelfFeeling: Number(stressSelfFeeling),
    taskDelegatedPreference,
    stressfulFeature,
    ...locusAnswers,
    internalControlScore,
    comments
  } as const

  const [saved] = await prisma.$transaction([
    prisma.endQuestionnaire.upsert({
      where: { userId: authUserId },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      update: baseData as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      create: { userId: authUserId, ...baseData } as any
    }),
    prisma.user.update({
      where: { id: authUserId },
      data: { email }
    })
  ])

  await generateAndSendFullExperimentExports(authUserId, participantNumber, saved.createdAt)

  redirect('/end-questionnaire/thank-you')
}

async function generateAndSendFullExperimentExports(authUserId: string, participantNumber: string, createdAt: Date) {
  try {
    const fs = await import('fs/promises')
    const path = await import('path')

    const user = await prisma.user.findUnique({
      where: { id: authUserId },
      include: { baselineQuestionnaire: true, endQuestionnaire: true }
    })
    if (!user || !user.baselineQuestionnaire || !user.endQuestionnaire) {
      console.warn('⚠️ Missing baseline or end questionnaire for user', authUserId)
      return
    }

    const dossiers = await prisma.dossier.findMany({
      orderBy: { orderIndex: 'asc' },
      include: { cases: { orderBy: { orderIndex: 'asc' } } }
    })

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

    const userScore = await computeUserScore(authUserId)
    const perDossierScore = new Map(
      (userScore?.perDossier ?? []).map(d => [d.dossierId, d])
    )

    const dossierData = dossiers.map(dossier => {
      const session = sessions.find(s => s.dossierId === dossier.id)
      const tlx = nasaTlxSubmissions.find(t => t.dossierId === dossier.id)
      const dScore = perDossierScore.get(dossier.id)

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
              logicalForm: items.logicalForms[rr.ruleId],
              breachType: items.breachTypes[rr.ruleId],
              akinLure: items.akinLures[rr.ruleId]
            })),
            visibleData: parsedVisibleData,
            attachments: attachmentList
          }
        }),
        nasaTlx: (() => {
          if (!tlx) {
            console.warn(`[generateAndSendFullExperimentExports] Missing NASA-TLX submission for dossier "${dossier.name}" (id: ${dossier.id}), user: ${authUserId}`)
            return null // missing, not zeros
          }
          return {
            mentalDemand: tlx?.mentalDemand ?? 0,
            physicalDemand: tlx?.physicalDemand ?? 0,
            temporalDemand: tlx?.temporalDemand ?? 0,
            performance: tlx?.performance ?? 0,
            effort: tlx?.effort ?? 0,
            frustration: tlx?.frustration ?? 0,
            mentalWeight: tlx?.mentalWeight ?? 0,
            physicalWeight: tlx?.physicalWeight ?? 0,
            temporalWeight: tlx?.temporalWeight ?? 0,
            performanceWeight: tlx?.performanceWeight ?? 0,
            effortWeight: tlx?.effortWeight ?? 0,
            frustrationWeight: tlx?.frustrationWeight ?? 0,
            overallScore: tlx?.overallWorkloadScore ?? 0
          }
        })()
      }
    })

    const userWithLang = await prisma.user.findUnique({ where: { id: authUserId }, select: { language: true } })
    const language = normalizeLanguage(userWithLang?.language ?? undefined)

    const baselineInput = {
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
    }

    const endInput = {
      date: user.endQuestionnaire.date,
      time: user.endQuestionnaire.time,
      participantNumber: user.endQuestionnaire.participantNumber,
      expertiseFrequency: user.endQuestionnaire.expertiseFrequency,
      willingnessRepetitiveTasks: user.endQuestionnaire.willingnessRepetitiveTasks,
      willingnessDifferentTasks: user.endQuestionnaire.willingnessDifferentTasks,
      learningImprovement: user.endQuestionnaire.learningImprovement,
      stressSelfFeeling: user.endQuestionnaire.stressSelfFeeling,
      taskDelegatedPreference: user.endQuestionnaire.taskDelegatedPreference,
      stressfulFeature: user.endQuestionnaire.stressfulFeature,
      internalLocusResponses: INTERNAL_CONTROL_ITEMS.map(item => {
        const key = `internalControl${item.id}` as keyof typeof user.endQuestionnaire
        return String(user.endQuestionnaire?.[key] ?? '')
      }),
      internalControlScore: user.endQuestionnaire.internalControlScore,
      comments: user.endQuestionnaire.comments || '',
      email: user.email
    }

    const fullInput = {
      participantId: user.username,
      version: toVersion(user.version),
      globalAccuracy: userScore?.globalAccuracy,
      totalCorrectRules: userScore?.totalCorrectRules,
      totalRules: userScore?.totalRules,
      totalTimeMs: userScore?.totalTimeMs,
      experimentFinishedAt: user.experimentFinishedAt?.toISOString() ?? '',
      baselineQuestionnaire: baselineInput,
      dossiers: dossierData,
      events: await loadEventsForExport(prisma, authUserId, dossiers),
      endQuestionnaire: endInput
    }

    const csvContent = buildFullExperimentCsv(fullInput)

    const exportPaths = buildFullExperimentExportPaths(participantNumber || user.username, createdAt)
    const exportFolder = path.join(process.cwd(), 'media', 'FullExperiment', exportPaths.folderName)
    await fs.mkdir(exportFolder, { recursive: true })

    const csvFilePath = path.join(exportFolder, exportPaths.csvFileName)
    await fs.writeFile(csvFilePath, csvContent, 'utf-8')

    // Write normalized relational CSVs
    const normalizedCsvs = buildAllNormalizedCsvs(fullInput, exportPaths.folderName)
    for (const csv of Object.values(normalizedCsvs)) {
      await fs.writeFile(path.join(exportFolder, csv.name), csv.content, 'utf-8')
    }

    let pdfBuffer: Buffer | null = null
    try {
      const { buildFullExperimentPdf } = await import('./pdf')

      pdfBuffer = await buildFullExperimentPdf({
        participantNumber: participantNumber || user.username,
        participantId: user.username,
        version: fullInput.version,
        baselineQuestionnaire: baselineInput,
        dossiers: dossierData,
        endQuestionnaire: endInput,
        language,
        globalAccuracy: userScore?.globalAccuracy,
        totalCorrectRules: userScore?.totalCorrectRules,
        totalRules: userScore?.totalRules,
        totalTimeMs: userScore?.totalTimeMs,
        experimentFinishedAt: user.experimentFinishedAt?.toISOString() ?? '',
        events: fullInput.events
      })

      const pdfFilePath = path.join(exportFolder, exportPaths.pdfFileName)
      await fs.writeFile(pdfFilePath, pdfBuffer)
    } catch (err) {
      console.error('❌ Could not generate PDF for participant', user.username)
      if (err instanceof Error) {
        console.error('   message:', err.message)
        console.error('   stack:', err.stack)
      } else {
        console.error('   error:', err)
      }
      pdfBuffer = null
    }

    // Create ZIP with all participant files
    try {
      const { createZip } = await import('@/lib/zip')
      const files: Array<{ name: string; content: string | Buffer }> = [
        { name: exportPaths.csvFileName, content: csvContent }
      ]
      if (pdfBuffer) {
        files.push({ name: exportPaths.pdfFileName, content: pdfBuffer })
      }
      for (const csv of Object.values(normalizedCsvs)) {
        files.push({ name: csv.name, content: csv.content })
      }
      const zipBuffer = await createZip(files)
      const zipFileName = `${user.username}_full_experiment.zip`
      const zipFilePath = path.join(exportFolder, zipFileName)
      await fs.writeFile(zipFilePath, zipBuffer)
    } catch (err) {
      console.error('❌ Could not create ZIP for participant', user.username, err)
    }


  } catch (err) {
    console.error('❌ Error generating full experiment export:', err)
  }
}

export async function getFullExperimentDownload() {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  const user = await prisma.user.findUnique({
    where: { id: authUserId },
    include: { baselineQuestionnaire: true, endQuestionnaire: true }
  })
  if (!user || !user.baselineQuestionnaire || !user.endQuestionnaire) {
    return { csvContent: '', csvFileName: '' }
  }

  const dossiers = await prisma.dossier.findMany({
    orderBy: { orderIndex: 'asc' },
    include: { cases: { orderBy: { orderIndex: 'asc' } } }
  })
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

  const userScore = await computeUserScore(authUserId)
  const perDossierScore = new Map(
    (userScore?.perDossier ?? []).map(d => [d.dossierId, d])
  )

  const dossierData = dossiers.map(dossier => {
    const session = sessions.find(s => s.dossierId === dossier.id)
    const tlx = nasaTlxSubmissions.find(t => t.dossierId === dossier.id)
    const dScore = perDossierScore.get(dossier.id)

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
            logicalForm: items.logicalForms[rr.ruleId],
            breachType: items.breachTypes[rr.ruleId],
            akinLure: items.akinLures[rr.ruleId]
          })),
          visibleData: parsedVisibleData,
          attachments: attachmentList
        }
      }),
      nasaTlx: (() => {
        if (!tlx) {
          console.warn(`[getFullExperimentDownload] Missing NASA-TLX submission for dossier "${dossier.name}" (id: ${dossier.id}), user: ${authUserId}`)
          return null // missing, not zeros
        }
        return {
          mentalDemand: tlx?.mentalDemand ?? 0,
          physicalDemand: tlx?.physicalDemand ?? 0,
          temporalDemand: tlx?.temporalDemand ?? 0,
          performance: tlx?.performance ?? 0,
          effort: tlx?.effort ?? 0,
          frustration: tlx?.frustration ?? 0,
          mentalWeight: tlx?.mentalWeight ?? 0,
          physicalWeight: tlx?.physicalWeight ?? 0,
          temporalWeight: tlx?.temporalWeight ?? 0,
          performanceWeight: tlx?.performanceWeight ?? 0,
          effortWeight: tlx?.effortWeight ?? 0,
          frustrationWeight: tlx?.frustrationWeight ?? 0,
          overallScore: tlx?.overallWorkloadScore ?? 0
        }
      })()
    }
  })

  const fullInput = {
    participantId: user.username,
    version: toVersion(user.version),
    globalAccuracy: userScore?.globalAccuracy,
    totalCorrectRules: userScore?.totalCorrectRules,
    totalRules: userScore?.totalRules,
    totalTimeMs: userScore?.totalTimeMs,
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
    events: await loadEventsForExport(prisma, authUserId, dossiers),
    endQuestionnaire: {
      date: user.endQuestionnaire.date,
      time: user.endQuestionnaire.time,
      participantNumber: user.endQuestionnaire.participantNumber,
      expertiseFrequency: user.endQuestionnaire.expertiseFrequency,
      willingnessRepetitiveTasks: user.endQuestionnaire.willingnessRepetitiveTasks,
      willingnessDifferentTasks: user.endQuestionnaire.willingnessDifferentTasks,
      learningImprovement: user.endQuestionnaire.learningImprovement,
      stressSelfFeeling: user.endQuestionnaire.stressSelfFeeling,
      taskDelegatedPreference: user.endQuestionnaire.taskDelegatedPreference,
      stressfulFeature: user.endQuestionnaire.stressfulFeature,
      internalLocusResponses: INTERNAL_CONTROL_ITEMS.map(item => {
        const key = `internalControl${item.id}` as keyof typeof user.endQuestionnaire
        return String(user.endQuestionnaire?.[key] ?? '')
      }),
      internalControlScore: user.endQuestionnaire.internalControlScore,
      comments: user.endQuestionnaire.comments || '',
      email: user.email
    }
  }

  const csvContent = buildFullExperimentCsv(fullInput)
  const exportPaths = buildFullExperimentExportPaths(user.endQuestionnaire.participantNumber, user.endQuestionnaire.createdAt)

  const language = normalizeLanguage(user.language)
  const normalizedCsvs = buildAllNormalizedCsvs(fullInput, exportPaths.folderName)

  // Build in-memory ZIP with all files
  let zipBase64 = ''
  try {
    const { createZip } = await import('@/lib/zip')
    const files = [
      { name: exportPaths.csvFileName, content: csvContent }
    ]
    for (const csv of Object.values(normalizedCsvs)) {
      files.push({ name: csv.name, content: csv.content })
    }
    const zipBuffer = await createZip(files)
    zipBase64 = zipBuffer.toString('base64')
  } catch (err) {
    console.error('❌ Could not create ZIP for download:', err)
  }

  return {
    csvContent,
    csvFileName: exportPaths.csvFileName,
    zipBase64,
    zipFileName: `full_experiment.zip`
  }
}
