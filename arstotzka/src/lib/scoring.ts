import prisma from './prisma'
import { isExperimentalDossier } from './experiment-factors'

// ---------- Pure helpers ----------

export type RankableScore = {
  userId: string
  globalPerformance: number
  experimentFinishedAt: Date
}

export function rankUserScores<T extends RankableScore>(scores: readonly T[]): T[] {
  return [...scores].sort((a, b) => {
    if (a.globalPerformance !== b.globalPerformance) return b.globalPerformance - a.globalPerformance
    return a.experimentFinishedAt.getTime() - b.experimentFinishedAt.getTime()
  })
}

export function isUserEligibleForLeaderboard(args: {
  experimentFinishedAt: Date | null
  completedDossierIds: ReadonlySet<string>
  allDossierIds: ReadonlySet<string>
}): boolean {
  if (!args.experimentFinishedAt) return false
  for (const id of args.allDossierIds) {
    if (!args.completedDossierIds.has(id)) return false
  }
  return true
}

/**
 * Mean of per-case performances within a dossier.
 */
export function computeDossierPerformance(casePerformances: readonly number[]): number {
  if (casePerformances.length === 0) return 0
  return casePerformances.reduce((sum, p) => sum + p, 0) / casePerformances.length
}

/**
 * Mean of per-case performances across all cases (the leaderboard metric).
 * Higher is better.
 */
export function computeGlobalPerformance(allCasePerformances: readonly number[]): number {
  if (allCasePerformances.length === 0) return 0
  return allCasePerformances.reduce((sum, p) => sum + p, 0) / allCasePerformances.length
}

// ---------- DB-touching aggregations ----------

export type DossierBreakdown = {
  dossierId: string
  dossierName: string
  orderIndex: number
  correctCases: number
  totalCases: number
  timeSeconds: number
  /** Fraction of fully-correct cases (case-level), not a rule-level mean. */
  dossierAccuracy: number
  dossierPerformance: number
}

export type UserScore = {
  userId: string
  username: string
  experimentFinishedAt: Date
  totalTimeSeconds: number
  totalCorrectRules: number
  totalRules: number
  globalAccuracy: number
  globalPerformance: number
  perDossier: DossierBreakdown[]
}

type ScoredDossier = {
  id: string
  name: string
  displayName: string | null
  orderIndex: number
  cases: { id: string }[]
}

type ScoredResponse = {
  caseId: string
  isCorrect: boolean
  timeSpent: number
  casePerformance: number
  correctRulesCount: number
  totalRulesCount: number
}

export type ResponsesScore = Omit<UserScore, 'userId' | 'username' | 'experimentFinishedAt'>

/**
 * The score of a participant's answers. Every dossier gets its own row, the warm-up's
 * included; the global figures (the leaderboard score, global accuracy and total time)
 * cover the experimental dossiers only, since the warm-up is practice.
 */
export function scoreUserResponses(dossiers: readonly ScoredDossier[], responses: readonly ScoredResponse[]): ResponsesScore {
  const responseByCase = new Map(responses.map(r => [r.caseId, r]))

  let totalTimeSeconds = 0
  let totalCorrectRules = 0
  let totalRules = 0
  const allCasePerformances: number[] = []
  const perDossier: DossierBreakdown[] = []

  for (const d of dossiers) {
    const inGlobal = isExperimentalDossier(d.name)
    let dossierTime = 0
    let correctCases = 0
    const dossierPerformances: number[] = []

    for (const c of d.cases) {
      const r = responseByCase.get(c.id)
      if (r) {
        dossierTime += r.timeSpent
        if (r.isCorrect) correctCases++
        dossierPerformances.push(r.casePerformance)
        if (inGlobal) {
          allCasePerformances.push(r.casePerformance)
          totalCorrectRules += r.correctRulesCount
          totalRules += r.totalRulesCount
        }
      } else {
        // Missing response: count zero performance for fairness
        dossierPerformances.push(0)
        if (inGlobal) allCasePerformances.push(0)
      }
    }

    if (inGlobal) totalTimeSeconds += dossierTime
    const dossierAccuracy = d.cases.length > 0 ? correctCases / d.cases.length : 0
    const dossierPerformance = computeDossierPerformance(dossierPerformances)

    perDossier.push({
      dossierId: d.id,
      dossierName: d.displayName || d.name,
      orderIndex: d.orderIndex,
      correctCases,
      totalCases: d.cases.length,
      timeSeconds: dossierTime,
      dossierAccuracy,
      dossierPerformance
    })
  }

  const globalAccuracy = totalRules > 0 ? totalCorrectRules / totalRules : 0
  const globalPerformance = computeGlobalPerformance(allCasePerformances)

  return {
    totalTimeSeconds,
    totalCorrectRules,
    totalRules,
    globalAccuracy,
    globalPerformance,
    perDossier
  }
}

export async function computeUserScore(userId: string): Promise<UserScore | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, experimentFinishedAt: true }
  })
  if (!user || !user.experimentFinishedAt) return null

  const dossiers = await prisma.dossier.findMany({
    select: { id: true, name: true, displayName: true, orderIndex: true, cases: { select: { id: true } } },
    orderBy: { orderIndex: 'asc' }
  })

  const responses = await prisma.dossierCaseResponse.findMany({
    where: { userId },
    select: {
      caseId: true,
      isCorrect: true,
      timeSpent: true,
      casePerformance: true,
      correctRulesCount: true,
      totalRulesCount: true
    }
  })

  return {
    userId: user.id,
    username: user.username,
    experimentFinishedAt: user.experimentFinishedAt,
    ...scoreUserResponses(dossiers, responses)
  }
}

export async function computeLeaderboard(): Promise<UserScore[]> {
  const dossiers = await prisma.dossier.findMany({ select: { id: true } })
  const allDossierIds = new Set(dossiers.map(d => d.id))

  const candidateUsers = await prisma.user.findMany({
    where: { experimentFinishedAt: { not: null } },
    select: {
      id: true,
      experimentFinishedAt: true,
      sessions: { where: { taskType: 'DOSSIER', status: 'COMPLETED' }, select: { taskId: true } }
    }
  })

  const eligibleUserIds = candidateUsers
    .filter(u =>
      isUserEligibleForLeaderboard({
        experimentFinishedAt: u.experimentFinishedAt,
        completedDossierIds: new Set(u.sessions.map(s => s.taskId)),
        allDossierIds
      })
    )
    .map(u => u.id)

  const scores = await Promise.all(eligibleUserIds.map(id => computeUserScore(id)))
  return rankUserScores(scores.filter((s): s is UserScore => s !== null))
}
