'use server'

import prisma from '@/lib/prisma'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'

export async function getExperimentData() {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  const dossiers = await prisma.dossier.findMany({
    orderBy: { orderIndex: 'asc' },
    select: {
      id: true,
      name: true,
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
          visibleData: true
        }
      }
    }
  })

  const normalizedDossiers = dossiers.map(dossier => ({
    ...dossier,
    rules: JSON.parse(dossier.rules as string),
    cases: dossier.cases.map(c => ({
      ...c,
      visibleData: JSON.parse(c.visibleData as string)
    }))
  }))

  const allSessions = await prisma.session.findMany({
    where: { userId: authUserId }
  })

  const reports = await prisma.report.findMany({
    orderBy: { orderIndex: 'asc' },
    include: { cases: { orderBy: { orderIndex: 'asc' } } }
  })

  const normalizedReports = reports.map(report => ({
    ...report,
    cases: report.cases.map(c => ({
      ...c,
      visibleData: JSON.parse(c.visibleData as string)
    }))
  }))

  const session = await prisma.session.findFirst({
    where: { 
      userId: authUserId,
      status: { in: ['IN_PROGRESS', 'INTERRUPTED'] }
    },
    orderBy: { lastUpdatedAt: 'desc' },
    include: { dossier: { include: { cases: { orderBy: { orderIndex: 'asc' } } } }, report: { include: { cases: { orderBy: { orderIndex: 'asc' } } } } }
  })

  return { dossiers: normalizedDossiers, reports: normalizedReports, session, allSessions }
}

export async function startDossier(dossierId: string) {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  const dossier = await prisma.dossier.findUnique({
    where: { id: dossierId }
  })
  if (!dossier) throw new Error('Dossier not found')

  // Mark any other IN_PROGRESS sessions as INTERRUPTED
  await prisma.session.updateMany({
    where: {
      userId: authUserId,
      status: 'IN_PROGRESS',
      dossierId: { not: dossierId }
    },
    data: { status: 'INTERRUPTED' }
  })

  const session = await prisma.session.upsert({
    where: {
      userId_taskType_taskId: { userId: authUserId, taskType: 'DOSSIER', taskId: dossierId }
    },
    update: { status: 'IN_PROGRESS', taskType: 'DOSSIER', taskId: dossierId, dossierId, reportId: null },
    create: {
      userId: authUserId,
      taskType: 'DOSSIER',
      taskId: dossierId,
      dossierId,
      reportId: null,
      remainingTime: dossier.timeLimit,
      elapsedTime: 0,
      currentCaseIndex: 0,
      status: 'IN_PROGRESS'
    }
  })

  revalidatePath('/dashboard')
  return session
}

export async function startReport(reportId: string) {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  const report = await prisma.report.findUnique({
    where: { id: reportId }
  })
  if (!report) throw new Error('Report not found')

  await prisma.session.updateMany({
    where: {
      userId: authUserId,
      status: 'IN_PROGRESS',
      taskId: { not: reportId }
    },
    data: { status: 'INTERRUPTED' }
  })

  const session = await prisma.session.upsert({
    where: {
      userId_taskType_taskId: { userId: authUserId, taskType: 'REPORT', taskId: reportId }
    },
    update: { status: 'IN_PROGRESS', taskType: 'REPORT', taskId: reportId, dossierId: null, reportId },
    create: {
      userId: authUserId,
      taskType: 'REPORT',
      taskId: reportId,
      dossierId: null,
      reportId,
      remainingTime: report.timeLimit,
      elapsedTime: 0,
      currentCaseIndex: 0,
      status: 'IN_PROGRESS'
    }
  })

  revalidatePath('/dashboard')
  return session
}

export async function submitCaseDecision(data: {
  sessionId: string
  caseId: string
  decision: string
  timeSpent: number
  verdictText: string
  likertScaleCase10: number
  remainingTime: number
  elapsedTime: number
  nextCaseIndex: number
  isDossierComplete: boolean
}) {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  await prisma.caseDecision.upsert({
    where: { userId_caseId: { userId: authUserId, caseId: data.caseId } },
    update: {
      decision: data.decision,
      timeSpent: data.timeSpent,
      verdictText: data.verdictText,
      likert_scale_case_10: data.likertScaleCase10
    },
    create: {
      userId: authUserId,
      caseId: data.caseId,
      decision: data.decision,
      timeSpent: data.timeSpent,
      verdictText: data.verdictText,
      likert_scale_case_10: data.likertScaleCase10
    }
  })

  await prisma.session.update({
    where: { id: data.sessionId },
    data: {
      remainingTime: data.remainingTime,
      elapsedTime: data.elapsedTime,
      currentCaseIndex: data.nextCaseIndex,
      status: data.isDossierComplete ? 'COMPLETED' : 'IN_PROGRESS'
    }
  })

  revalidatePath('/dashboard')
}

