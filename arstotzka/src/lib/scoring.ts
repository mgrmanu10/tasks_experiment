import prisma from './prisma'
import { isExperimentalDossier } from './experiment-factors'

// ---------- Pure helpers ----------

export type RankableScore = {
  userId: string
  totalCorrectRules: number
  totalTimeMs: number
  experimentFinishedAt: Date
}

/**
 * The leaderboard order (ADR 0005): whoever got the most rules right first; on a tie,
 * whoever took the least time on the cases; on a tie again, whoever finished first.
 */
export function rankUserScores<T extends RankableScore>(scores: readonly T[]): T[] {
  return [...scores].sort((a, b) =>
    b.totalCorrectRules - a.totalCorrectRules
    || a.totalTimeMs - b.totalTimeMs
    || a.experimentFinishedAt.getTime() - b.experimentFinishedAt.getTime())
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

// ---------- DB-touching aggregations ----------

/**
 * The two figures of a dossier (ADR 0005), rules judged correctly and time on the
 * cases, as the participant sees them, the PDF reports them and dossiers.csv exports them.
 */
export type DossierBreakdown = {
  dossierId: string
  dossierName: string
  orderIndex: number
  /** Rules judged correctly in the answered cases of the dossier. */
  correctRules: number
  /** Rules of the answered cases: 9 in an Easy dossier, 18 in a Difficult one. */
  totalRules: number
  /** Time on the cases: the sum of their laps, in milliseconds. */
  timeMs: number
  /** Fraction of fully-correct cases (case-level), not a rule-level mean. */
  dossierAccuracy: number
}

export type UserScore = {
  userId: string
  username: string
  experimentFinishedAt: Date
  /** The totals cover the experimental dossiers only: the warm-up is practice. */
  totalCorrectRules: number
  totalRules: number
  totalTimeMs: number
  /** totalCorrectRules / totalRules. */
  globalAccuracy: number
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
  correctRulesCount: number
  totalRulesCount: number
}

/** A continuous stretch of work on a case. The time of a case is the sum of its laps. */
type ScoredLap = {
  caseId: string
  sessionTimeMs: number
}

export type ResponsesScore = Omit<UserScore, 'userId' | 'username' | 'experimentFinishedAt'>

/**
 * The score of a participant's answers. Every dossier gets its own row, the warm-up's
 * included; the totals (correct rules, rules, time and global accuracy) cover the
 * experimental dossiers only, since the warm-up is practice.
 */
export function scoreUserResponses(
  dossiers: readonly ScoredDossier[],
  responses: readonly ScoredResponse[],
  laps: readonly ScoredLap[]
): ResponsesScore {
  const responseByCase = new Map(responses.map(r => [r.caseId, r]))
  const timeByCase = new Map<string, number>()
  for (const lap of laps) {
    timeByCase.set(lap.caseId, (timeByCase.get(lap.caseId) ?? 0) + lap.sessionTimeMs)
  }

  let totalCorrectRules = 0
  let totalRules = 0
  let totalTimeMs = 0
  const perDossier: DossierBreakdown[] = []

  for (const d of dossiers) {
    let correctRules = 0
    let rules = 0
    let timeMs = 0
    let correctCases = 0

    for (const c of d.cases) {
      timeMs += timeByCase.get(c.id) ?? 0
      const r = responseByCase.get(c.id)
      if (!r) continue
      correctRules += r.correctRulesCount
      rules += r.totalRulesCount
      if (r.isCorrect) correctCases++
    }

    if (isExperimentalDossier(d.name)) {
      totalCorrectRules += correctRules
      totalRules += rules
      totalTimeMs += timeMs
    }

    perDossier.push({
      dossierId: d.id,
      dossierName: d.displayName || d.name,
      orderIndex: d.orderIndex,
      correctRules,
      totalRules: rules,
      timeMs,
      dossierAccuracy: d.cases.length > 0 ? correctCases / d.cases.length : 0
    })
  }

  return {
    totalCorrectRules,
    totalRules,
    totalTimeMs,
    globalAccuracy: totalRules > 0 ? totalCorrectRules / totalRules : 0,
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
      correctRulesCount: true,
      totalRulesCount: true
    }
  })

  const laps = await prisma.caseTimeLap.findMany({
    where: { userId },
    select: { caseId: true, sessionTimeMs: true }
  })

  return {
    userId: user.id,
    username: user.username,
    experimentFinishedAt: user.experimentFinishedAt,
    ...scoreUserResponses(dossiers, responses, laps)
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