export async function submitReportCaseResponse(data: {
  sessionId: string
  reportCaseId: string
  ticketText: string
  timeSpent: number
  likertScaleCase10: number
  remainingTime: number
  elapsedTime: number
  nextCaseIndex: number
  isReportComplete: boolean
}) {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  await prisma.reportCaseResponse.upsert({
    where: { userId_reportCaseId: { userId: authUserId, reportCaseId: data.reportCaseId } },
    update: {
      ticketText: data.ticketText,
      timeSpent: data.timeSpent,
      likert_scale_case_10: data.likertScaleCase10
    },
    create: {
      userId: authUserId,
      reportCaseId: data.reportCaseId,
      ticketText: data.ticketText,
      timeSpent: data.timeSpent,
      likert_scale_case_10: data.likertScaleCase10
    }
  })

  await prisma.session.update({
    where: { id: data.sessionId },
    data: {
      remainingTime: data.remainingTime,
      elapsedTime: data.elapsedTime,
      currentCaseIndex: data.nextCaseIndex,
      status: data.isReportComplete ? 'COMPLETED' : 'IN_PROGRESS'
    }
  })

  revalidatePath('/dashboard')
}

export async function saveInterruption(sessionId: string, remainingTime: number, elapsedTime: number, currentCaseIndex: number) {
  await prisma.session.update({
    where: { id: sessionId },
    data: { status: 'INTERRUPTED', remainingTime, elapsedTime, currentCaseIndex }
  })
  revalidatePath('/dashboard')
}

export async function resetUserProgress() {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

  await prisma.session.deleteMany({ where: { userId: authUserId } })
  await prisma.caseDecision.deleteMany({ where: { userId: authUserId } })
  await prisma.nasaTlxSubmission.deleteMany({ where: { userId: authUserId } })
  
  revalidatePath('/dashboard')
}

export async function submitNasaTlx(data: {
  taskType: 'DOSSIER' | 'REPORT'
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
}) {
  const authUserId = cookies().get('auth_user_id')?.value
  if (!authUserId) throw new Error('Not authenticated')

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
      dossierId: data.taskType === 'DOSSIER' ? data.taskId : null,
      reportId: data.taskType === 'REPORT' ? data.taskId : null,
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

  // ---- CSV GENERATION & EMAIL SENDING ---- //
  const experimentEmail = process.env.EXPERIMENT_EMAIL
  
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
      include: { questionnaire: true }
    })
    
    const session = await prisma.session.findUnique({
      where: { userId_taskType_taskId: { userId: authUserId, taskType: data.taskType, taskId: data.taskId } }
    })

    if (user && session && user.questionnaire) {
      if (data.taskType === 'DOSSIER') {
        const dossier = await prisma.dossier.findUnique({
          where: { id: data.taskId },
          include: { cases: { orderBy: { orderIndex: 'asc' } } }
        })
        if (!dossier) throw new Error('Dossier not found')

        const caseIds = dossier.cases.map(c => c.id)
        const decisions = await prisma.caseDecision.findMany({
          where: { userId: authUserId, caseId: { in: caseIds } }
        })

        const headers = [
          'Participant_ID', 'Age', 'Gender', 'Study', 'Current_Work', 'Computer_Use',
          'Dominant_Hand', 'Wear_Glasses', 'Drowsiness', 'Hunger',
          'Time_Since_Smoke', 'Time_Since_Caffeine', 'Time_Since_Alcohol', 'Time_Since_Activity', 'Time_Since_Stress',
          'Heart_Disease', 'Heart_Medicine',
          'Dossier_Name', 'Session_Status', 'Total_Elapsed_Time_Secs',
          ...dossier.cases.flatMap(c => [
            `${c.caseNumber}_Decision`, `${c.caseNumber}_Verdict_Text`, `${c.caseNumber}_TimeSpent_Secs`,
            `${c.caseNumber}_Likert_Case_10`, `${c.caseNumber}_Correct_Decision`, `${c.caseNumber}_Failed_Rule`
          ]),
          'NASA_MentalDemand', 'NASA_PhysicalDemand', 'NASA_TemporalDemand', 'NASA_Performance', 'NASA_Effort', 'NASA_Frustration',
          'NASA_MentalWeight', 'NASA_PhysicalWeight', 'NASA_TemporalWeight', 'NASA_PerformanceWeight', 'NASA_EffortWeight', 'NASA_FrustrationWeight',
          'NASA_OverallScore'
        ]

        const q = user.questionnaire
        const row = [
          user.username, q.age, `"${q.gender}"`, `"${q.study}"`, `"${q.work}"`, `"${q.computerUse}"`,
          `"${q.dominantHand}"`, `"${q.wearGlasses}"`, `"${q.drowsiness}"`, `"${q.hunger}"`,
          `"${q.timeSinceSmoke}"`, `"${q.timeSinceCaffeine}"`, `"${q.timeSinceAlcohol}"`, `"${q.timeSinceActivity}"`, `"${q.timeSinceStress}"`,
          `"${q.heartDisease}"`, `"${q.heartMedicine}"`,
          `"${dossier.name}"`, session.status, session.elapsedTime,
          ...dossier.cases.flatMap(c => {
            const dec = decisions.find(d => d.caseId === c.id)
            return [dec?.decision || 'N/A', dec?.verdictText || '', dec?.timeSpent || 0, dec?.likert_scale_case_10 ?? 'N/A', c.correctDecision || 'N/A', c.failedRule || '']
          }),
          submission.mentalDemand, submission.physicalDemand, submission.temporalDemand, submission.performance, submission.effort, submission.frustration,
          submission.mentalWeight, submission.physicalWeight, submission.temporalWeight, submission.performanceWeight, submission.effortWeight, submission.frustrationWeight,
          submission.overallWorkloadScore
        ]

        generatedCsv = `${headers.map(csvCell).join(',')}\n${row.map(csvCell).join(',')}`
        generatedFileName = `${user.username}_${dossier.name.replace(/\s+/g, '_')}_results.csv`

        const resultsDir = path.join(process.cwd(), 'media', 'results', user.username)
        await fs.mkdir(resultsDir, { recursive: true })
        const filePath = path.join(resultsDir, generatedFileName)
        await fs.writeFile(filePath, generatedCsv, 'utf-8')

        if (experimentEmail) {
          const { sendResultsEmail } = await import('@/lib/mailer')
          await sendResultsEmail(experimentEmail, user.username, dossier.name, generatedCsv)
        }
      }

      if (data.taskType === 'REPORT') {
        const report = await prisma.report.findUnique({
          where: { id: data.taskId },
          include: { cases: { orderBy: { orderIndex: 'asc' } } }
        })
        if (!report) throw new Error('Report not found')

        const reportCaseIds = report.cases.map(c => c.id)
        const responses = await prisma.reportCaseResponse.findMany({
          where: { userId: authUserId, reportCaseId: { in: reportCaseIds } }
        })

        const headers = [
          'Participant_ID', 'Age', 'Gender', 'Study', 'Current_Work', 'Computer_Use',
          'Dominant_Hand', 'Wear_Glasses', 'Drowsiness', 'Hunger',
          'Time_Since_Smoke', 'Time_Since_Caffeine', 'Time_Since_Alcohol', 'Time_Since_Activity', 'Time_Since_Stress',
          'Heart_Disease', 'Heart_Medicine',
          'Report_Name', 'Software_Name', 'Session_Status', 'Total_Elapsed_Time_Secs',
          ...report.cases.flatMap(c => [`${c.caseNumber}_Ticket_Text`, `${c.caseNumber}_TimeSpent_Secs`, `${c.caseNumber}_Likert_Case_10`]),
          'NASA_MentalDemand', 'NASA_PhysicalDemand', 'NASA_TemporalDemand', 'NASA_Performance', 'NASA_Effort', 'NASA_Frustration',
          'NASA_MentalWeight', 'NASA_PhysicalWeight', 'NASA_TemporalWeight', 'NASA_PerformanceWeight', 'NASA_EffortWeight', 'NASA_FrustrationWeight',
          'NASA_OverallScore'
        ]

        const q = user.questionnaire
        const row = [
          user.username, q.age, `"${q.gender}"`, `"${q.study}"`, `"${q.work}"`, `"${q.computerUse}"`,
          `"${q.dominantHand}"`, `"${q.wearGlasses}"`, `"${q.drowsiness}"`, `"${q.hunger}"`,
          `"${q.timeSinceSmoke}"`, `"${q.timeSinceCaffeine}"`, `"${q.timeSinceAlcohol}"`, `"${q.timeSinceActivity}"`, `"${q.timeSinceStress}"`,
          `"${q.heartDisease}"`, `"${q.heartMedicine}"`,
          `"${report.name}"`, `"${report.softwareName}"`, session.status, session.elapsedTime,
          ...report.cases.flatMap(c => {
            const res = responses.find(r => r.reportCaseId === c.id)
            return [res?.ticketText || '', res?.timeSpent || 0, res?.likert_scale_case_10 ?? 'N/A']
          }),
          submission.mentalDemand, submission.physicalDemand, submission.temporalDemand, submission.performance, submission.effort, submission.frustration,
          submission.mentalWeight, submission.physicalWeight, submission.temporalWeight, submission.performanceWeight, submission.effortWeight, submission.frustrationWeight,
          submission.overallWorkloadScore
        ]

        generatedCsv = `${headers.map(csvCell).join(',')}\n${row.map(csvCell).join(',')}`
        generatedFileName = `${user.username}_${report.name.replace(/\s+/g, '_')}_results.csv`

        const resultsDir = path.join(process.cwd(), 'media', 'results', user.username)
        await fs.mkdir(resultsDir, { recursive: true })
        const filePath = path.join(resultsDir, generatedFileName)
        await fs.writeFile(filePath, generatedCsv, 'utf-8')

        if (experimentEmail) {
          const { sendResultsEmail } = await import('@/lib/mailer')
          await sendResultsEmail(experimentEmail, user.username, report.name, generatedCsv)
        }
      }
    }
  } catch (err) {
    console.error('Error generating or sending CSV:', err)
  }

  revalidatePath('/dashboard')

  return {
    success: true,
    csvContent: generatedCsv,
    fileName: generatedFileName
  }
}
